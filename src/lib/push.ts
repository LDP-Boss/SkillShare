import { supabase } from './supabase';
import { notifyError, notifySuccess } from './errors';

const VAPID_PUBLIC_KEY = import.meta.env.VITE_VAPID_PUBLIC_KEY as
  | string
  | undefined;

export interface PushSubscribeResult {
  ok: boolean;
  status:
    | 'enabled'
    | 'ios-install-required'
    | 'denied'
    | 'unsupported'
    | 'missing-vapid'
    | 'error';
  message: string;
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

function isIosDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
}

function isInstalledStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    nav.standalone === true
  );
}

async function ensureServiceWorkerRegistration(): Promise<ServiceWorkerRegistration> {
  const existing = await navigator.serviceWorker.getRegistration('/');
  const fallback =
    existing || (await navigator.serviceWorker.getRegistration());
  const reg =
    fallback ||
    (await navigator.serviceWorker.register('/sw.js', { scope: '/' }));

  const readyReg = await Promise.race([
    navigator.serviceWorker.ready,
    new Promise<ServiceWorkerRegistration>((resolve) =>
      setTimeout(() => resolve(reg), 2500)
    ),
  ]);
  return readyReg;
}

export async function subscribeToWebPush(
  userId: string
): Promise<PushSubscribeResult> {
  if (typeof window === 'undefined') {
    return {
      ok: false,
      status: 'unsupported',
      message: 'Notifications are only available in a browser.',
    };
  }

  // iOS Safari blocks Web Push completely unless installed to the Home Screen first
  if (isIosDevice() && !isInstalledStandalone()) {
    const message =
      'On iPhone or iPad Safari, tap the Share button and choose "Add to Home Screen" first, then open Skill Share from your Home Screen to enable notifications.';
    notifyError('ERR_PUSH_PERMISSION', message, {
      user_id: userId,
      severity: 'toast',
    });
    return { ok: false, status: 'ios-install-required', message };
  }

  if (
    !('Notification' in window) ||
    !('serviceWorker' in navigator) ||
    !('PushManager' in window)
  ) {
    const message =
      'This browser does not support Web Push notifications. Try Chrome, Edge, Firefox, or add the app to your Home Screen.';
    notifyError('ERR_PUSH_PERMISSION', message, {
      user_id: userId,
      severity: 'toast',
    });
    return { ok: false, status: 'unsupported', message };
  }

  try {
    // Request permission immediately inside the tap gesture before any async awaits
    const permission =
      Notification.permission === 'granted'
        ? 'granted'
        : await Notification.requestPermission();

    if (permission !== 'granted') {
      const message =
        permission === 'denied'
          ? 'Notifications are blocked in your browser site settings. Allow notifications for this site and tap again.'
          : 'Notification prompt was dismissed. Tap Enable Notifications and select Allow.';
      notifyError('ERR_PUSH_PERMISSION', message, {
        user_id: userId,
        table: 'push_subscriptions',
        severity: 'toast',
      });
      return { ok: false, status: 'denied', message };
    }

    const registration = await ensureServiceWorkerRegistration();
    const existingSub = await registration.pushManager.getSubscription();

    let subscription = existingSub;
    if (!subscription) {
      if (!VAPID_PUBLIC_KEY || VAPID_PUBLIC_KEY.includes('your-vapid')) {
        const message =
          'Browser permission granted, but push alerts require VITE_VAPID_PUBLIC_KEY to be configured in your deployment environment.';
        notifyError('ERR_PUSH_PERMISSION', message, {
          user_id: userId,
          table: 'push_subscriptions',
          severity: 'toast',
        });
        return { ok: false, status: 'missing-vapid', message };
      }

      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(
          VAPID_PUBLIC_KEY
        ) as BufferSource,
      });
    }

    const json = subscription.toJSON();
    if (!json.endpoint || !json.keys?.p256dh || !json.keys?.auth) {
      throw new Error('Incomplete push subscription keys returned by browser');
    }

    if (supabase) {
      const { error } = await supabase.from('push_subscriptions').upsert(
        {
          user_id: userId,
          endpoint: json.endpoint,
          keys_json: {
            p256dh: json.keys.p256dh,
            auth: json.keys.auth,
          },
        },
        { onConflict: 'user_id,endpoint' }
      );

      if (error) {
        notifyError('ERR_PUSH_PERMISSION', error, {
          user_id: userId,
          table: 'push_subscriptions',
        });
        return {
          ok: false,
          status: 'error',
          message: error.message || 'Could not save push subscription.',
        };
      }
    }

    const message =
      'Notifications enabled! You will get reminders 15 minutes before class.';
    notifySuccess('Notifications Enabled', message);
    return { ok: true, status: 'enabled', message };
  } catch (err) {
    const fallbackMsg =
      err instanceof Error
        ? err.message
        : 'Could not complete notification setup on this device.';
    notifyError('ERR_PUSH_PERMISSION', err, {
      user_id: userId,
      table: 'push_subscriptions',
    });
    return { ok: false, status: 'error', message: fallbackMsg };
  }
}

export async function triggerPushAlert(params: {
  userId: string;
  title: string;
  body: string;
  url?: string;
  type: 'booking' | 'reminder' | 'message' | 'review';
}): Promise<void> {
  if (!supabase) return;
  try {
    await supabase.functions.invoke('send-push', { body: params });
  } catch {
    // Non-blocking background push dispatch
  }
}
