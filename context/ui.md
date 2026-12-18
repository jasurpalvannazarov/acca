# UI

Everything user-facing: the design direction, the libraries, the tokens, the rules and the
screen recipes. Agents read this whole file before any UI work; the build, `/review` and
`design-check` check every screen against it (gates 7 + 8).

> **§1 Design direction must be filled before the first UI build** — agents refuse to build
> UI while it says TBD.

## 1. Design direction (HARD — developer fills before the first UI build)

Agents never invent the look. Every line is a decision; "shadcn default" is allowed only
when written here on purpose.

Direction chosen in `/setup` (2026-12-07): **"Quiet study"**, changed the same day to a mix
with the student-portal look (dark sidebar, accent, Inter, profile in the sidebar footer).
Colour changed to navy on 2026-12-07 (was green).

- Product feel: calm, focused, clear — a study space with few distractions
- References: Notion — reading width and typography for notes; Linear — calm sidebar navigation; the student portal design canvas — dark navy sidebar with the profile at its foot
- Fonts: Inter
  - Inter for headings and body (weights 400/500/600/700, Latin + Cyrillic subsets for uz/ru/en), loaded once via `next/font`; chosen on purpose by the developer, so it is not a banned default here
- Colour: stone neutrals for the content area + navy; the sidebar is a full-height deep-navy panel (`#14213d`, active item `#22335c`) with light text; the blue accent (`#2563c9`, hover `#1d4fa3`) only on the primary action, focus ring, active nav item and progress bars — never other large backgrounds; success/warning/destructive only for states (correct/incorrect answers, timer warning, delete)
- Theme: light + dark, light default; in dark mode the sidebar stays deep navy and the content area goes dark stone
- Density: comfortable, on an 8 px rhythm; notes at a readable measure (~70 characters)
- Radius: 6 px (`--radius: 0.375rem`)
- Shadow: none — subtle 1 px borders; popovers/dialogs use the shadcn default only
- Motion: 150 ms fade on dialogs and popovers only; nothing else animates; `prefers-reduced-motion` respected
- Imagery: none
- Gradients / glass effects: never
  - Exception (developer, 2026-12-09, BUG-01-c): the `backdrop-blur-xs` that shadcn generates on Dialog / AlertDialog / Sheet
    overlays is allowed. Generated files are never hand-edited; feature code never adds blur of its own.
- Shell: sidebar (logo, Dashboard, Courses, Mock exams; profile at the foot — initials avatar, name, email); header (page title, language switch UZ / RU / EN, theme toggle, sign-out)
- Languages: every screen must fit Russian, the longest of the three — no fixed-width labels, no truncated buttons

## 2. UI libraries (HARD)

Only these. Anything else (MUI, Chakra, Mantine, Ant, Headless UI, other icon sets, other
animation or component kits) is rejected by the gates.

| Library | Use |
| --- | --- |
| **shadcn/ui** | default for every primitive: Button, Input, Dialog, Table, Form, Sheet, Toast (Sonner)… |
| **ReUI** | richer components shadcn lacks (data grids, advanced inputs, timelines…) — installed through the shadcn CLI from the ReUI registry |
| **Radix UI** | directly, only when neither shadcn nor ReUI has the primitive |
| **lucide-react** | the only icon set (never emoji as icons) |
| **Tailwind CSS v4** | styling, through tokens only |

- Order of choice: shadcn → ReUI → Radix. Check `src/components/ui/` and the registry (§5) first.
- Generated files in `src/components/ui/` are added with the CLI (`npx shadcn@latest add …`)
  and never hand-edited; compose them in feature components instead.
- If the CLI is unavailable, stop and tell the developer — never hand-write a generated file.

## 3. Tokens

Single source of truth: the shadcn theme variables in `src/app/globals.css`
(`--background`, `--foreground`, `--primary`, `--primary-foreground`, `--muted`,
`--muted-foreground`, `--accent`, `--border`, `--ring`, `--destructive`, `--radius`, …),
exposed to Tailwind via `@theme inline`. Values come from §1 and are set in `/setup`.

