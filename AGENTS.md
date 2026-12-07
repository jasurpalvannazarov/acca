# AGENTS.md — Agent Contract

The full operating contract for every agent working in this project. `CLAUDE.md` is the
summary; this file is the law. When they disagree, this file wins.

## 1. Directory layout

```
project-root/
├── CLAUDE.md                       ← bootstrap + reading order
├── AGENTS.md                       ← this contract
├── .claude/skills/                 ← setup, build, review, solve, design-check
└── context/
    ├── project-overview.md         ← what we're building (developer-owned)
    ├── architecture.md             ← stack, folders, commands, tests, boundaries (HARD CONTRACT)
    ├── standards.md                ← code standards for all code
    ├── ui.md                       ← design direction, UI libraries, tokens, rules, registry, recipes
    ├── backend.md                  ← server rules, envelope, auth, database + Redis contract, endpoint registry
    ├── progress-tracker.md         ← feature + bug summary, `## Next` resume line
    ├── features/                   ← one file per feature: `NN-<module>.md` + `_template.md`
    ├── bugs.md                     ← every bug for this app
    └── memory.md                   ← patterns + decisions (cross-session knowledge)
```

Application code lives wherever `context/architecture.md` says. Agents never invent
folder structure.

## 2. The workflow

| Stage | Trigger | Reads | Writes |
| --- | --- | --- | --- |
| **Setup** | `/setup` (once per project) | the context files | project-overview, architecture (auth), ui.md §1, backend.md conventions, feature files, tracker |
| **Build** | developer asks: "build FEAT-NN" or one capability (the `build` skill) | feature file + context files | code + tests; ticks each capability once it passes the gates |
| **Review** | `/review NN` | feature file + the code | ticks `[x]` every capability that works, `[ ]` what is missing or broken; new bugs in `bugs.md`; sets `Status`; adds the `## Check log` |
| **Solve** | `/solve BUG-NN-x` · `/solve NN` · `/solve all` | `bugs.md` + the code | the fix + a regression test; bug `Status` → `solved`; re-ticks the capability |

Every stage ends by updating the feature `Status`, `context/progress-tracker.md` and its
`## Next` line, running the free consistency check `python .claude/skills/build/scripts/kit_check.py` (zero errors),
then stops.

### Design check (UI work — automatic, part of the build)

Before writing UI, the build reads `context/ui.md` → §1 Design direction, §2 UI libraries and
§6 Banned patterns. If §1 still says TBD, stop and ask the developer to fill it — never invent a look.

When the last capability of a feature that changed UI files passes its gates, before the
report:

1. **Tier 1 — design lint (free, no tokens):** `python .claude/skills/design-check/scripts/design_lint.py` on the changed files.
   Errors fail gate 8 like any lint error: fix them and re-run.
2. **Tier 2 — the `design-check` skill, once per feature build.** It runs in a forked
   subagent on a cheaper model, sees only the changed screens, and returns findings without
   editing anything.
   - **Safe fixes** (raw value → existing token, off-scale spacing → scale step, a missing
     loading / empty / error state, emoji → icon, contrast via an existing token): apply them,
     then re-run Tier 1 only.
   - **Decisions** (layout, colour, font, hierarchy, copy, adding or removing an element):
     never change them alone. Write each into `context/bugs.md` as `needs-decision`
     (`Found: … by design-check`) and list them in the report.

Cost rules: Tier 2 runs at most once per feature build — never per capability, never per
file edit, never from hooks — and is skipped when no UI file changed. `/review` runs Tier 1
only. The developer runs Tier 2 on demand with `/design-check NN`.

### Feature status (derived, never guessed)

| Status | Meaning |
| --- | --- |
| `todo` | no capability ticked |
| `in-progress` | some ticked, or all ticked with open bugs |
| `done` | every capability ticked and no open bug for this feature |

### Bug status

`open` → `needs-decision` → `open` → `solved` · or `wont-fix` (developer only). Only
`/solve` sets `solved`.

