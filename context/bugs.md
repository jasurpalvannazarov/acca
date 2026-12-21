# Bugs

Every bug for this app. `/review` adds bugs, `/solve` fixes them, the developer decides
`wont-fix`. Newest first. Block format: `AGENTS.md` §3.

| Bug | Feature | Severity | Status |
| --- | --- | --- | --- |
| BUG-15-a | FEAT-15 | important | open |
| BUG-14-c | FEAT-14 | minor | solved |
| BUG-14-b | FEAT-14 | minor | solved |
| BUG-14-a | FEAT-14 | important | solved |
| BUG-13-b | FEAT-13 | minor | solved |
| BUG-13-a | FEAT-13 | important | solved |
| BUG-12-a | FEAT-12 | important | solved |
| BUG-11-a | FEAT-11 | minor | solved |
| BUG-10-a | FEAT-10 | minor | wont-fix |
| BUG-09-b | FEAT-09 | minor | solved |
| BUG-09-a | FEAT-09 | minor | solved |
| BUG-08-b | FEAT-08 | minor | solved |
| BUG-08-a | FEAT-08 | minor | solved |
| BUG-05-b | FEAT-05 | minor | solved |
| BUG-05-a | FEAT-05 | minor | solved |
| BUG-06-a | FEAT-06 | critical | solved |
| BUG-04-f | FEAT-04 | minor | solved |
| BUG-04-e | FEAT-04 | important | solved |
| BUG-04-d | FEAT-04 | important | solved |
| BUG-03-c | FEAT-03 | minor | solved |
| BUG-01-d | FEAT-01 | minor | solved |
| BUG-04-c | FEAT-04 | minor | solved |
| BUG-04-b | FEAT-04 | minor | solved |
| BUG-04-a | FEAT-04 | minor | solved |
| BUG-03-b | FEAT-03 | minor | wont-fix |
| BUG-03-a | FEAT-03 | minor | wont-fix |
| BUG-02-b | FEAT-02 | minor | solved |
| BUG-02-a | FEAT-02 | minor | solved |
| BUG-01-c | FEAT-01 | minor | solved |
| BUG-01-b | FEAT-01 | minor | wont-fix |
| BUG-01-a | FEAT-01 | minor | wont-fix |

<!-- Bug blocks go below this line, newest first. -->

### BUG-15-a — In the new FA mocks the correct answer is almost always the first option

- Feature: FEAT-15 · Capability: Data: `prisma/data/fa-new/mock-01..10.json` — 10 new mocks, all questions new (not copies of the FA bank), specimen format (A 35 × 2 marks; B: Q36 consolidation, Q37 accounts preparation as statements marked per line, structures and task types varied as in FEAT-13), with ru/uz translations and "why wrong" notes; the data tests check format, marks, answers and translations
- Severity: important
- Status: open
- Found: 2026-12-21 by /review
- Where: `prisma/data/fa-new/mock-01..10.json` (+ `i18n/ru|uz/mock-NN.json`), Section A `correct`; the exam UI shows options in the stored order (no shuffling in `src/`)
- Expected: like a real exam (and like the shared FA bank, e.g. FA mock 1: correct answers spread over A–D), the position of the correct option gives no hint
- Actual: of the 122 single-choice questions, 120 have the correct answer in position A (`correct: [0]`); all 12 two-answer questions are `[0, 1]`; Q36/Q37 multi parts too. After a few questions the learner can score full marks by always picking A, so the mocks stop measuring knowledge. The data test does not check the spread
- Decision: needed — where to fix: (1) reorder the options in the data files once, with a fixed seed so every mock gets a mixed A–D spread, moving `optionNotes` and the ru/uz option texts and notes with them, plus a data test for the spread (recommended: matches the shared bank, no UI change); or (2) shuffle the options per attempt in the exam UI (changes behaviour for all mocks and the result review). Note: new mock 1 already has an attempt, so a reorder archives its old version (BUG-14-a rule) and the attempt stays readable

### BUG-14-c — The students list shows "Failed" for a result whose written answers are not marked yet

