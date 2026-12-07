# Bugs

Every bug for this app. `/review` adds bugs, `/solve` fixes them, the developer decides
`wont-fix`. Newest first. Block format: `AGENTS.md` §3.

| Bug | Feature | Severity | Status |
| --- | --- | --- | --- |
| BUG-01-c | FEAT-01 | minor | needs-decision |
| BUG-01-b | FEAT-01 | minor | needs-decision |
| BUG-01-a | FEAT-01 | minor | needs-decision |

<!-- Bug blocks go below this line, newest first. -->

### BUG-01-c — Sheet overlay uses a backdrop blur (glass)

- Feature: FEAT-01 · Capability: App shell (`src/components/layout/`)
- Severity: minor
- Status: needs-decision
- Found: 2026-12-07 by design-check
- Where: `src/components/ui/sheet.tsx:40`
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
