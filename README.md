# Sahla Planner

Private planner for Sahla: **projects, tasks (board + list), plans & notes (markdown), daily log, metrics**,
and a built-in **MCP endpoint** so Claude Code can read and update everything.

Next.js 14 (App Router) · Tailwind · Upstash Redis (REST, no SDK) · deployed on Vercel.

## What's inside

- **Dashboard:** greeting, day streak, week progress ring, animated stats, Focus + Next up, 14-day activity
  chart, status donut, project rings, log timeline, metric sparklines, **focus timer** (Pomodoro, logs sessions).
- **Smart quick-add:** `Film bot flow #store !high @claude fri`. `#project`, `!high/!med/!low`,
  `@me/@claude/@codex/@ag/@dev`, `today/tomorrow/mon…sun/+3d/2026-12-10/10/12`, with a live preview.
- **Command palette:** `Ctrl/⌘ K` or `/`: jump to pages, projects, tasks, notes, or add a task.
  Shortcuts: `N` new task, `G` then `D/T/P/N/L/M` to switch pages.
- **Tasks:** one-click done (round checkbox), grouped by Overdue / Today / Next 7 days / Later / No date, filters.
- **Projects:** progress rings, kanban board with **drag & drop** (status menu on phones).
- **Plans & notes:** markdown with live split preview, `Ctrl/⌘ S` to save, RTL-aware for Darija.
- **Log** timeline and **Metrics** with trend charts. Mobile: bottom tab bar. Respects "reduce motion".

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

Claude's tools: `get_overview`, `list_projects`, `save_project`, `list_tasks`, `get_task`, `create_task`,
`update_task`, `list_docs`, `get_doc`, `save_doc`, `add_log`, `list_logs`, `list_metrics`, `add_metric`.
Claude cannot delete anything; deletions are done in the app.

## Run locally

```
cp .env.example .env.local     # set APP_PASSWORD, AUTH_SECRET, MCP_TOKEN
npm install
npm run dev                    # http://localhost:3000, data in .data/db.json
```

## Security notes

- Every page, server action and API route checks the session or the MCP token itself (the middleware is only a redirect).
- Login cookie: HMAC-signed, httpOnly, 30 days. Markdown is rendered with HTML escaped and safe links only.
- Pages send `noindex` and `X-Frame-Options: DENY`.
- **To do when online:** update Next.js to the latest 14.2.x patch (`npm i next@14 && npm run build`) and commit
  the new `package-lock.json`. The first version was built offline from a cached 14.2.15.

## Structure

`lib/data.ts` (all logic) · `lib/store.ts` (Redis/local file) · `lib/mcp.ts` + `app/api/mcp/route.ts` (Claude) ·
`lib/auth.ts`, `lib/session.ts`, `middleware.ts` (login) · `app/*` (pages) · `components/*` (UI).
