# Project Overview

Developer-owned. A concise, high-level summary of the essential elements of this
project. Every agent reads this before any feature work — keep it short, current,
and free of implementation detail (that belongs in `architecture.md`).

## What we are building

acca is a personal ACCA exam-preparation web app. One user signs in, studies courses made of
modules (Markdown notes + practice questions of four types), imports questions in bulk from
Excel or CSV, and sits timed, auto-scored mock exams, with a dashboard showing progress, scores,
weak areas and the days left to the exam. The interface is in Uzbek, Russian and English.

## Goals

1. Launch a working MVP quickly — the full study loop (notes → practice → mock exam → dashboard) end to end.
2. Keep it simple: one app, one user, no extras beyond the scope below.

## Platforms

| Surface | Tech | Who uses it |
| --- | --- | --- |
| Web app (UI + backend in one), responsive; interface in uz (default), ru, en | Next.js — see `architecture.md` | the owner (single user) |

## Core user flow

1. Create the account (first and only sign-up), then sign in with email + password.
2. Create a course and its modules; write notes; add practice questions one by one or import
   them from an Excel (.xlsx) or CSV file.
3. Study a module: read the notes, answer practice questions, mark it complete.
4. Build a mock exam from the course's questions and take it against the timer.
5. Review the score and answers; check the dashboard for progress, weak areas and the exam countdown.

## Roles

| Role | Description |
| --- | --- |
| Admin | the owner (first account); can do everything, creates student accounts and resets their passwords, sees their results (FEAT-14) |
| Student | an account the admin created; studies the shared FA/FR bank and takes tests; owns only their attempts and progress (FEAT-14) |

## Key business rules

- Sign-up is open only while no account exists; after that it is closed. Further accounts are students created by the admin (FEAT-14, decided 2026-12-15).
- Every record belongs to the owner's user ID (ownership checked on every read and write).
- Interface languages: Uzbek (default), Russian, English; switched in the header and saved per
  user. Course, module and question content is shown exactly as written (not translated).
- Five question types: single choice (2–6 options, exactly one correct), multiple response
  (3–6 options, at least two correct), number entry (one numeric answer), true/false (two
  fixed options, one correct), and written answer (FR Section C: free text, then a model answer
  and a marking guide; the owner awards the marks point by point after submitting).
- Marking is all or nothing, as in the ACCA computer-based exam: a multiple-response answer
  scores only when every selected option is correct and none is missing; a number answer
  scores only when it equals the stored answer after removing spaces, commas and `$`.
- Question import: one .xlsx or .csv file into one module, previewed with per-row errors,
  then saved all at once (nothing is saved if any row is invalid).
- Every question carries marks (default 2). A case question (ACCA "multi-task question") is a
  scenario — text and tables — with several parts; each part is a question with its own marks.
- Mock exams have sections A, B and C, each holding single questions or case questions. Every
  mock follows its real computer-based exam, pass mark 50%, 100 marks:
  - FA (F3): A 35 questions × 2 marks · B two 15-mark cases (one consolidation, one accounts
    preparation) · 120 minutes.
  - FR (F7): A 15 questions × 2 marks · B three 10-mark cases of five 2-mark questions · C two
    20-mark constructed-response cases (one preparation of financial statements, one analysis and
    interpretation) · 180 minutes.
  Mock exams are timed and auto-scored; written parts are self-marked against the marking guide
  after submission, and the result is final once every written part is marked. The timer is
  enforced on the server.
- Deletes are permanent (after a confirmation dialog) and cascade to child records.
- Exam date countdown is in days, in the user's local date.

## In scope (current milestone)

- FEAT-01 Auth — email + password, single account; app shell; uz/ru/en interface
- FEAT-02 Courses & modules — CRUD, ordering, Markdown notes, completion
- FEAT-03 Practice questions — four question types, CRUD per module, Excel/CSV import, answering with feedback, attempts saved
- FEAT-04 Mock exams — Section A/B, build from module questions, timed attempt, auto-score by marks, review, history
- FEAT-05 Dashboard — course progress, recent scores, weak areas, exam-date countdown
- FEAT-06 FA question bank — 10 original full FA mocks (Section A + B) in `prisma/data/fa/`, loaded by the seed
- FEAT-07 FR question bank — FR (F7) course and 10 original full FR mocks (Sections A, B, C) in `prisma/data/fr/`, loaded by the seed
- FEAT-08 Lessons — a lesson per seeded module (FA A–H, FR A–D) in uz, ru and en, shown in the interface language
- FEAT-09 Learning path and section tests — course path lesson → practice → section test → mocks (all open); section tests per module group
- FEAT-10 Mistake explanations — why a chosen answer is wrong, in practice and in results
- FEAT-11 Question bank in Uzbek and Russian — seeded questions, cases and explanations in the interface language

## Out of scope

- Native mobile app (the web app is responsive instead).
- Not planned for this milestone (not built unless added to scope): payments, PDF/Word
  uploads (only .xlsx/.csv question import is in scope), video, sharing between users,
  multiple roles, social sign-in, password reset, translating course content.
