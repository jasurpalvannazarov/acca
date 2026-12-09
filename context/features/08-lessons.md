# Feature 08 — Lessons

- Feature ID: FEAT-08
- Status: done
- Depends on: FEAT-06, FEAT-07
- App: `acca`
- Out of scope: video, audio, interactive widgets inside lessons; the owner's own module notes stay as they are (FEAT-02)

## Goal

Every seeded module (FA A–H, FR A–D) has a real lesson that explains its syllabus area, in Uzbek, Russian and English,
shown in the interface language, so the owner studies the topic before practising and testing it.

## Capabilities

- [x] Lesson data — `prisma/data/<paper>/lessons/<area>.<locale>.md` for FA A–H and FR A–D in uz, ru and en (36 files); each covers the area's syllabus points with explanations, ACCA terms in English in brackets, worked numeric examples and a short summary — evidence: 36 files in `prisma/data/fa/lessons`, `prisma/data/fr/lessons` (≈700–1,200 words each)
- [x] A test loads every lesson file: all 12 areas × 3 languages exist, are non-empty Markdown, and the three languages of one area have the same headings structure — evidence: `lessonErrors`, `headingOutline`; schema spec "every area has a lesson in uz, ru and en with the same structure"
- [x] Lessons are stored per language (`ModuleLesson`: module, locale, body) and loaded by the seed, idempotent — evidence: migration `lessons`, `loadLessons` + `upsertLessons`; service spec "stores each lesson per module and language"; local seed → 36 rows, re-run idempotent
- [x] Module reading view shows the lesson in the interface language (falls back to English, then to the module's own notes); switching language switches the lesson — evidence: `getModule(…, locale)`, `splitLessonTitle`; courses service/schema specs, e2e "a seeded module shows its lesson in the interface language"
- [x] "Mark as complete" on the module stays the "lesson studied" tick used by course progress and the dashboard — evidence: unchanged `CompletionToggle` on the reading view; dashboard and courses e2e pass

## Contract

- Data: `prisma/data/fa/lessons/*.md`, `prisma/data/fr/lessons/*.md`; seed via `src/features/question-bank/service.ts`
- Table: `ModuleLesson` (moduleId, locale enum Locale, body Text; unique moduleId + locale) — `backend.md` §6
- Route: `/courses/[courseId]/modules/[moduleId]` (existing reading view)

## Notes

- Lessons are original text (no copied ACCA material); IFRS as examined in FA/FR.
- Markdown only (headings, lists, GFM tables, bold); rendered by the shared `Markdown` component, no raw HTML.

## Implementation home

`prisma/data/*/lessons/`, `src/features/question-bank/` (load + seed), `src/features/courses/` (read by locale); tests in
`test/features/question-bank/`, `test/features/courses/`, `test/e2e/`.

## Check log

<!-- Written by /review. Leave empty. -->

### 2026-12-09 — build: 5/5 available, 0 open bugs
- All capabilities built and tested; design check: 2 decisions applied (BUG-08-a/b, recommended A)
- Gates: lint ✓ typecheck ✓ build ✓ vitest 167 ✓ playwright 36 ✓ design lint 0
