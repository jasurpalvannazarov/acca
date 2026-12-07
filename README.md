# acca

One Next.js app — UI and backend together — with PostgreSQL and Redis running in Docker.
UI is built only from shadcn/ui, ReUI and Radix.

## Stack

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS v4 · shadcn/ui + ReUI + Radix ·
Prisma + PostgreSQL 17 · Redis 7 · Zod · Vitest + Playwright. Details: `context/architecture.md`.

## Local setup

```bash
docker compose up -d      # starts Postgres (5432) and Redis (6379) only
cp .env.example .env      # Windows PowerShell: Copy-Item .env.example .env
npm install
npm run dev
```

## Branches

- `master` — development
- `main` — production

## Workflow (Claude Code)

```
/setup                 # once: overview, auth, design direction, feature list
build FEAT-01          # builds the unticked capabilities
/review 01             # checks the feature, writes bugs into context/bugs.md
/solve BUG-01-a        # fixes one bug (also: /solve 01 · /solve all)
```

## Layout

| Path | Purpose |
| --- | --- |
| `CLAUDE.md` / `AGENTS.md` | session bootstrap + the full agent contract |
| `context/project-overview.md` | what we're building |
| `context/architecture.md` | stack, folders, commands, tests, boundaries |
| `context/standards.md` | code rules |
| `context/ui.md` | design direction, allowed UI libraries, tokens, UI rules, component registry |
| `context/backend.md` | server rules, envelope, auth, database + Redis contract, endpoint registry |
| `context/features/`, `context/bugs.md`, `context/progress-tracker.md`, `context/memory.md` | build state |
| `.claude/skills/` | `setup`, `build`, `review`, `solve`, `design-check` |
| `docker-compose.yml` | Postgres + Redis only |

Free checks (Python 3): `python .claude/skills/build/scripts/kit_check.py` and
`python .claude/skills/design-check/scripts/design_lint.py`.
