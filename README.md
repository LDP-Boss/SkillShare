# Skill Share — Zero-Budget Peer Learning PWA

A mobile-first Progressive Web App built with **React**, **Vite**, **Tailwind CSS**, **vite-plugin-pwa**, **Motion (`motion/react`)**, and **Supabase** (Free Tier).

## Zero-Budget Stack
- **Hosting**: Vercel (`vercel.json`) or Cloudflare Pages (`public/_redirects`, `public/_headers`)
- **Backend**: Supabase Auth (Google OAuth + Verification Code), PostgreSQL + RLS + Atomic RPCs, Realtime WebSockets, Edge Functions (`send-push`, `class-reminders`)
- **Media**: Zero paid video SDKs or Supabase Storage — OAuth avatar URLs / SVG initials + user-provided Google Meet, Zoom, or Jitsi links inside the in-app **Live Classroom Companion**

## Quick Setup
1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and fill in your Supabase project credentials and VAPID public key:
   ```bash
   cp .env.example .env
   ```
3. Run `supabase/schema.sql` in the Supabase SQL Editor to create the 9 core tables (`users`, `user_skills`, `sessions`, `session_participants`, `user_blocks`, `learning_logs`, `reviews`, `messages`, `push_subscriptions`), the `public_profiles` view, RLS policies, triggers, and atomic RPCs.
4. Deploy Edge Functions (`send-push` and `class-reminders`) with `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, and `VAPID_SUBJECT` secrets.
5. Start locally:
   ```bash
   npm run dev
   ```
   > **Note**: Without `.env` credentials, the app includes an Interactive Preview Mode so you can explore Discover, Recommended Next Steps, Flexible Credit Escrow, Live Classroom stopwatch, Moderation/Blocking, Feedback, and the 404 Pass immediately. Add `?debug=1` to any URL in production to reveal the collapsible `Debug Info` drawer on error popups.
