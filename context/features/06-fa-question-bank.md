# Feature 06 — FA question bank

- Feature ID: FEAT-06
- Status: done
- Depends on: FEAT-04
- App: `acca`
- Out of scope: copying ACCA's own exam questions (copyright) — every question is original; other papers (MA, FR …)

## Goal

After one seed command the owner has an FA (F3) course with modules for the syllabus areas,
an original question bank, and 10 full mock exams in the format of the real FA exam.

## Capabilities

- [x] Data files — `prisma/data/fa/mock-01.json` … `mock-10.json`, each Section A 35 × 2 marks + Section B two 15-mark cases (one consolidation, one accounts preparation) = 100 marks, 120 minutes — evidence: 10 files, 450 questions + 20 cases; schema spec "FA data files … real exam format" and "every answer … accepted by the shared marking"
- [x] Zod schema for the data files (`src/features/question-bank/schema.ts`) — a test loads all 10 files and fails on any rule break (counts, marks, option rules per type, valid answers, unique ids) — evidence: `mockFileSchema`, `formatErrors`, `validateBank`; `test/features/question-bank/schema.spec.ts` (all files + broken count, duplicate id, option rule)
- [x] Seed (`npm run seed`) — attaches the data to the single account; creates the course "FA — Financial Accounting", modules A–H (one per syllabus area), every question and case in its area's module, and the 10 mock exams with sections; fails with a clear message when no account exists — evidence: `prisma/seed.ts` → `seedQuestionBank`/`seedPaper`; service spec (course, 8 modules, sections, NoAccountError), e2e "the seed loads both banks…"
- [x] Seeding twice changes nothing (upsert by `externalId`) — proven by a test — evidence: service spec "seeding again updates in place…" (option ids kept), e2e seeds twice and counts 880 questions / 20 mocks / 2 courses
- [x] After seeding, each mock can be started and fully scored (an e2e test answers one mock correctly and gets 100%) — evidence: e2e "an FA mock answered correctly scores 100%"; unit check that every file answer marks correct

## Contract

- Data: `prisma/data/fa/*.json` (format below); seed: `prisma/seed.ts` → `src/features/question-bank/service.ts`
- Tables: Question, QuestionOption, QuestionCase, MockExam, MockExamQuestion (`backend.md` §6)

## Notes

Data file format (one file per mock):

```json
{
  "id": "FA-M01", "title": "FA mock 1", "durationMinutes": 120, "passPercent": 50,
  "sectionA": [
    { "id": "FA-M01-A01", "area": "A", "type": "single", "marks": 2,
      "prompt": "…", "options": ["…", "…", "…", "…"], "correct": [1], "explanation": "…" }
  ],
  "sectionB": [
    { "id": "FA-M01-B1", "area": "G", "title": "…", "scenario": "Markdown with tables",
      "parts": [ { "id": "FA-M01-B1-1", "type": "number", "marks": 3, "prompt": "…", "correct": 4500, "explanation": "…" } ] }
  ]
}
```

- `type`: `single` · `multi` · `number` · `truefalse`; `correct` = option indexes (0-based) or the number.
- Syllabus areas (modules): A The context and purpose of financial reporting · B The qualitative
  characteristics of financial information · C The use of double-entry and accounting systems ·
  D Recording transactions and events · E Preparing a trial balance · F Preparing basic
  financial statements · G Preparing simple consolidated financial statements · H
  Interpretation of financial statements.
- Questions are written for IFRS as examined in FA; every number answer is worked in its explanation.

## Implementation home

`prisma/data/fa/`, `prisma/seed.ts`, `src/features/question-bank/`; tests in `test/features/question-bank/`, `test/e2e/question-bank.e2e-spec.ts`.

## Check log

<!-- Written by /review. Leave empty. -->

### 2026-12-09 — /solve: BUG-06-a solved
- Production seed on Neon timed out (5 s per transaction); batches of 100 with a 120 s timeout
- Gates: lint ✓ typecheck ✓ build ✓ question-bank unit 14/14 ✓ e2e 4/4 ✓

### 2026-12-07 — /review: 5/5 available, 0 bugs
- [x] Data files, Zod schema + test, seed, idempotent re-seed, 100% mock — `test/features/question-bank/*` (all 10 files valid; every answer marks correct) and e2e `question-bank.e2e-spec.ts` (seed twice → 880 questions, FA mock 1 → 100%) pass; seed checked by hand on the local database (2 s, no duplicates)
- Gates: lint ✓ typecheck ✓ build ✓ test ✓ (vitest 134/134, playwright 31/31) · design lint 0 errors (9 warnings, generated shadcn files only)
- Warnings: depends on FEAT-04 (in-progress)
