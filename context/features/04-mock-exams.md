# Feature 04 — Mock exams

- Feature ID: FEAT-04
- Status: done
- Depends on: FEAT-03
- App: `acca`
- Out of scope: negative marking, partial marks on objective questions, AI marking of written answers, pausing an attempt

## Goal

The owner can build a timed mock exam from a course's practice questions, sit it against a
countdown, get an automatic score, review every answer, and see past attempts.

## Capabilities

- [x] Mock exams list (`/mock-exams`) — title, course, question count, duration, best score; empty state — evidence: `mock-exams/page.tsx`, `MockExamList.tsx`, `listMockExams`; e2e "an empty list offers to create a mock exam…", "…the list shows the best score"
- [x] Create a mock exam — title, course, duration (minutes), and questions either drawn at random (N from the course) or hand-picked — evidence: `MockExamForm.tsx`, `QuestionPicker.tsx`, `createMockExam` (random: N single questions + K whole cases; sections A/B/C by `orderExamQuestions`); schema spec, service spec (own course only, foreign ids refused), e2e "a hand-picked exam puts the single question in A and the written case in C"
- [x] Edit and delete a mock exam with confirmation — evidence: `edit/page.tsx`, `updateMockExam` (question set locked once attempts exist), `DeleteMockExamButton.tsx`; service spec, e2e "an exam with attempts keeps its questions when edited, and delete asks first"
- [x] Start an attempt — server records `startedAt`/`endsAt`; the exam screen shows Section A then Section B, one question at a time with its marks and the input its type needs; a case part shows its scenario beside it; navigation and a countdown
- [x] Answers save as the owner goes; answers after `endsAt` are rejected by the server — evidence: `ExamSession.tsx` (immediate for choices, 0.7 s after typing), `saveAnswer` → `AttemptClosedError`; service spec (late answer and unknown option rejected), actions spec, e2e "answers are kept across a reload…"
- [x] Submit (or time runs out) — the server scores the attempt with the shared all-or-nothing marking (`src/lib/marking.ts`) and stores score/total — evidence: `submitAttempt` (idempotent; expired attempts submitted on open), client auto-submit at 0:00; service spec (every type, already-submitted no-op, expired attempt), e2e "submitting scores the attempt…"
- [x] Written answers (FR Section C) — a text box during the attempt; after submit the model answer and marking guide are shown, the owner ticks the points earned, and the score updates — evidence: `ExamQuestionView.tsx` (textarea), `WrittenMarking.tsx`, `markWrittenAnswer`; service spec, e2e "self-marking a written answer updates the score and the pass mark"
- [x] Results page — marks and % overall and per section (A / B / C), pass or fail against `passPercent`, time taken, and every question with the given and correct answer and the explanation
- [x] Attempt history per mock exam — date, score, duration — evidence: `AttemptHistory.tsx`, `getMockExam`; e2e "the attempt appears in the history…"

## Contract

- Server Actions in `src/features/mock-exams/actions.ts`: createMockExam, updateMockExam,
  deleteMockExam, startAttempt, saveAnswer, submitAttempt
- Routes: `/mock-exams`, `/mock-exams/[examId]`, `/mock-exams/[examId]/attempts/[attemptId]`, `…/results`
- Tables: MockExam, MockExamQuestion, ExamAttempt, ExamAnswer (`backend.md` §6 → 04 mock-exams)
- Components: shadcn `form`, `select`, `checkbox`, `radio-group`, `progress`, `table`, `alert-dialog`

## Notes

- Timer is server-authoritative; the client countdown is display only. Reloading the page
  keeps the remaining time.
- An attempt left past `endsAt` is submitted with its saved answers the next time it is opened.
- Correct options are not sent to the client until the attempt is submitted.
- Questions come only from the exam's own course (one question bank with FEAT-03).

## Implementation home

`src/features/mock-exams/`, `src/app/(app)/mock-exams/…`; tests in `test/features/mock-exams/`, `test/e2e/mock-exam.e2e-spec.ts`.

## Check log

<!-- Written by /review. Leave empty. -->

### 2026-12-09 — /solve: BUG-04-a, BUG-04-b, BUG-04-c closed by the developer's decisions
- Decisions applied ("всё по рекомендациям"): BUG-04-a: A) success styling for Pass → solved; BUG-04-b: A) accent only for the current question → solved; BUG-04-c: A) borderless inner blocks → solved
- All capabilities ticked; no open bugs
- Gates: lint ✓ typecheck ✓ build ✓ vitest 141/141 ✓ playwright 32/32 ✓ design lint 0

### 2026-12-09 — /solve: BUG-04-d, BUG-04-e, BUG-04-f solved
- BUG-04-d: history Pass/Fail uses the exact-ratio `isPassed` shared with results — Attempt history re-ticked
- BUG-04-e: True/False labels from one `optionLabel` helper (`src/lib/option-label.ts`)
- BUG-04-f: service functions split, all under 50 lines
- Start an attempt and Results page still wait on BUG-04-a/b/c (needs-decision)
- Gates: lint ✓ typecheck ✓ build ✓ vitest 138/138 ✓ playwright 31/31 ✓ design lint 0

### 2026-12-07 — /review: 6/9 available, 6 open (BUG-04-a/b/c needs-decision; BUG-04-d, BUG-04-e important; BUG-04-f minor)
- [x] List, create, edit/delete, autosave + late answers rejected, submit/time-out, written self-marking — `test/features/mock-exams/*` and e2e `mock-exam.e2e-spec.ts`, `question-bank.e2e-spec.ts` pass
- [x] Start an attempt — waits on BUG-04-b; also BUG-04-e (True/False label mapping duplicated in three components, gate 6)
- [x] Results page — waits on BUG-04-a/c; also BUG-04-f (service functions over 50 lines)
- [x] Attempt history — broken: BUG-04-d (history Pass/Fail uses the rounded %, results the exact ratio — 99/200 shows Pass vs Fail)
- Gates: lint ✓ typecheck ✓ build ✓ test ✓ (vitest 134/134, playwright 31/31) · design lint 0 errors (9 warnings, generated shadcn files only)
- Warnings: depends on FEAT-03 (in-progress); Contract lists shadcn `form` (not in the registry — `field` is used) and omits the `/mock-exams/new` and `/edit` routes — spec question for the developer
