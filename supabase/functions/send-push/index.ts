// Supabase Edge Function: send-push
// Sends native VAPID Web Push notifications for booking updates, 15-min reminders, new messages, and new reviews.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import webpush from 'npm:web-push@3.6.7';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface SendPushRequest {
  userId: string;
  title: string;
  body: string;
  url?: string;
  type: 'booking' | 'reminder' | 'message' | 'review';
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const vapidPublicKey = Deno.env.get('VAPID_PUBLIC_KEY')!;
    const vapidPrivateKey = Deno.env.get('VAPID_PRIVATE_KEY')!;
    const vapidSubject = Deno.env.get('VAPID_SUBJECT') || 'mailto:admin@skillshare.app';

    webpush.setVapidDetails(vapidSubject, vapidPublicKey, vapidPrivateKey);

    const payload: SendPushRequest = await req.json();
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    const { data: subscriptions, error } = await supabase
      .from('push_subscriptions')
      .select('id, endpoint, keys_json')
      .eq('user_id', payload.userId);

    if (error) {
      throw error;
    }

    const notificationBody = JSON.stringify({
      title: payload.title,
      body: payload.body,
      url: payload.url || '/',
      type: payload.type,
      tag: `skillshare-${payload.type}`,
    });

    const results = await Promise.allSettled(
      (subscriptions || []).map(async (sub) => {
        try {
          await webpush.sendNotification(
            {
              endpoint: sub.endpoint,
              keys: sub.keys_json,
            },
            notificationBody
          );
          return { id: sub.id, status: 'sent' };
        } catch (err: unknown) {
          const statusCode = (err as { statusCode?: number }).statusCode;
          // Prune expired/unsubscribed endpoints (404 / 410)
          if (statusCode === 404 || statusCode === 410) {
            await supabase.from('push_subscriptions').delete().eq('id', sub.id);
          }
          throw err;
        }
      })
    );

    return new Response(
      JSON.stringify({ delivered: results.filter((r) => r.status === 'fulfilled').length }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({
        error: err instanceof Error ? err.message : 'Failed to send push notification',
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    );
  }
});
