# Feature 04 — Mock exams

- Feature ID: FEAT-04
- Status: todo
- Depends on: FEAT-03
- App: `acca`
- Out of scope: negative marking, partial marks on objective questions, AI marking of written answers, pausing an attempt

## Goal

The owner can build a timed mock exam from a course's practice questions, sit it against a
countdown, get an automatic score, review every answer, and see past attempts.

## Capabilities

- [ ] Mock exams list (`/mock-exams`) — title, course, question count, duration, best score; empty state
- [ ] Create a mock exam — title, course, duration (minutes), and questions either drawn at random (N from the course) or hand-picked
- [ ] Edit and delete a mock exam with confirmation
- [ ] Start an attempt — server records `startedAt`/`endsAt`; the exam screen shows Section A then Section B, one question at a time with its marks and the input its type needs; a case part shows its scenario beside it; navigation and a countdown
- [ ] Answers save as the owner goes; answers after `endsAt` are rejected by the server
- [ ] Submit (or time runs out) — the server scores the attempt with the shared all-or-nothing marking (`src/lib/marking.ts`) and stores score/total
- [ ] Written answers (FR Section C) — a text box during the attempt; after submit the model answer and marking guide are shown, the owner ticks the points earned, and the score updates
- [ ] Results page — marks and % overall and per section (A / B / C), pass or fail against `passPercent`, time taken, and every question with the given and correct answer and the explanation
- [ ] Attempt history per mock exam — date, score, duration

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
