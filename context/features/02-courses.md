# Feature 02 — Courses & modules

- Feature ID: FEAT-02
- Status: todo
- Depends on: FEAT-01
- App: `acca`
- Out of scope: practice questions (FEAT-03), file/video content, sharing

## Goal

The owner can create courses (e.g. one per ACCA paper), fill them with ordered modules of
Markdown notes, read a module comfortably, and mark it complete.

## Capabilities

- [ ] Courses list (`/courses`) — every course with its module count and completion %, empty state with a "New course" action
- [ ] Create, edit and delete a course (title, description) — delete asks for confirmation and cascades
- [ ] Course page (`/courses/[courseId]`) lists its modules in order; unknown or other-user IDs show not-found
- [ ] Create, edit and delete a module (title, Markdown notes) — delete asks for confirmation
- [ ] Reorder modules within a course (move up/down) — order persists
- [ ] Module reading view (`/courses/[courseId]/modules/[moduleId]`) renders the notes as Markdown at a readable width, with previous/next module links
- [ ] Mark a module complete / not complete — reflected in the course's completion %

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
