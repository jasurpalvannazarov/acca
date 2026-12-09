# Feature 05 — Dashboard

- Feature ID: FEAT-05
- Status: done
- Depends on: FEAT-02, FEAT-03, FEAT-04
- App: `acca`
- Out of scope: charts beyond simple progress bars, notifications, study streaks

## Goal

After signing in, the owner sees where they stand: progress per course, recent mock exam
scores, their weakest modules, and how many days are left until the exam.

## Capabilities

- [x] Course progress — each course with completed/total modules and a "Continue" link to the first incomplete module — evidence: `CourseProgressList.tsx`, `getDashboard` (`courseProgress`); service spec "…first incomplete module to continue", e2e "course progress shows completed modules and continues…"
- [x] Recent mock exam scores — the latest 5 submitted attempts with exam title, date and score % — evidence: `RecentScores.tsx` (Pass/Fail colour via shared `isPassed`, "not final" while written answers wait); service spec "lists the latest 5 submitted attempts…"
- [x] Weak areas — the 3 modules with the lowest practice accuracy (modules with at least one attempt), each linking to practice — evidence: `WeakAreas.tsx`, `pickWeakAreas`; schema spec (lowest 3, ties by attempts), service spec (owner's attempts only)
- [x] Exam date — set or change the ACCA exam date (UserSettings.examDate) — evidence: `ExamDatePicker.tsx` (shadcn calendar + popover, uz/ru/en), `setExamDateAction`; schema spec (real dates only), actions spec, e2e "the exam date is picked in a calendar…"
- [x] Exam countdown — days left until the exam date; "Set your exam date" prompt when none; "Exam day" / past states — evidence: `ExamCountdown.tsx` (browser local date), `countdown`; schema spec (future / today / past / none), e2e "the exam date is picked in a calendar, counted down in days…"
- [x] Empty states for a new account — guide to create the first course — evidence: `EmptyDashboard.tsx`, empty scores / weak-area notes; e2e "a new account sees a guide to its first course…"

## Contract

- Route: `/dashboard`
- Server Action in `src/features/dashboard/actions.ts`: setExamDate
- Reads via `src/features/dashboard/service.ts` (aggregates from FEAT-02/03/04 tables through their services)
- Tables: UserSettings + reads of Course, Module, ModuleCompletion, PracticeAttempt, ExamAttempt
- Components: shadcn `card`, `progress`, `table`, `calendar` + `popover` (date picker)

## Notes

- Countdown uses the user's local date (days, not hours).
- Weak-area accuracy = correct ÷ total practice attempts per module.

## Implementation home

`src/features/dashboard/`, `src/app/(app)/dashboard/page.tsx`; tests in `test/features/dashboard/`.

## Check log

<!-- Written by /review. Leave empty. -->

### 2026-12-09 — /solve: BUG-05-a, BUG-05-b solved
- Recommended A applied for both (countdown number `text-2xl`; empty-state padding matches the other panels)
- All 6 capabilities ticked; no open bugs
- Gates: lint ✓ typecheck ✓ build ✓ dashboard unit 13/13 ✓ e2e 3/3 ✓ design lint 0

### 2026-12-07 — /review: 0/6 available, 0 bugs
- [ ] All six capabilities — not built (`/dashboard` is still a placeholder page)
- Gates: lint ✓ typecheck ✓ build ✓ test ✓ (vitest 134/134, playwright 31/31) · design lint 0 errors (9 warnings, generated shadcn files only)
- Warnings: depends on FEAT-02, FEAT-03, FEAT-04 (in-progress)