- Feature: FEAT-14 · Capability: Admin sees the list of students and each student's mock and test results (exam, date, score, pass/fail), opening any result read-only
- Severity: minor
- Status: solved
- Found: 2026-12-15 by /review
- Where: `src/features/admin/service.ts` (`listStudents`, the `last` attempt) and `src/features/admin/components/StudentList.tsx` ("Last result")
- Expected: like the student's results table (`StudentResultsTable`, "Written answers not marked"), an FR attempt with written answers still to self-mark is shown as pending, not as passed or failed
- Actual: `listStudents` does not select unmarked answers, so "Last result" shows the provisional score with "Failed" (written parts count 0 until marked), while the student's own page says "Written answers not marked"
- Fix: `listStudents` selects the newest attempt's unmarked answers; `StudentRow.last.pending`; the list shows "Written answers not marked" instead of pass/fail. Regression: admin service spec "marks the newest result pending…" (failed before) (2026-12-15)

### BUG-14-b — A student can still download the question import template

- Feature: FEAT-14 · Capability: A student cannot change content: no create, edit, delete or import buttons, and the server refuses such actions (403); admin pages and actions refuse a student
- Severity: minor
- Status: solved
- Found: 2026-12-15 by /review
- Where: `src/app/api/questions/import-template/route.ts` (`requireUser()`)
- Expected: the template belongs to question import, an admin-only tool: a student gets 403 like the import actions
- Actual: any signed-in account, a student included, gets the .xlsx (200). Nothing leaks (the template holds no data), but the rule "admin tools refuse a student" is not kept here
- Fix: `src/app/api/questions/import-template/route.ts` uses `requireAdmin()`; a student gets 403 `Forbidden` in the envelope. Regression: route spec "refuses a student with 403…" (failed before) (2026-12-15)

### BUG-14-a — Re-seeding a changed bank exam deletes every student's attempts at it

- Feature: FEAT-14 · Capability: Shared bank: a student sees the seeded FA and FR courses, modules, lessons, mock exams and section, part and topic tests read-only; their practice answers, completions, exam attempts, results, dashboard and settings are their own and never visible to another student
- Severity: important
- Status: solved
- Found: 2026-12-15 by /review
- Where: `src/features/question-bank/service.ts` (`upsertMocks`): an attempted bank mock whose question set changed is `db.mockExam.delete`d and seeded fresh (section, part and topic tests with attempts are left alone by `upsertExam`)
- Expected: a student's attempts and results stay theirs; changing the bank (e.g. a fix like BUG-13-a that swaps questions) does not silently erase other people's history
- Actual: the rule was decided on 2026-12-15 (FEAT-13) for the single owner: "no old version is kept — the exam is removed with its attempts". With students, one bank change to a mock deletes every student's attempts and results at that mock on the next deploy, with no warning to them or to the admin. The developer must decide again now that the attempts are not only theirs (e.g. keep the old exam for students who sat it, or keep attempts and re-point them)
- Decision: what happens to attempts when a bank mock changes, now that students share it → archive the old mock (recommended): hidden from lists and the learning path, no new attempts, every attempt and result kept — developer, 2026-12-15
- Fix: `mock_exams.archived_at` (migration `20261215150401_archived_mocks`); `upsertMocks` archives instead of deleting (externalId freed as `<id>#archived-<time>`, no "-V" so `removeOldVersions` skips it); `listMockExams` and the learning path skip archived mocks, `startAttempt` refuses them, the exam and results pages hide "Start" and explain the replacement. Regression: question-bank service spec "archives an attempted mock…" (failed before), mock-exams service spec "an archived (replaced) bank mock…"; vitest 247, playwright 47 (2026-12-15)

### BUG-13-b — Lint warning: unused import `pairNotes` in the mock-exams service

