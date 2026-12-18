# Memory

Knowledge from earlier builds and solves, so future work doesn't re-learn or re-litigate it.
Written after a build or solve, new knowledge only. Architectural decisions go to
`architecture.md` → Decisions log instead (developer approves).

## Patterns

Reusable patterns proven in this codebase — name, where it lives, when to use it. Update an
entry instead of duplicating it.

- Forms: shadcn `Field`/`FieldError` + react-hook-form + the feature's Zod schema; Zod messages are
  next-intl keys (`validation.*`) translated in the component (`SignInForm.tsx`). The current shadcn
  registry has no `form` component — `field` replaces it.
- Server code that touches Redis wraps every call and falls back (`src/lib/auth-storage.ts`); the ioredis
  client fails fast (`enableOfflineQueue: false`, `maxRetriesPerRequest: 1`).
- E2E: Playwright starts `next dev` on :3100 against the `acca_test` database; global setup runs
  `prisma migrate deploy` and empties only `acca_test` (hard-guarded). `prisma migrate reset` is
  refused for AI agents by Prisma 7 — do not use it.
- Reordering rows with a unique (parent, position): park the moved row at -1, then swap, inside one
  transaction (`moveModule` in `src/features/courses/service.ts`).
- Server Actions return error keys (`validation`, `unauthorized`, `notFound`, `generic`) that the UI translates
  under `<feature>.errors.*`; services throw `NotFoundError` for missing or other-user rows.
- `notFound()` on a streamed route (one with loading.tsx) returns status 200 with the not-found screen; e2e tests
  assert the screen, not the status. `src/app/not-found.tsx` is translated.
- The variable name `module` is banned by Next's ESLint rule (`no-assign-module-variable`); use `courseModule`.
- Shared UI used by several features lives in `src/components/` (ConfirmDeleteButton, Markdown); features never
  import each other's components. Shared button texts are in the `common` message namespace.
- Practice never sends correct answers to the client: `getPracticeQuestions` selects options without `isCorrect`;
  `answerQuestion` marks on the server with `src/lib/marking.ts` and only then returns the answer.
- Import parsing is split: `parseImportRows` (pure, `schema.ts`, tested on string tables) and `readTable`
  (exceljs, `service.ts`). exceljs types want its own Buffer (= ArrayBuffer): pass `new Uint8Array(bytes).buffer`.
- Server Action uploads above 1 MB need `experimental.serverActions.bodySizeLimit` (set to 3mb for the 2 MB import).
- shadcn Select's trigger height comes from `data-[size=default]:h-8`; override with `data-[size=default]:h-11`.
- Better Auth rate limit is on in dev too: more than 3 sign-ins per 10 s from one IP → 429; keep e2e
  sign-ins few.

- Mock exam timing: the server stores `endsAt`; the client countdown adds the server/client clock offset from
  `serverNow`. Expired attempts are submitted whenever they are next read (`getAttemptSession`, `getAttemptResult`,
  `startAttempt`), so no background job is needed.
- Autosave indicator: only show "Saved" when the pending queue is empty — a slower earlier save can otherwise report
  "Saved" while a newer edit still waits (found by the mock-exam e2e test).
- E2E data the UI cannot create (WRITTEN questions) is inserted with `pg` by `insertWrittenCase` in `test/e2e/helpers.ts`.
- Prettier: `.prettierrc.json` sets `printWidth: 120`; `.prettierignore` skips generated shadcn/Prisma files.
- Scripts outside Next that import `server-only` code run with `tsx --conditions=react-server` (the seed).
- The seed updates options in place by (question, position) so option ids — referenced by practice and exam answers —
  survive a re-seed; mocks with attempts keep their question set.
- Pass/fail is always `isPassed` (exact score ÷ total vs passPercent) — never compare the rounded percentage.
- Shared UI text helpers that both practice and mock exams need live in `src/lib/` (e.g. `optionLabel`).
- Prisma transactions default to 5 s; against Neon from a Vercel build, give batch transactions an explicit timeout
  (the seed uses 100 operations per batch, 120 s).
- Percentages and pass/fail live in `src/lib/percent.ts` (`percentOf`, `isPassed`); courses and mock exams re-export them.
- Values that depend on the browser's local date (exam countdown) are computed client-side with
  `useSyncExternalStore(noSubscribe, () => localDate(new Date()), () => null)` — no hydration mismatch, no effect.
- E2E specs share one owner: a spec that needs a clean slate resets the owner's rows with `pg` (dashboard spec), and
  forms pick their own course explicitly instead of relying on a single-course default.
- Seeded study content per language lives in its own table keyed by locale (`ModuleLesson`) and falls back to English;
  the three language files of one lesson must share the same heading outline (`lessonErrors`).
- Lesson Markdown starts with "# Title"; the page strips it (`splitLessonTitle`) so there is one h1, and shows the
  localised title under the module title.
- The learning path is derived, not stored: a section test's modules are the modules of its questions; it is placed
  after the last of them (`buildLearningPath`). Dashboard "Continue" reuses it through the courses service.
- Data-file edits are inserted textually after the `"correct"` line (the JSON files are hand-formatted; a full
  re-serialise would rewrite every line). Mistake text is checked by the data-file tests, never trusted blindly.
