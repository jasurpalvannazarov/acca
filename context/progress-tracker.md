# Progress Tracker

Single source of truth for build state. Every stage that changes state updates this file
before finishing. Sessions resume from this file, not from chat history.

---

## Next

> The single next action. Every stage updates this line as its last step.

- Answer BUG-01-a/b/c (needs-decision) and the §7 recipe proposal below, then `/review 01`.

---

## Features

Statuses: `todo` · `in-progress` · `done` (derived from the capability checkboxes and open bugs).

| Feature | Title | Status | Capabilities ([x]/total) | Open bugs | Updated |
| ------- | ----- | ------ | ------------------------ | --------- | ------- |
| FEAT-01 | Auth | in-progress | 7/9 | 3 | 2026-12-07 |
| FEAT-02 | Courses & modules | todo | 0/7 | 0 | 2026-12-07 |
| FEAT-03 | Practice questions | todo | 0/8 | 0 | 2026-12-07 |
| FEAT-04 | Mock exams | todo | 0/9 | 0 | 2026-12-07 |
| FEAT-05 | Dashboard | todo | 0/6 | 0 | 2026-12-07 |
| FEAT-06 | FA question bank | todo | 0/5 | 0 | 2026-12-07 |
| FEAT-07 | FR question bank | todo | 0/4 | 0 | 2026-12-07 |


---

## Session notes

Append-only, newest first. One dated line per significant event (build, review, solve,
scope change), with the gates that ran.

- 2026-12-07: FEAT-07 data written — `prisma/data/fr/mock-01.json` … `mock-10.json` (10 original FR mocks:
  150 Section A questions, 30 Section B cases, 20 Section C cases with 20 self-marked written parts;
  100 marks each). Checked with an ad-hoc script (counts, marks, guides add up, answers shown in
  explanations, unique ids): 0 errors. Capabilities stay unticked until the build adds schema, seed and tests.
- 2026-12-07: scope — FEAT-07 FR (F7) question bank: 10 mocks, A 15 × 2 · B 3 × 10 · C 2 × 20, 180 min;
  new WRITTEN question type (model answer + marking guide, self-marked), section C (FEAT-04 +1 capability).
- 2026-12-07: build FEAT-01 — all 9 capabilities built and tested; 7/9 ticked (Sign-in and App shell wait on
  BUG-01-a/b/c decisions); gates: lint ✓ typecheck ✓ build ✓ vitest 37/37 ✓ playwright 8/8 ✓
  design lint 0 errors (5 warnings, all in shadcn-generated files); design-check once → 3 needs-decision
  (BUG-01-a/b/c). Session moved to the `acca` cloud environment (allows ui.shadcn.com). kit_check run.
- 2026-12-07: FEAT-06 data written — `prisma/data/fa/mock-01.json` … `mock-10.json` (10 original FA mocks:
  350 Section A questions + 20 Section B cases, 100 marks each). Checked with an ad-hoc script (counts,
  marks, option rules, answer indexes, unique ids and prompts, every number answer shown in its
  explanation): 0 errors. Capabilities stay unticked until the build adds the Zod test and the seed.
- 2026-12-07: scope — FA exam format (Section A 35 × 2, Section B 2 × 15 cases, 120 min); marks,
  case questions and exam sections added to the schema; FEAT-06 FA question bank (10 original mocks
  as JSON in `prisma/data/fa/`). kit_check run.
- 2026-12-07: colour changed from green to navy (sidebar #14213d, accent #2563c9) — ui.md §1, design canvas. kit_check run.
- 2026-12-07: decisions in chat — interface uz (default) / ru / en with next-intl (FEAT-01 +1
  capability); four question types with all-or-nothing marking; .xlsx/.csv question import with
  exceljs (FEAT-03 +1 capability); look = Quiet study + dark-green sidebar, green accent, Inter,
  profile in the sidebar footer. Updated overview, architecture, ui.md §1, backend.md schema,
  FEAT-01/03/04. kit_check run.
- 2026-12-07: open questions answered with the recommendations — react-markdown + remark-gfm;
  Redis for Better Auth secondary storage + sign-in rate limiting (FEAT-01 +1 capability);
  screen recipes proposed during FEAT-01/02; hosting chosen before the first release.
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

- **ui.md §7 recipes (proposed by the FEAT-01 build, as the shell and auth screens now exist):**
  Shell — app: navy sidebar (Dashboard, Courses, Mock exams; profile at the foot) + header (page title,
  UZ/RU/EN, theme, sign-out), content max 72rem; auth: navy panel + form column, stacks below md.
  Forms — one column, label above, help text under the field, errors inline under the field on submit,
  server errors in one destructive Alert above the primary button; one primary button, full width on auth.
  Feedback — inline errors for forms, Sonner toast only for background failures (language, sign-out),
  skeletons for loading segments. Options: A) approve as written · B) change. Recommendation: A.
- _F7 course: answered 2026-12-07 — FEAT-07, 10 full FR mocks in the real exam format (Section C written parts self-marked)._