- Feature: FEAT-13 · Capability: Marking: each line is correct when the typed figure equals the answer (sign ignored, commas allowed); points = sum of the marks of correct lines; results show your figure, the correct figure and a tick per line, with the workings
- Severity: minor
- Status: solved
- Found: 2026-12-15 by /review
- Where: `src/features/mock-exams/service.ts:5`
- Expected: `npm run lint` is clean (0 problems)
- Actual: `5:38 warning 'pairNotes' is defined but never used @typescript-eslint/no-unused-vars`
- Fix: removed the unused `pairNotes` import (`src/features/mock-exams/service.ts:5`); `npm run lint` reports 0 problems (2026-12-15)

### BUG-13-a — Cash-flow pro forma has no "Finance costs" line, so its lines do not add up to "Cash generated from operations"

- Feature: FEAT-13 · Capability: FA mocks 2–10 Section B rewritten in the same format, with ru/uz translations; replaced seeded parts that no exam uses are removed
- Severity: important
- Status: solved
- Found: 2026-12-15 by /review
- Where: `prisma/data/fa/mock-02.json`, `mock-06.json`, `mock-10.json` — question 37 (`FA-M0n-B2-7`), and the ru/uz files `prisma/data/fa/i18n/{ru,uz}/mock-02|06|10.json`; generator `b2cf.py`
- Expected: as in the ACCA indirect-method pro forma, the lines between "Profit before tax" and "Cash generated from operations" add up to it — the finance costs added back have their own line (here 16 / 12 / 20), and that line is marked like the others
- Actual: the statement lists profit before tax, depreciation, profit/loss on disposal and the three working-capital lines, then "Cash generated from operations". Only the workings add back the finance costs. Mock 2: 210 + 90 − 12 − 25 + 10 + 18 = 291, but the answer is 307. A student who follows the visible lines and types 291 loses the mark. The same gap is in mock 6 (258) and mock 10 (422)
- Decision: which line goes so question 37 stays at 15 marks → remove the "Cash generated from operations" subtotal (recommended) — developer, 2026-12-15
- Fix: mocks 2, 6 and 10 (en + ru/uz labels) — a "Finance costs" line (16 / 12 / 20, 1 mark) right after "Profit before tax"; the "Cash generated from operations" line is removed, so the lines add up to "Net cash from operating activities" (mock 2: 210 + 16 + 90 − 12 − 25 + 10 + 18 − 16 − 41 = 250). The question ids stay, so attempts are kept. Regression: schema spec "FA cash-flow statements (BUG-13-a)" (failed before, passes after); e2e question-bank 12/12 (2026-12-15)

### BUG-12-a — A topic test cannot be edited, and a changed duration makes it end without a timer

- Feature: FEAT-12 · Capability: Topic test after each topic: about 10 questions of that topic, no timer, results with explanations; retakes allowed
- Severity: important
- Status: solved
- Found: 2026-12-14 by /review
- Where: `src/features/mock-exams/schema.ts` (`mockExamInputSchema.durationMinutes` max 300), `MockExamRows` edit link, `/mock-exams/[examId]/edit`, `ExamSession` (`untimed`)
- Expected: a topic test (19 in the Topic tests list) can be renamed or re-picked like any exam, and stays untimed
- Actual: its stored duration is 1440 (the safety cap), so the edit form fails validation with "durationInvalid" and nothing can be saved. If the owner lowers the duration to save, the test still shows "No time limit" but the server closes the attempt at the new end time — the answers are submitted without any warning
- Decision: fix → remove "Edit" for topic tests; the server refuses the edit (they are kept by the seed) — developer, 2026-12-14
- Fix: `ReadOnlyExamError` in `getMockExamForEdit` / `updateMockExam` for `TOPIC_TEST` (action error "readOnly"); no edit button in `MockExamRows` and on the test page; `/mock-exams/[id]/edit` redirects to the test. Regression: mock-exams service spec "refuses to edit a topic test…", e2e "a topic test has no edit button…" (2026-12-14)

### BUG-11-a — English study text is not marked as English for screen readers

