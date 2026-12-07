# Progress Tracker

Single source of truth for build state. Every stage that changes state updates this file
before finishing. Sessions resume from this file, not from chat history.

---

## Next

> The single next action. Every stage updates this line as its last step.

- Answer the design decisions BUG-01…BUG-04 (needs-decision), then `/review 01`…`/review 04`.

---

## Features

Statuses: `todo` · `in-progress` · `done` (derived from the capability checkboxes and open bugs).

| Feature | Title | Status | Capabilities ([x]/total) | Open bugs | Updated |
| ------- | ----- | ------ | ------------------------ | --------- | ------- |
| FEAT-01 | Auth | in-progress | 7/9 | 3 | 2026-12-07 |
| FEAT-02 | Courses & modules | in-progress | 5/7 | 2 | 2026-12-07 |
| FEAT-03 | Practice questions | in-progress | 6/8 | 2 | 2026-12-07 |
| FEAT-04 | Mock exams | in-progress | 7/9 | 3 | 2026-12-07 |
| FEAT-05 | Dashboard | todo | 0/6 | 0 | 2026-12-07 |
| FEAT-06 | FA question bank | done | 5/5 | 0 | 2026-12-07 |
| FEAT-07 | FR question bank | done | 4/4 | 0 | 2026-12-07 |


---

## Session notes

Append-only, newest first. One dated line per significant event (build, review, solve,
scope change), with the gates that ran.

- 2026-12-07: build FEAT-06 + FEAT-07 — question-bank schema, idempotent seed (`npm run seed`, also in `vercel-build`),
  880 questions / 70 cases / 20 mocks; `tsx` added (approved). Gates: lint ✓ typecheck ✓ build ✓ vitest 134 ✓
  playwright 31/31 ✓ (FA mock 1 and FR mock 1 answered to 100%). No UI changed — no design check.
- 2026-12-07: build FEAT-04 — all 9 capabilities built and tested; 7/9 ticked ("Start an attempt" and "Results
  page" wait on design decisions BUG-04-a/b/c). Migration `mock_exams`. Gates: lint ✓ typecheck ✓ build ✓
  vitest 121/121 ✓ playwright 28/28 ✓ design lint 0 ✓; design check: 3 safe fixes applied, 3 decisions.
- 2026-12-07: first release `master` → `main` (fdd7ce5); Vercel production Ready at acca-iota.vercel.app,
  3 migrations applied on Neon; Upstash Redis and `BETTER_AUTH_SECRET` set on Vercel.
- 2026-12-07: Vercel deploy prep — the first production build failed (`main` has no app yet).
  Added `vercel-build` (migrate deploy + build), unpooled URL for Prisma CLI, `BETTER_AUTH_URL`
  fallback to the Vercel domain (+3 env tests). Neon/Upstash must be connected in the dashboard.
- 2026-12-07: build FEAT-03 — all 8 capabilities built and tested; 6/8 ticked (Practice mode and Practice summary wait
  on BUG-03-a/b, both recommended keep). Gates: lint ✓ typecheck ✓ build ✓ vitest 86/86 ✓ playwright 21/21 ✓ design lint
  0 errors; design-check once → pass, 2 needs-decision. exceljs added (approved). kit_check run.
- 2026-12-07: build FEAT-02 — all 7 capabilities built and tested; 5/7 ticked (Course page and Module reading view
  wait on BUG-02-a/b). Gates: lint ✓ typecheck ✓ build ✓ vitest 57/57 ✓ playwright 15/15 ✓ design lint 0 errors;
  design-check once → 5 safe fixes applied, 2 needs-decision. Recipes (ui.md §7) approved. kit_check run.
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

- _ui.md §7 recipes: approved 2026-12-07 and written into ui.md._
- **BUG-01-a/b/c** (FEAT-01 design decisions): the developer will decide later (2026-12-07).
- _F7 course: answered 2026-12-07 — FEAT-07, 10 full FR mocks in the real exam format (Section C written parts self-marked)._