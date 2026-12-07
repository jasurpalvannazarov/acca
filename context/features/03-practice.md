# Feature 03 — Practice questions

- Feature ID: FEAT-03
- Status: todo
- Depends on: FEAT-02
- App: `acca`
- Out of scope: written-answer and case-based questions, partial marks, timed practice (that is FEAT-04), PDF/Word import

## Goal

The owner can add questions of four types to a module — by hand or by importing an Excel or
CSV file — and practise them, getting instant right/wrong feedback with the explanation;
every answer is saved.

## Capabilities

- [ ] Questions list on a module (edit mode) — prompt, type, option count, empty state with "Add question" and "Import"
- [ ] Create and edit a question — type (single choice, multiple response, number entry, true/false), prompt, the inputs that type needs (`backend.md` integrity rules), optional explanation; invalid input shows inline errors
- [ ] Delete a question with confirmation
- [ ] Import questions — download the template (.xlsx), upload a .xlsx or .csv file (max 2 MB, 500 rows) into the module, see a preview with every row's errors, then save all rows in one transaction (nothing saved if any row is invalid)
- [ ] Practice mode on the module page — one question at a time with the input its type needs (radio, checkboxes, number field, True/False), submit
- [ ] Feedback after submit — correct/incorrect state, the correct option highlighted, the explanation shown
- [ ] Each answer is saved as a PracticeAttempt with `isCorrect` computed on the server by the shared all-or-nothing marking function (tests cover every type)
- [ ] Practice summary at the end — correct / total for this session, with "practise again"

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