- Feature: FEAT-11 · Capability: Practice, exam screen and results show the English text with its translation in the current language underneath (no toggle); in English only the original shows
- Severity: minor
- Status: solved
- Found: 2026-12-10 by /review
- Where: `src/components/Translation.tsx` and the English text it sits under (`PracticeSession.tsx`, `ExamQuestionView.tsx`, `ResultQuestionItem.tsx`, `LearningPathList.tsx`, titles in course, module and exam pages)
- Expected: in a uz/ru interface (`<html lang="uz|ru">`) the English prompt, options, case and titles carry `lang="en"`, so a screen reader reads them with an English voice (WCAG 3.1.2, Language of Parts); the title and its translation are read as two phrases
- Actual: the English text has no `lang`, so it is read with the uz/ru voice. The heading's text joins the title and its translation without a space ("…financial reportingA. Контекст…"); the removed "English original" disclosure used to set `lang="en"`
- Fix: `src/components/Translation.tsx` — `Translation`/`MarkdownTranslation` carry the interface `lang` and start with a space; new `Original` and `englishIf` mark seeded English text that has a translation `lang="en"` (titles, prompts, options, case scenarios, mistake notes, explanations, model answers; previous/next module links also got their translation). Text without a translation (the owner's own) keeps the page language. Regression: e2e "study content stays in English with the translation underneath (FEAT-11)" checks the h1 reads "… reporting A. Контекст …" and the `lang` of both parts; failed before the fix, passes after; playwright 39/39 (2026-12-10)

### BUG-10-a — Order of "why wrong" and "correct answer" in the feedback panel

- Feature: FEAT-10 · Capability: Practice feedback shows the note for the option(s) the owner chose
- Severity: minor
- Status: wont-fix
- Found: 2026-12-09 by design-check
- Where: `PracticeSession.tsx`, `ResultQuestionItem.tsx` (feedback panel)
- Expected: a clear hierarchy in the feedback panel
- Actual: your answer → why wrong → correct answer → explanation. A) keep this order (mistake → fix) · B) correct answer first, `gap-2`. Recommendation: A.
- Decision: A — keep; the developer's standing instruction "всё по рекомендациям" (2026-12-09)
- Fix: none — kept as is by decision (2026-12-09)

### BUG-09-b — Course mocks hidden when the course has no modules

- Feature: FEAT-09 · Capability: Course page shows the path
- Severity: minor
- Status: solved
- Found: 2026-12-09 by design-check
- Where: `src/app/(app)/courses/[courseId]/page.tsx`
- Expected: the course's full mocks always appear after the path
- Actual: an empty course showed only the module empty state. A) show the mocks section whenever there are mocks · B) keep. Recommendation: A.
- Decision: A — the developer's standing instruction "всё по рекомендациям" (2026-12-09)
- Fix: the page renders the module empty state and `LearningPathList` (mocks only) together; courses e2e pass (2026-12-09)

### BUG-09-a — Next step marked only by a small badge

- Feature: FEAT-09 · Capability: Nothing is locked: every step is a link; the next recommended step is highlighted
- Severity: minor
- Status: solved
- Found: 2026-12-09 by design-check
- Where: `src/features/courses/components/LearningPathList.tsx`
- Expected: the recommended step is easy to find on a long path
- Actual: only a secondary badge marked it. A) badge + accent left rule on the row · B) badge only. Recommendation: A.
- Decision: A — the developer's standing instruction "всё по рекомендациям" (2026-12-09)
- Fix: `border-l-2 border-l-primary` on the next row (module, test or mock); design lint 0 (2026-12-09)

### BUG-08-b — Lesson subtitle sat inside the page h1

- Feature: FEAT-08 · Capability: Module reading view shows the lesson in the interface language
- Severity: minor
- Status: solved
- Found: 2026-12-09 by design-check
- Where: `src/app/(app)/courses/[courseId]/modules/[moduleId]/page.tsx`
- Expected: one clean h1 per page (ui.md §1, a11y)
- Actual: the localised lesson title was a span inside the h1. A) a muted paragraph under the h1 · B) keep. Recommendation: A.
- Decision: A — the developer's standing instruction "всё по рекомендациям" and "go in order without stopping" (2026-12-09)
- Fix: subtitle is a `<p class="text-lg text-muted-foreground">` below the h1; e2e lesson test asserts one h1 (2026-12-09)

