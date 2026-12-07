# Progress Tracker

Single source of truth for build state. Every stage that changes state updates this file
before finishing. Sessions resume from this file, not from chat history.

---

## Next

> The single next action. Every stage updates this line as its last step.

- Run `/solve 04` (BUG-04-d, BUG-04-e important; BUG-04-f) and `/solve 01` (BUG-01-d); answer the needs-decision bugs
  BUG-01…04 (incl. BUG-03-c pagination).

---

## Features

Statuses: `todo` · `in-progress` · `done` (derived from the capability checkboxes and open bugs).

| Feature | Title | Status | Capabilities ([x]/total) | Open bugs | Updated |
| ------- | ----- | ------ | ------------------------ | --------- | ------- |
| FEAT-01 | Auth | in-progress | 6/9 | 4 | 2026-12-07 |
| FEAT-02 | Courses & modules | in-progress | 5/7 | 2 | 2026-12-07 |
| FEAT-03 | Practice questions | in-progress | 5/8 | 3 | 2026-12-07 |
| FEAT-04 | Mock exams | in-progress | 6/9 | 6 | 2026-12-07 |
| FEAT-05 | Dashboard | todo | 0/6 | 0 | 2026-12-07 |
| FEAT-06 | FA question bank | done | 5/5 | 0 | 2026-12-07 |
| FEAT-07 | FR question bank | done | 4/4 | 0 | 2026-12-07 |


---

## Session notes

Append-only, newest first. One dated line per significant event (build, review, solve,
scope change), with the gates that ran.

- 2026-12-07: /review 01–07 — gates green (lint, typecheck, build, vitest 134, playwright 31). Available: 01 6/9 · 02 5/7 ·
  03 5/8 · 04 6/9 · 05 0/6 · 06 5/5 · 07 4/4. New bugs: BUG-04-d, BUG-04-e (important), BUG-04-f, BUG-01-d (minor),
  BUG-03-c (minor, needs-decision).
- Run `/solve 04` (BUG-04-d, BUG-04-e important) and `/solve 01` (BUG-01-d); answer the needs-decision bugs BUG-01…04 (incl. BUG-03-c pagination).

---

## Open questions

Questions waiting for the developer, with the options and the recommendation.

- _ui.md §7 recipes: approved 2026-12-07 and written into ui.md._
- **BUG-01-a/b/c** (FEAT-01 design decisions): the developer will decide later (2026-12-07).
- _F7 course: answered 2026-12-07 — FEAT-07, 10 full FR mocks in the real exam format (Section C written parts self-marked)._