## 3. File formats

Feature files follow `context/features/_template.md`. A capability is ticked only with
evidence: a file path and a passing test or command.

`context/bugs.md`: a summary table, then one block per bug, newest first:

```markdown
### BUG-NN-x — <short title>

- Feature: FEAT-NN · Capability: <capability text>
- Severity: critical | important | minor
- Status: open | needs-decision | solved | wont-fix
- Found: YYYY-MM-DD by /review | design-check
- Where: `path/to/file:line`
- Expected: …
- Actual: …
- Decision: (question → answer, date)
- Fix: (what changed, which test proves it, date)
```

Bug IDs are `BUG-<NN>-<n>`, never reused.

## 4. Write ownership

| File / section | Writer |
| --- | --- |
| Feature header, Goal, Capability wording, Contract, Notes, Implementation home | developer; agents propose edits, never apply them silently |
| Capability checkboxes, `Status`, `## Check log` | build, review, solve |
| `context/bugs.md` | `/review` (new bugs); the build (`design-check` decisions); `/solve` (Status, Decision, Fix); developer (`wont-fix`) |
| `context/progress-tracker.md` | every stage that changes state |
| `context/memory.md` | after a build or a solve, new knowledge only |
| `architecture.md`, `standards.md`, `project-overview.md`, `ui.md` §1–4 + §6–7, `backend.md` §1–7 | developer; agents only with explicit approval |
| Registries (`backend.md` §8 endpoints + §7 Redis keys, `ui.md` §5 components), `backend.md` tables + migrations log | build and solve |

Re-read any shared file immediately before writing it; touch only your own section; if it
changed since you read it, re-read and re-apply.

## 5. Verification gates (blocking for build, review and solve)

1. Lint: zero errors on changed files
2. Typecheck: zero errors; suppressions need written reasons
3. Build: the real build command exits 0 (typecheck alone is insufficient)
4. Tests: related old and new tests pass, and every test file follows `context/architecture.md` →
   Test structure: one root `test/` folder (`setup.ts`, `helpers.ts`, `e2e/`), every other
   spec at its mirrored source path — none beside source files or inside `src/`.
   0 collected tests = fail
5. Capabilities: each `[x]` is proven by code + a test or command
6. Standards: placement per `context/architecture.md`; file names per `context/ui.md` → File naming;
   tokens-only UI built only from shadcn/ui, ReUI and Radix; validated, enveloped,
   auth-guarded actions and handlers; no unlinked TODO/FIXME; never hand-write
   CLI-generated files (shadcn/ReUI components, Prisma migrations) — run the CLI and
   surface to the developer if unavailable; duplicated operational mechanics (the same
   external call or data transformation in two places) fail: extract one shared service
7. Contract: backend work matches `context/backend.md`; UI work follows `context/ui.md`
8. Design lint (UI work only): design lint has zero errors on changed UI files; `design-check` safe fixes are applied and its decisions logged (§2 Design check)

## 6. Decisions belong to the developer

Agents never decide alone when a choice changes behaviour, the API contract, the DB schema,
security, money, or a spec's meaning, or when there is more than one reasonable fix. Ask
with options and a recommendation, record the answer, then act.

## 7. Context discipline

Read `context/project-overview.md` → `context/architecture.md` →
`context/standards.md` → `context/progress-tracker.md` before implementing, plus `ui.md`
and/or `backend.md` for the kind of work. Never implement from the prompt
alone. If a context file is wrong, stop, state the mismatch and the proposed doc change, and
continue only after approval. Code never drifts from docs silently.

- Third-party libraries: before using an API, check the installed version's types or source
  (`node_modules/`). Never guess function names, options or
  framework behaviour from memory.

## 8. Interaction style

- Stop at stage boundaries; the developer starts the next stage.
- Report failures plainly, with output.
- Unknowns are marked TBD and surfaced, never invented.