- Use semantic classes only: `bg-background`, `text-muted-foreground`, `bg-primary`, `border-border`.
- Never raw hex/rgb/oklch in components, never Tailwind palette colours (`blue-500`), never
  arbitrary values (`text-[13px]`, `p-[22px]`).
- A new token is added to `globals.css` first, then used.
- Fonts load once via `next/font` in the root layout and are exposed as `--font-sans` / `--font-heading`.

## 4. Rules

1. **Tokens only** (§3) — a gate failure, not a style nit.
2. **Pages orchestrate, components render.** `page.tsx` composes feature components; no
   large inline JSX sections.
3. **Server Components by default.** Add `'use client'` only for state, effects, event
   handlers or browser APIs, and comment why.
4. Every data route segment has `loading.tsx` and `error.tsx`; dynamic `[id]` routes call `notFound()`.
5. Every async view has loading, empty, error and success states; every interactive element
   has default, hover, focus-visible, disabled and loading states.
6. Forms: shadcn `Form` + `react-hook-form` + the feature's Zod schema from `schema.ts`.
7. Heavy client components (charts, editors, maps) are dynamically imported.
8. No hard-coded user-facing text: every string comes from `messages/*.json` via next-intl
   (`useTranslations` / `getTranslations`), with the same key in uz, ru and en.

### File naming (HARD)

| What | Convention | Example |
| --- | --- | --- |
| Next.js route files | framework names | `page.tsx`, `layout.tsx`, `loading.tsx`, `error.tsx`, `route.ts` |
| Components | PascalCase | `TodoList.tsx`, `AppHeader.tsx` |
| Hooks | camelCase, `use` prefix | `useDebounce.ts` |
| Other modules | camelCase | `service.ts`, `formatMoney.ts` |
| Folders | lowercase / kebab-case | `features/purchase-requests/` |
| Generated (`components/ui/*`) | keep the CLI's kebab-case names | `dropdown-menu.tsx` |

Never rename existing files as a side effect of other work.

### Accessibility (blocking)

