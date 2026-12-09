# Feature 03 — Practice questions

- Feature ID: FEAT-03
- Status: done
- Depends on: FEAT-02
- App: `acca`
- Out of scope: written-answer and case-based questions, partial marks, timed practice (that is FEAT-04), PDF/Word import

## Goal

The owner can add questions of four types to a module — by hand or by importing an Excel or
CSV file — and practise them, getting instant right/wrong feedback with the explanation;
every answer is saved.

## Capabilities

- [x] Questions list on a module (edit mode) — prompt, type, option count, empty state with "Add question" and "Import" — evidence: `questions/page.tsx`, `QuestionList.tsx`, `listQuestions`; e2e "an empty module offers to add or import questions"
- [x] Create and edit a question — type (single choice, multiple response, number entry, true/false), prompt, the inputs that type needs (`backend.md` integrity rules), optional explanation; invalid input shows inline errors — evidence: `QuestionForm.tsx`, `questionInputSchema`; `test/features/practice/schema.spec.ts`, e2e "questions of all four types are created, with inline validation", "a question can be edited"
- [x] Delete a question with confirmation — evidence: `DeleteQuestionButton.tsx` + shared `ConfirmDeleteButton`; e2e "a question is deleted after confirmation"
- [x] Import questions — download the template (.xlsx), upload a .xlsx or .csv file (max 2 MB, 500 rows) into the module, see a preview with every row's errors, then save all rows in one transaction (nothing saved if any row is invalid) — evidence: `ImportForm.tsx`, `previewImport`/`confirmImport`, `parseImportRows`, `GET /api/questions/import-template`; service spec (real exceljs: template .xlsx, CSV, all-or-nothing), actions spec (type/size), route spec (401), e2e import test
- [x] Practice mode on the module page — one question at a time with the input its type needs (radio, checkboxes, number field, True/False), submit
- [x] Feedback after submit — correct/incorrect state, the correct option highlighted, the explanation shown — evidence: `PracticeSession.tsx` feedback state; e2e practice test (correct/incorrect, correct answer and explanation shown)
- [x] Each answer is saved as a PracticeAttempt with `isCorrect` computed on the server by the shared all-or-nothing marking function (tests cover every type) — evidence: `answerQuestion` + `src/lib/marking.ts`; `test/lib/marking.spec.ts` (every type), service spec (attempt saved, answers revealed only after marking)
- [x] Practice summary at the end — correct / total for this session, with "practise again"

## Contract

- Server Actions in `src/features/practice/actions.ts`: createQuestion, updateQuestion,
  deleteQuestion, answerQuestion, previewImport, confirmImport
- Route Handler `GET /api/questions/import-template` — the .xlsx template
- Marking: `src/lib/marking.ts` (shared with FEAT-04)
- Tables: Question, QuestionOption, PracticeAttempt (`backend.md` §6 → 03 practice)
- Components: shadcn `radio-group`, `checkbox`, `input`, `select`, `form`, `button`, `alert-dialog`, `badge`, `table`

## Notes

- The correct option is never sent to the client before the answer is submitted.
- Option order is the order the owner set (no shuffling in the MVP).
- Case questions (FEAT-06 data) are practised as a whole: the scenario stays visible above
  each part. They are created by the seed only; the form and the import handle single questions.
- Import columns (one row per question): `type` (single / multiple / number / truefalse),
  `prompt`, `option_a` … `option_f`, `correct` (a letter such as `B`, letters such as `A,C`,
  `true`/`false`, or a number such as `4500`), `explanation`. Column headers are English in
  every interface language.
- The file is parsed on the server with `exceljs`; it is not stored after the import.

## Implementation home

`src/features/practice/`, module pages under `src/app/(app)/courses/…`; tests in `test/features/practice/`.

## Check log

<!-- Written by /review. Leave empty. -->

### 2026-12-09 — /solve: BUG-03-a, BUG-03-b closed by the developer's decisions
- Decisions applied ("всё по рекомендациям"): BUG-03-a: A) keep the scenario panel above the question → wont-fix; BUG-03-b: A) keep the summary plain → wont-fix
- All capabilities ticked; no open bugs
- Gates: lint ✓ typecheck ✓ build ✓ vitest 141/141 ✓ playwright 32/32 ✓ design lint 0

### 2026-12-09 — /solve: BUG-03-c solved
- Questions list paginated, 50 per page (decision: recommended A) — Questions list re-ticked
- Practice mode and Practice summary still wait on BUG-03-a/b (needs-decision)
- Gates: lint ✓ typecheck ✓ build ✓ vitest 141/141 ✓ playwright 32/32 ✓ design lint 0

### 2026-12-07 — /review: 5/8 available, 3 open (needs-decision)
- [x] Questions list — works, but BUG-03-c (minor, needs-decision): no pagination; seeded modules now hold 60–213 questions (ui.md §7 allows a plain list only up to 50)
- [x] Create/edit, delete, import, feedback, PracticeAttempt marking — `test/features/practice/*`, `test/lib/marking.spec.ts`, e2e `practice.e2e-spec.ts` pass
- [x] Practice mode — waits on BUG-03-a (needs-decision)
- [x] Practice summary — waits on BUG-03-b (needs-decision)
- Gates: lint ✓ typecheck ✓ build ✓ test ✓ (vitest 134/134, playwright 31/31) · design lint 0 errors (9 warnings, generated shadcn files only)
- Warnings: depends on FEAT-02 (in-progress)