### BUG-08-a — Lesson tables were held to the text measure

- Feature: FEAT-08 · Capability: Module reading view shows the lesson in the interface language
- Severity: minor
- Status: solved
- Found: 2026-12-09 by design-check
- Where: `src/components/Markdown.tsx`
- Expected: numeric example tables readable without sideways scrolling on desktop
- Actual: the whole Markdown block was `max-w-prose`. A) text blocks keep the measure, tables widen (`max-w-4xl`) · B) keep. Recommendation: A.
- Decision: A — the developer's standing instruction "всё по рекомендациям" (2026-12-09)
- Fix: `max-w-prose` moved onto paragraphs, lists and quotes; tables up to `max-w-4xl` with `overflow-x-auto`; design lint 0, screenshot checked (2026-12-09)

### BUG-05-b — Dashboard empty-state panel padding differs from the other panels

- Feature: FEAT-05 · Capability: Empty states for a new account
- Severity: minor
- Status: solved
- Found: 2026-12-09 by design-check
- Where: `src/features/dashboard/components/EmptyDashboard.tsx` (`p-8`)
- Expected: one consistent panel rhythm on the page (ui.md §1 calm density)
- Actual: the empty state uses `p-8`, the countdown and lists `p-5 md:p-6`. A) standardise the empty state to `p-6` · B) leave as is. Recommendation: A.
- Decision: A / B? → the developer named the bug without choosing; recommended A applied (2026-12-09)
- Fix: empty-state panel uses `p-5 md:p-6` like the countdown and lists; design lint 0, dashboard unit + e2e pass (2026-12-09)

### BUG-05-a — Countdown number is as large as the page title

- Feature: FEAT-05 · Capability: Exam countdown
- Severity: minor
- Status: solved
- Found: 2026-12-09 by design-check
- Where: `src/features/dashboard/components/ExamCountdown.tsx` (days-left `text-3xl`)
- Expected: a clear title hierarchy (ui.md §1)
- Actual: the days-left number is `text-3xl`, the same size as the page `h1`. A) `text-2xl` semibold, keep the muted label · B) keep, the countdown is the focal point. Recommendation: A.
- Decision: A / B? → the developer named the bug without choosing; recommended A applied (2026-12-09)
- Fix: days-left number and "Exam day" use `text-2xl` (page h1 stays `text-3xl`); design lint 0, dashboard unit + e2e pass (2026-12-09)

### BUG-06-a — Production seed fails: batch transaction exceeds Prisma's 5 s timeout on Neon

- Feature: FEAT-06 · Capability: Seed (`npm run seed`)
- Severity: critical
- Status: solved
- Found: 2026-12-09 by deploy (Vercel production build of `main` 35b01b9)
- Where: `src/features/question-bank/service.ts` (`runInBatches`, `upsertMocks`)
- Expected: `vercel-build` seeds the bank for the existing account and the build succeeds
- Actual: "Transaction API error … timeout for this transaction was 5000 ms, however 5180 ms passed" — 200 upserts per transaction over the network to Neon; the build exited 1 (locally the same batch takes milliseconds).
- Decision:
- Fix: batches of 100 with `{ timeout: 120_000, maxWait: 20_000 }` on every seed transaction; regression: service spec "gives every batch a timeout long enough for a remote database" (2026-12-09)

### BUG-04-f — Mock exam service functions are longer than 50 lines

- Feature: FEAT-04 · Capability: Results page
- Severity: minor
- Status: solved
- Found: 2026-12-07 by /review
- Where: `src/features/mock-exams/service.ts` (`getAttemptResult` ~110 lines, `submitAttempt` ~80, `getAttemptSession` ~70, `getMockExam` ~58)
- Expected: functions under 50 lines (standards.md → TypeScript)
- Actual: the attempt functions mix loading, grading and mapping in one body; split the mapping/grading into small helpers.
- Decision:
- Fix: `service.ts` split into `select` constants and pure mappers (`toAttemptRow`, `sectionCounts`, `toExamQuestion`, `gradeAnswer`, `toResultQuestion`); every function now under 50 lines; behaviour proven by the unchanged service spec and e2e suites (2026-12-09)

