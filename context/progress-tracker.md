# Progress Tracker

Single source of truth for build state. Every stage that changes state updates this file
before finishing. Sessions resume from this file, not from chat history.

---

## Next

> The single next action. Every stage updates this line as its last step.

- Answer the open questions below (Markdown library first), then `build FEAT-01`.

---

## Features

Statuses: `todo` · `in-progress` · `done` (derived from the capability checkboxes and open bugs).

| Feature | Title | Status | Capabilities ([x]/total) | Open bugs | Updated |
| ------- | ----- | ------ | ------------------------ | --------- | ------- |
| FEAT-01 | Auth | todo | 0/7 | 0 | 2026-12-07 |
| FEAT-02 | Courses & modules | todo | 0/7 | 0 | 2026-12-07 |
| FEAT-03 | Practice questions | todo | 0/7 | 0 | 2026-12-07 |
| FEAT-04 | Mock exams | todo | 0/8 | 0 | 2026-12-07 |
| FEAT-05 | Dashboard | todo | 0/6 | 0 | 2026-12-07 |


---

## Session notes

Append-only, newest first. One dated line per significant event (build, review, solve,
scope change), with the gates that ran.

- 2026-12-07: /setup — personal ACCA exam-prep app; overview, auth (Better Auth email + password,
  single user), design direction "Quiet study", DB conventions (cuid, hard delete) and schema;
  FEAT-01…05 written. kit_check run.
- 2026-12-07: project shaped as one Next.js app (UI + backend) with Postgres + Redis in Docker;
  UI limited to shadcn/ui, ReUI, Radix; context merged into ui.md, backend.md, standards.md, memory.md.
- 2026-12-05: kit migrated to the build → /review → /solve workflow (`features/`, `bugs.md`).
  Capability counts are as written in the specs, not yet verified by `/review`.

---

## Open questions

Questions waiting for the developer, with the options and the recommendation.

1. **Markdown library (blocks FEAT-02 notes view).** Rendering notes needs a library outside
   the stack. A: `react-markdown` + `remark-gfm` (safe by default, no raw HTML) · B: plain
   text notes, no Markdown. **Recommend A.**
2. **What is Redis used for?** No feature needs it yet. A: Better Auth secondary storage +
   sign-in rate limiting (FEAT-01) · B: keep the service but unused until a feature needs it ·
   C: remove Redis from the stack. **Recommend A.**
3. **Screen recipes (`ui.md` §7) are TBD** — list, detail, form and feedback patterns. A: let
   FEAT-01/02 propose them for approval as the first screens are built · B: settle them now.
   **Recommend A.**
4. **Production hosting** (`architecture.md` → Infrastructure) — not needed until the first
   release to `main`.
