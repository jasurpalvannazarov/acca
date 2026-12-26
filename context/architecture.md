# Architecture

Developer-owned. HARD CONTRACT: stack, file placement and boundaries here are
non-negotiable for agents — the gates reject violations. Changes need developer approval.

One Next.js app holds the UI and the backend. There is no separate API project.

## Stack

| Layer | Technology | Role |
| --- | --- | --- |
| App | Next.js 16 (App Router, Server Components by default), React 19, TypeScript strict | UI + backend in one app |
| Backend | Server Actions (UI mutations) + Route Handlers `src/app/api/**/route.ts` (external / JSON API) | server logic |
| UI | shadcn/ui + ReUI + Radix UI, Tailwind CSS v4, lucide-react icons | the only UI libraries (see `ui.md`) |
| Database | PostgreSQL 17 (Docker image `postgres:17-alpine`) | persistence |
| ORM | Prisma (`prisma/schema.prisma`, `prisma/migrations/`) | queries + migrations |
| Cache | Redis 7 (Docker image `redis:7-alpine`) via `ioredis` | Better Auth secondary storage (session cache) + sign-in rate limiting |
| Validation | Zod | every input boundary |
| Auth | Better Auth — email + password, sessions in Postgres via its Prisma adapter, httpOnly cookie | identity |
| Markdown | `react-markdown` + `remark-gfm` (no raw HTML) | rendering module notes |
| i18n | `next-intl` (App Router, no locale in the URL; locale from the user's settings / cookie) | uz (default), ru, en interface |
| Spreadsheet import | `exceljs` (server only; reads .xlsx and .csv) | question import (FEAT-03) |
| Testing | Vitest (unit/integration) + Playwright (e2e) | tests |
| Package manager | npm | — |

Only these. Adding any other dependency needs developer approval (`standards.md`).

## Infrastructure

- `docker-compose.yml` runs **only** `postgres` and `redis`. The app runs on the host
  with `npm run dev`; it is not containerised.
- Environments: local development (Docker) and production on **Vercel** (project `acca`,
  production branch `main`). On Vercel, Postgres is **Neon** and Redis is **Upstash**, both
  connected from the Vercel Marketplace, which sets `DATABASE_URL`, `DATABASE_URL_UNPOOLED`
  and `REDIS_URL`. The `vercel-build` script runs `prisma migrate deploy`, then the seed (`--if-account`), then `next build`;
  `prisma.config.ts` uses `DATABASE_URL_UNPOOLED` when present (migrations need a direct
  connection), the app uses the pooled `DATABASE_URL`. On Vercel `BETTER_AUTH_URL` may be
  left unset: `env.ts` falls back to the production / branch domain.
- `.env` (never committed) holds `DATABASE_URL`, `REDIS_URL`, `BETTER_AUTH_SECRET` and
  `BETTER_AUTH_URL`; `.env.example` lists every
  variable with a local default. `src/lib/env.ts` validates them with Zod at startup.
- Optional `STUDENTS_SECTION=on` turns the students section (FEAT-14) back on; unset = off (developer, 2026-12-26).

## Commands

| Action | Command |
| --- | --- |
| Start Postgres + Redis | `docker compose up -d` |
| Dev server | `npm run dev` |
| Lint | `npm run lint` |
| Typecheck | `npm run typecheck` (`tsc --noEmit`) |
| Build (native gate) | `npm run build` |
| Tests | `npm test` (`vitest run`) |
| E2E | `npm run test:e2e` (`playwright test`) |
| New migration | `npx prisma migrate dev --name <change>` |
| Seed FA + FR banks | `npm run seed` (needs the account; idempotent; `-- --if-account` skips quietly when none) |
| Design lint (UI gate 8) | `python .claude/skills/design-check/scripts/design_lint.py` (changed files; `--all` for every UI file) |
| Kit check | `python .claude/skills/build/scripts/kit_check.py` |

Build, `/review` and `/solve` run exactly these — keep them accurate.

## Folder structure

```
src/
├── app/                      ← routes only: page.tsx, layout.tsx, loading.tsx, error.tsx,
│   │                            api/**/route.ts — thin, no business logic
│   └── globals.css           ← Tailwind + the theme tokens (ui.md)
├── features/<feature>/       ← everything one feature owns
│   ├── components/           ← its UI (PascalCase.tsx)
│   ├── actions.ts            ← Server Actions: validate → authorize → call service
│   ├── service.ts            ← business logic + Prisma/Redis access (server-only)
│   └── schema.ts             ← Zod schemas + types shared by client and server
├── components/
│   ├── ui/                   ← shadcn / ReUI generated files (never hand-edited)
│   └── layout/               ← app shell: AppHeader, AppSidebar, AppFooter
├── lib/                      ← shared infrastructure
│   ├── db.ts                 ← the single Prisma client
│   ├── redis.ts              ← the single Redis client
│   ├── env.ts                ← validated environment variables
│   ├── auth.ts               ← Better Auth server instance (+ auth-client.ts for the client)
│   ├── result.ts             ← the response envelope helpers (backend.md)
│   └── utils.ts              ← cn() and small shared helpers
├── i18n/
│   └── request.ts            ← next-intl request config: picks the locale, loads messages
└── hooks/                    ← shared client hooks (useX.ts)
messages/                     ← uz.json, ru.json, en.json — every interface string, same keys in all three
prisma/                       ← schema.prisma, migrations/, seed.ts
test/                         ← mirrors src/ (see Test structure)
docker-compose.yml
```

Every file an agent creates must fit this tree. New top-level folders need developer approval.

## Test structure (HARD)

```
test/
├── setup.ts                  ← test env defaults + global mocks (no developer .env needed)
├── helpers.ts                ← fixtures, factories, mocks — no assertions
├── features/<feature>/…      ← mirrors src/features
├── lib/…                     ← mirrors src/lib
└── e2e/<area>.e2e-spec.ts    ← Playwright only
```

`src/features/todo/service.ts` → `test/features/todo/service.spec.ts`

1. Every test lives under `test/` — never beside source, never inside `src/`.
2. One spec per source file at its mirrored path, suffix `.spec.ts(x)`. Moving a source file moves its spec.
3. No catch-all specs; specs import only source code and `test/helpers.ts`.
4. E2E tests live only in `test/e2e/`. Vitest config points at `test/` and excludes `test/e2e/`.

## Boundary rules (HARD)

1. Pages and components never touch Prisma or Redis — only `service.ts` files do.
2. `service.ts`, `src/lib/db.ts` and `src/lib/redis.ts` import `server-only`.
3. Business logic lives in `service.ts`, not in pages, actions or route handlers.
4. No raw Prisma records to the client — map to the types in `schema.ts`.
5. A feature never imports another feature's internals; shared code moves to `src/lib/`.
6. Never mutate data — return new objects.

## Cross-cutting invariants

- All timestamps stored as `timestamptz` (UTC).
- Money (if any) as integer minor units + currency code.
- Every user-facing string comes from `messages/*.json` through next-intl; no hard-coded UI text.
  Dates and numbers are formatted with the active locale.

## Decisions log

Locked decisions agents must not re-litigate. One line each: decision, why.

- 2026-12-07: single Next.js app (UI + backend together) — simpler to build and deploy than split apps.
- 2026-12-07: Docker only for Postgres and Redis — the app runs on the host.
- 2026-12-07: UI limited to shadcn/ui, ReUI and Radix — one consistent component system.
- 2026-12-07: Prisma as the ORM; npm as the package manager.
- 2026-12-07: Better Auth with email + password; single user — sign-up closes once an account exists.
- 2026-12-07: `react-markdown` + `remark-gfm` for module notes (approved after /setup).
- 2026-12-07: Redis is used for Better Auth secondary storage and sign-in rate limiting; Postgres stays the source of truth.
- 2026-12-07: screen recipes (`ui.md` §7) are proposed by FEAT-01/02 for approval as the first screens are built.
- 2026-12-07: interface in uz (default), ru and en with `next-intl`; new top-level folder `messages/` and `src/i18n/` approved.
- 2026-12-07: four question types (single, multiple response, number entry, true/false), marked all or nothing like the ACCA CBE.
- 2026-12-07: question import from .xlsx and .csv with `exceljs` (approved); typing questions in the app stays.
- 2026-12-07: FA mocks follow the real exam (A: 35 × 2 marks, B: 2 × 15-mark cases); question data lives as JSON in `prisma/data/fa/` and is loaded by the seed; all questions are original (no ACCA copyright material).
- 2026-12-07: FR mocks follow the real FR exam (A 15 × 2, B 3 × 10, C 2 × 20, 180 min); Section C written parts are self-marked against a marking guide (no AI marking).
- 2026-12-07: look = "Quiet study" content area + dark-navy sidebar, blue accent, Inter, profile in the sidebar footer (navy replaced green the same day).
- 2026-12-07: hosting on Vercel with Neon (Postgres) and Upstash (Redis) from the Vercel Marketplace — chosen by the developer.
- 2026-12-07: `tsx` (dev dependency) runs `prisma/seed.ts` with `--conditions=react-server`; the seed runs on every Vercel deploy (idempotent) — chosen by the developer.
- 2026-12-09: `react-day-picker` + `date-fns` come with the shadcn `calendar` that FEAT-05's contract names (date picker).
- 2026-12-09: app name "ACCA balans" (developer's choice; the agent noted that "ACCA" is the association's trademark); one `BrandMark` component.
- 2026-12-09: course content plan (developer): lessons in uz/ru/en; seeded questions translated to uz and ru; intermediate tests per module group; learning path recommended, nothing locked; explanations of mistakes (FEAT-08…11).
- 2026-12-15: admin + students (FEAT-14, developer): the first account is the admin and owns the content; the admin creates student accounts (no self sign-up) and resets their passwords; students read the shared seeded bank (`courses.shared`) and own only their attempts and progress. Replaces "single user" above.
