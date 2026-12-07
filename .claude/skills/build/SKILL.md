---
name: build
description: Build a feature from its capability checklist. Use when the developer says "build FEAT-NN", "build feature NN", "/build NN" or asks to build one capability of a feature. Builds the unticked capabilities one by one (code → test at the mirrored path → gates → tick with evidence), runs the design check once for UI features, runs kit_check, updates the tracker, reports and stops. Never starts /review or /solve by itself.
argument-hint: "FEAT-NN [capability text]"
allowed-tools: Bash(python "${CLAUDE_SKILL_DIR}/scripts/kit_check.py" *), Bash(python .claude/skills/design-check/scripts/design_lint.py *)
---

# Build

You build what a feature file says is missing, and nothing else. `AGENTS.md` is the law;
this skill is the order of work so no step is skipped. Arguments: `$ARGUMENTS`.

## 0. Preflight — stop and ask if any fails

1. `context/features/NN-*.md` exists and has a Goal and Capabilities. One capability named
   → build only that one.
2. `context/project-overview.md` and `context/architecture.md` hold no `TBD` that this work
   depends on. UI work: `context/ui.md` §1 Design direction is filled.
3. Every `Depends on: FEAT-MM` is `done` in `context/progress-tracker.md` — if not, warn and
   ask whether to continue.
4. Baseline: `python "${CLAUDE_SKILL_DIR}/scripts/kit_check.py" --feature NN`. Errors that
   were there before you started are drift: report them and ask; never fix silently.

## 1. Read (once, not per capability)

The feature file (all of it), `architecture.md` (folder + test structure, commands),
`standards.md`, `memory.md`, and for the kind of work: `ui.md` (UI) and/or `backend.md`
(server, database, Redis). Third-party APIs: check the installed version's types/source before use.
UI is built only from shadcn/ui, ReUI and Radix (`ui.md` §2).

## 2. For each unticked capability, in order

1. **Plan** — files to touch per `architecture.md`; anything the docs don't settle that
   changes behaviour, contract, schema, security or money → ask (options + recommendation),
   then continue with the next capability while you wait.
2. **Code** — smallest change that delivers the capability; reuse existing services
   instead of duplicating calls or transformations.
3. **Test** — happy path + at least one edge case, at the mirrored path in `test/`.
4. **Gates 1–7** (`AGENTS.md` §5) on changed files and related tests, one heavy check at a
   time. UI files changed → also gate 8, the design lint:
   `python .claude/skills/design-check/scripts/design_lint.py`.
5. **Tick** `[x]` only when every gate is green. Failing after one corrective attempt →
   leave `[ ]`, write the diagnosis in the report, move on. No third identical attempt.
6. Update the registries you touched (`backend.md` §8 endpoints/actions, §7 Redis keys,
   §6 tables + migrations log; `ui.md` §5 components).

## 3. Design check — UI features only, once

If this build changed UI files: run the `design-check` skill **once** (`/design-check NN`),
apply its safe fixes, re-run the design lint only, and write each decision into
`context/bugs.md` as `needs-decision` (`Found: <date> by design-check`). Never run it per
capability.

## 4. Close

1. Feature `Status` (derived: todo / in-progress / done), `progress-tracker.md` row, one
   Session notes line, and the `## Next` line (usually `/review NN`).
2. `memory/patterns.md` / `decisions.md` — only genuinely new knowledge, deduplicated.
3. `python "${CLAUDE_SKILL_DIR}/scripts/kit_check.py" --feature NN` → zero errors. Fix
   what your build caused; report anything older.

## 5. Report and stop

```
BUILD — FEAT-NN <title>
Built:     [x] <capability> — <file> · <test that proves it>
Not built: [ ] <capability> — <failed gate / question>
Gates:     lint ✓ · typecheck ✓ · build ✓ · tests ✓ · design lint ✓ (UI)
Design check: pass | <n> fixes applied, <n> decisions → bugs.md
kit-check: 0 errors
Questions: <decisions waiting for the developer>
Next: /review NN
```

Do not start `/review` or `/solve`. The developer starts the next stage.
