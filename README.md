# Gym App

Single-gym membership and class-booking web app.

- `backend/`: Hono + Drizzle + PostgreSQL (Neon)
- `frontend/`: React + Vite + Tailwind (added on Day 3)

## Setup (Day 1)

1. Install Node 20+ and pnpm.
2. Create a Neon project with branches `main`, `dev` and `test`.
3. Copy `backend/.env.example` to `backend/.env` and fill it in with the **dev** branch strings.
4. From the repo root:

```bash
pnpm install
pnpm db:generate   # creates SQL migration files from the schema
pnpm db:migrate    # applies them to Neon (uses the direct connection)
pnpm db:seed       # demo plans, trainers, classes, sessions, exercises
pnpm dev           # starts the API on http://localhost:3000
```

Check: `curl http://localhost:3000/health`

## Scripts

| Command | What it does |
|---|---|
| `pnpm dev` | Start the API with auto-reload |
| `pnpm typecheck` | TypeScript check on all packages |
| `pnpm lint` | ESLint |
| `pnpm format` | Prettier |
| `pnpm db:generate` | Generate a migration from schema changes |
| `pnpm db:migrate` | Apply migrations |
| `pnpm db:seed` | Seed demo data (skips if already seeded) |
| `pnpm db:seed:reset` | Wipe demo data and seed again |
| `pnpm db:studio` | Open Drizzle Studio |

## Connection strings

- `DATABASE_URL`: Neon **pooled** string (host contains `-pooler`). Used by the running API and the seed.
- `DATABASE_URL_DIRECT`: Neon **direct** string. Used only for migrations.
