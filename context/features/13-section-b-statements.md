# Feature 13 — FA Section B as in the real exam: statement questions

- Feature ID: FEAT-13
- Status: done
- Depends on: FEAT-12
- App: `acca`
- Out of scope: FR question banks (FR keeps its format); half marks

## Goal

FA Section B questions look and mark like the ACCA specimen (F3, June 2014): question 36 is a consolidation question
— (a) prepare a consolidated statement (7 marks), (b) a choice (2), (c) a number (2), (d) choose all that apply (4) —
and question 37 asks to prepare the statement of profit or loss and statement of financial position from a trial
balance (15 marks). Statements are answered in a pro forma, one figure per line, and each correct line earns its marks.

## Capabilities

- [x] A new question part type "statement" (pro forma): titled statements with lines (label, answer, marks); the data test checks the lines' marks add up to the part's marks; stored with the question and loaded by the seed
- [x] Exam screen: the statement is a table with one number box per line (English label with its translation underneath); answers are saved like other answers
- [x] Marking: each line is correct when the typed figure equals the answer (sign ignored, commas allowed); points = sum of the marks of correct lines; results show your figure, the correct figure and a tick per line, with the workings
- [x] FA mock 1 Section B rewritten in the specimen format (consolidation 7+2+2+4; accounts from a trial balance 15), with ru/uz translations
- [x] FA mocks 2–10 Section B rewritten in the same format, with ru/uz translations; replaced seeded parts that no exam uses are removed

## Contract

- `QuestionType` gains `PROFORMA`; `Question.proforma` (Json: statements → lines), `QuestionTranslation.proforma` (Json: translated titles and labels), `ExamAnswer.rowAnswers` (text[]) — `backend.md` §6
- Statement parts are never practice questions (like written parts)

## Notes

- Decided 2026-12-15 (developer): mock 1 first, shown to the developer, then mocks 2–10. Marking per line (recommended option; the developer skipped the question, standing instruction "всё по рекомендациям").
- 2026-12-15 (developer): no "old version" is kept — an attempted seeded mock whose questions changed is replaced by a fresh one (since BUG-14-a the old one is archived — hidden, its attempts kept — not deleted); earlier "(old version)" copies are removed (`removeOldVersions`).
- Mocks 2–10: Q36 keeps each case's scenario and verified figures (a = statement extract 7, b/c reuse checked parts or new ones, d = new "which TWO" 4); Q37 is generated from parameters (trial balance, 6–7 adjustments) with all figures computed and the balance checked; every Q37 case is in topic Ch15.
- Changed 2026-12-15 (developer): Section B varies between mocks, as in the real exam. Q36 structures: 7+2+2+4 (mocks 1, 5, 9), statement 11 + multi 4 (2, 6, 10), statement 9 + single 2 + number 4 (3, 7), number 3 + statement 8 + multi 4 (4, 8). Q37 types: accounts from a trial balance (1, 4, 7, topic Ch15), statement of cash flows (2, 6, 10, Ch17), incomplete records of a sole trader (3, 8, Ch16), errors / suspense and statement of changes in equity (5, 9, Ch14). Every figure is computed by a generator and the statements are checked to balance.
- Changed 2026-12-15 (developer): exams from the question bank (externalId) cannot be deleted — no delete button, the server refuses (`SeededExamError`); each attempt can be deleted on its own (`deleteAttempt`, "Delete the attempt of …"). Exams are listed in title number order (FA mock 1 … 10).
- Figures are entered in the units the question states (usually $000), without brackets; the sign is ignored.

## Implementation home

`prisma/data/fa/`, `src/features/question-bank/`, `src/features/mock-exams/`, `src/lib/marking.ts`; tests mirrored in `test/`.

## Check log

<!-- Written by /review. Leave empty. -->

### 2026-12-15 — /solve: BUG-13-a, BUG-13-b solved
- BUG-13-a: the cash-flow pro forma of mocks 2, 6 and 10 now has a "Finance costs" line, and the "Cash generated from operations" line is removed (developer's choice); schema spec "FA cash-flow statements (BUG-13-a)"
- BUG-13-b: unused import removed; lint 0 problems
- Gates: lint ✓ typecheck ✓ vitest 86 (related) ✓ playwright question-bank 12/12 ✓

### 2026-12-15 — /review: 3/5 available, 2 bugs
- [x] Statement part type — `statementPartSchema` (lines' marks add up), `PROFORMA`; `test/lib/statements.spec.ts`, question-bank schema spec pass; an independent check of all 10 FA mocks agrees: every pro forma's line marks equal the part's marks, Section A 70 + Section B 30, every part translated in ru/uz
- [x] Exam screen — `StatementInput`; mock-exams spec + e2e "FA Section B follows the specimen… (FEAT-13)" pass
- [ ] Marking per line — works (statements spec + e2e: per-line marks, "Your figure", "Workings"), kept unticked for BUG-13-b (lint warning in the mock-exams service)
- [x] FA mock 1 Section B (Q36 7+2+2+4, Q37 15) — e2e "an FA mock answered correctly scores 100%" passes; profit and the statement totals were checked by hand
- [ ] FA mocks 2–10 — broken: BUG-13-a (the cash-flow pro forma in mocks 2, 6 and 10 has no finance-costs line, so its lines do not add up to "Cash generated from operations"). Structures and totals match the Notes; incomplete records (mock 3) and SOCIE (mock 5) were rechecked and add up; old versions removed (e2e: 10 mocks, 1 to 10)
- Gates: lint ✓ (1 warning → BUG-13-b) typecheck ✓ vitest 111/111 (related) ✓ playwright question-bank 12/12 ✓ design lint 0

### 2026-12-15 — build: Section B varied (developer request)
- 4 Q36 structures and 4 Q37 task types across the 10 FA mocks, ru/uz checked by the translation data test; e2e 42 ✓; vitest 215 ✓

### 2026-12-15 — build: 5/5 available, 0 open bugs
- [x] FA mocks 2–10 Section B in the specimen format with ru/uz (translation data test: same numbers per field); e2e 42 ✓ (FA mock 1 100 / 100, statement marking); old versions removed by the seed
- Gates: lint ✓ typecheck ✓ vitest 215 ✓ playwright 42 ✓

### 2026-12-15 — build: 4/5 available, 0 open bugs
- [x] Statement part type — `statementPartSchema`, `PROFORMA`, `src/lib/statements.ts`; `test/lib/statements.spec.ts`, schema spec (lines' marks add up; full marks with the answers)
- [x] Exam screen — `StatementInput` (one box per line, label with translation); mock-exams spec "saves the typed figures…"; e2e FEAT-13
- [x] Marking per line — `markStatements` in `gradeAnswer`, points in `awardedPoints[0]`; `StatementResult` table; e2e (2 of 15 lines → 2 marks, "Your figure", "Workings")
- [x] FA mock 1 Section B in the specimen format (Q36 7+2+2+4, Q37 15) with ru/uz; e2e FA mock 1 scores 100 / 100; an attempted mock is kept as "(old version)" and a fresh one seeded; retired parts removed when unused
- [ ] FA mocks 2–10 — not built yet (developer reviews mock 1 first)
- Gates: lint ✓ typecheck ✓ vitest 216 ✓ playwright 42 ✓ design lint 0