### BUG-04-e — True/False option label translation is duplicated in three components

- Feature: FEAT-04 · Capability: Start an attempt
- Severity: important
- Status: solved
- Found: 2026-12-07 by /review
- Where: `src/features/practice/components/PracticeSession.tsx` (`optionLabel`), `src/features/mock-exams/components/ExamQuestionView.tsx` (`label`), `ResultQuestionItem.tsx` (`label`)
- Expected: one shared transformation (AGENTS.md §5 gate 6: the same data transformation in two places fails)
- Actual: the same `text === "True" ? t("true") : …` mapping is written three times; extract one shared helper (e.g. in `src/lib/` or `src/components/`).
- Decision:
- Fix: one shared `optionLabel` in `src/lib/option-label.ts`, used by `PracticeSession`, `ExamQuestionView` and `ResultQuestionItem`; regression: `test/lib/option-label.spec.ts` (2026-12-09)

### BUG-04-d — Attempt history can show Pass where the results page shows Fail

- Feature: FEAT-04 · Capability: Attempt history per mock exam — date, score, duration
- Severity: important
- Status: solved
- Found: 2026-12-07 by /review
- Where: `src/features/mock-exams/components/AttemptHistory.tsx:31`
- Expected: the history badge uses the same rule as the results page: score ÷ total ≥ passPercent (backend.md integrity rules)
- Actual: the history compares the rounded percentage (`Math.round`), the results page the exact ratio. Example: 99 / 200 with pass 50% → history "Pass" (rounds to 50), results "Fail" (49.5%).
- Decision:
- Fix: `isPassed` (exact ratio) in `src/features/mock-exams/schema.ts` is the one rule; `getMockExam` returns `passed` per attempt and `AttemptHistory` shows it; the results page uses the same function. Regression: service spec "99 / 200 at 50% is a fail", schema spec `isPassed` (2026-12-09)

### BUG-03-c — Questions list has no pagination although seeded modules hold 60–213 questions

- Feature: FEAT-03 · Capability: Questions list on a module (edit mode)
- Severity: minor
- Status: solved
- Found: 2026-12-07 by /review
- Where: `src/features/practice/components/QuestionList.tsx`; e.g. FR module B has 213 questions after the seed
- Expected: ui.md §7 List page: "No pagination until a list can exceed 50 items" — now it can
- Actual: all questions render in one list. A) paginate (e.g. 50 per page) · B) filter by type / case with a search box · C) keep one long list. Needs a decision before solving.
- Decision: A / B / C? → the developer asked to solve BUG-03-c without choosing; the recommended A (50 per page) was applied — say if B or C is wanted (2026-12-09)
- Fix: `listQuestions` returns one page (`pageWindow`, 50 per page, `?page=` in the URL, invalid pages fall back); `QuestionPagination` (shadcn pagination) shows Previous / "Page x of y" / Next; numbering continues across pages. Tests: practice schema spec `pageWindow`, service spec "lists one page of 50", e2e "a large seeded module lists its questions 50 per page" (2026-12-09)

### BUG-01-d — No Prettier config: the 120-character line width is not enforced

- Feature: FEAT-01 · Capability: Project foundation
- Severity: minor
- Status: solved
- Found: 2026-12-07 by /review
- Where: repository root (no `.prettierrc`; `package.json` has no `prettier` key)
- Expected: standards.md → "Line width 120 (Prettier)"
- Actual: Prettier falls back to 80 columns; files are formatted inconsistently (some by hand at 120, some by Prettier at 80). Add a config with `printWidth: 120` (shared config change → full lint/test run).
- Decision:
- Fix: `.prettierrc.json` (`printWidth: 120`) and `.prettierignore` (generated shadcn/Prisma files); all hand-written source and tests formatted (`npx prettier --check` passes); full gates green (2026-12-09)

### BUG-04-c — Results items hold bordered boxes inside the bordered list

