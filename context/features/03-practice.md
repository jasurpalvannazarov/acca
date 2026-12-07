# Feature 03 — Practice questions

- Feature ID: FEAT-03
- Status: todo
- Depends on: FEAT-02
- App: `acca`
- Out of scope: multiple-correct or written-answer questions, timed practice (that is FEAT-04)

## Goal

The owner can add single-answer multiple-choice questions to a module and practise them,
getting instant right/wrong feedback with the explanation; every answer is saved.

## Capabilities

- [ ] Questions list on a module (edit mode) — prompt, option count, empty state with "Add question"
- [ ] Create and edit a question — prompt, 2–6 options, exactly one marked correct, optional explanation; invalid input shows inline errors
- [ ] Delete a question with confirmation
- [ ] Practice mode on the module page — one question at a time, choose an option, submit
- [ ] Feedback after submit — correct/incorrect state, the correct option highlighted, the explanation shown
- [ ] Each answer is saved as a PracticeAttempt with `isCorrect` computed on the server
- [ ] Practice summary at the end — correct / total for this session, with "practise again"

## Contract

- Server Actions in `src/features/practice/actions.ts`: createQuestion, updateQuestion,
  deleteQuestion, answerQuestion
- Tables: Question, QuestionOption, PracticeAttempt (`backend.md` §6 → 03 practice)
- Components: shadcn `radio-group`, `form`, `button`, `alert-dialog`, `badge`

## Notes

- The correct option is never sent to the client before the answer is submitted.
- Option order is the order the owner set (no shuffling in the MVP).

## Implementation home

`src/features/practice/`, module pages under `src/app/(app)/courses/…`; tests in `test/features/practice/`.

## Check log

<!-- Written by /review. Leave empty. -->
