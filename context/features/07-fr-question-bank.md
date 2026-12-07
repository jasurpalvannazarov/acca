# Feature 07 — FR question bank

- Feature ID: FEAT-07
- Status: done
- Depends on: FEAT-04, FEAT-06
- App: `acca`
- Out of scope: copying ACCA's own exam questions (copyright) — every question is original; spreadsheet-style answer areas

## Goal

After the seed the owner also has an FR (F7) course with modules for the syllabus areas, an
original question bank, and 10 full mock exams in the format of the real FR exam.

## Capabilities

- [x] Data files — `prisma/data/fr/mock-01.json` … `mock-10.json`, each Section A 15 × 2 marks + Section B three 10-mark cases (five 2-mark questions each) + Section C two 20-mark cases (one preparation of financial statements, one analysis and interpretation) = 100 marks, 180 minutes — evidence: 10 files, 430 questions + 50 cases; schema spec "FR data files…" (incl. five 2-mark parts per B case)
- [x] The FEAT-06 data-file schema and test cover FR too (section C, `written` parts with a model answer and a marking guide that adds up to the part's marks) — evidence: `writtenPartSchema`, `PAPERS.FR`; schema spec (guide total, section C in FA refused)
- [x] Seed creates the course "FR — Financial Reporting", modules A–D (one per syllabus area), every question and case in its area's module, and the 10 FR mocks with sections A, B and C — idempotent by `externalId` — evidence: shared `seedPaper`; e2e "the seed loads both banks…"
- [x] After seeding, an FR mock can be started, its objective parts scored automatically and its written parts self-marked to a final score (e2e) — evidence: e2e "an FR mock scores its objective parts, then the written parts are self-marked to 100%"

## Contract

- Data: `prisma/data/fr/*.json`; seed and service shared with FEAT-06 (`src/features/question-bank/`)
- Tables: as FEAT-06, plus the WRITTEN fields (`backend.md` §6)

## Notes

Data file format: as FEAT-06, plus `sectionC` (same shape as `sectionB`) and the `written` part type:

```json
{ "id": "FR-M01-C1-6", "type": "written", "marks": 4,
  "prompt": "…", "modelAnswer": "Markdown",
  "markingGuide": [ { "point": "…", "marks": 1 } ] }
```

- Syllabus areas (modules): A The conceptual and regulatory framework for financial reporting ·
  B Accounting for transactions in financial statements · C Analysing and interpreting the
  financial statements of single entities and groups · D Preparation of financial statements.
- Section C figures that a candidate would put in the statements are `number` parts; commentary
  is `written`. Every number answer is worked in its explanation.

## Implementation home

`prisma/data/fr/`, shared seed and `src/features/question-bank/`; tests in `test/features/question-bank/`, `test/e2e/question-bank.e2e-spec.ts`.

## Check log

<!-- Written by /review. Leave empty. -->

### 2026-12-07 — /review: 4/4 available, 0 bugs
- [x] FR data files (incl. five 2-mark parts per B case), schema for section C and written parts, FR seed, FR mock self-marked to 100% — `test/features/question-bank/*` and e2e `question-bank.e2e-spec.ts` pass
- Gates: lint ✓ typecheck ✓ build ✓ test ✓ (vitest 134/134, playwright 31/31) · design lint 0 errors (9 warnings, generated shadcn files only)
- Warnings: depends on FEAT-04 (in-progress)
