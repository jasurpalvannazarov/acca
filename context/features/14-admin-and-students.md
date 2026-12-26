# Feature 14 — Admin and student accounts: a shared question bank

- Feature ID: FEAT-14
- Status: done
- Depends on: FEAT-01, FEAT-13
- App: `acca`
- Out of scope: self sign-up for students; a student changing their own password; blocking or deleting accounts; email (invitations, password reset by email); students creating their own courses, questions or mocks

## Goal

The owner becomes the admin: they create accounts (name, email, password) for other people and hand them the login.
Each student studies the same FA and FR bank — lessons, practice, topic, part and section tests, mocks — with their own
attempts and progress. The admin resets a forgotten password and sees every student's mock results.

## Capabilities

`[x]` = available in this app (checked by `/review`). `[ ]` = not available yet.

- [x] Roles: every account is `admin` or `student`; the existing (first) account becomes the admin by migration, every account the admin creates is a student; self sign-up stays closed once an account exists
- [x] Admin creates a student account at `/admin/users` with a login and a password (≥ 8 characters) only; a taken login is refused; the student signs in with the login, must give their own name first (`/welcome`), and sees the interface in their own saved language
- [x] Admin resets a student's password: sets a new one, and every session of that student ends (the old password no longer signs in)
- [x] Shared bank: a student sees the seeded FA and FR courses, modules, lessons, mock exams and section, part and topic tests read-only; their practice answers, completions, exam attempts, results, dashboard and settings are their own and never visible to another student
- [x] A student cannot change content: no create, edit, delete or import buttons, and the server refuses such actions (403); admin pages and actions refuse a student
- [x] Admin sees the list of students and each student's mock and test results (exam, date, score, pass/fail), opening any result read-only

## Contract

