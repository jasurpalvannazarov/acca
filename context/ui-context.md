# UI Context — Design System

Machine-readable design system: tokens, theme, and the living component registry.
`ui-rules.md` says how to use these values; this file IS the values. Lock this
before the first UI build is built — retrofitting a design system is how features
get rebuilt (lesson learned from previous projects).

## Theme

- Mode: _light | dark | both (specify default)_
- Personality: _e.g. clean/professional, playful, dense-data_
- Reference designs: _paths or links, e.g. `designs/*.png`, Figma URL_

## Tokens

Single source of truth. Defined once in _e.g. `globals.css` via Tailwind v4
`@theme`_ and referenced everywhere by name — components never restate values.

```css
@theme {
  /* Colors — replace with the project palette */
  --color-background: #ffffff;
  --color-foreground: #111111;
  --color-accent: #4444aa;
  --color-accent-foreground: #ffffff;
  --color-muted: #f5f5f5;
  --color-muted-foreground: #666666;
  --color-border: #e5e5e5;
  --color-success: #16a34a;
  --color-warning: #d97706;
  --color-destructive: #dc2626;

  /* Typography */
  --font-sans: "Inter", sans-serif;

  /* Radii */
  --radius-sm: 6px;
  --radius-md: 10px;
  --radius-lg: 16px;
}
```

### Color usage guide

| Use | Token |
| --- | --- |
| Page background | `--color-background` |
| Primary text | `--color-foreground` |
| Secondary text | `--color-muted-foreground` |
| Primary actions / active nav | `--color-accent` |
| Borders / dividers | `--color-border` |
| Success / warning / error states | `--color-success` / `--color-warning` / `--color-destructive` |

## Typography scale

| Style | Size / weight | Use |
| --- | --- | --- |
| Heading 1 | _e.g. 24px / 700_ | page titles |
| Heading 2 | _e.g. 18px / 600_ | section titles |
| Body | _e.g. 14px / 400_ | default text |
| Caption | _e.g. 12px / 400_ | metadata, hints |

## Spacing

_Scale, e.g.: 4 / 8 / 12 / 16 / 24 / 32 / 48 / 64. Card padding 24, section gaps 32,
form field gaps 16._

## Component registry (living document)

Updated by the build after every new component; checked by the build before every
new component; audited by the build and /review. One entry per component:

```markdown
### ComponentName
- Path: `components/<feature>/ComponentName.tsx`
- Purpose: one line
- Variants/props: the public API surface
- Used by: pages/features using it
```

_(empty — first entry added by the first UI build)_

## Invariants

1. No visual value outside this file.
2. New tokens are added here first, then used — never inline-then-backfill.
3. The registry never goes stale: building a component and not registering it fails
   the gates .