- Feature: FEAT-04 · Capability: Results page
- Severity: minor
- Status: solved
- Found: 2026-12-07 by design-check
- Where: `src/features/mock-exams/components/ResultQuestionItem.tsx` (answer box, model answer, marking guide)
- Expected: no cards inside cards (ui.md §6)
- Actual: each item in the bordered results list holds two or three more bordered boxes. A) keep the outer panel; inner blocks borderless with a muted label, border/tint only for correct/incorrect · B) keep as is. Recommendation: A.
- Decision: options → A) borderless inner blocks (developer: "всё по рекомендациям", 2026-12-09)
- Fix: written answer, model answer and guide points are borderless (muted label / left rule); only correct/incorrect keeps border and tint; e2e results tests pass (2026-12-09)

### BUG-04-b — Accent used beyond the one primary action on the exam screen

- Feature: FEAT-04 · Capability: Start an attempt
- Severity: minor
- Status: solved
- Found: 2026-12-07 by design-check
- Where: `src/features/mock-exams/components/ExamSession.tsx` (question buttons), `ExamQuestionView.tsx` (selected option)
- Expected: the accent marks the primary action, focus, active nav and progress (ui.md §1)
- Actual: the current question (solid accent), answered questions (accent border + tint) and the selected option (accent border) all use the accent beside the Submit button. A) solid accent only for the current question; answered = neutral `bg-muted` + check icon; selected option = `border-foreground/40` · B) keep. Recommendation: A.
- Decision: options → A) accent only for the current question (developer: "всё по рекомендациям", 2026-12-09)
- Fix: answered questions = neutral `bg-muted` + check icon; selected option = `border-foreground/40 bg-muted`; e2e mock-exam and question-bank tests pass (2026-12-09)

### BUG-04-a — "Pass" badge uses the accent colour

- Feature: FEAT-04 · Capability: Results page
- Severity: minor
- Status: solved
- Found: 2026-12-07 by design-check
- Where: `src/features/mock-exams/components/ResultsSummary.tsx`, `AttemptHistory.tsx` (Badge `variant="default"`)
- Expected: states use the semantic success/destructive tokens (ui.md §1)
- Actual: Pass is the blue accent badge; Fail is destructive. A) success styling (`bg-success text-success-foreground` on the Badge) · B) keep the accent. Recommendation: A.
- Decision: options → A) success styling for Pass (developer: "всё по рекомендациям", 2026-12-09)
- Fix: `PassBadge` (success token) used by `ResultsSummary` and `AttemptHistory`; e2e results/history tests pass (2026-12-09)

### BUG-03-b — Practice summary is a plain line

- Feature: FEAT-03 · Capability: Practice summary at the end
- Severity: minor
- Status: wont-fix
- Found: 2026-12-07 by design-check
- Where: `src/features/practice/components/PracticeSession.tsx` (summary block)
- Expected: a calm result screen (ui.md §1)
- Actual: "X of Y correct" in large text, no bar or pass/fail colour. A) keep it plain · B) add the Progress bar for correct/total. Recommendation: A.
- Decision: options → A) keep the summary plain (developer: "всё по рекомендациям", 2026-12-09)
- Fix: none — kept as is by decision (2026-12-09)

### BUG-03-a — Case scenario sits in its own panel above the question

- Feature: FEAT-03 · Capability: Practice mode on the module page
- Severity: minor
- Status: wont-fix
- Found: 2026-12-07 by design-check
- Where: `src/features/practice/components/PracticeSession.tsx` (case `<details>`)
- Expected: no stacked card look (ui.md §6 bans cards inside cards)
- Actual: the scenario is a separate tinted panel above the question panel (siblings, not nested). A) keep · B) merge into one panel with a divider. Recommendation: A.
- Decision: options → A) keep the scenario panel above the question (developer: "всё по рекомендациям", 2026-12-09)
- Fix: none — kept as is by decision (2026-12-09)

### BUG-02-b — Module notes sit inside a bordered card

