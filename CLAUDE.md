# acca — Agentic Features Build Kit

One Next.js app (UI + backend together) with PostgreSQL and Redis in Docker. UI is built
only from shadcn/ui, ReUI and Radix.

Feature-based, supervised build workflow. Each feature has one file with a capability
checklist; agents build what's missing, review what exists, and solve bugs. The developer
stays in control between every stage and makes every real decision.

## Session start (mandatory reading order)

1. `CLAUDE.md` — this file
2. `AGENTS.md` — the full agent contract (workflow, statuses, file formats, ownership, gates)
3. `context/progress-tracker.md` — current feature and bug state, and the `## Next` line
4. `context/project-overview.md` and `context/architecture.md` — what we're building and how
5. `context/memory.md` — knowledge from earlier work

Read on demand: `context/ui.md` for UI work, `context/backend.md` for server/database work,
`context/standards.md` for all code.

## Git branches

- `master` — development. All work is committed here.
- `main` — production. Updated from `master` only when the developer asks for a release.

## The pipeline

| Command | What it does |
| --- | --- |
| `/setup` | once per project: asks you questions and fills the context files, design direction and feature list |
| _"build FEAT-NN"_ | builds the unticked capabilities, ticks each one when its gates pass |
| `/review NN` | checks every capability of FEAT-NN (ticks `[x]` only what really works) and writes each bug into `context/bugs.md` |
| `/solve BUG-NN-x` · `NN` · `all` | fixes open bugs one by one, asks the developer on decisions, marks them `solved` |
| `/design-check NN` | audits a UI feature's changed screens for the generic AI look; also runs automatically, once, at the end of a UI build |

The skills live in `.claude/skills/`: `setup`, `build`, `review`, `solve` and `design-check`.

## Hard rules

- Fill `context/project-overview.md` before the first build (`/setup` walks you through it).
  The stack in `context/architecture.md` is fixed; agents never add to it without approval.
- UI: fill `context/ui.md` → §1 Design direction before the first UI build. Agents never
  invent the look, and never use a UI library outside shadcn/ui, ReUI and Radix.
- No stage auto-advances into the next. Each is started by the developer and ends with a report.
- After every change: update the capability checkbox, the feature `Status`, the bug
  `Status`, and `context/progress-tracker.md`. The next session resumes from files, not chat.
- Decisions that change behaviour, contract, schema, security or money are the developer's.
  Ask with options and a recommendation; never choose alone.
- Manual edits by the developer are a feature, not an error. If files contradict tracked
  state, surface the drift and ask. Never silently overwrite.
- Same problem after one corrective attempt: stop and diagnose before touching code again.
- Every stage ends with `python .claude/skills/build/scripts/kit_check.py` at zero errors — it catches
  status, tracker, bug and test-placement drift for free. (Windows: use `python`, not `python3`.)
- Verification scope: run checks on changed files and directly related tests only; one heavy
  check at a time (lint, typecheck, tests); full suite only when shared config changes or
  before a release.