- "Why wrong" logic lives once in `src/lib/mistakes.ts` and is used by practice and exam results.

## Decisions

Small implementation decisions — decision, why, date.

- `cacheComponents: false` in next.config — every page is per-request (session, locale cookie); 2026-12-07.
- `agentRules: false` and `experimental.agentUpgrade: false` — Next 16 would otherwise write its own block into
  AGENTS.md; 2026-12-07.
- Prisma 7 needs a driver adapter: `@prisma/adapter-pg` + `pg` (Prisma's own packages); client generated to
  `src/generated/prisma` (git-ignored, `postinstall: prisma generate`); 2026-12-07.
- Better Auth schema generated with the `auth` CLI (the package formerly `@better-auth/cli`) from a minimal
  config, because the CLI cannot load files importing `server-only`; 2026-12-07.
- Language is a cookie (`NEXT_LOCALE`) read by `src/i18n/request.ts`; sign-in copies `UserSettings.locale`
  into it, the switch writes both; 2026-12-07.
- Generated Dialog and AlertDialog overlays come with a backdrop blur
  (tracked in BUG-01-c); 2026-12-07.
- Question `external_id` is unique globally (single-user app), which satisfies "unique per user"; 2026-12-07.
- RHF in React 19 lint: use `useWatch`, not `form.watch` (react-hooks/incompatible-library); 2026-12-07.
- Generated shadcn files are excluded from ESLint (they are never hand-edited); 2026-12-07.
- Mock exam random draw = N single questions (Section A) + K whole cases; a case with a WRITTEN part goes to Section C,
  other cases to B (`orderExamQuestions`); 2026-12-07.
- Once a mock exam has attempts its question set and course are locked (title, duration, pass mark still editable),
  so past results stay stable without copying questions into attempts; 2026-12-07.
- Results page and attempt history read sections from `MockExamQuestion`, answers from `ExamAnswer`; an empty written
  answer scores 0 and needs no self-marking; 2026-12-07.
- Content translations (FEAT-11) live in `prisma/data/<paper>/i18n/<ru|uz>/mock-NN.json` keyed by question/case id; the
  data test rejects a file whose numbers differ from the English per field, so keep "$36,000" style and decimal dots
  ("0.75", not "0,75") in ru/uz text. A missing file means English fallback; 2026-12-09.
- Seeded titles keep English `title` (seed idempotency, edit forms) and add `title_i18n`; read with `titleTranslation`
  and render `{title}<Translation text={titleTr} />` (breadcrumbs English only); 2026-12-10.
- Developer rule (2026-12-10): seeded study content is ALWAYS shown in English with the uz/ru translation underneath
  (never replaced, no toggle). Services return English fields + `…Tr` / `translation`; notes are `Bilingual[]`.
  Wrap the English in `<Original>` / `lang={englishIf(tr)}` so it is read as English (BUG-11-a).
- FA is laid out by topic (FEAT-12): `prisma/data/fa/topics.json` maps every question/case id to a chapter topic; a new
  FA question must be added there too or the seed refuses the bank. Extra questions live in `topic-questions.json`
  (id `FA-M00-A..`, translations `i18n/<ru|uz>/mock-00.json`); FR has no topics.json and keeps areas; 2026-12-12.
- Vercel build runs `migrate deploy` + seed BEFORE the new code goes live: a new enum value written by the seed breaks
  the still-serving old deployment (Prisma "Value not found in enum") for ~10 min. Ship a new enum value in one
  release and seed data that uses it in the next, or accept the window and warn the developer; 2026-12-15.
- FEAT-14 (2026-12-15): roles come from `user.role` in the database (read per request in `getCurrentUser`), so a role
  change needs no new session. Students see the bank through `courses.shared`, which the seed sets on every run; a
  course made by hand is never shared. A server action's `revalidatePath` re-renders the page under an open dialog —
  the "New student" dialog lives in the page header so the shown-once password is not lost. The e2e
  `students.e2e-spec.ts` seeds the bank itself (idempotent) and signs the student in through the API; a student created
  by the admin starts in Uzbek (no cookie at creation), which the sign-in hook copies into `NEXT_LOCALE`.
- FEAT-14 change (2026-12-15): students sign in with a login stored as `<login>@students.invalid` (Better Auth only
  knows emails; `.invalid` can never receive mail). Convert with `loginToEmail` / `displayLogin` (`src/lib/login.ts`)
  wherever a login is typed or shown; the name is read from the DB in `getCurrentUser`, so `/welcome` takes effect at once.
- FEAT-15 (2026-12-18): new FA mocks are written as trilingual Python specs and built into `prisma/data/fa-new`
  (mock + i18n) by scratch generators (`gen/new/lib.py`, `run.py`, `nNNa.py` Section A, `nNNb.py` Section B reusing
  `gen/b2*.py`). The generators live in the session scratchpad, not the repo — the JSON files are the source of truth.
  The data test rejects any Section A prompt copied from the shared FA bank. In Prisma, `NOT { startsWith }` drops rows
  whose column is NULL — add `OR: [{ col: null }, { NOT: … }]`.