- Feature: FEAT-02 · Capability: Module reading view (`/courses/[courseId]/modules/[moduleId]`)
- Severity: minor
- Status: solved
- Found: 2026-12-07 by design-check
- Where: `src/app/(app)/courses/[courseId]/modules/[moduleId]/page.tsx:40`
- Expected: reading typography like the Notion reference (ui.md §1)
- Actual: the notes are framed by a bordered card. A) keep the panel, consistent with the list panels · B) drop the border and padding so the notes read as plain page text. Recommendation: B.
- Decision: options → B) notes as plain page text (developer: "всё по рекомендациям", 2026-12-09)
- Fix: module reading view drops the card (border-top separator only); e2e reading-view test passes (2026-12-09)

### BUG-02-a — Empty module list has no action beside it

- Feature: FEAT-02 · Capability: Course page (`/courses/[courseId]`) lists its modules in order
- Severity: minor
- Status: solved
- Found: 2026-12-07 by design-check
- Where: `src/features/courses/components/ModuleList.tsx:11`
- Expected: ui.md §7 list recipe — empty state = one sentence + the primary action
- Actual: only the sentence; "New module" stays in the page header. A) keep as is · B) show "New module" beside the sentence and hide the header button while the list is empty (as /courses does). Recommendation: B.
- Decision: options → B) "New module" beside the empty-state sentence, header button hidden while empty (developer: "всё по рекомендациям", 2026-12-09)
- Fix: `ModuleList` empty state carries the primary action; course page shows the header button only with modules; e2e "the empty list offers to create the first course" asserts one "New module" link (2026-12-09)

### BUG-01-c — Sheet overlay uses a backdrop blur (glass)

- Feature: FEAT-01 · Capability: App shell (`src/components/layout/`)
- Severity: minor
- Status: solved
- Found: 2026-12-07 by design-check
- Where: `src/components/ui/sheet.tsx:40` (also `dialog.tsx:42` and `alert-dialog.tsx:39`, added by FEAT-02)
- Expected: ui.md §1 — "Gradients / glass effects: never"
- Actual: the shadcn-generated overlay has `supports-backdrop-filter:backdrop-blur-xs`. Generated files must not be hand-edited (standards.md), so the fix needs a choice: A) allow it for generated overlays (note in ui.md §1) · B) override the overlay class where the sheet is used (the sidebar) · C) accept a hand edit of this generated file. Recommendation: A.
- Decision: options → A) allow the generated overlay blur (developer: "всё по рекомендациям", 2026-12-09)
- Fix: ui.md §1 records the exception for generated Dialog/AlertDialog/Sheet overlays; no code change (generated files stay untouched); design lint 0 (2026-12-09)

### BUG-01-b — Auth screen panel carries a headline

- Feature: FEAT-01 · Capability: Sign-in (`/sign-in`)
- Severity: minor
- Status: wont-fix
- Found: 2026-12-07 by design-check
- Where: `src/app/(auth)/layout.tsx:15`
- Expected: no landing-page pattern on app screens (ui.md §6)
- Actual: the navy panel shows a headline and one line of text (as in the design canvas). A) keep, it matches the approved canvas · B) show only the logo and tagline. Recommendation: A.
- Decision: options → A) keep the auth panel as in the approved canvas (developer: "всё по рекомендациям", 2026-12-09)
- Fix: none — kept as is by decision (2026-12-09)

### BUG-01-a — Placeholder logo mark

- Feature: FEAT-01 · Capability: App shell (`src/components/layout/`)
- Severity: minor
- Status: wont-fix
- Found: 2026-12-07 by design-check
- Where: `src/components/layout/AppSidebar.tsx:44`, `src/app/(auth)/layout.tsx:12`
- Expected: a real logo (developer's call; ui.md §1 Imagery: none)
- Actual: a letter "a" in a square. A) keep until a real logo exists · B) a lucide-react icon in the same square. Recommendation: A.
- Decision: options → A) keep the letter mark until a real logo exists (developer: "всё по рекомендациям", 2026-12-09)
- Fix: none — kept as is by decision (2026-12-09)