- Contrast ≥ 4.5:1; visible focus; full keyboard reachability (Radix provides it — don't break it).
- Labels on inputs, alt text on images, semantic HTML first.
- Touch targets ≥ 44×44 px; controls disabled while their async action runs.
- Works from 360 px wide; no horizontal scroll.

## 5. Component registry (living)

Updated by the build after every new shared or feature component; checked before building one.

```markdown
### ComponentName
- Path: `src/features/<feature>/components/ComponentName.tsx`
- Built on: shadcn <x> | ReUI <y> | Radix <z>
- Purpose: one line
- Used by: routes/features
```

### AppSidebar
- Path: `src/components/layout/AppSidebar.tsx`
- Built on: shadcn sidebar, avatar
- Purpose: navy sidebar: Dashboard, Courses, Mock exams (+ FA mocks and Students for the admin, FEAT-15/14); profile (initials, name, email) at its foot
- Used by: (app) layout

### AppHeader
- Path: `src/components/layout/AppHeader.tsx`
- Built on: shadcn sidebar (SidebarTrigger)
- Purpose: page title, language switch, theme toggle, sign-out; menu button below md
- Used by: (app) layout

### HeaderTitle
- Path: `src/components/layout/HeaderTitle.tsx`
- Built on: —
- Purpose: names the current page from the route
- Used by: AppHeader

### LanguageSwitch
- Path: `src/components/layout/LanguageSwitch.tsx`
- Built on: shadcn button
- Purpose: UZ / RU / EN switch; calls setLocaleAction and refreshes
- Used by: AppHeader, (auth) layout

### ThemeToggle
- Path: `src/components/layout/ThemeToggle.tsx`
- Built on: shadcn button + next-themes
- Purpose: light / dark toggle
- Used by: AppHeader

### ThemeProvider
- Path: `src/components/layout/ThemeProvider.tsx`
- Built on: next-themes
- Purpose: class-based theme, light default
- Used by: root layout

### SignOutButton
- Path: `src/components/layout/SignOutButton.tsx`
- Built on: shadcn button
- Purpose: signs out with the Better Auth client, then /sign-in
- Used by: AppHeader

### SignInForm
- Path: `src/features/auth/components/SignInForm.tsx`
- Built on: shadcn field, input, button, alert
- Purpose: email + password sign-in with inline errors
- Used by: /sign-in

### SignUpForm
- Path: `src/features/auth/components/SignUpForm.tsx`
- Built on: shadcn field, input, button, alert
- Purpose: first-account sign-up (name, email, password, repeat)
- Used by: /sign-up

### CourseList
- Path: `src/features/courses/components/CourseList.tsx`
- Built on: shadcn progress
- Purpose: course rows with module count, completion bar, edit/delete; empty state
- Used by: /courses

### CourseFormDialog
- Path: `src/features/courses/components/CourseFormDialog.tsx`
- Built on: shadcn dialog, field, input, textarea, alert
- Purpose: create / edit a course in a dialog
- Used by: /courses, /courses/[courseId]

### DeleteCourseButton
- Path: `src/features/courses/components/DeleteCourseButton.tsx`
- Built on: ConfirmDeleteButton
- Purpose: deletes a course after confirmation
- Used by: /courses, /courses/[courseId]

### ConfirmDeleteButton (see the moved entry below)
- Path: `src/components/ConfirmDeleteButton.tsx`
- Built on: shadcn alert-dialog, button
- Purpose: icon button + AlertDialog that names what is deleted
- Used by: course and module deletes

### ModuleList
- Path: `src/features/courses/components/ModuleList.tsx`
- Built on: —
- Purpose: ordered module rows with completion icon
- Used by: /courses/[courseId]

### ModuleRowActions
- Path: `src/features/courses/components/ModuleRowActions.tsx`
- Built on: shadcn button
- Purpose: move up/down, edit, delete one module
- Used by: ModuleList

### ModuleForm
- Path: `src/features/courses/components/ModuleForm.tsx`
- Built on: shadcn field, input, textarea, alert
- Purpose: create / edit a module with Markdown notes
- Used by: modules/new, modules/[moduleId]/edit

### ModuleNotes (now Markdown, see below)
- Path: `src/components/Markdown.tsx`
- Built on: react-markdown + remark-gfm
- Purpose: renders notes as Markdown (no raw HTML)
- Used by: module reading view

### CompletionToggle
- Path: `src/features/courses/components/CompletionToggle.tsx`
- Built on: shadcn button
- Purpose: mark a module complete / not complete
- Used by: module reading view

### Breadcrumbs
- Path: `src/components/layout/Breadcrumbs.tsx`
- Built on: —
- Purpose: breadcrumb trail for detail pages
- Used by: course and module pages

### RouteLoading / RouteError
- Path: `src/components/layout/RouteLoading.tsx, RouteError.tsx`
- Built on: shadcn skeleton, button
- Purpose: shared loading and error states for route segments
- Used by: every loading.tsx / error.tsx

### QuestionList
- Path: `src/features/practice/components/QuestionList.tsx`
- Built on: shadcn badge, button
- Purpose: question rows with type badge, option count, edit/delete
- Used by: modules/[moduleId]/questions

### QuestionForm
- Path: `src/features/practice/components/QuestionForm.tsx`
- Built on: shadcn select, radio-group, checkbox, field, input, textarea
- Purpose: create / edit a question of the four editable types
- Used by: questions/new, questions/[questionId]/edit

### DeleteQuestionButton
- Path: `src/features/practice/components/DeleteQuestionButton.tsx`
- Built on: ConfirmDeleteButton
- Purpose: delete a question after confirmation
- Used by: QuestionList

### ImportForm
- Path: `src/features/practice/components/ImportForm.tsx`
- Built on: shadcn input, table, badge, alert
- Purpose: file upload, per-row preview, all-or-nothing save
- Used by: questions/import

### PracticeSession
- Path: `src/features/practice/components/PracticeSession.tsx`
- Built on: shadcn radio-group, checkbox, input, progress; Markdown
- Purpose: one question at a time, server-marked feedback, summary
- Used by: modules/[moduleId]/practice

### ModuleCrumbs
- Path: `src/features/practice/components/ModuleCrumbs.tsx`
- Built on: Breadcrumbs
- Purpose: breadcrumbs for pages under a module
- Used by: questions, import, practice pages

### ConfirmDeleteButton (moved)
- Path: `src/components/ConfirmDeleteButton.tsx`
- Built on: shadcn alert-dialog, button
- Purpose: shared confirm-before-delete (moved from courses in FEAT-03)
- Used by: courses, practice

### Markdown (moved)
- Path: `src/components/Markdown.tsx`
- Built on: react-markdown + remark-gfm
- Purpose: shared Markdown renderer, no raw HTML (was ModuleNotes)
- Used by: module reading view, case scenarios

### MockExamList
- Path: `src/features/mock-exams/components/MockExamList.tsx`
- Built on: shadcn button
- Purpose: mock exam rows (course, question count, duration, best score), edit/delete; empty state
- Used by: /mock-exams

### MockExamForm
- Path: `src/features/mock-exams/components/MockExamForm.tsx`
- Built on: shadcn field, input, select, radio-group, alert
- Purpose: create / edit a mock exam; random draw (N questions + K cases) or hand-picked; locked note once attempts exist
- Used by: /mock-exams/new, /mock-exams/[examId]/edit

### QuestionPicker
- Path: `src/features/mock-exams/components/QuestionPicker.tsx`
- Built on: shadcn checkbox, badge
- Purpose: scrollable checklists of a course's single questions (by module) and whole cases
- Used by: MockExamForm

### DeleteMockExamButton
- Path: `src/features/mock-exams/components/DeleteMockExamButton.tsx`
- Built on: ConfirmDeleteButton
- Purpose: delete a mock exam and its attempts after confirmation
- Used by: /mock-exams, /mock-exams/[examId]

### StartAttemptButton
- Path: `src/features/mock-exams/components/StartAttemptButton.tsx`
- Built on: shadcn button
- Purpose: start or resume an attempt, then open the exam screen
- Used by: /mock-exams/[examId], results page

### AttemptHistory
- Path: `src/features/mock-exams/components/AttemptHistory.tsx`
- Built on: shadcn table, badge
- Purpose: attempts with date, score, time taken, status and a link to results / continue
- Used by: /mock-exams/[examId]

### ExamSession
- Path: `src/features/mock-exams/components/ExamSession.tsx`
- Built on: shadcn button, alert-dialog
- Purpose: exam screen — server-timed countdown, autosave, question navigation by section, submit
- Used by: /mock-exams/[examId]/attempts/[attemptId]

- FEAT-12 (2026-12-14): one navigator button and one screen per numbered question; a multi-task case shows its scenario once (sticky panel) beside all its parts "(a)–(e)"
### ExamQuestionView
- Path: `src/features/mock-exams/components/ExamQuestionView.tsx`
- Built on: shadcn radio-group, checkbox, input, textarea, field; Markdown
- Purpose: one exam question with its input; a case scenario beside it on wide screens
- Used by: ExamSession

### ResultsSummary
- Path: `src/features/mock-exams/components/ResultsSummary.tsx`
- Built on: shadcn badge, progress, alert
- Purpose: marks and %, pass/fail, time taken, per-section bars, unmarked-written notice
- Used by: results page

### ResultQuestionItem
- Path: `src/features/mock-exams/components/ResultQuestionItem.tsx`
- Built on: Markdown, WrittenMarking
- Purpose: one question's result: given vs correct answer and explanation, or written answer + model answer
- Used by: results page

### WrittenMarking
- Path: `src/features/mock-exams/components/WrittenMarking.tsx`
- Built on: shadcn checkbox, button
- Purpose: tick the marking-guide points earned; saves and rescores on the server
- Used by: ResultQuestionItem

### QuestionPagination
- Path: `src/features/practice/components/QuestionPagination.tsx`
- Built on: shadcn pagination
- Purpose: Previous / "Page x of y" / Next for the questions list (`?page=`, 50 per page); hidden for one page
- Used by: modules/[moduleId]/questions

### PassBadge
- Path: `src/features/mock-exams/components/PassBadge.tsx`
- Built on: shadcn badge
- Purpose: Pass (success token) / Fail (destructive) state badge
- Used by: ResultsSummary, AttemptHistory

### ExamCountdown
- Path: `src/features/dashboard/components/ExamCountdown.tsx`
- Built on: shadcn skeleton; ExamDatePicker
- Purpose: days left / exam day / past / no-date prompt, computed from the browser's local date
- Used by: /dashboard

### ExamDatePicker
- Path: `src/features/dashboard/components/ExamDatePicker.tsx`
- Built on: shadcn popover, calendar (react-day-picker locales uz/ru/en), button
- Purpose: set, change or clear the exam date
- Used by: ExamCountdown

### CourseProgressList
- Path: `src/features/dashboard/components/CourseProgressList.tsx`
- Built on: shadcn progress
- Purpose: per-course completed/total modules with a "Continue" link
- Used by: /dashboard

### RecentScores
- Path: `src/features/dashboard/components/RecentScores.tsx`
- Built on: shadcn table
- Purpose: latest 5 submitted mock attempts with date and score %
- Used by: /dashboard

### WeakAreas
- Path: `src/features/dashboard/components/WeakAreas.tsx`
- Built on: shadcn progress
- Purpose: 3 lowest-accuracy practice modules with a link to practise
- Used by: /dashboard

### EmptyDashboard
- Path: `src/features/dashboard/components/EmptyDashboard.tsx`
- Built on: shadcn button
- Purpose: new-account guide to the first course
- Used by: /dashboard

### LearningPathList
- Path: `src/features/courses/components/LearningPathList.tsx`
- Built on: shadcn badge; ModuleRowActions
- Purpose: course path — modules (lesson tick, practice accuracy, row actions), section tests after their group, course mocks; next step = badge + accent rule. FEAT-12: grouped by part (h3 "Part N" + "x / y topics studied"), topic test after each topic, part test closing each part
- Used by: /courses/[courseId]

### MockExamRows
- Path: `src/features/mock-exams/components/MockExamRows.tsx`
- Built on: shadcn button; DeleteMockExamButton
- Purpose: rows of exams (title, course, size, best score, edit/delete)
- Used by: MockExamList (grouped: section tests / full mocks / topic tests; topic tests show "No time limit"); /fa-mocks (FEAT-15, the admin's private FA new mocks)

### StudentList
- Path: `src/features/admin/components/StudentList.tsx`
- Built on: shadcn table; ResetPasswordDialog
- Purpose: the admin's students — name + email, finished exams, newest result, Results link, new-password icon button;
  empty state is one sentence (the "New student" dialog stays in the page header so it survives the re-render, FEAT-14)
- Used by: /admin/users

### CreateStudentDialog / ResetPasswordDialog / PasswordField / LoginDetails
- Path: `src/features/admin/components/`
- Built on: shadcn dialog, field, input, alert, button; react-hook-form + the admin Zod schemas
- Purpose: create a student (login, password — the student gives their name later) or set a new password; "Generate" fills a readable random password;
  after saving, the login is shown once with a copy button and is dropped when the dialog closes
- Used by: /admin/users, /admin/users/[userId]

### OwnNameForm
- Path: `src/features/auth/components/OwnNameForm.tsx`
- Built on: shadcn field, input, alert, button; react-hook-form + `ownNameSchema`
- Purpose: a new student's first step at `/welcome` (route group `(onboarding)`, the sign-in shell): their name, required
- Used by: /welcome

### StudentResultsTable
- Path: `src/features/admin/components/StudentResultsTable.tsx`
- Built on: shadcn table, badge; Translation
- Purpose: a student's finished exams (title, date, score, pass/fail or "written answers not marked"), each opening the
  result read-only (`ResultQuestionItem readOnly` hides self-marking)
- Used by: /admin/users/[userId]

### Translation under English (pattern, FEAT-11)
- Path: `src/components/Translation.tsx` — `Translation` (inline text) and `MarkdownTranslation` (case scenarios, model answers)
- Built on: plain elements with tokens (`text-sm text-muted-foreground`; markdown block set apart by a top border)
- Purpose: seeded study content stays in English (the real exam's language); its uz/ru translation sits right under each
  English line — titles, prompts, options, cases, notes, explanations, model answers, marking points. Renders nothing in
  English or when there is no translation. Breadcrumbs stay English only.

### MistakeNotes
- Path: `src/components/MistakeNotes.tsx`
- Built on: lucide-react (LightbulbIcon)
- Purpose: "Why your answer is wrong" — notes for the chosen wrong options or a typical wrong number (FEAT-10)
- Used by: PracticeSession, ResultQuestionItem

## 6. Banned patterns (the generic "AI-made" look)

Findings for `design-check` and `/review` unless §1 allows them:

- Default fonts nobody chose (Inter, Roboto, Arial, system UI) — `design-lint: default-font`.
  Inter is allowed in this project because §1 chooses it.
- Purple/indigo gradients, gradient text, glowing blobs, glassmorphism.
- Tailwind palette colours, raw hex/rgb, arbitrary sizes — `design-lint: tw-palette, hex-color, tw-arbitrary-size`.
- Landing-page template on app screens (hero → 3 cards → CTA); everything centred.
- Same card + big shadow + big radius everywhere; cards inside cards.
- More than one primary action per view; no hierarchy.
- Emoji as icons; icons outside lucide-react.
- Placeholder or hype copy ("Unlock the power of…", lorem ipsum, fake stats).
- Decorative motion on everything; KPI-card dashboards nobody asked for.

## 7. Screen recipes

Decided 2026-12-07: the build of FEAT-01 (shell, auth forms, feedback) and FEAT-02 (list,
detail, forms) proposes each recipe for developer approval before building that kind of
screen, then writes the approved recipe here. Later features reuse them.

Approved by the developer on 2026-12-07 (proposed by the FEAT-01 and FEAT-02 builds):

- **Shell:** app — navy sidebar (Dashboard, Courses, Mock exams, and Students for the admin — FEAT-14; profile at the foot) and a header
  (page title, UZ/RU/EN switch, theme toggle, sign-out); content up to 72rem with 32 px padding
  (16 px on phones); the sidebar becomes a sheet below md. Auth — navy panel beside a form column,
  stacking below md. Components in `src/components/layout/`.
- **List page:** page title on the left, the one primary action ("New …") on the right; items as rows
  in one bordered panel (title + supporting text, counts, progress bar, icon actions edit/delete with
  aria-labels); empty state = one sentence + the same primary action. No pagination until a list can
  exceed 50 items.
- **Detail page:** breadcrumbs → title with its primary action on the right → sections below
  (e.g. the module list with move up/down, edit and delete per row).
- **Forms:** one column, label above the field, help text under it, errors inline under the field on
  submit; server errors in one destructive Alert above the buttons; primary button first, Cancel as
  outline. Short forms (course) open in a Dialog; long forms (module with Markdown notes) get their
  own page. Destructive actions always confirm in an AlertDialog that names what will be deleted.
- **Feedback:** inline errors for forms; Sonner toast for a completed action (created, saved,
  deleted, moved) and for background failures; skeletons for loading route segments.
