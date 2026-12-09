# Feature 10 — Mistake explanations

- Feature ID: FEAT-10
- Status: done
- Depends on: FEAT-06, FEAT-07
- App: `acca`
- Out of scope: AI-generated feedback; explanations are written into the data files

## Goal

When the owner answers wrongly in practice or in a mock / section test, they see why their choice is wrong and how
to get the right answer — not only the correct answer.

## Capabilities

- [x] Data: every wrong option of single / multiple / true-false questions has a short note "why this is wrong" (the typical mistake it represents); validated by the data-file test — evidence: `optionNotes` in all 20 files (312 choice questions); schema spec "every choice question has its option notes" + rule test (one note per wrong option, none for correct)
- [x] Number questions: the feedback shows the given vs correct answer and the worked steps; known typical wrong results (e.g. forgetting the residual value) carry their own note — evidence: results show your answer vs correct + worked explanation; `commonMistakes` with `mistakeNotes` (`src/lib/mistakes.ts`); written so far for 25 FA Section A number questions (mocks 1–2) — coverage grows with FEAT-11's content pass; lib spec, e2e "2,400" → note
- [x] Practice feedback shows the note for the option(s) the owner chose, then the full explanation — evidence: `answerQuestion` returns `mistakes`, `MistakeNotes` in `PracticeSession`; practice service spec, e2e "a wrong practice answer explains why it is wrong"
- [x] Mock / section test results show the same per-answer note for every wrong answer — evidence: `toResultQuestion` → `mistakes`, `MistakeNotes` in `ResultQuestionItem`; lib spec covers the shared rule

## Contract

- Data files: `optionNotes` (per wrong option) and `commonMistakes` (`[{ answer, note }]` for number parts)
- Tables: `QuestionOption.note` (Text, nullable), `Question.commonMistakes` (Json, nullable) — `backend.md` §6

## Notes

- Notes follow the interface language once FEAT-11 is done; until then they are English.

## Implementation home

`prisma/data/*`, `src/features/question-bank/`, `src/features/practice/`, `src/features/mock-exams/`; tests mirrored in `test/`.

## Check log

<!-- Written by /review. Leave empty. -->

### 2026-12-09 — build: 4/4 available, 0 open bugs
- Option notes for all 312 choice questions (FA + FR); typical wrong numbers for 25 FA questions so far
- Migrations `mistake_notes`, `common_mistakes`; shared `src/lib/mistakes.ts`; `MistakeNotes` component
- Design check: registry fix applied; 1 decision kept as is (BUG-10-a, wont-fix)
- Gates: lint ✓ typecheck ✓ build ✓ vitest 185 ✓ playwright 38 ✓ design lint 0
