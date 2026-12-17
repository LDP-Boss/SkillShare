import { supabase } from './supabase';
import { notifyError } from './errors';

const VAPID_PUBLIC_KEY = import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined;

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

export async function subscribeToWebPush(userId: string): Promise<boolean> {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
    notifyError(
      'ERR_PUSH_PERMISSION',
      'Web Push API is not supported on this browser or device.',
      { user_id: userId, severity: 'toast' }
    );
    return false;
  }

  try {
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') {
      notifyError(
        'ERR_PUSH_PERMISSION',
        `Notification permission is "${permission}".`,
        { user_id: userId, table: 'push_subscriptions', severity: 'toast' }
      );
      return false;
    }

    if (!VAPID_PUBLIC_KEY || VAPID_PUBLIC_KEY.includes('your-vapid')) {
      // Permission granted locally, but VAPID public key is missing
      notifyError(
        'ERR_PUSH_PERMISSION',
        'VITE_VAPID_PUBLIC_KEY is not configured in environment variables.',
        { user_id: userId, table: 'push_subscriptions', severity: 'toast' }
      );
      return false;
    }

    const registration = await navigator.serviceWorker.ready;
    const existing = await registration.pushManager.getSubscription();
    const subscription =
      existing ||
      (await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY) as BufferSource,
      }));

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
        return false;
      }
    }

    return true;
  } catch (err) {
    notifyError('ERR_PUSH_PERMISSION', err, {
      user_id: userId,
      table: 'push_subscriptions',
    });
    return false;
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
