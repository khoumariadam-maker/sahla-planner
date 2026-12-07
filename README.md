# Sahla Planner

A life planner with **Sahla first**: every task, project, note, habit, goal and metric belongs to an **area**
(Sahla, Studies, Work, Sport & health, Personal: rename, recolour, reorder or add your own). Built-in **MCP endpoint**
so Claude Code can read and update it, and a private **Telegram bot** for a morning brief, an evening check-in and quick capture.

Next.js 14 (App Router) · Tailwind · Framer Motion · Upstash Redis (REST, no SDK) · Vercel · installable on phones (PWA).

## What's inside

- **Areas:** switch area in the sidebar (or the chips on a phone); every page filters to it. Sahla is always first.
- **Today:** everything due or in progress today, grouped by area (Sahla on top), habits, focus timer, week balance.
- **Dashboard:** greeting, day streak, week ring, animated stats, **time balance vs your Sahla target**, Focus + Next up,
  habits, goals, 14-day activity, status donut, project rings, log timeline, metric trends.
- **Smart quick-add:** `Revise chapter 3 in:studies !high fri every:mon,thu` · `#project` `in:area` `!high/!med/!low`
  `@me/@claude/@codex/@ag/@dev` `today/tomorrow/mon…sun/+3d/+2w/2026-12-10/10/12` `every:day|week|month|mon,wed,fri`.
- **Recurring tasks:** completing one creates the next automatically.
- **Habits:** daily or X times a week, one-tap check with confetti, streaks, best streak, last-7-days fixer,
  20-week heatmap. "Sahla minimum" (1 Sahla task done) is checked automatically.
- **Goals:** per area and period; progress from a metric (sum or latest), a project's tasks, or by hand (+/−),
  with a pace marker (where you should be today) and on-track / behind status.
- **Focus timer:** one timer for the whole app (floating pill on other pages), per area and task, saves sessions
  automatically, feeds the time balance.
- **Weekly review:** numbers by area, habits rate, Sahla time vs target, Sahla metrics, goals; wins / blocks / lessons;
  top 3 per area for next week (optionally created as tasks); saved as a note.
- **Telegram bot:** morning brief (today's tasks Sahla first, habits, Sahla numbers, focus vs target, goals behind) and
  evening check-in (what you finished, habit buttons, tomorrow, review day reminder), sent by Vercel Cron. Buttons tick
  tasks and habits; any text becomes a task (quick-add syntax), `/log`, `/metric`, `/today`, `/checkin`, replies to the
  check-in go to the log, every capture has Undo. Live phone preview in the app.
- **Settings:** your name, **Sahla target %** (slider), timer lengths, week start (Sunday default), areas manager.
- **Also:** command palette (`Ctrl/⌘ K`, `/`, `N`, `G` then `Y/D/T/P/N/H/G/R/L/M/S`), drag-and-drop board,
  markdown notes with live preview (`Ctrl/⌘ S`), log timeline, metric charts, page transitions, reduced-motion support.

## Deploy (one time, about 15 minutes)

1. **Push to GitHub** (from this folder): `git push -u origin main`
2. **Vercel** → *Add New… → Project* → import `sahla-planner` from GitHub → **Deploy** (the first deploy shows
   a "No database connected" message on the pages: normal).
3. **Database:** in the Vercel project → *Storage* → *Marketplace* → **Upstash for Redis** (free plan) →
   create and **connect it to this project** (it adds `KV_REST_API_URL` and `KV_REST_API_TOKEN`).
4. **Secrets:** *Settings → Environment Variables* → add for Production:
   - `APP_PASSWORD`: your login password
   - `AUTH_SECRET`: 32+ random characters
   - `MCP_TOKEN`: another 32+ random characters (keep it, Claude needs it)
5. *Deployments* → **Redeploy**. Open the site, log in, create your first project.

Random strings: `node -e "console.log(require('crypto').randomBytes(24).toString('hex'))"`

## Telegram bot (optional, about 5 minutes)

1. In Telegram, open **@BotFather** → `/newbot` → pick a name and a username ending in `bot` → copy the token.
2. Vercel → *Settings → Environment Variables* → add `TELEGRAM_BOT_TOKEN` (the token) and `CRON_SECRET`
   (16+ random characters; the app's Telegram page generates one for you) → **Redeploy**.
3. Open the app → **Telegram** → **Connect Telegram** → press **Start** in the bot. Done.

Schedule (`vercel.json`, times in UTC): morning `0 6 * * *` (7–8 am Algeria), evening `0 19 * * *` (8–9 pm Algeria).
On the Hobby plan Vercel runs each job once a day somewhere inside that hour. Switch each one on/off in the app.
Only the Telegram chat linked with the one-time code gets answers; the webhook checks Telegram's secret header.

## Connect Claude Code (one time)

```
claude mcp add --transport http --scope user sahla-planner https://<your-app>.vercel.app/api/mcp --header "Authorization: Bearer <MCP_TOKEN>"
```
The app's **Claude** page shows the exact URL. Then, in any Claude Code session: *"check my planner"*.

Claude's tools (most accept `area`):
- read: `get_today`, `get_overview`, `get_agenda` (next days by due date), `get_week` (review numbers), `list_areas`,
  `list_habits`, `list_goals`, `list_projects`, `list_tasks`, `get_task`, `list_docs`, `get_doc`, `list_logs`, `list_metrics`
- write: `create_task` / `update_task` (area, repeat, repeat days), `save_project`, `save_doc`, `add_log`, `add_metric`,
  `save_habit`, `check_habit`, `save_goal`, `log_focus`, `save_weekly_review`, `send_telegram` (a note to your Telegram)

Claude cannot delete anything; deletions are done in the app. Ask it to *"plan my week"* or *"run my Sunday review"*.

## Run locally

```
cp .env.example .env.local     # set APP_PASSWORD, AUTH_SECRET, MCP_TOKEN
npm install
npm run dev                    # http://localhost:3000, data in .data/db.json
```

## Install on your phone

Open the site in Chrome (Android) → menu → **Install app**, or Safari (iPhone) → Share → **Add to Home Screen**.
It opens full screen on **Today**.

## Security notes

- Every page, server action and API route checks the session, the MCP token, Telegram's webhook secret or `CRON_SECRET`
  itself (the middleware is only a redirect).
- Login cookie: HMAC-signed, httpOnly, 30 days. Markdown is rendered with HTML escaped and safe links only.
- Pages send `noindex` and `X-Frame-Options: DENY`.
- Next.js is on 14.2.35 (latest 14.2 patch, December 2026). Keep it updated: `npm i next@14 && npm run build`.

## Structure

`lib/data.ts` (all logic) · `lib/telegram.ts` + `app/api/telegram` + `app/api/cron/[kind]` (bot, schedule) · `lib/quickadd.ts` · `lib/store.ts` (Redis/local file, atomic writes) · `lib/mcp.ts` + `app/api/mcp/route.ts` (Claude) ·
`lib/auth.ts`, `lib/session.ts`, `middleware.ts` (login) · `app/(app)/*` (pages, shared layout) · `components/*` (UI, animations).
