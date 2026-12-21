# Gym App

A membership and class-booking web app for a single gym. Members pick a plan, pay, book classes (with a
waitlist), check in with a QR code, log workouts and watch their progress. Admins manage members, classes,
sessions, subscriptions and messages, and see revenue and attendance at a glance.

## What it does

**Members:** sign up and verify email, choose or change a plan, pay (mock or Paystack test mode), renew or
cancel, browse the schedule, book or join a waitlist (automatic promotion when a spot opens), check in,
log workouts, see personal records and progress charts, get notifications and emails, filter classes and
exercises with an interactive body map.

**Admins:** overview with charts, members (suspend, roles), classes and sessions (create, repeat weekly,
edit, cancel with notifications), subscriptions (extend, cancel), payments, contact messages, front-desk QR
code, and an audit log of every admin change.

## Tech stack

| Layer | Tools |
|---|---|
| Backend | Node.js, TypeScript, Hono, Drizzle ORM, PostgreSQL (Neon), Better Auth, Zod, Nodemailer |
| Frontend | React, Vite, TypeScript, Tailwind CSS v4, TanStack Router and Query, Zustand, Recharts, Motion |
| Payments | Mock provider (development) and Paystack (test mode) behind one interface |
| Tests | Vitest against a separate Neon test branch |
| Hosting | Cloudflare Pages (frontend), Render (API), Neon (database), GitHub Actions (scheduled jobs, CI) |

## Repository layout

```
gymweb/
├── backend/              Hono API
│   ├── src/db/           schema, migrations, seed scripts
│   ├── src/modules/      one folder per feature (routes, service, schemas)
│   ├── src/jobs/         expiry and reminder jobs
│   ├── src/lib/          auth, email, payments, helpers
│   └── src/tests/        automated tests
├── frontend/             React app (src/routes, features, hooks, components)
├── .github/workflows/    ci.yml (types, lint, audit) and jobs.yml (hourly jobs)
└── README.md
```

The frontend imports the backend's `AppType` (type only) so every API call is fully typed.

## Run it locally

