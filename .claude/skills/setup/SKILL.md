---
name: setup
description: Set up the project — interview the developer and fill context/project-overview.md, confirm context/architecture.md (auth), fill context/ui.md §1 Design direction and the context/backend.md database conventions, and turn the in-scope list into feature files. Use only when the developer runs /setup or asks to set up / initialise the project. Never writes application code.
argument-hint: "[overview | architecture | design | database | features]"
disable-model-invocation: true
allowed-tools: Bash(python .claude/skills/build/scripts/kit_check.py *)
---

# Setup

You turn the kit's placeholders into this developer's project by asking, not guessing. You
only edit files under `context/`. Arguments: `$ARGUMENTS` — run one part only, or all
parts in order when empty.

## Rules

- Ask in small rounds (at most 4 questions at a time; use the question tool when
  available). Offer 2–4 concrete options with a recommendation; "Other" is always allowed.
- Show what you will write before writing a file that already has real content. Never
  delete content the developer wrote; template demo content may be replaced once confirmed.
- Unknown answers stay `TBD` — never invent a business rule, price, limit or brand.

## 0. Detect

Read `CLAUDE.md`, `context/project-overview.md`, `context/architecture.md`,
`context/features/`, `context/ui.md` and `context/backend.md`. Tell the developer in 3
lines: the stack, whether the overview is still a placeholder, and how many feature files exist.

## 1. Overview → `context/project-overview.md`

Ask: what it is and for whom (2–3 sentences); the 2 goals; surfaces/platforms; the core
user flow (3–6 steps); roles; key business rules (money, limits, time zones, compliance);
in scope for this milestone; out of scope. Write each section; keep it short.

## 2. Architecture → `context/architecture.md`

The stack is fixed (one Next.js app, PostgreSQL + Prisma, Redis, shadcn/ui + ReUI + Radix).
Confirm only: environments, and what the developer adds — the **auth** mechanism (fills the
`Auth` TBD here and `backend.md` §5), payments, file storage. Anything new needs explicit
approval and goes into the Decisions log. Change only what they confirm.

## 3a. Design direction → `context/ui.md` §1

Ask for the product feel (3 adjectives) and 1–3 reference products. Then propose **three
directions** that fit those answers, each as one line per §1 field (fonts, colour + accent
rule, theme, density, radius, shadow, motion, imagery, gradients), all achievable with
shadcn/ui + ReUI + Radix and lucide icons. Avoid everything in §6 Banned patterns. The
developer picks or mixes; write the chosen lines into §1 so no `TBD` is left, and the §7
recipes they settle. The theme token values themselves go into `src/app/globals.css` at the
first UI build.

## 3b. Database conventions → `context/backend.md` §6

Confirm: id type (cuid / uuid), soft delete or hard delete, money type and currency,
tenancy. Write the answers.

## 4. Features → `context/features/`

1. Map the in-scope list to features. For each existing feature file, ask: keep, adapt, or
   archive. Archive = move to `context/features/_archive/` (never delete).
2. New features: copy `context/features/_template.md` to `NN-<module>.md` (next free
   number), fill the header, Goal and 4–10 testable Capabilities, all `[ ]`, Status `todo`.
   Show the capability lists for confirmation before writing.
3. Rebuild the Features table in `context/progress-tracker.md` (one row per active feature,
   `todo`, `0/<total>`, `0` open bugs, today's date) and set `## Next` to
   `build FEAT-01` (or the first feature with no unmet dependency).

## 5. Check and report

Run `python .claude/skills/build/scripts/kit_check.py` → zero errors; list remaining
`TBD` warnings as open questions in the tracker. Report: files changed, features kept /
archived / added, open questions, and the next command. Stop.
