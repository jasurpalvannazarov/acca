# Backend

Everything server-side in the one Next.js app: rules, the response envelope, auth, the
database contract, Redis usage, and the endpoint registry. Agents read this whole file
before backend work; `/review` checks code against it (gate 7). Changes to the schema,
envelope or auth model are developer decisions.

## 1. Where server code lives

- **Server Actions** (`src/features/<f>/actions.ts`) — mutations triggered by the UI.
- **Route Handlers** (`src/app/api/**/route.ts`) — JSON endpoints for anything outside the
  UI (webhooks, external clients, polling).
- **Services** (`src/features/<f>/service.ts`) — business logic and all Prisma/Redis access.
- Pages may read data by calling a service directly from a Server Component.

Actions and handlers stay thin: parse → validate (Zod) → authorize → call service → return envelope.

## 2. Rules

1. **Validate at the boundary.** Every input (form data, body, params, query) is parsed with
   the feature's Zod schema before any logic. Failure → 400 / `{ success: false }`.
2. **One envelope** (§3) for every Route Handler and Server Action result.
3. **Auth before logic.** Everything is protected by default; public endpoints are marked in
   the registry. Ownership checks return 404 for resources the caller must not see.
4. **Prisma only** — no string-built SQL. Multi-write mutations run in `prisma.$transaction`.
5. Errors: the client gets a friendly message; the server log gets the context, prefixed
   `[feature/operation]`. Never leak stack traces, SQL or secrets. Never log credentials or personal data.
6. No raw Prisma records to the client — map to types in `schema.ts`.

## 3. Response envelope (no exceptions)

Defined once in `src/lib/result.ts`:

```ts
type Result<T> = {
  success: boolean;
  data: T | null;        // payload on success
  error: string | null;  // user-friendly message on failure
  meta?: { total: number; page: number; limit: number }; // paginated lists
};
```

Route Handler status codes: 200/201 success · 400 validation · 401 unauthenticated ·
403 forbidden · 404 not found · 409 conflict · 500 unexpected (generic message).

## 4. Conventions

- REST paths: plural nouns (`/api/projects/:id/members`); GET / POST / PATCH / DELETE.
- Pagination from day one: `?page=1&limit=20`, max limit 100, `meta` in the envelope.
- Filtering/sorting via query params checked against an allowlist.

## 5. Auth model

- Mechanism: Better Auth, email + password, Prisma adapter (its tables live in Postgres).
  Sessions live in httpOnly cookies — never localStorage.