You need Node 20.19 or newer, pnpm, git and a free [Neon](https://neon.tech) project with three branches:
`dev` (local work), `test` (automated tests) and `main` (the deployed site).

```bash
pnpm install

# 1. Configure the backend
cp backend/.env.example backend/.env      # then fill it in (see the table below)

# 2. Create the tables and demo data on your dev branch
pnpm db:migrate
pnpm db:seed
pnpm db:seed:users

# 3. Start both apps (two terminals)
pnpm dev             # API on http://localhost:3000
pnpm dev:frontend    # site on http://localhost:5173
```

Development accounts created by `db:seed:users` (never use these in production):

| Email | Password | Role |
|---|---|---|
| admin@gym.test | Admin12345! | admin |
| trainer@gym.test | Trainer12345! | trainer |
| member@gym.test | Member12345! | member |

Verification and reset emails go to a free Ethereal test inbox. The backend console prints an
"Email preview" link for each one.

## Environment variables

**Backend (`backend/.env`)**

| Variable | Required | Notes |
|---|---|---|
| `DATABASE_URL` | yes | Neon **pooled** connection string (host contains `-pooler`) |
| `DATABASE_URL_DIRECT` | yes | Neon **direct** string, used for migrations |
| `BETTER_AUTH_SECRET` | yes | 32+ random characters. Generate: `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"` |
| `BETTER_AUTH_URL` | yes | Public URL of the API (`http://localhost:3000` locally) |
| `FRONTEND_URL` | yes | Public URL of the site. Used for CORS, redirects and email links |
| `PAYMENT_PROVIDER` | no | `mock` (default) or `paystack` |
| `PAYSTACK_SECRET_KEY` | with paystack | A **test** key (`sk_test_...`) unless you are live |
| `ALLOW_MOCK_PAYMENTS` | production only | Must be `true` to run the mock provider in production (demo sites) |
| `SMTP_HOST` `SMTP_PORT` `SMTP_USER` `SMTP_PASS` | no | Without them emails go to a test inbox and nobody receives them |
| `EMAIL_FROM` | no | Sender shown on emails |
| `JOBS_SECRET` | for jobs | 16+ characters. Protects `POST /internal/jobs/run` |
| `CLIENT_IP_HEADER` | no | Header with the visitor's IP for rate limiting. See "Security notes" |
| `SEED_ADMIN_EMAIL` `SEED_ADMIN_PASSWORD` | production seeding | The first admin created by `db:seed:users` |

**Frontend (`frontend/.env`)**: `VITE_API_URL`, the API address with no trailing slash.

In production the API refuses to start if `FRONTEND_URL` or `BETTER_AUTH_URL` is not `https://`, or if the
mock payment provider is used without `ALLOW_MOCK_PAYMENTS=true`.

## Scripts (from the repo root)

| Command | What it does |
|---|---|
| `pnpm dev` / `pnpm dev:frontend` | Start the API / the site |
| `pnpm typecheck` | TypeScript check for both packages |
| `pnpm lint` / `pnpm format` | ESLint / Prettier |
| `pnpm test` | Automated tests (needs `backend/.env.test`, see below) |
| `pnpm db:generate` | Create a migration after changing the schema |
| `pnpm db:migrate` | Apply migrations |
| `pnpm db:seed` / `pnpm db:seed:reset` | Demo plans, trainers, classes, sessions, exercises |
| `pnpm db:seed:users` | Admin, trainer and member accounts |
| `pnpm db:studio` | Browse the database |

## Payments

- **Mock:** a fake checkout page with Pay and Fail buttons. No account needed.
- **Paystack (test mode):** set `PAYMENT_PROVIDER=paystack` and a test secret key. Pay with card
  `4084 0840 8408 4081`, CVV `408`, any future expiry. A declined card: `4084 0800 0000 5408`, CVV `001`.
- A payment is only trusted after the provider confirms it. The return page and the webhook both ask the
  provider for the real status, and a wrong amount or currency marks the payment failed.
- Money is stored as integer kobo. Subscriptions are one paid period at a time (renew to continue).
- Webhook address for Paystack's dashboard: `https://YOUR-API/webhooks/paystack`.

## Scheduled jobs

`POST /internal/jobs/run` (header `x-jobs-secret`) expires memberships and sends renewal and class reminders.
The GitHub workflow `jobs.yml` calls it every hour. Add the repository secrets `API_URL` and `JOBS_SECRET`.

## Tests

Tests create and remove their own data in the Neon **test** branch.

```bash
cp backend/.env.test.example backend/.env.test    # fill in the TEST branch connection strings
# apply the schema to the test branch (see "Database"), then:
pnpm test
```

They cover booking capacity (50 simultaneous requests for 10 spots), waitlist promotion, cancel rules,
payment activation and idempotency, wrong-amount payments, plan switching and renewal, the webhook
signature, login and role guards, and "one member cannot touch another's data".

## Database

- Change `backend/src/db/schema/*`, then `pnpm db:generate` and `pnpm db:migrate`.
- To run a command against another Neon branch, set the variables for that terminal only:
  `$env:DATABASE_URL_DIRECT = "..."; pnpm db:migrate` (PowerShell) and close the window afterwards.
- Apply migrations to the branch **before** deploying code that needs them.
- Back up with `pg_dump "<direct connection string>" -Fc -f backup.dump` (needs the PostgreSQL client tools).

## Deploying

1. **Neon:** use the `main` branch strings. Run `db:migrate`, `db:seed` and `db:seed:users` against it
   (set `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` first).
2. **Render** (Web Service, Free): root directory empty, build command
   `corepack enable && pnpm install --frozen-lockfile`, start command `pnpm --filter @gym/backend start`.
   Set `NODE_ENV=production` and every variable the table above marks as required for production.
3. **Cloudflare Pages:** build command `pnpm --filter @gym/frontend build`, output directory
   `frontend/dist`, variables `VITE_API_URL` and `NODE_VERSION=22`.
4. Put the Pages address into Render's `FRONTEND_URL` and the Render address into `BETTER_AUTH_URL`.
5. **GitHub:** add the secrets `API_URL` and `JOBS_SECRET`, then run the "Scheduled jobs" workflow once by hand.
6. **Email:** add `SMTP_*` (for example a Gmail app password) so members receive real emails.

The free Render service sleeps after 15 minutes without traffic, so the first request can take about a minute.

## Security notes

- Passwords, sessions and email verification come from Better Auth. Sign-in needs a verified email.
- API calls use a bearer token kept in the browser's `localStorage`. The app never renders raw HTML, and the
  site ships a Content-Security-Policy in report-only mode (`frontend/public/_headers`). Check the browser
  console for violations, then change the header name to `Content-Security-Policy` to enforce it.
- Rate limits: sign-in, sign-up, reset, password change and contact are limited per IP, and sign-in and
  reset are also limited per account email so a forged IP header does not help an attacker.
  Limits are held in memory (one server). To check what IP the server sees, sign in as an admin and open
  `GET /v1/admin/ping` with a bearer token. If `detectedIp` is not your real address, or changes when you
  send your own `X-Forwarded-For` header, set `CLIENT_IP_HEADER=cf-connecting-ip` on Render.
- Request bodies over 100 KB are refused, and the API sends standard security headers.
- Admin actions are written to an audit log in the same transaction as the change.
- Secrets live only in environment variables. `.env` files are git-ignored; keep it that way.
- Before going live: switch to live Paystack keys, rotate every secret that was ever shared, and run
  `pnpm audit --prod`.

## Known limitations

- Trainers and plans can be managed through the API but there is no admin screen yet.
- Suspending a member keeps their future bookings (it does not free the spots).
- Plans are not refunded or prorated when switched.
- The rate limiter and the scheduled jobs assume a single server.
- No error monitoring (for example Sentry) and no automated browser tests yet.
- Push notifications, a mobile app and a trainer workout-plan builder are not built. The shared API and
  bearer-token sign-in were chosen so an Expo app can reuse them later.

## Troubleshooting

| Problem | Likely cause |
|---|---|
| API exits at start with "Invalid environment variables" | Read the lines under it. They name the variable and the problem |
| Login works locally but not when deployed | `FRONTEND_URL` on Render must exactly match the Pages address (https, no trailing slash) |
| Everything is slow after a quiet period | Render and Neon wake up on the first request |
| Verification emails never arrive in production | `SMTP_*` is not set, so emails go to a test inbox and appear only in the Render logs |
| Tests refuse to run | `backend/.env.test` is missing or points at your dev database |
