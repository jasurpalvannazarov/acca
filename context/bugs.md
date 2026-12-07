# Bugs

Every bug for this app. `/review` adds bugs, `/solve` fixes them, the developer decides
`wont-fix`. Newest first. Block format: `AGENTS.md` §3.

| Bug | Feature | Severity | Status |
| --- | --- | --- | --- |
| BUG-03-b | FEAT-03 | minor | needs-decision |
| BUG-03-a | FEAT-03 | minor | needs-decision |
| BUG-02-b | FEAT-02 | minor | needs-decision |
| BUG-02-a | FEAT-02 | minor | needs-decision |
| BUG-01-c | FEAT-01 | minor | needs-decision |
| BUG-01-b | FEAT-01 | minor | needs-decision |
| BUG-01-a | FEAT-01 | minor | needs-decision |

<!-- Bug blocks go below this line, newest first. -->

### BUG-03-b — Practice summary is a plain line

- Feature: FEAT-03 · Capability: Practice summary at the end
- Severity: minor
- Status: needs-decision
- Found: 2026-12-07 by design-check
- Where: `src/features/practice/components/PracticeSession.tsx` (summary block)
- Expected: a calm result screen (ui.md §1)
- Actual: "X of Y correct" in large text, no bar or pass/fail colour. A) keep it plain · B) add the Progress bar for correct/total. Recommendation: A.
- Decision:
- Fix:

### BUG-03-a — Case scenario sits in its own panel above the question

- Feature: FEAT-03 · Capability: Practice mode on the module page
- Severity: minor
- Status: needs-decision
- Found: 2026-12-07 by design-check
- Where: `src/features/practice/components/PracticeSession.tsx` (case `<details>`)
- Expected: no stacked card look (ui.md §6 bans cards inside cards)
- Actual: the scenario is a separate tinted panel above the question panel (siblings, not nested). A) keep · B) merge into one panel with a divider. Recommendation: A.
- Decision:
- Fix:

### BUG-02-b — Module notes sit inside a bordered card

- Feature: FEAT-02 · Capability: Module reading view (`/courses/[courseId]/modules/[moduleId]`)
- Severity: minor
- Status: needs-decision
- Found: 2026-12-07 by design-check
- Where: `src/app/(app)/courses/[courseId]/modules/[moduleId]/page.tsx:40`
- Expected: reading typography like the Notion reference (ui.md §1)
- Actual: the notes are framed by a bordered card. A) keep the panel, consistent with the list panels · B) drop the border and padding so the notes read as plain page text. Recommendation: B.
- Decision:
- Fix:

### BUG-02-a — Empty module list has no action beside it

- Feature: FEAT-02 · Capability: Course page (`/courses/[courseId]`) lists its modules in order
- Severity: minor
- Status: needs-decision
- Found: 2026-12-07 by design-check
- Where: `src/features/courses/components/ModuleList.tsx:11`
- Expected: ui.md §7 list recipe — empty state = one sentence + the primary action
- Actual: only the sentence; "New module" stays in the page header. A) keep as is · B) show "New module" beside the sentence and hide the header button while the list is empty (as /courses does). Recommendation: B.
- Decision:
- Fix:

### BUG-01-c — Sheet overlay uses a backdrop blur (glass)

- Feature: FEAT-01 · Capability: App shell (`src/components/layout/`)
- Severity: minor
- Status: needs-decision
- Found: 2026-12-07 by design-check
- Where: `src/components/ui/sheet.tsx:40` (also `dialog.tsx:42` and `alert-dialog.tsx:39`, added by FEAT-02)
- Expected: ui.md §1 — "Gradients / glass effects: never"
- Actual: the shadcn-generated overlay has `supports-backdrop-filter:backdrop-blur-xs`. Generated files must not be hand-edited (standards.md), so the fix needs a choice: A) allow it for generated overlays (note in ui.md §1) · B) override the overlay class where the sheet is used (the sidebar) · C) accept a hand edit of this generated file. Recommendation: A.
- Decision:
- Fix:

### BUG-01-b — Auth screen panel carries a headline

- Feature: FEAT-01 · Capability: Sign-in (`/sign-in`)
- Severity: minor
- Status: needs-decision
- Found: 2026-12-07 by design-check
- Where: `src/app/(auth)/layout.tsx:15`
- Expected: no landing-page pattern on app screens (ui.md §6)
- Actual: the navy panel shows a headline and one line of text (as in the design canvas). A) keep, it matches the approved canvas · B) show only the logo and tagline. Recommendation: A.
- Decision:
- Fix:

### BUG-01-a — Placeholder logo mark

- Feature: FEAT-01 · Capability: App shell (`src/components/layout/`)
- Severity: minor
- Status: needs-decision
- Found: 2026-12-07 by design-check
- Where: `src/components/layout/AppSidebar.tsx:44`, `src/app/(auth)/layout.tsx:12`
- Expected: a real logo (developer's call; ui.md §1 Imagery: none)
- Actual: a letter "a" in a square. A) keep until a real logo exists · B) a lucide-react icon in the same square. Recommendation: A.
- Decision:
- Fix:
