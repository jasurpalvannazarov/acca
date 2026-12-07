# UI

Everything user-facing: the design direction, the libraries, the tokens, the rules and the
screen recipes. Agents read this whole file before any UI work; the build, `/review` and
`design-check` check every screen against it (gates 7 + 8).

> **§1 Design direction must be filled before the first UI build** — agents refuse to build
> UI while it says TBD.

## 1. Design direction (HARD — developer fills before the first UI build)

Agents never invent the look. Every line is a decision; "shadcn default" is allowed only
when written here on purpose.

Direction chosen in `/setup` (2026-12-07): **"Quiet study"**.

- Product feel: calm, focused, clear — a study space with few distractions
- References: Notion — reading width and typography for notes; Linear — calm sidebar navigation
- Fonts: Source Serif 4, Geist (Source Serif 4 for headings, Geist for body/UI; via `next/font`)
- Colour: stone neutrals + one deep teal accent; accent only on the primary action, focus ring and active nav — never large backgrounds; success/warning/destructive only for states (correct/incorrect answers, timer warning, delete)
- Theme: light + dark, light default
- Density: comfortable, on an 8 px rhythm; notes at a readable measure (~70 characters)
- Radius: 6 px (`--radius: 0.375rem`)
- Shadow: none — subtle 1 px borders; popovers/dialogs use the shadcn default only
- Motion: 150 ms fade on dialogs and popovers only; nothing else animates; `prefers-reduced-motion` respected
- Imagery: none
- Gradients / glass effects: never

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

_(empty — first entry added by the first UI build)_

## 6. Banned patterns (the generic "AI-made" look)

Findings for `design-check` and `/review` unless §1 allows them:

- Default fonts nobody chose (Inter, Roboto, Arial, system UI) — `design-lint: default-font`.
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

- **Shell:** TBD — which shells exist (public, auth, app) and what each holds; live in `src/components/layout/`.
- **List page:** TBD — search/filters → table (shadcn/ReUI data table) → pagination; empty state copy; row actions.
- **Detail page:** TBD — header (title, status badge, primary action) → sections.
- **Forms:** TBD — columns, label/help placement, validation timing, submit/cancel placement, destructive confirmation.
- **Feedback:** TBD — toasts (Sonner) vs inline errors, confirmation dialogs, skeletons vs spinners.
