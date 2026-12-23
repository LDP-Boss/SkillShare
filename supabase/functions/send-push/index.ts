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

function jsonResponse(body: Record<string, unknown>, status: number) {
  return new Response(JSON.stringify(body), {
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    status,
  });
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

    const authHeader = req.headers.get('Authorization') || '';
    const token = authHeader.startsWith('Bearer ')
      ? authHeader.slice('Bearer '.length).trim()
      : '';

    if (!token) {
      return jsonResponse({ error: 'Forbidden: Missing authorization token' }, 403);
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey);
    const isServiceRole = token === serviceRoleKey;
    let callerId: string | null = null;

    if (!isServiceRole) {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser(token);

      if (authError || !user) {
        return jsonResponse({ error: 'Forbidden: Invalid caller session' }, 403);
      }
      callerId = user.id;
    }

    const payload: SendPushRequest = await req.json();
    if (!payload?.userId) {
      return jsonResponse({ error: 'Missing target userId' }, 400);
    }

    if (!isServiceRole && callerId && callerId !== payload.userId) {
      // 1. Verify neither user has blocked the other
      const { data: blockRows, error: blockErr } = await supabase
        .from('user_blocks')
        .select('id')
        .or(
          `and(teacher_id.eq.${callerId},blocked_learner_id.eq.${payload.userId}),and(teacher_id.eq.${payload.userId},blocked_learner_id.eq.${callerId})`
        )
        .limit(1);

      if (blockErr) {
        throw blockErr;
      }
      if (blockRows && blockRows.length > 0) {
        return jsonResponse({ error: 'Forbidden: Account interaction is blocked' }, 403);
      }

      // 2. Verify caller and target share an active/pending session
      const { data: candidateSessions, error: sessErr } = await supabase
        .from('sessions')
        .select('id, teacher_id, learner_id')
        .in('status', ['pending', 'confirmed'])
        .or(`teacher_id.eq.${callerId},teacher_id.eq.${payload.userId}`);

      if (sessErr) {
        throw sessErr;
      }

      const sessions = candidateSessions || [];
      let sharesSession = sessions.some(
        (s) =>
          (s.teacher_id === callerId && s.learner_id === payload.userId) ||
          (s.teacher_id === payload.userId && s.learner_id === callerId)
      );

      if (!sharesSession && sessions.length > 0) {
        const sessionIds = sessions.map((s) => s.id);
        const { data: seats, error: seatErr } = await supabase
          .from('session_participants')
          .select('session_id, learner_id')
          .in('session_id', sessionIds)
          .eq('status', 'joined');

        if (seatErr) {
          throw seatErr;
        }

        const seatMap = new Map<string, Set<string>>();
        (seats || []).forEach((row) => {
          const set = seatMap.get(row.session_id) || new Set<string>();
          set.add(row.learner_id);
          seatMap.set(row.session_id, set);
        });

        sharesSession = sessions.some((s) => {
          const joinedLearners = seatMap.get(s.id);
          if (!joinedLearners) return false;
          return (
            (s.teacher_id === callerId && joinedLearners.has(payload.userId)) ||
            (s.teacher_id === payload.userId && joinedLearners.has(callerId))
          );
        });
      }

      if (!sharesSession) {
        return jsonResponse(
          { error: 'Forbidden: No active or pending shared class with target user' },
          403
        );
      }
    }

    webpush.setVapidDetails(vapidSubject, vapidPublicKey, vapidPrivateKey);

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

    return jsonResponse(
      { delivered: results.filter((r) => r.status === 'fulfilled').length },
      200
    );
  } catch (err) {
    return jsonResponse(
      {
        error: err instanceof Error ? err.message : 'Failed to send push notification',
      },
      500
    );
  }
});