- Self sign-up is allowed only while the `user` table is empty (a `hooks.before` on `/sign-up/email`,
  enforced on the server); afterwards it returns 403. That first account becomes the admin
  (`promoteFirstAccount`). FEAT-14: every later account is a student the admin creates
  (`createStudentLogin` in `src/lib/auth.ts`, through Better Auth's own adapter and password hashing).
  A student signs in with a login (`src/lib/login.ts`: stored as `<login>@students.invalid`, the reserved
  domain); the sign-in field takes "login or email". The admin creates the account with an empty name; the
  app layout sends a student without a name to `/welcome` (`setOwnNameAction`).
- Roles (FEAT-14): `User.role` `admin` | `student`, read from the database on every request
  (`getCurrentUser`), never from the session cache. `requireAdmin()` → 403 `ForbiddenError` for a
  student; `requirePageAdmin()` sends a student to the dashboard. A password reset by the admin
  (`resetLoginPassword`) ends every session of that account.
- How server code gets the current user: `auth.api.getSession({ headers: await headers() })`
  wrapped once in `src/lib/auth.ts` as `requireUser()` (redirects / 401 when signed out).
- Better Auth's own tables are generated with its CLI — never hand-written.
- Redis is Better Auth's `secondaryStorage` (session lookups) and backs its rate limiter
  (`rateLimit.storage = "secondary-storage"`); sign-in/sign-up are rate-limited per IP.
  If Redis is down, auth falls back to the Postgres session — sign-in must still work.
- Every app table has a `userId`; services filter every query by it. FEAT-14: content is read through
  `readableCourse` / `readableExam` (`src/lib/access.ts`): the user's own, or a shared bank course
  (`courses.shared`) and its seeded exams. Writes stay owner-only (`userId`), and per-user rows
  (practice attempts, completions, exam attempts) are always filtered by the reader's `userId`.

## 6. Database (PostgreSQL + Prisma)

- Schema: `prisma/schema.prisma`; migrations only via `npx prisma migrate dev --name <change>`
  (never hand-edited, forward-only); seed in `prisma/seed.ts`.
- Primary keys: `String @id @default(cuid())`
- Timestamps: `createdAt` / `updatedAt` on every model, stored as `timestamptz`
- Delete: hard delete after a confirmation dialog; parent deletes cascade (`onDelete: Cascade`)
- Money: none in this app
- Tenancy: one admin who owns all content (the seeded bank and anything made by hand) and students who
  own only their attempts, completions and settings; every owned row carries `userId` (directly or
  through its course)
- Naming: models PascalCase singular, mapped to snake_case plural tables (`@@map`), fields
  camelCase mapped to snake_case columns (`@map`)

### Tables by feature

One `### NN <feature>` block per feature, in feature order:

```
### NN <feature>

| Model | Field | Type | Null | Default | Notes |
| --- | --- | --- | --- | --- | --- |
```

### 01 auth

Better Auth tables (`user`, `session`, `account`, `verification`) — generated by its CLI.

| Model | Field | Type | Null | Default | Notes |
| --- | --- | --- | --- | --- | --- |
| User | role | enum Role (`admin`, `student`) | no | `student` | FEAT-14; the first account is `admin` |
| UserSettings | userId | String | no | — | unique, FK user, cascade |
| UserSettings | examDate | Date | yes | null | real ACCA exam date (FEAT-05) |
| UserSettings | locale | enum Locale (`uz`, `ru`, `en`) | no | `uz` | interface language (FEAT-01) |

### 02 courses

| Model | Field | Type | Null | Default | Notes |
| --- | --- | --- | --- | --- | --- |
| Course | userId | String | no | — | FK user, cascade |
| Course | title | String | no | — | 1–120 chars |
| Course | description | String | yes | null | ≤ 500 chars |
| Course | shared | Boolean | no | false | FEAT-14: a seeded bank course every student reads |
| Module | courseId | String | no | — | FK course, cascade |
| Module | title | String | no | — | 1–120 chars |
| Module | notes | Text | no | "" | Markdown |
| Module | part | Int | yes | null | FEAT-12: course part of a seeded FA topic |
| Module | position | Int | no | — | order within the course; unique (courseId, position) |
| ModuleCompletion | userId, moduleId | String | no | — | unique (userId, moduleId); FK cascade |
| ModuleCompletion | completedAt | DateTime | no | now() | |

### 03 practice

| Model | Field | Type | Null | Default | Notes |
| --- | --- | --- | --- | --- | --- |
| Question | moduleId | String | no | — | FK module, cascade |
| Question | type | enum QuestionType (`SINGLE`, `MULTIPLE`, `NUMBER`, `TRUE_FALSE`, `WRITTEN`) | no | `SINGLE` | |
| Question | modelAnswer | Text | yes | null | `WRITTEN` only: Markdown model answer |
| Question | markingGuide | Json | yes | null | `WRITTEN` only: `[{ point, marks }]`, marks add up to `Question.marks` |
| Question | prompt | Text | no | — | |
| Question | marks | Int | no | 2 | 1–20; points for a fully correct answer |
| Question | caseId | String | yes | null | FK QuestionCase, cascade; set = a part of a case question |
| Question | externalId | String | yes | null | stable id from the data files (e.g. `FA-M01-A07`); unique per user; lets the seed run twice safely |
| Question | numberAnswer | Decimal(18,4) | yes | null | required for `NUMBER`, null for the others |
| Question | explanation | Text | yes | null | shown after answering |
| Question | commonMistakes | Json | yes | null | FEAT-10: `[{ answer, note }]` typical wrong numbers (NUMBER only) |
| Question | position | Int | no | — | order within the module |
| QuestionOption | questionId | String | no | — | FK question, cascade |
| QuestionOption | text | String | no | — | |
| QuestionOption | isCorrect | Boolean | no | false | rules per type in Integrity rules |
| QuestionOption | note | Text | yes | null | FEAT-10: why this option is wrong (null for correct options) |
| QuestionOption | position | Int | no | — | |
| QuestionCase | moduleId | String | no | — | FK module, cascade |
| QuestionCase | title | String | no | — | e.g. "Pine Co group" |
| QuestionCase | scenario | Text | no | — | Markdown (GFM tables) shown above every part |
| QuestionCase | position | Int | no | — | order within the module |
| QuestionCase | externalId | String | yes | null | e.g. `FA-M01-B1`; unique per user |
| PracticeAttempt | userId, questionId | String | no | — | FK cascade |
| PracticeAttempt | selectedOptionIds | String[] | no | `{}` | chosen options (one for SINGLE/TRUE_FALSE, several for MULTIPLE, empty for NUMBER); checked against the question's options in the service |
| PracticeAttempt | numberAnswer | Decimal(18,4) | yes | null | NUMBER questions only |
| PracticeAttempt | isCorrect | Boolean | no | — | stored at answer time |

### 04 mock-exams

| Model | Field | Type | Null | Default | Notes |
| --- | --- | --- | --- | --- | --- |
| MockExam | userId, courseId | String | no | — | FK cascade |
| MockExam | title | String | no | — | |
| MockExam | durationMinutes | Int | no | — | 1–300 |
| MockExam | passPercent | Int | no | 50 | |
| MockExam | kind | enum ExamKind (`MOCK`, `SECTION_TEST`, `TOPIC_TEST`) | no | `MOCK` | FEAT-09: section tests per group of modules; FEAT-12: `SECTION_TEST` = FA part tests, `TOPIC_TEST` = untimed test after a topic (duration 1440 = safety cap) |
| MockExam | externalId | String | yes | null | e.g. `FA-M01`; unique per user; `<id>#archived-<time>` once archived |
| MockExam | archivedAt | DateTime | yes | null | BUG-14-a: a replaced bank mock — hidden from lists, no new attempts, attempts kept |
| MockExamQuestion | mockExamId, questionId | String | no | — | unique pair; FK cascade |
| MockExamQuestion | position | Int | no | — | |
| MockExamQuestion | section | enum ExamSection (`A`, `B`, `C`) | no | `A` | case parts are in `B` or `C` |
| ExamAttempt | userId, mockExamId | String | no | — | FK cascade |
| ExamAttempt | startedAt / endsAt | DateTime | no | — | endsAt = startedAt + duration (server time) |
| ExamAttempt | submittedAt | DateTime | yes | null | null = in progress |
| ExamAttempt | score / total | Int | yes / no | — | in marks (sum of `Question.marks`); score set on submit |
| ExamAnswer | examAttemptId, questionId | String | no | — | unique pair; FK cascade |
| ExamAnswer | selectedOptionIds | String[] | no | `{}` | empty and `numberAnswer` null = unanswered |
| ExamAnswer | numberAnswer | Decimal(18,4) | yes | null | NUMBER questions only |
| ExamAnswer | textAnswer | Text | yes | null | WRITTEN questions only |
| ExamAnswer | awardedPoints | Int[] | no | `{}` | WRITTEN: indexes of the marking-guide points the owner awarded |
| ExamAnswer | marked | Boolean | no | true | false until a WRITTEN answer is self-marked |
| ExamAnswer | isCorrect | Boolean | no | false | |

### 08 lessons

| Model | Field | Type | Null | Default | Notes |
| --- | --- | --- | --- | --- | --- |
| ModuleLesson | moduleId | String | no | — | FK module, cascade |
| ModuleLesson | locale | enum Locale | no | — | unique (moduleId, locale) |
| ModuleLesson | body | Text | no | — | Markdown lesson (seeded from `prisma/data/<paper>/lessons/<area>.<locale>.md`) |
| QuestionTranslation | questionId + locale | String + enum Locale | no | — | unique (questionId, locale); FK question, cascade — FEAT-11 |
| QuestionTranslation | prompt / explanation / modelAnswer | Text | explanation, modelAnswer yes | — | translated text; numbers must match the English (data test) |
| QuestionTranslation | markingGuide / commonMistakes | Json | yes | — | translated point texts / mistake notes, same order and count as English |
| OptionTranslation | optionId + locale | String + enum Locale | no | — | unique (optionId, locale); FK option, cascade; `text`, `note` |
| CaseTranslation | caseId + locale | String + enum Locale | no | — | unique (caseId, locale); FK case, cascade; `title`, `scenario` |
| Course / Module / MockExam | titleI18n | Json | yes | — | `{ ru, uz }` titles for seeded rows; read with `localTitle` — FEAT-11 |

### Integrity rules (HARD)

- Options per question type (validated in the service, in a transaction):
  `SINGLE` 2–6 options, exactly one correct · `MULTIPLE` 3–6 options, at least two correct ·
  `TRUE_FALSE` exactly two options (True, False — labels translated in the UI), one correct ·
  `NUMBER` no options and a `numberAnswer` · `WRITTEN` no options, a `modelAnswer` and a
  `markingGuide` whose marks add up to the question's marks.
- Marking is all or nothing: MULTIPLE is correct only when the chosen set equals the correct
  set; NUMBER is correct only when the answer (spaces, commas and `$` removed) equals
  `numberAnswer`. One shared function in `src/lib/` marks both practice and exam answers.
- Question import saves every row in one transaction or none.
- A case's parts all live in the case's module; a mock exam that contains one part contains
  every part of that case, in order, in Section B.
- Scores are marks: a question scores its `marks` when fully correct, otherwise 0. A WRITTEN
  answer scores the sum of the awarded guide points; the attempt's score is final once every
  WRITTEN answer is marked. The
  attempt's `total` is the sum of the exam's question marks; pass = score ÷ total ≥ `passPercent`.
- Seeding is idempotent: rows with an `externalId` are updated, never duplicated.
- FEAT-15: a private mock set (`PRIVATE_SETS` in the question-bank schema, e.g. `prisma/data/fa-new`, exam ids `FA-N…`)
  is seeded into its own admin course with `shared = false`; it uses the paper's exam format and translations, and
  is listed only by `listMockExams(…, "private")` (the shared list excludes the `FA-N` prefix, keeping exams with no
  externalId).
- Every write checks the row belongs to the current user (via `userId` or its course); every read
  allows the user's own rows or the shared bank (FEAT-14), never another user's attempts or progress.
- A mock exam only contains questions from modules of its own course.
- The exam timer is server-authoritative: answers saved after `endsAt` are rejected; an
  attempt past `endsAt` is submitted with the answers saved so far.
- `score` and `isCorrect` are computed on the server at answer/submit time and stored, so
  past results stay stable if a question is edited later.
- Deleting a course cascades to its modules, questions, options, attempts and mock exams.

### Migrations log

Dated, newest first: what changed and which feature asked for it.

- 2026-12-15 `20261215150401_archived_mocks` — `mock_exams.archived_at` (timestamptz, null): a replaced bank mock, hidden but keeping its attempts — BUG-14-a
- 2026-12-15 `20261215142723_admin_and_students` — enum `Role`, `user.role` (default `student`; the oldest account set to `admin`), `courses.shared` (Boolean; set for seeded courses, kept by the seed) — FEAT-14
- 2026-12-15 `20261215054844_statement_questions` — `QuestionType` value `PROFORMA`, `questions.proforma` (Json), `question_translations.proforma` (Json), `exam_answers.row_answers` (text[]) — FEAT-13
- 2026-12-12 `20261212062342_topics_and_topic_tests` — `modules.part` (Int, null), `ExamKind` value `TOPIC_TEST` — FEAT-12
- 2026-12-09 `20261209151154_content_translations` — `question_translations`, `option_translations`, `case_translations` (unique per row + locale, cascade); `title_i18n` (Json) on courses, modules, mock_exams — FEAT-11
- 2026-12-09 `20261209145757_common_mistakes` — `questions.common_mistakes` (Json) — FEAT-10
- 2026-12-09 `20261209145746_mistake_notes` — `question_options.note` (Text) — FEAT-10
- 2026-12-09 `20261209144629_exam_kind` — enum `ExamKind`, `mock_exams.kind` (default MOCK) — FEAT-09
- 2026-12-09 `20261209142657_lessons` — `module_lessons` (unique module_id + locale, cascade from module) — FEAT-08
- 2026-12-07 `20261207145804_mock_exams` — enum `ExamSection`; `mock_exams`, `mock_exam_questions` (unique exam + question), `exam_attempts`, `exam_answers` (unique attempt + question); cascades from user, course, question — FEAT-04
- 2026-12-07 `20261207141031_practice` — enum `QuestionType`; `questions` (incl. marks, case, WRITTEN fields, `external_id` unique), `question_options` (unique question + position), `question_cases`, `practice_attempts` — FEAT-03
- 2026-12-07 `20261207123658_courses` — `courses`, `modules` (unique course_id + position), `module_completions` (unique user_id + module_id); cascades from user and course — FEAT-02
- 2026-12-07 `20261207113752_auth` — Better Auth tables (`user`, `session`, `account`; generated with the `auth` CLI 1.7.30) + `user_settings` with enum `Locale` — FEAT-01

## 7. Redis

- One client in `src/lib/redis.ts`; keys namespaced `acca:<feature>:<entity>:<id>`.
- Every key has a TTL unless the registry below says otherwise.
- Redis is a cache — Postgres stays the source of truth; code must work after a Redis flush.

| Key pattern | TTL | Purpose | Feature |
| --- | --- | --- | --- |
| Better Auth secondary-storage keys (set by Better Auth, prefixed `acca:auth:`) | session expiry | session cache | FEAT-01 |
| Better Auth rate-limit keys (prefixed `acca:auth:`) | rate-limit window | sign-in / sign-up rate limiting | FEAT-01 |

## 8. Endpoint registry (living)

Updated by the build with every Route Handler or Server Action it adds; checked before adding
one (reuse over duplicate).

| Kind | Name / path | Auth | Feature | Purpose |
| --- | --- | --- | --- | --- |
| Route Handler | `GET/POST /api/auth/[...all]` (Better Auth) | public (sign-up closed after the first account; sign-in rate-limited) | FEAT-01 | sign-up, sign-in, sign-out, session |
| Server Action | `createStudentAction` (`src/features/admin/actions.ts`) | admin (403 student) | FEAT-14 | create a student account: login + password ≥ 8 (`emailTaken` = login taken) |
| Server Action | `resetStudentPasswordAction` | admin (403 student) | FEAT-14 | set a student's new password; their sessions end |
| Server Action | `setLocaleAction` (`src/features/auth/actions.ts`) | public; saves to UserSettings when signed in | FEAT-01 | switch interface language |
| Server Action | `setOwnNameAction` | signed in | FEAT-14 | the user's own name (asked once at a student's first sign-in) |
| Server Action | `createCourseAction`, `updateCourseAction`, `deleteCourseAction` (`src/features/courses/actions.ts`) | admin (403 student, FEAT-14) | FEAT-02 | course CRUD (delete cascades) |
| Server Action | `createModuleAction`, `updateModuleAction`, `deleteModuleAction`, `moveModuleAction` | admin (403 student, FEAT-14) | FEAT-02 | module CRUD and ordering |
| Server Action | `setModuleCompletedAction` | owner | FEAT-02 | mark a module complete / not complete |
| Server Action | `createQuestionAction`, `updateQuestionAction`, `deleteQuestionAction` (`src/features/practice/actions.ts`) | admin (403 student, FEAT-14) | FEAT-03 | question CRUD (four types) |
| Server Action | `answerQuestionAction` | owner | FEAT-03 | mark on the server, save PracticeAttempt, return feedback |
| Server Action | `previewImportAction`, `confirmImportAction` (FormData: moduleId, file ≤ 2 MB) | admin (403 student, FEAT-14) | FEAT-03 | question import preview / all-or-nothing save |
| Route Handler | `GET /api/questions/import-template` | admin (401 signed out, 403 student — BUG-14-b) | FEAT-03 | .xlsx import template |
| Server Action | `createMockExamAction`, `updateMockExamAction`, `deleteMockExamAction` (`src/features/mock-exams/actions.ts`) | admin (403 student, FEAT-14) | FEAT-04 | mock exam CRUD (questions only from the exam's course; question set locked once attempts exist) |
| Server Action | `startAttemptAction` | owner | FEAT-04 | resume the running attempt or start one with a server-side `endsAt` |
| Server Action | `saveAnswerAction` | owner; rejected after `endsAt` (`attemptClosed`) | FEAT-04 | save one answer during an attempt |
| Server Action | `submitAttemptAction` | owner | FEAT-04 | score the attempt (all or nothing); idempotent |
| Server Action | `markWrittenAnswerAction` | owner; submitted attempts only | FEAT-04 | self-mark a written answer against its guide, rescore |
| Server Action | `setExamDateAction` (`src/features/dashboard/actions.ts`) | owner | FEAT-05 | set or clear `UserSettings.examDate` ("YYYY-MM-DD" or null) |
