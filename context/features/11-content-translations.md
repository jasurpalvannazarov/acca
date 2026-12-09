# Feature 11 — Question bank in Uzbek and Russian

- Feature ID: FEAT-11
- Status: done
- Depends on: FEAT-10
- App: `acca`
- Out of scope: translating the owner's own questions (they stay as typed)

## Goal

The seeded FA and FR questions, options, cases, explanations, mistake notes and written-part model answers appear in
the interface language (uz, ru or en), so switching the language switches the study content too.

## Capabilities

- [x] Data: every seeded question, option, case, explanation, mistake note, model answer and marking-guide point has uz and ru text next to the English (ACCA terms kept in English in brackets)
- [x] The data-file test checks every translation exists and keeps the same numbers (all numerals in a translation match the English)
- [x] Translations are stored per language and loaded by the seed, idempotent
- [x] Practice, exam screen and results show the current language; an "EN" toggle shows the English original (the real exam is in English)
- [x] Seeded course, module and exam titles (e.g. "FA section test 1", "FA mock 1") also follow the interface language
- [x] Marking is unchanged: answers are stored by option id / number, never by text

## Contract

- Tables: `QuestionTranslation` (questionId, locale, prompt, explanation, modelAnswer, markingGuide, commonMistakes), `OptionTranslation` (optionId, locale, text, note), `CaseTranslation` (caseId, locale, title, scenario) — `backend.md` §6

## Notes

- Built 2026-12-09: 40 files `prisma/data/<fa|fr>/i18n/<ru|uz>/mock-NN.json` cover all 880 seeded questions (prompt, options, explanation, option notes, common mistakes, model answers, marking-guide points, case titles and scenarios). True/False options keep "True"/"False" (translated by the interface). Section-test questions reuse the mock translations. Titles: `title_i18n` on courses, modules and exams (`TITLE_I18N`, `examTitleI18n`); stored `title` stays English so edit forms and seed idempotency are unchanged.
- Reads: `src/lib/content-locale.ts` (`inLocale`, `localizeQuestion`, `localTitle`); missing translation falls back to English. EN toggle in practice and the exam screen; results show an "English original" disclosure.

- Built paper by paper (FA first, then FR); each paper is released when its test passes.

## Implementation home

`prisma/data/*`, `src/features/question-bank/`, `src/features/practice/`, `src/features/mock-exams/`; tests mirrored in `test/`.

## Check log

<!-- Written by /review. Leave empty. -->
