# Feature 09 — Learning path and section tests

- Feature ID: FEAT-09
- Status: done
- Depends on: FEAT-08
- App: `acca`
- Out of scope: locking modules or mocks (decided 2026-12-09: the path is recommended, everything stays open)

## Goal

A course page shows the path "lesson → practice → section test → … → mock exams" with ticks for what is done, and each
group of modules ends with an intermediate (section) test the owner can sit like a mock exam.

## Capabilities

- [x] Section tests seeded per group of modules — FA: A–C, D–E, F–H; FR: A–B, C–D — each a timed test of single questions drawn from its modules (25 questions × 2 marks, 45 minutes, pass 50%), idempotent by `externalId` — evidence: `PAPERS.*.sectionTests`, `pickSectionTestQuestions`, `upsertSectionTests`; schema spec (25 per group, every area in turn, deterministic), service spec, e2e seed counts 5 section tests
- [x] Section tests are sat, scored and reviewed with the mock-exam engine (timer, autosave, results); the mock exams list keeps them apart from full mocks — evidence: `MockExam.kind`; `MockExamList` groups "Section tests" / "Full mock exams"; e2e sits FA section test 2 → 0 / 50
- [x] Course page shows the path: each module with "lesson studied" and practice accuracy, the section test after its group with best score / not taken, then the course's full mocks — evidence: `getLearningPath`, `buildLearningPath`, `LearningPathList`; courses schema/service specs, e2e "the course page shows the learning path…"
- [x] Nothing is locked: every step is a link; the next recommended step is highlighted — evidence: every step is a link; next step = badge + accent rule (BUG-09-a); schema spec "recommends the first unfinished step"
- [x] Dashboard "Continue" points to the next recommended step (lesson, section test or mock) — evidence: `nextStepLink`; dashboard service spec "…learning path's next step", dashboard e2e "Continue: Ledgers"

## Contract

- `MockExam.kind` enum (`MOCK`, `SECTION_TEST`) + `MockExam.modules` coverage (area letters) — `backend.md` §6
- Routes: `/courses/[courseId]` (path), `/mock-exams` (grouped by kind)

## Notes

- Section-test questions come only from the group's modules; written parts are never used in section tests.

## Implementation home

`src/features/mock-exams/`, `src/features/courses/`, `src/features/question-bank/`, `src/features/dashboard/`; tests mirrored in `test/`.

## Check log

<!-- Written by /review. Leave empty. -->

### 2026-12-09 — build: 5/5 available, 0 open bugs
- Section tests FA A–C, D–E, F–H and FR A–B, C–D (25 questions, 45 min, pass 50%); course learning path; dashboard next step
- Design check: 2 decisions applied (BUG-09-a/b, recommended A)
- Gates: lint ✓ typecheck ✓ build ✓ vitest 177 ✓ playwright 37 ✓ design lint 0
