# acca

Built with the Agentic Features kit for Claude Code: each feature lives in one file
(`context/features/NN-name.md`) with a capability checklist; agents build, review and fix,
and you make every real decision.

## Workflow

```
/setup                 # once: answers → context files, design direction, feature list
build FEAT-01          # builds the unticked capabilities
/review 01             # checks the feature, writes bugs into context/bugs.md
/solve BUG-01-a        # fixes one bug (also: /solve 01 · /solve all)
```

## Layout

| Path | Purpose |
| --- | --- |
| `CLAUDE.md` / `AGENTS.md` | session bootstrap + the full agent contract |
| `context/` | project overview, architecture, standards, design, API, features, bugs, progress |
| `.claude/skills/` | `setup`, `build`, `review`, `solve`, `design-check` |

Free checks (need Python 3): `.claude/skills/build/scripts/kit_check.py` and
`.claude/skills/design-check/scripts/design_lint.py`.
