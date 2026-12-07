# Feature 07 — FR question bank

- Feature ID: FEAT-07
- Status: todo
- Depends on: FEAT-04, FEAT-06
- App: `acca`
- Out of scope: copying ACCA's own exam questions (copyright) — every question is original; spreadsheet-style answer areas

## Goal

After the seed the owner also has an FR (F7) course with modules for the syllabus areas, an
original question bank, and 10 full mock exams in the format of the real FR exam.

## Capabilities

- [ ] Data files — `prisma/data/fr/mock-01.json` … `mock-10.json`, each Section A 15 × 2 marks + Section B three 10-mark cases (five 2-mark questions each) + Section C two 20-mark cases (one preparation of financial statements, one analysis and interpretation) = 100 marks, 180 minutes
- [ ] The FEAT-06 data-file schema and test cover FR too (section C, `written` parts with a model answer and a marking guide that adds up to the part's marks)
- [ ] Seed creates the course "FR — Financial Reporting", modules A–D (one per syllabus area), every question and case in its area's module, and the 10 FR mocks with sections A, B and C — idempotent by `externalId`
- [ ] After seeding, an FR mock can be started, its objective parts scored automatically and its written parts self-marked to a final score (e2e)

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
