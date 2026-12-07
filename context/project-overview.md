# Project Overview

Developer-owned. A concise, high-level summary of the essential elements of this
project. Every agent reads this before any feature work — keep it short, current,
and free of implementation detail (that belongs in `architecture.md`).

## What we are building

acca is a personal ACCA exam-preparation web app. One user signs in, studies courses made of
modules (Markdown notes + multiple-choice practice questions), and sits timed, auto-scored
mock exams, with a dashboard showing progress, scores, weak areas and the days left to the exam.

## Goals

1. Launch a working MVP quickly — the full study loop (notes → practice → mock exam → dashboard) end to end.
2. Keep it simple: one app, one user, no extras beyond the scope below.

## Platforms

| Surface | Tech | Who uses it |
| --- | --- | --- |
| Web app (UI + backend in one), responsive | Next.js — see `architecture.md` | the owner (single user) |

## Core user flow

1. Create the account (first and only sign-up), then sign in with email + password.
2. Create a course and its modules; write notes and add practice questions.
3. Study a module: read the notes, answer practice questions, mark it complete.
4. Build a mock exam from the course's questions and take it against the timer.
5. Review the score and answers; check the dashboard for progress, weak areas and the exam countdown.

## Roles

| Role | Description |
| --- | --- |
| Owner | the single account; can do everything. No other roles. |

## Key business rules

- Single user: sign-up is open only while no account exists; after that it is closed.
- Every record belongs to the owner's user ID (ownership checked on every read and write).
- Questions are single-answer multiple choice with 2–6 options and exactly one correct option.
- Mock exams draw from the course's module questions (one question bank); they are timed and
  auto-scored; the timer is enforced on the server.
- Deletes are permanent (after a confirmation dialog) and cascade to child records.
- Exam date countdown is in days, in the user's local date.

## In scope (current milestone)

- FEAT-01 Auth — email + password, single account
- FEAT-02 Courses & modules — CRUD, ordering, Markdown notes, completion
- FEAT-03 Practice questions — MCQ CRUD per module, answering with feedback, attempts saved
- FEAT-04 Mock exams — build from module questions, timed attempt, auto-score, review, history
- FEAT-05 Dashboard — course progress, recent scores, weak areas, exam-date countdown

## Out of scope

- Native mobile app (the web app is responsive instead).
- Not planned for this milestone (not built unless added to scope): payments, file/PDF
  uploads, video, sharing between users, multiple roles, social sign-in.
