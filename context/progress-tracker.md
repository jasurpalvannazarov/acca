# Progress Tracker

Single source of truth for build state. Every stage that changes state updates this file
before finishing. Sessions resume from this file, not from chat history.

---

## Next

> The single next action. Every stage updates this line as its last step.

- Run `/solve 15` — BUG-15-a (correct answer almost always option A in the new FA mocks; decision: reorder the data, recommended). Exam on 2026-12-29.

---

## Features

Statuses: `todo` · `in-progress` · `done` (derived from the capability checkboxes and open bugs).

| Feature | Title | Status | Capabilities ([x]/total) | Open bugs | Updated |
| ------- | ----- | ------ | ------------------------ | --------- | ------- |
| FEAT-01 | Auth | done | 9/9 | 0 | 2026-12-09 |
| FEAT-02 | Courses & modules | done | 7/7 | 0 | 2026-12-09 |
| FEAT-03 | Practice questions | done | 8/8 | 0 | 2026-12-09 |
| FEAT-04 | Mock exams | done | 9/9 | 0 | 2026-12-09 |
| FEAT-05 | Dashboard | done | 6/6 | 0 | 2026-12-09 |
| FEAT-06 | FA question bank | done | 5/5 | 0 | 2026-12-07 |
| FEAT-07 | FR question bank | done | 4/4 | 0 | 2026-12-07 |
| FEAT-08 | Lessons | done | 5/5 | 0 | 2026-12-09 |
| FEAT-09 | Learning path and section tests | done | 5/5 | 0 | 2026-12-09 |
| FEAT-10 | Mistake explanations | done | 4/4 | 0 | 2026-12-09 |
| FEAT-11 | Question bank in Uzbek and Russian | done | 6/6 | 0 | 2026-12-12 |
| FEAT-12 | FA by chapter: parts, topics, topic tests and part tests | done | 5/5 | 0 | 2026-12-14 |
| FEAT-13 | FA Section B as in the real exam: statement questions | done | 5/5 | 0 | 2026-12-15 |
| FEAT-14 | Admin and student accounts: a shared question bank | done | 6/6 | 0 | 2026-12-15 |
| FEAT-15 | "FA mocks": 10 new FA mocks for the admin only | in-progress | 4/5 | 1 | 2026-12-21 |


---

## Session notes

Append-only, newest first. One dated line per significant event (build, review, solve,
scope change), with the gates that ran.

- 2026-12-15: varied Section B released. Bank mocks can no longer be deleted (only their attempts, one by one); mocks
  listed FA mock 1 … 10. Gates: lint ✓ typecheck ✓ vitest 218 ✓ playwright 43 ✓ design lint 0.
