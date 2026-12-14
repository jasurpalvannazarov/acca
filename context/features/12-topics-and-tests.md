# Feature 12 — FA by chapter: parts, topics, topic tests and part tests

- Feature ID: FEAT-12
- Status: done
- Depends on: FEAT-11
- App: `acca`
- Out of scope: locking topics (decided 2026-12-12: nothing is locked, the next step is highlighted); FR keeps its A–D structure; a study calendar with dates

## Goal

The FA course follows the developer's class schedule: 4 parts, each with topics by BPP chapter (Double entry → … →
Theory and framework). After every topic there is a short topic test (about 10 questions, no timer) and after every
part a part test that is sat exactly like a mock (30 questions, 54 minutes, pass 50%). Every result shows each
mistake with its explanation and translation, so the owner sees how well each topic is understood before the
exam on 29 December 2026.

## Capabilities

- [x] Data: `prisma/data/fa/topics.json` lists 4 parts and 19 topics (chapter titles in en/ru/uz, the lesson area) and assigns every FA question and case to exactly one topic; a data test checks the assignment is complete and each topic has at least 10 Section A questions (extra questions in `prisma/data/fa/topic-questions.json`, with ru/uz translations and option notes)
- [x] Seed restructures the FA course: one module per topic in schedule order with its part number, questions and cases moved to their topic, the matching area lesson attached; old A–H modules removed; idempotent; past attempts kept
- [x] Topic test after each topic: about 10 questions of that topic, no timer, results with explanations; retakes allowed
- [x] Part test after each part: 30 questions from the part's topics (parts 3–4 include one Section B case), 54 minutes, pass 50%, sat and reviewed like a mock
- [x] Course page shows the path grouped by part ("Part 1 · 6/6 studied"), each topic followed by its topic test with best score, then the part test; nothing locked, the next step highlighted; the old FA section tests disappear (kept as mocks if they have attempts)

## Contract

- `Module.part Int?` (null for FR and the owner's own modules); `ExamKind` gains `TOPIC_TEST` — `backend.md` §6
- Topic tests: `durationMinutes` 1440 as a safety cap; the exam screen shows no countdown for `TOPIC_TEST`

## Notes

- Topics (parts): 1 — Ch3 Double entry, Ch4 Sales tax, discounts and returns, Ch5 Inventory, Ch6 Non-current assets: acquisition and depreciation, Ch7 Revaluation and disposal, Ch8 Intangible non-current assets; 2 — Ch10 Receivables, Ch13 Control accounts and bank reconciliations, Ch9 Accruals and prepayments, Ch11 Payables, provisions and contingencies, Ch12 Capital structure and finance cost; 3 — Ch14 Trial balance, errors and suspense account, Ch15 Preparing basic financial statements, Ch16 Incomplete records, Ch17 Cash flows; 4 — Ch18 Interpretation, Ch19 Consolidated statement of financial position, Ch20 Consolidated statement of profit or loss, Ch1–2 Theory, regulatory and conceptual framework.
- Changed 2026-12-12 at the developer's request: a practice round is at most 10 questions (`PRACTICE_ROUND`): last answered wrong first, then unseen, then answered right; the "Practise (n)" button shows the round size.
- Added 2026-12-12 at the developer's request: chapter lessons in en/ru/uz for 16 topics (`prisma/data/fa/lessons/topics/FA-CHnn.<locale>.md`, same heading structure per language, checked by `lessonErrors`); a topic without its own lesson (Ch3 → C, Ch18 → H, Ch1–2 → A+B) keeps the area lesson.
- Changed 2026-12-14 at the developer's request (ACCA F3 specimen): a multi-task case (parts not all 2 marks) is ONE numbered question with parts (a)–(e) on one screen — an FA mock is 35 + 2 = 37 questions, not 45 (`numberSlots`, `questionCountOf`; FR Section B 2-mark OT parts keep one number each). Part tests follow the real format: 35 Section A questions + 2 Section B cases in parts 3–4, 120 minutes, pass 50% (`PART_TEST`).
- Topic test questions are the first 10 of the topic (file order, spread over the mocks); part tests take questions round-robin from the part's topics starting from the end, so they overlap little with topic tests. Deterministic, so re-seeding keeps the tests; a test with attempts keeps its questions.

## Implementation home

`prisma/data/fa/`, `src/features/question-bank/`, `src/features/courses/`, `src/features/mock-exams/`; tests mirrored in `test/`.

## Check log

<!-- Written by /review. Leave empty. -->

### 2026-12-14 — /solve: BUG-12-a solved
- Topic tests are read-only in the form (no edit button, edit page redirects, server refuses); service spec + e2e pass. Gates: lint ✓ typecheck ✓ vitest ✓ playwright question-bank + mock-exam 17 ✓ design lint 0

### 2026-12-14 — /review: 4/5 available, 1 bug
- [x] Data — `topics.json` (4 parts, 19 topics), `topic-questions.json` + ru/uz; schema spec "FA topics…" passes (complete assignment, ≥10 per topic, notes, translations)
- [x] Seed restructure — service spec "lays FA out by topic" passes; production seed 2026-12-12 logs 23 tests, attempts kept; 16 chapter lessons attached (lessonErrors OK, e2e "a topic shows its own chapter lesson")
- [ ] Topic tests — sitting works (e2e: 10 questions, no timer, results with notes; mock-exams spec `untimed`), but broken on edit: BUG-12-a (duration 1440 fails the form; a lowered duration auto-submits an "untimed" test)
- [x] Part tests — schema spec (30 questions, parts 3–4 with a case), e2e opens FA part 3 test (30 questions, 54 min, timer)
- [x] Path by part — courses specs (`part`, `testKind`, topic before part test), e2e "FA follows the schedule…"
- Also checked: practice rounds of 10 (practice spec "round of at most 10"), lesson subtitle rule
- Gates: lint ✓ typecheck ✓ vitest 208 ✓ design lint 0 · playwright: question-bank 9/9 after the last code change (2026-12-12), full 39/39 before the lessons

### 2026-12-12 — build: 5/5 available, 0 open bugs
- [x] Data — `prisma/data/fa/topics.json` (4 parts, 19 topics, 377 ids assigned), `topic-questions.json` (7 new: 6 consolidated P/L, 1 intangibles) + `i18n/<ru|uz>/mock-00.json`; schema spec "FA topics…" (complete assignment, ≥10 per topic, notes, translations)
- [x] Seed restructure — `loadTopics`, `ensureCourse` (topics), `finishTopicLayout`, `upsertLessons` (topic lesson "AB" joins two lessons); service spec "lays FA out by topic"; e2e seed counts (887 questions, 19 parted modules)
- [x] Topic tests — `pickTopicTestQuestions`, `TOPIC_TEST` kind, untimed session (`untimed`, no `timer`); mock-exams service spec, e2e sits "Test: Sales tax…" (10 questions, no timer, 0 / 20, mistake note)
- [x] Part tests — `pickPartTestQuestions` (30; parts 3–4 with a case), 54 min, pass 50%; schema spec, e2e opens FA part 3 test (30 questions, timer)
- [x] Path by part — `buildLearningPath` (`part`, `testKind`, topic test before part test), `LearningPathList` groups; courses specs, e2e "FA follows the schedule…"; legacy section tests removed or kept as mocks
- Gates: lint ✓ typecheck ✓ vitest 207 ✓ playwright 39 ✓ design lint 0