- Prisma: `User.role` (`Role` enum: `admin`, `student`; default `student`), `Course.shared`; migration `20261215142723_admin_and_students` sets the oldest account to `admin` and seeded courses to shared — `backend.md` §6. The bank stays on the admin's account (no data copy per student).
- Auth: the existing Better Auth instance (`auth.$context`: its adapter and password hashing — the same steps its admin plugin takes, without the plugin's extra columns): `createStudentLogin`, `resetLoginPassword` in `src/lib/auth.ts`; self sign-up is closed by a `hooks.before` on `/sign-up/email`, and the first self-signed-up account becomes the admin (`promoteFirstAccount`) — `backend.md` §5.
- Server Actions (admin only): `createStudentAction`, `resetStudentPasswordAction`; reads: `listStudents`, `getStudentResults`, `studentOfAttempt`.
- UI: `/admin/users` (list, create dialog, reset-password dialog), `/admin/users/[userId]` (results), `/admin/users/[userId]/attempts/[attemptId]` (one result, read-only); a "Students" link in the sidebar for the admin only.

## Notes

- 2026-12-26 (developer): the students section is turned off until the developer asks for it again — no menu item, `/admin/users…` answer Not found, the admin actions refuse (`src/lib/sections.ts`, env `STUDENTS_SECTION=on` turns it back on; the e2e suite runs with it on). The code, the accounts already created and their results stay; existing student logins still work.
- Decided 2026-12-15 (developer): shared bank (not a copy per student); students only study and take tests; the admin creates accounts with name, email and password and gives them to the person; the admin resets a forgotten password by creating a new one; the admin sees the students and their results. Self password change, blocking and deleting were not chosen.
- Shared content = the courses seeded from `prisma/data` (FA, FR; `courses.shared`, set by the seed) and everything in them; of their exams only the seeded ones (`externalId`) are shared, so a mock the admin builds by hand stays the admin's own. A course the admin creates by hand is not shared.
- Every per-user record (practice attempts, module completions, exam attempts and answers, settings) keeps its `userId`; reads and writes stay checked against the signed-in user. A student opening another student's attempt gets 404.
- The admin can also study and take tests as before; nothing the admin already has is lost.
- Changed 2026-12-15 (developer, BUG-14-a): when a bank mock's questions change, the old mock is archived (hidden, no new attempts, every attempt and result kept) — not deleted. Replaces the FEAT-13 rule "removed with its attempts".
- Changed 2026-12-15 (developer): the "New student" form has only a login and a password; the student must type their own name at first sign-in (nothing else opens until then). Login, as the agent recommended for ease: a simple word (3–32 lower-case letters, digits, ".", "_", "-"), stored as `<login>@students.invalid` (`src/lib/login.ts`); the sign-in field takes "login or email" (the admin keeps their email). Older students created with an email keep signing in with it.
- Passwords are never shown again after creation, never logged and never stored in plain text.

## Implementation home

`src/features/admin/` (service, actions, schema, components), `src/app/(app)/admin/`, role checks in `src/lib/auth.ts`;
read rules in `src/features/courses/`, `src/features/practice/`, `src/features/mock-exams/`, `src/features/dashboard/`;
tests mirrored in `test/`.

## Check log

<!-- Written by /review. Leave empty. -->

### 2026-12-15 — /review: 6/6 available, 0 bugs
- [x] Roles — auth lib and auth service specs pass; production migration made the first account the admin
- [x] Create a student — login + password only (`studentInputSchema`, `loginToEmail`), empty name; e2e: two fields only, bad login and taken login refused, login shown once; student signs in with the login, `/welcome` blocks every page until the name is given, then the sidebar shows name + login
- [x] Reset password — e2e: sessions end, old password 401, new 200
- [x] Shared bank — readable filters with per-user sub-selects; archived (replaced) mocks hidden, attempts kept (BUG-14-a solved); e2e student sits a bank topic test, the admin's history unchanged
- [x] Student cannot change content — admin-only actions, pages and the import template (BUG-14-b solved); e2e redirects, no edit controls
- [x] Admin sees results — list (pending written answers shown, BUG-14-c solved), student page, read-only result; e2e
- Gates: lint ✓ typecheck ✓ vitest 252 ✓ playwright auth + students 13/13 ✓ (full run 48/48 at the change) design lint 0

### 2026-12-15 — build (developer change): login + password only; the student gives their name
- [x] Create a student — `studentInputSchema` {login, password}, `createStudent` → `<login>@students.invalid` with an empty name; sign-in takes "login or email" (`loginToEmail`); `/welcome` + `OwnNameForm` + `setOwnNameAction`, the app layout sends a student without a name there; `test/lib/login.spec.ts`, admin and auth specs; e2e "the student signs in with the login and must give their name first"
- Gates: lint ✓ typecheck ✓ vitest 252 ✓ playwright 48 ✓ design lint 0

### 2026-12-15 — /solve: BUG-14-a, BUG-14-b, BUG-14-c solved
- BUG-14-a: a changed bank mock is archived (`archived_at`), never deleted — students keep their attempts; specs in question-bank and mock-exams services
- BUG-14-b: the import template route needs the admin (403 for a student); route spec
- BUG-14-c: the students list shows "Written answers not marked" for a pending result; admin service spec
- Gates: lint ✓ typecheck ✓ vitest 247 ✓ playwright 47 ✓ design lint 0

### 2026-12-15 — /review: 3/6 available, 3 bugs
- [x] Roles — `getCurrentUser` reads the role from the DB, `requireAdmin` 403, `promoteFirstAccount`; `test/lib/auth.spec.ts`, auth service spec pass; migration sets the oldest account to admin
- [x] Create a student — admin schema/service/actions specs; e2e `students.e2e-spec.ts` 1/4 passes (login shown once, taken email refused, student starts in Uzbek)
- [x] Reset password — e2e 4/4: sessions end, old password 401, new 200; the server refuses a reset for the admin (not a student)
- [x] Shared bank — works (readable filters, per-user sub-selects, e2e 2–3/4), unticked for BUG-14-a (re-seeding a changed bank mock deletes every student's attempts at it)
- [x] Student cannot change content — content actions/pages refuse a student (specs, e2e), unticked for BUG-14-b (import template route open to a student)
- [x] Admin sees results — list, student page and read-only result work (e2e 3/4), unticked for BUG-14-c (students list shows "Failed" while written answers are unmarked)
- Gates: lint ✓ typecheck ✓ vitest 244 ✓ playwright students 4/4 ✓ (full run at build 47/47) design lint 0

### 2026-12-15 — build: 6/6 available, 0 open bugs
- [x] Roles — `Role` enum + migration, `getCurrentUser` role from the DB, `requireAdmin`/`requirePageAdmin`, `promoteFirstAccount`; `test/lib/auth.spec.ts`, `test/features/auth/service.spec.ts`
- [x] Create a student — `createStudentAction` → `createStudentLogin`; admin schema/service/actions specs; e2e `students.e2e-spec.ts` (login shown once, taken email refused, student starts in their saved language)
- [x] Reset password — `resetStudentPasswordAction` → `resetLoginPassword` (sessions deleted); e2e: student signed out, old password 401, new 200
- [x] Shared bank — `src/lib/access.ts` in courses, practice, mock-exams, dashboard; per-user sub-selects by `userId`; `test/lib/access.spec.ts`, courses + mock-exams service specs; e2e: student sits a bank topic test, the admin's own history does not gain it
- [x] Student cannot change content — content actions `requireAdmin` (403 `forbidden`), content pages `requirePageAdmin`, edit controls hidden (`canEdit`); actions specs; e2e: no create/edit buttons, /admin/users and /mock-exams/new redirect
- [x] Admin sees results — `/admin/users`, `/admin/users/[userId]`, read-only `/admin/users/[userId]/attempts/[attemptId]` (`ResultQuestionItem readOnly`); e2e
- Gates: lint ✓ typecheck ✓ build ✓ vitest 244 ✓ playwright 47 ✓ design lint 0
- Design check: 1 safe fix applied (header title for /admin/users), 0 decisions
