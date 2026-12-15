# Feature 14 — Admin and student accounts: a shared question bank

- Feature ID: FEAT-14
- Status: todo
- Depends on: FEAT-01, FEAT-13
- App: `acca`
- Out of scope: self sign-up for students; a student changing their own password; blocking or deleting accounts; email (invitations, password reset by email); students creating their own courses, questions or mocks

## Goal

The owner becomes the admin: they create accounts (name, email, password) for other people and hand them the login.
Each student studies the same FA and FR bank — lessons, practice, topic, part and section tests, mocks — with their own
attempts and progress. The admin resets a forgotten password and sees every student's mock results.

## Capabilities

`[x]` = available in this app (checked by `/review`). `[ ]` = not available yet.

- [ ] Roles: every account is `admin` or `student`; the existing (first) account becomes the admin by migration, every account the admin creates is a student; self sign-up stays closed once an account exists
- [ ] Admin creates a student account at `/admin/users` (name, email, password ≥ 8 characters); a taken email is refused; the student signs in with it and sees the interface in their own saved language
- [ ] Admin resets a student's password: sets a new one, and every session of that student ends (the old password no longer signs in)
- [ ] Shared bank: a student sees the seeded FA and FR courses, modules, lessons, mock exams and section, part and topic tests read-only; their practice answers, completions, exam attempts, results, dashboard and settings are their own and never visible to another student
- [ ] A student cannot change content: no create, edit, delete or import buttons, and the server refuses such actions (403); admin pages and actions refuse a student
- [ ] Admin sees the list of students and each student's mock and test results (exam, date, score, pass/fail), opening any result read-only

## Contract

- Prisma: `User.role` (`Role` enum: `admin`, `student`; default `student`), migration sets the oldest account to `admin` — `backend.md` §6. The bank stays on the admin's account (no data copy per student).
- Auth: Better Auth `admin` plugin (part of the installed `better-auth`, not a new library) for creating users and setting passwords, or the same through the existing auth instance — chosen at build time, recorded in `backend.md`.
- Server Actions (admin only): `createStudentAction`, `resetStudentPasswordAction`; reads: `listStudents`, `listStudentResults`.
- UI: `/admin/users` (list, create dialog, reset-password dialog), `/admin/users/[userId]` (results); an "Admin" link in the shell for the admin only.

## Notes

- Decided 2026-12-15 (developer): shared bank (not a copy per student); students only study and take tests; the admin creates accounts with name, email and password and gives them to the person; the admin resets a forgotten password by creating a new one; the admin sees the students and their results. Self password change, blocking and deleting were not chosen.
- Shared content = the courses seeded from `prisma/data` (FA, FR) and everything in them, including seeded exams (`externalId`). Content the admin creates by hand stays the admin's own.
- Every per-user record (practice attempts, module completions, exam attempts and answers, settings) keeps its `userId`; reads and writes stay checked against the signed-in user. A student opening another student's attempt gets 404.
- The admin can also study and take tests as before; nothing the admin already has is lost.
- Passwords are never shown again after creation, never logged and never stored in plain text.

## Implementation home

`src/features/admin/` (service, actions, schema, components), `src/app/(app)/admin/`, role checks in `src/lib/auth.ts`;
read rules in `src/features/courses/`, `src/features/practice/`, `src/features/mock-exams/`, `src/features/dashboard/`;
tests mirrored in `test/`.

## Check log

<!-- Written by /review. Leave empty. -->
