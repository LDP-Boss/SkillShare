// Supabase Edge Function: class-reminders
// Invoke every 5 minutes via Supabase Cron or free external cron (e.g., Cloudflare Cron / GitHub Actions)
// to dispatch 15-minute class reminders & prune 90-day-old messages.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

Deno.serve(async () => {
  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const supabase = createClient(supabaseUrl, serviceRoleKey);

  const now = new Date();
  const in16Mins = new Date(now.getTime() + 16 * 60 * 1000).toISOString();

  const { data: upcoming, error } = await supabase
    .from('sessions')
    .select('id, teacher_id, learner_id, skill_name, scheduled_at')
    .eq('status', 'confirmed')
    .is('reminder_sent_at', null)
    .gte('scheduled_at', now.toISOString())
    .lte('scheduled_at', in16Mins);

  if (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }

  let notified = 0;

  for (const session of upcoming || []) {
    const pushPayload = {
      title: `Class in 15 mins: ${session.skill_name}`,
      body: 'Open Skill Share to launch your Live Classroom Companion.',
      url: '/?tab=schedule',
      type: 'reminder',
    };

    await Promise.all([
      supabase.functions.invoke('send-push', {
        body: { ...pushPayload, userId: session.teacher_id },
      }),
      supabase.functions.invoke('send-push', {
        body: { ...pushPayload, userId: session.learner_id },
      }),
    ]);

    await supabase
      .from('sessions')
      .update({ reminder_sent_at: now.toISOString() })
      .eq('id', session.id);

    notified += 1;
  }

  // Opportunistically prune messages older than 90 days
  await supabase.rpc('prune_old_messages');

  return new Response(
    JSON.stringify({ remindersSent: notified, timestamp: now.toISOString() }),
    { headers: { 'Content-Type': 'application/json' }, status: 200 }
  );
});
