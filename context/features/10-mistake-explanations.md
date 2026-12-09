# Feature 10 — Mistake explanations

- Feature ID: FEAT-10
- Status: todo
- Depends on: FEAT-06, FEAT-07
- App: `acca`
- Out of scope: AI-generated feedback; explanations are written into the data files

## Goal

When the owner answers wrongly in practice or in a mock / section test, they see why their choice is wrong and how
to get the right answer — not only the correct answer.

## Capabilities

- [ ] Data: every wrong option of single / multiple / true-false questions has a short note "why this is wrong" (the typical mistake it represents); validated by the data-file test
- [ ] Number questions: the feedback shows the given vs correct answer and the worked steps; known typical wrong results (e.g. forgetting the residual value) carry their own note
- [ ] Practice feedback shows the note for the option(s) the owner chose, then the full explanation
- [ ] Mock / section test results show the same per-answer note for every wrong answer

## Contract

- Data files: `optionNotes` (per wrong option) and `commonMistakes` (`[{ answer, note }]` for number parts)
- Tables: `QuestionOption.note` (Text, nullable), `Question.commonMistakes` (Json, nullable) — `backend.md` §6

## Notes

- Notes follow the interface language once FEAT-11 is done; until then they are English.

## Implementation home

`prisma/data/*`, `src/features/question-bank/`, `src/features/practice/`, `src/features/mock-exams/`; tests mirrored in `test/`.

## Check log

<!-- Written by /review. Leave empty. -->
