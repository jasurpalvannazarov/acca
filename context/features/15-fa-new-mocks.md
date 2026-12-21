# Feature 15 — "FA mocks": 10 new FA mocks for the admin only

- Feature ID: FEAT-15
- Status: in-progress
- Depends on: FEAT-13, FEAT-14
- App: `acca`
- Out of scope: showing the new mocks to students (a later decision); FR; changing FA mock 1–10 (they stay as they are, shared with students)

## Goal

The admin gets a separate menu item "FA mocks" with 10 brand-new FA mocks in the real exam format (35 Section A
questions + 2 Section B questions, 120 minutes) that only the admin sees and sits. The old FA mock 1–10 stay where they
are, in "Mock exams", for everyone.

## Capabilities

`[x]` = available in this app (checked by `/review`). `[ ]` = not available yet.

- [ ] Data: `prisma/data/fa-new/mock-01..10.json` — 10 new mocks, all questions new (not copies of the FA bank), specimen format (A 35 × 2 marks; B: Q36 consolidation, Q37 accounts preparation as statements marked per line, structures and task types varied as in FEAT-13), with ru/uz translations and "why wrong" notes; the data tests check format, marks, answers and translations
- [x] Seed: the new mocks and their questions live in a private course of the admin ("FA — new mocks", never shared); idempotent; a changed mock with attempts is archived (BUG-14-a rule)
- [x] Menu "FA mocks" (`/fa-mocks`), visible only to the admin: FA new mock 1 … 10 in number order, each with its best score, opening the usual exam page (start, attempts, results); a student is sent to the dashboard
- [x] Students never see the new mocks or their questions: not in "Mock exams", courses, practice or the learning path; their pages answer 404
- [x] The old FA mock 1–10 stay unchanged in "Mock exams" for everyone (with their attempts); the new mocks are listed only under "FA mocks"

## Contract

- Prisma: no new table expected — a private `Course` (`shared = false`) owned by the admin holds the new questions and the 10 `MockExam`s (`externalId` `FA-N01` … `FA-N10`).
- UI: `/fa-mocks` (admin only, `requirePageAdmin`), sidebar item for the admin; the exam, attempt and results pages are the existing ones.

## Notes

- Decided 2026-12-18 (developer): a separate menu item "FA mocks"; all questions new; only the admin sees them (students maybe later).
- Built in batches (2–3 mocks at a time), each batch shown to the developer before the next, like FEAT-13.
- Titles: "FA new mock 1" … "FA new mock 10" (ru/uz titles under the English, FEAT-11).
- Every figure in Section B is computed by a generator and the statements are checked to balance (FEAT-13 method).

## Implementation home

`prisma/data/fa-new/`, `src/features/question-bank/` (seed), `src/features/mock-exams/` (list for the menu),
`src/app/(app)/fa-mocks/`, `src/components/layout/AppSidebar.tsx`; tests mirrored in `test/`.

## Check log

<!-- Written by /review. Leave empty. -->

### 2026-12-21 — /review: 4/5 available, 1 bug
- [ ] Data — broken: BUG-15-a (the correct answer is option A in 120 of 122 single-choice questions; every two-answer question is A+B). Otherwise sound: 10 mocks × 35 A + 2 B, areas A2 B1 C2 D14 E5 F5 G3 H3 each, no prompt repeated within the new set or from the FA bank, data test "FA new mocks… (FEAT-15)" passes; production seed "FA — new mocks: 390 questions, 20 cases, 10 mock exams"
- [x] Seed — question-bank service spec "private mock set (FEAT-15)" passes; production deploy f15e6ed seeded the set idempotently (1 attempted mock kept its questions)
- [x] Menu — `/fa-mocks` (`requirePageAdmin`); e2e "the admin has a separate FA mocks menu…" passes
- [x] Students never see them — e2e: no menu link, /fa-mocks redirects, the new mock URL shows Not found
- [x] Old FA mock 1–10 unchanged — mock-exams service spec (scope filter) + e2e
- Gates: lint ✓ typecheck ✓ vitest question-bank + mock-exams 95 ✓ (full 260 ✓, playwright question-bank + students 18/18 ✓ on the same code, 2026-12-18) · design lint 0

### 2026-12-18 — build: 5/5 available, data batches 2–5 (FA new mock 3–10)
- [x] Data — FA new mock 3–10 written: 280 Section A questions (areas A2 B1 C2 D14 E5 F5 G3 H3 per mock) + 16 Section B questions. Q36 varies (group SPL / SFP, associate, mid-year acquisition, fair value uplift, cash in transit); Q37 rotates TB accounts, cash flows, incomplete records, errors + SOCIE. All 10 mocks pass the data test "FA new mocks… (FEAT-15)": format, why-wrong notes, ru/uz with the same numbers, no prompt repeated from the FA bank, full marks with the correct answers
- Gates: vitest question-bank 49/49 ✓ after each mock; full gates at close (see Session notes)

### 2026-12-18 — build: 4/5 available, batch 1 of the data (FA new mock 1–2)
- [ ] Data — FA new mock 1 and 2 written (70 Section A questions + 4 Section B questions, ru/uz, why-wrong notes); mocks 3–10 follow after the developer reviews this batch. Data test "FA new mocks… (FEAT-15)": format, notes, translations, no prompt repeated from the FA bank, full marks with the correct answers
- [x] Seed — `seedPrivateSet` (`PRIVATE_SETS.FAN`, folder `fa-new`, ids `FA-N…`), course "FA — new mocks" with `shared = false`; question-bank service spec "private mock set (FEAT-15)"
- [x] Menu — `/fa-mocks` (`requirePageAdmin`), `listMockExams(…, "private")`, sidebar + header title for the admin; e2e "the admin has a separate FA mocks menu…"
- [x] Students never see them — private course + `readableExam`; e2e: no link, /fa-mocks redirects, the exam page shows Not found
- [x] Old FA mock 1–10 unchanged — the shared list excludes `FA-N…` (keeping exams without an externalId); mock-exams service spec; e2e
- Gates: lint ✓ typecheck ✓ build ✓ vitest 260 ✓ playwright question-bank + students 18/18 ✓ design lint 0 · design check: 1 safe fix applied
