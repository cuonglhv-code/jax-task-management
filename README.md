# Task Manager

Internal task management webapp for the center team (manager, sales consultants, teachers, customer care, admin support). Google Calendar sync for deadlines, email + in-app reminders, role-based dashboards.

## Stack

Next.js 16 (App Router) · Drizzle ORM + Postgres (Neon/Vercel Postgres) · Auth.js (Google OAuth) · Resend · Vercel Cron

## One-time setup

### 1. Database

Create a Postgres database (Vercel Postgres or Neon) and put its connection string in `.env.local` as `DATABASE_URL`.

```bash
npm run db:push      # push the schema (drizzle-kit push, no migration files needed for a fresh DB)
```

### 2. Google OAuth credentials

1. In [Google Cloud Console](https://console.cloud.google.com/), create an OAuth 2.0 Client ID (Web application).
2. Authorized redirect URI: `http://localhost:3000/api/auth/callback/google` (add your production URL too once deployed).
3. Enable the **Google Calendar API** for the project.
4. Put the client ID/secret in `.env.local` as `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET`.
5. While your OAuth consent screen is in "Testing" mode, only test users you add in the Cloud Console can sign in — separate from this app's own allowlist.

### 3. Secrets

`AUTH_SECRET` and `TOKEN_ENCRYPTION_KEY` are already generated in `.env.local`. If you need new ones:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

### 4. Bootstrap the first manager account

The app only lets allowlisted emails sign in. Seed the first manager (who can then add everyone else from `/admin`):

```bash
# in .env.local:
SEED_MANAGER_EMAIL=you@example.com
SEED_MANAGER_NAME=Your Name

npm run db:seed
```

### 5. Resend (email reminders)

Get an API key from [resend.com](https://resend.com), set `RESEND_API_KEY` and `EMAIL_FROM` in `.env.local`. Verify a sending domain before going to production — `onboarding@resend.dev` only works for testing.

### 6. Run locally

```bash
npm run dev
```

Sign in with the Google account you seeded as manager, then use `/admin` to add the rest of the team.

## Deploying

1. Push to Vercel, link the project, and set the same environment variables (`DATABASE_URL`, `AUTH_SECRET`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, `AUTH_URL` = production URL, `TOKEN_ENCRYPTION_KEY`, `RESEND_API_KEY`, `EMAIL_FROM`, `CRON_SECRET`).
2. Add the production redirect URI to the Google OAuth client: `https://your-domain/api/auth/callback/google`.
3. `vercel.json` already defines the daily reminder cron (`/api/cron/reminders`, 08:00 UTC) — Vercel wires this up automatically on deploy. Cron jobs only run on production deployments.
4. Set `CRON_SECRET` to a random value; Vercel sends it as `Authorization: Bearer <CRON_SECRET>` automatically for its own cron invocations.

## Notable scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Local dev server |
| `npm run build` | Production build |
| `npm run db:push` | Push schema changes to the database |
| `npm run db:studio` | Browse the database with Drizzle Studio |
| `npm run db:seed` | Seed the first manager into the allowlist |

## Architecture notes

- **Roles**: `manager`, `sales`, `teacher`, `customer_care`, `admin_support`. Permission rules live in `src/lib/auth/permissions.ts` and are re-checked in every Server Action and page — `src/proxy.ts` only handles the redirect-to-login UX, it is not the security boundary.
- **Calendar sync** (`src/lib/calendar/`) is one-way (app → Google Calendar) and best-effort: if a user hasn't granted Calendar access, or their token is invalid, task operations still succeed and sync silently no-ops.
- **Reminders** (`src/lib/email/`) run once daily via Vercel Cron, deduplicated through the `reminder_log` table's unique index so re-running the job never double-sends.