- 2026-12-26: students section turned off at the developer's request (`src/lib/sections.ts`, `STUDENTS_SECTION=on` to restore); menu item gone, /admin/users… Not found, admin actions refuse. vitest admin + sections ✓, e2e students 6/6 ✓ (flag on), manual check with the flag off ✓.
- 2026-12-21: /review 15 — 4/5, 1 bug: BUG-15-a (important) correct answers bunched on option A; mocks 1–10 released to production (f15e6ed).
- 2026-12-18: build FEAT-15 done — FA new mock 3–10 written (data batches 2–5); all 10 mocks pass the data tests. Gates: vitest 260 ✓, playwright question-bank + students 18/18 ✓, kit_check 0.
- 2026-12-18: build FEAT-15 (part) — FA mocks menu (admin only), private seeded set; batch 1 = FA new mock 1–2 (all-new questions, ru/uz).
- 2026-12-18: FEAT-15 planned — menu "FA mocks" (admin only) with 10 brand-new FA mocks (developer's decisions in the feature Notes).
- 2026-12-15: /review 14 — 6/6, 0 bugs (login + name at first sign-in, archived mocks, admin-only import template confirmed).
- 2026-12-15: FEAT-14 change (developer) — the admin gives only a login and a password; the student signs in with the login and must write their name first (/welcome).
- 2026-12-15: /solve 14 — BUG-14-a (archive a changed bank mock instead of deleting it; developer's choice), BUG-14-b, BUG-14-c solved; FEAT-14 (996f92a) released to production.
- 2026-12-15: /review 14 — 3/6; BUG-14-a (bank mock re-seed deletes students' attempts), BUG-14-b (import template open to students), BUG-14-c (students list ignores unmarked written answers).
- 2026-12-15: build FEAT-14 — admin + students: roles, shared bank (`courses.shared`), student accounts and password reset, results for the admin; 6/6, e2e 47 ✓.
- 2026-12-15: FEAT-14 planned — admin + student accounts on a shared bank (developer's decisions in the feature Notes).
- 2026-12-15: /solve 13 — BUG-13-a (finance-costs line in the cash-flow pro forma of mocks 2, 6, 10; "Cash generated" removed) and BUG-13-b solved.
- 2026-12-15: /review 13 — 3/5; BUG-13-a (cash-flow pro forma of mocks 2, 6, 10 lacks a finance-costs line), BUG-13-b (lint warning).
- 2026-12-15: FEAT-13 change — Section B varies between mocks: 4 Q36 structures, 4 Q37 types (TB accounts, cash flows,
  incomplete records, errors + SOCIE). Gates: lint ✓ typecheck ✓ vitest 215 ✓ playwright 42 ✓.
- 2026-12-15: build FEAT-13 — FA mocks 2–10 Section B in the specimen format (Q36 7+2+2+4, Q37 accounts from a TB),
  old mock versions removed. Gates: lint ✓ typecheck ✓ vitest 215 ✓ playwright 42 ✓.
- 2026-12-15: build FEAT-13 (part) — statement (pro forma) questions marked per line; FA mock 1 Section B rewritten
  to the specimen (Q36 consolidation 7+2+2+4, Q37 accounts from a TB 15). BUG-12-a fix released. Gates: lint ✓
  typecheck ✓ vitest ✓ playwright 42 ✓ design lint 0.
- 2026-12-14: /solve 12 — BUG-12-a solved (topic tests read-only: no edit button, server refuses). Gates: lint ✓
  typecheck ✓ vitest ✓ playwright 17 ✓ (question-bank, mock-exam) design lint 0.
- 2026-12-14: FEAT-12 change after the ACCA specimen — a case is one question with parts (FA mock = 37 questions), part
  tests 35 A + 2 B cases, 120 min. Gates: lint ✓ typecheck ✓ vitest 210 ✓ playwright 40 ✓ design lint 0.
- 2026-12-14: /review 12 — 4/5 available, 1 bug (BUG-12-a important: editing a topic test). Gates: lint ✓ typecheck ✓
  vitest 208 ✓ design lint 0.
- 2026-12-12: FEAT-12 follow-up — 16 chapter lessons (Ch4–Ch17, Ch19, Ch20) in en/ru/uz. Gates: lint ✓ typecheck ✓
  vitest 208 ✓ playwright question-bank 9 ✓.
- 2026-12-12: FEAT-12 follow-up — practice rounds of 10 (mistakes first, then unseen). Gates: lint ✓ typecheck ✓
  vitest 208 ✓ playwright 39 ✓ (re-run after a cold-server first run).
- 2026-12-12: build FEAT-12 — FA in 4 parts × 19 chapter topics, topic test (10 q, untimed) after each topic, part test
  (30 q, 54 min) after each part, 7 new questions; 5/5. Gates: lint ✓ typecheck ✓ vitest 207 ✓ playwright 39 ✓ design lint 0.
- 2026-12-12: /review 11 — 6/6 available, 0 open bugs (BUG-11-a confirmed). Gates: lint ✓ typecheck ✓ vitest 198 ✓
  playwright 39 ✓ (re-run; first run hit the cold server and the known auth overflow flake) design lint 0.
- 2026-12-10: /solve 11 — BUG-11-a solved (`lang="en"` on English study text, `lang` on translations, spaced names).
  Gates: lint ✓ typecheck ✓ vitest 198 ✓ playwright 39 ✓ design lint 0.
- 2026-12-10: /review 11 — 5/6 available, 1 minor bug (BUG-11-a, English text lacks `lang="en"`). Gates: lint ✓ typecheck ✓
  vitest 173 related ✓ design lint 0.
- 2026-12-10: FEAT-11 change requested by the developer — study content stays English with the uz/ru translation
  underneath everywhere (titles, prompts, options, cases, notes, explanations, model answers, marking points); EN toggle
  removed; mock titles now seeded with `title_i18n`. Gates: lint ✓ typecheck ✓ vitest 198 ✓ playwright 39 ✓ design lint 0.
- 2026-12-09: build FEAT-11 — uz/ru for all 880 seeded questions (40 translation files, numbers checked by the data test),
  translation tables + `title_i18n`, localized practice/exam/results/titles, EN toggle; 6/6. Gates: lint ✓ typecheck ✓
  vitest 195 ✓ playwright 39 ✓ (FEAT-08 e2e selector tightened: module title now also translated in h1); design lint 0.
- 2026-12-09: build FEAT-10 — option notes for 312 choice questions, typical wrong numbers for 25, shown in practice and results;
  4/4. Gates: lint ✓ typecheck ✓ build ✓ vitest 185 ✓ playwright 38 ✓; design check: 1 fix, 1 decision kept (BUG-10-a).
- 2026-12-09: build FEAT-09 — `ExamKind`, 5 seeded section tests, course learning path, mocks grouped by kind, dashboard next
  step; 5/5. Gates: lint ✓ typecheck ✓ build ✓ vitest 177 ✓ playwright 37 ✓; design check 2 decisions applied (BUG-09-a/b).
- 2026-12-09: build FEAT-08 — 36 lessons (FA A–H, FR A–D × uz/ru/en), `module_lessons`, seed, reading view by locale; 5/5.
  Gates: lint ✓ typecheck ✓ build ✓ vitest 167 ✓ playwright 36 ✓; design check 2 decisions applied (BUG-08-a/b).
- 2026-12-09: app renamed "ACCA balans" (`BrandMark`); developer feedback → new features FEAT-08 lessons, FEAT-09 learning
  path + section tests, FEAT-10 mistake explanations, FEAT-11 uz/ru question bank (specs written).
- 2026-12-09: BUG-05-a/b solved (recommended A). All 7 features done, no open bugs.
- 2026-12-09: build FEAT-05 — dashboard (course progress, recent scores, weak areas, exam date + countdown, empty state); 4/6
  ticked (countdown and empty state wait on BUG-05-a/b). `src/lib/percent.ts` shared. Gates: lint ✓ typecheck ✓ build ✓
  vitest 157 ✓ playwright 35 ✓ design lint 0; design check: 3 fixes applied, 2 decisions.
- 2026-12-09: release `main` 35b01b9 failed on Vercel (seed transaction timeout on Neon) → BUG-06-a solved (100 per batch, 120 s
  timeout); re-released.
- 2026-12-09: design decisions applied (all recommendations): BUG-01-c, 02-a, 02-b, 04-a, 04-b, 04-c solved; BUG-01-a, 01-b,
  03-a, 03-b wont-fix (kept). FEAT-01…04 and 06…07 done. Gates: lint ✓ typecheck ✓ build ✓ vitest 141 ✓ playwright 32 ✓.
- 2026-12-09: /solve BUG-03-c — questions list paginated (50 per page, recommended A applied on the developer's request).
  Gates: lint ✓ typecheck ✓ build ✓ vitest 141/141 ✓ playwright 32/32 ✓. 11 needs-decision bugs remain.
- 2026-12-09: /solve 01–04 — BUG-04-d, BUG-04-e (important), BUG-04-f, BUG-01-d (minor) solved; Prettier config + format.
  Gates: lint ✓ typecheck ✓ build ✓ vitest 138/138 ✓ playwright 31/31 ✓ design lint 0. 12 needs-decision bugs remain.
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