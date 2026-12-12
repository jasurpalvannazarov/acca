# Feature 11 — Question bank in Uzbek and Russian

- Feature ID: FEAT-11
- Status: done
- Depends on: FEAT-10
- App: `acca`
- Out of scope: translating the owner's own questions (they stay as typed)

## Goal

The seeded FA and FR questions, options, cases, explanations, mistake notes and written-part model answers stay in
English (the language of the real exam) with their translation in the interface language (uz or ru) right underneath,
so the student learns the English terms and still understands every line.

## Capabilities

- [x] Data: every seeded question, option, case, explanation, mistake note, model answer and marking-guide point has uz and ru text next to the English (ACCA terms kept in English in brackets)
- [x] The data-file test checks every translation exists and keeps the same numbers (all numerals in a translation match the English)
- [x] Translations are stored per language and loaded by the seed, idempotent
- [x] Practice, exam screen and results show the English text with its translation in the current language underneath (no toggle); in English only the original shows
- [x] Seeded course, module and exam titles (e.g. "FA section test 1", "FA mock 1") show the English title with its translation underneath
- [x] Marking is unchanged: answers are stored by option id / number, never by text

## Contract

- Tables: `QuestionTranslation` (questionId, locale, prompt, explanation, modelAnswer, markingGuide, commonMistakes), `OptionTranslation` (optionId, locale, text, note), `CaseTranslation` (caseId, locale, title, scenario) — `backend.md` §6

## Notes

- Built 2026-12-09: 40 files `prisma/data/<fa|fr>/i18n/<ru|uz>/mock-NN.json` cover all 880 seeded questions (prompt, options, explanation, option notes, common mistakes, model answers, marking-guide points, case titles and scenarios). True/False options keep "True"/"False" (translated by the interface). Section-test questions reuse the mock translations. Titles: `title_i18n` on courses, modules and exams (`TITLE_I18N`, `examTitleI18n`); stored `title` stays English so edit forms and seed idempotency are unchanged.
- Reads: `src/lib/content-locale.ts` (`inLocale`, `localizeQuestion`, `titleTranslation`, `pairNotes`, `translationOf`, `optionTranslation`) and `bilingualMistakes` in `src/lib/mistakes.ts`; a missing translation shows nothing under the English.
- Changed 2026-12-10 at the developer's request: English stays the main text everywhere, the translation sits underneath (`src/components/Translation.tsx`: `Translation`, `MarkdownTranslation`). The EN toggle and the "English original" disclosure were removed. Breadcrumbs show the English title only. Mock titles now also get `title_i18n` from the seed (it was missing for mocks).

- Built paper by paper (FA first, then FR); each paper is released when its test passes.

## Implementation home

`prisma/data/*`, `src/features/question-bank/`, `src/features/practice/`, `src/features/mock-exams/`; tests mirrored in `test/`.

## Check log

<!-- Written by /review. Leave empty. -->

### 2026-12-12 — /review: 6/6 available, 0 bugs
- [x] Data — 40 i18n files; data test in `test/features/question-bank/schema.spec.ts` passes
- [x] Number check — `translationErrors`, same data test passes
- [x] Stored per language, idempotent — `test/features/question-bank/service.spec.ts` passes (mock `title_i18n` asserted)
- [x] English with translation underneath — `src/components/Translation.tsx` (`Translation`, `MarkdownTranslation`, `Original`, `englishIf`); `test/lib/content-locale.spec.ts`, `test/lib/mistakes.spec.ts` and e2e FEAT-11 (two-phrase h1, `lang="en"` / `lang="ru"`) pass; BUG-11-a confirmed solved
- [x] Titles — courses, dashboard and mock-exams service specs pass
- [x] Marking unchanged — practice / mock-exams specs and FA/FR mock e2e at 100% pass
- Gates: lint ✓ typecheck ✓ vitest 198 ✓ playwright 39 ✓ design lint 0
- Warnings: first e2e run after the container restart timed out on the cold server and hit the known auth 360px overflow flake (8px, not FEAT-11); the re-run passed 39/39

### 2026-12-10 — /solve: BUG-11-a solved
- English study text marked `lang="en"`, translations carry the interface language, title and translation read as two phrases; e2e FEAT-11 regression passes; gates: lint ✓ typecheck ✓ vitest 198 ✓ playwright 39 ✓ design lint 0

### 2026-12-10 — /review: 5/6 available, 1 bug
- [x] Data — 40 files `prisma/data/<fa|fr>/i18n/<ru|uz>/mock-NN.json`; data test in `test/features/question-bank/schema.spec.ts` passes; seed gives 880 rows each for uz and ru
- [x] Number check — `translationErrors` (`src/features/question-bank/schema.ts`), covered by the same data test
- [x] Stored per language, idempotent — `question_translations`, `option_translations`, `case_translations`; seed re-run on `acca_test` changes nothing; `test/features/question-bank/service.spec.ts` passes
- [ ] English with translation underneath — works, but open BUG-11-a (minor a11y); `src/components/Translation.tsx`, `src/lib/content-locale.ts`, `bilingualMistakes` in `src/lib/mistakes.ts`; `test/lib/content-locale.spec.ts`, `test/lib/mistakes.spec.ts`, practice and mock-exams service specs and e2e "study content stays in English with the translation underneath" pass; minor a11y gap BUG-11-a
- [x] Titles — `title_i18n` on courses, modules, section tests and (since 2026-12-10) mocks: 0 of 25 seeded exams without it after the seed; courses/dashboard specs pass
- [x] Marking unchanged — answers stored by option id / number (`markAnswer`); practice and mock-exam specs and FA/FR mock e2e at 100% pass
- Gates: lint ✓ typecheck ✓ vitest 173 (related) ✓ playwright 39 ✓ (run after the change today) design lint 0
