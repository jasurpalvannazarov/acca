# Architecture Context

Developer-owned. HARD CONTRACT: file placement, stack choices, and boundary rules
here are non-negotiable for agents — the gates reject violations. If this file is still
a template, agents refuse to build.

This is the feature-based answer to "the agent chooses the architecture for you":
here, the developer (optionally with the agent's proposal) locks the architecture
BEFORE the first feature is built.

## Stack

| Layer | Technology | Role |
| --- | --- | --- |
| Frontend | _e.g. Next.js 16 (App Router, RSC default)_ | _web UI_ |
| Backend | _e.g. Next.js route handlers / NestJS / Ktor_ | _API_ |
| Database | _e.g. PostgreSQL_ | _persistence_ |
| ORM / data access | _e.g. Prisma_ | _queries + migrations_ |
| Auth | _e.g. session cookies via …_ | _identity_ |
| Testing | _e.g. Vitest + Playwright_ | _unit / e2e_ |

## Commands

| Action | Command |
| --- | --- |
| Dev server | _`npm run dev`_ |
| Lint | _`npm run lint`_ |
| Typecheck | _`npm run typecheck`_ |
| Build (native gate) | _`npm run build`_ |
| Tests | _`npm test`_ |
| Design lint (UI gate 8) | `python3 .claude/skills/design-check/scripts/design_lint.py` (changed files; `--all` for every UI file) |

Build, `/review` and `/solve` run exactly these — keep them accurate.

## Folder structure

```
src/
├── app/            ← routes and pages only — orchestration, no business logic
├── components/     ← UI components, grouped by feature
├── lib/            ← shared utilities and service layer (reusable mechanics)
├── server/         ← business logic, data access
└── ...             ← adjust to the real project and keep current
test/               ← mirrors src/ (see Test structure)
```

Every file an agent creates must fit this tree; test files follow
**Test structure** below. New top-level folders require
developer approval first.

## Test structure (HARD)

Every project built from this template uses this exact test layout. Gate 4 fails any change whose test files break any rule below.

```
test/
├── main.spec.ts               ← lifecycle / bootstrap only
├── app.spec.ts                ← HTTP-level (API) or root shell (UI)
├── setup.ts                   ← self-contained test env (setup.py for Python)
├── helpers.ts                 ← fixtures, factories, mocks (no assertions)
├── configs/                   ← mirrors src/configs
├── database/                  ← mirrors src/database
├── core/                      ← mirrors src/core
├── shared/                    ← mirrors src/shared
├── <…>/                       ← every other src/ folder, mirrored
└── e2e/                       ← <area>.e2e-spec.ts / <area>_e2e_spec.py
```

Source → spec mapping:

```
src/core/files.service.ts          → test/core/files.service.spec.ts
src/configs/env.ts                 → test/configs/env.spec.ts
app/core/files_service.py          → test/core/files_service_spec.py
```

1. **One location only.** Every test file lives under `test/` at the project root (one per deployable in a monorepo) — never next to a source file, never inside a module/feature folder, never in a second test folder.
2. **Fixed root files — nothing else at the root.** `main.spec` covers lifecycle only: bootstrap, startup, graceful shutdown. `app.spec` covers HTTP-level behavior (root API, envelope, global errors) for APIs, or the root shell (router, layouts, guards) for UIs. `setup` makes the suite self-contained: test env defaults, global mocks, global hooks — loaded by the runner; no developer `.env` is required. `helpers` holds shared fixtures, factories and mocks — no assertions. Besides these four, the root holds only mirrored folders and `e2e/`.
3. **Mirror the source tree.** Every other spec sits at the path of the file it tests: same folder names, same file name, plus the stack's suffix: `.spec.ts(x)` for TS/JS, `_spec.py` for Python, `_test.dart` for Dart (the only one `flutter test` accepts).
4. **One spec per source file.** Moving or renaming a source file moves or renames its spec in the same change.
5. **No catch-all spec.** Logic shared across the app is tested at the mirrored path of the file that owns it — never in a "global" / "misc" / "utils" spec.
6. **Specs import only source code and the helpers file** — never another spec, never a fixture defined inside another spec.
7. **End-to-end tests** live only in `test/e2e/`, named `<area>.e2e-spec.ts` / `<area>_e2e_spec.py`. Unit/integration specs never go there; the e2e folder may hold one `helpers` file of its own (route/bridge mocks, launch fixtures).
8. **Runner config follows the folder.** Unit-runner globs, setup file, e2e `testDir` and coverage roots point at `test/` and the source root. Python additionally needs `python_files = ["*_spec.py"]`, `testpaths = ["test"]`, `pythonpath = ["."]`, `addopts = "-p test.setup"` (test functions inside specs still start with `test_`). If the config disagrees with this section, fix the config in the same change.
9. **Same tree in every template.** The root file names (`main`, `app`, `setup`, `helpers`, `e2e/`) are identical across all stacks, so a developer moving between a TS and a Python API finds the same layout. A change to this rule is applied to every template at once.
10. **Legacy layout is drift, not precedent.** If existing code or a feature spec places tests elsewhere (e.g. a module's own `tests/` folder or `*.test.ts` files), new and modified tests still follow this section; moving the old ones is its own change — surface the drift to the developer, never silently mass-move files.

## Boundary rules (HARD)

1. No UI logic in API routes; no DB calls in components.
2. Business logic lives in the service layer, not in route handlers or pages.
3. No raw DB records returned to the client — map to explicit response types.
4. Modules do not reach into each other's internals — shared code goes through `lib/`.
5. Never mutate data structures — return new objects (immutability everywhere).

## Cross-cutting invariants

- _e.g. money stored as integer minor units; all timestamps TIMESTAMPTZ UTC;
  soft deletes only; all user-facing strings translated._

## Decisions log

Locked decisions agents must not re-litigate. One line each: decision, why.

- _(none yet)_
