# Feature 02 — Courses & modules

- Feature ID: FEAT-02
- Status: in-progress
- Depends on: FEAT-01
- App: `acca`
- Out of scope: practice questions (FEAT-03), file/video content, sharing

## Goal

The owner can create courses (e.g. one per ACCA paper), fill them with ordered modules of
Markdown notes, read a module comfortably, and mark it complete.

## Capabilities

- [x] Courses list (`/courses`) — every course with its module count and completion %, empty state with a "New course" action — evidence: `src/app/(app)/courses/page.tsx`, `CourseList.tsx`, `listCourses`; `test/features/courses/service.spec.ts`, e2e "the empty list offers to create the first course", "marking a module complete updates the course progress"
- [x] Create, edit and delete a course (title, description) — delete asks for confirmation and cascades — evidence: `CourseFormDialog.tsx`, `DeleteCourseButton.tsx`, `createCourse/updateCourse/deleteCourse` (cascade in the schema); `test/features/courses/actions.spec.ts`, e2e "a course can be renamed…", "…deleted after confirmation"
- [ ] Course page (`/courses/[courseId]`) lists its modules in order; unknown or other-user IDs show not-found
- [x] Create, edit and delete a module (title, Markdown notes) — delete asks for confirmation — evidence: `ModuleForm.tsx`, `ModuleRowActions.tsx`, modules/new and /edit pages; service spec (position at the end), e2e "modules are added in order…", "a module and then the course are deleted after confirmation"
- [x] Reorder modules within a course (move up/down) — order persists — evidence: `moveModule` (transactional swap); service spec (swap, first-up no-op), e2e reorder survives reload
- [ ] Module reading view (`/courses/[courseId]/modules/[moduleId]`) renders the notes as Markdown at a readable width, with previous/next module links
- [x] Mark a module complete / not complete — reflected in the course's completion % — evidence: `CompletionToggle.tsx`, `setModuleCompleted`; service and actions specs, e2e "marking a module complete updates the course progress"

## Contract

- Server Actions in `src/features/courses/actions.ts`: createCourse, updateCourse, deleteCourse,
  createModule, updateModule, deleteModule, moveModule, setModuleCompleted
- Tables: Course, Module, ModuleCompletion (`backend.md` §6 → 02 courses)
- Components: shadcn `table` or `card`, `dialog`, `alert-dialog`, `form`, `textarea`, `progress`

## Notes

- Validation: title 1–120 chars, description ≤ 500, notes may be empty.
- Markdown is rendered with `react-markdown` + `remark-gfm` (tables, lists, strikethrough);
  raw HTML in notes is not rendered.
- Propose the list, detail and form recipes (`ui.md` §7) for approval before building those screens.

## Implementation home

`src/features/courses/`, `src/app/(app)/courses/…`; tests in `test/features/courses/`.

## Check log

<!-- Written by /review. Leave empty. -->
