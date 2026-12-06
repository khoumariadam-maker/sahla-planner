# Sahla Planner

A life planner with **Sahla first**: every task, project, note, habit, goal and metric belongs to an **area**
(Sahla, Studies, Work, Sport & health, Personal: rename, recolour, reorder or add your own). Built-in **MCP endpoint**
so Claude Code can read and update it.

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

## Connect Claude Code (one time)

```
claude mcp add --transport http --scope user sahla-planner https://<your-app>.vercel.app/api/mcp --header "Authorization: Bearer <MCP_TOKEN>"
```
The app's **Claude** page shows the exact URL. Then, in any Claude Code session: *"check my planner"*.

Claude's tools: `get_today`, `get_overview`, `list_areas`, `list_habits`, `list_goals`, `list_projects`, `save_project`,
`list_tasks`, `get_task`, `create_task`, `update_task`, `list_docs`, `get_doc`, `save_doc`, `add_log`, `list_logs`,
`list_metrics`, `add_metric` (most accept `area`).
Claude cannot delete anything; deletions are done in the app.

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

- Every page, server action and API route checks the session or the MCP token itself (the middleware is only a redirect).
- Login cookie: HMAC-signed, httpOnly, 30 days. Markdown is rendered with HTML escaped and safe links only.
- Pages send `noindex` and `X-Frame-Options: DENY`.
- Next.js is on 14.2.35 (latest 14.2 patch, December 2026). Keep it updated: `npm i next@14 && npm run build`.

## Structure

`lib/data.ts` (all logic) · `lib/quickadd.ts` · `lib/store.ts` (Redis/local file, atomic writes) · `lib/mcp.ts` + `app/api/mcp/route.ts` (Claude) ·
`lib/auth.ts`, `lib/session.ts`, `middleware.ts` (login) · `app/(app)/*` (pages, shared layout) · `components/*` (UI, animations).
