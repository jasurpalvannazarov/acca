# Project Standards

Implementation rules for all code in this project, regardless of layer.
UI-specific rules live in `ui-rules.md`; API-specific rules in `api-rules.md`.
Distilled from proven production standards — adjust to the project's stack,
then treat as locked.

## Engineering mindset

1. **Think first** — read the feature file and relevant context before writing code.
2. **Scope is sacred** — build what the capability says; nothing more, nothing less.
3. **Every change is verifiable** — if it can't be tested or observed, it isn't done.
4. **Clean over clever** — boring, readable code wins.
5. **One thing at a time** — never mix refactoring with feature work.
6. **Failures are expected** — handle errors as first-class flow, not afterthoughts.
7. **Fix root causes** — never patch symptoms or wrap broken code.

## TypeScript (adapt section to project language)

- **File names (HARD):** PascalCase for pages, components, layouts and providers; camelCase for hooks (`useX.ts`) and every other module; lowercase/kebab-case folders; generated and framework-reserved files keep their names — full table in `ui-rules.md` → File naming.
- Strict mode always; no `any` — use precise types or `unknown` plus narrowing.
- No type assertions (`as`) to silence errors; fix the type instead.
- Explicit return types on exported functions.
- Validate external data (user input, API responses, file content) with schemas
  at the boundary — never trust it.

## Immutability (critical)

Always create new objects; never mutate existing ones. `{ ...obj, field: value }`
over `obj.field = value`; `[...arr, item]` over `arr.push(item)`. Prevents hidden
side effects and makes concurrency safe.

## Code structure

- **SOLID + DRY** — single-responsibility per unit (one reason to change); never copy-paste
  a block — extract into a named unit.
- **Functions <50 lines** — if a function grows beyond 50 lines, split it.
- **Line width 120** (`printWidth: 120`) — let Prettier wrap; never hand-wrap to 80/100.
- **No single-use constant hoisting** — extract to a named constant only when the value is
  reused in 2+ places or is genuine shared config (env keys, tokens, API routes). Inline
  literals at the call site when used once; single-use "constant bags" are banned.
- **File/folder splitting** — one concern per file/folder; split when a file mixes
  technologies or concerns that don't belong in the same volume (e.g. data-fetch logic
  inside a UI component, server-only util in a client module).

## Files and naming

- Folders: `kebab-case`. Components: `PascalCase.tsx`. Utilities: `camelCase.ts`.
- One concern per file; one component per file; named exports (no default exports).
- Component file order: imports → types → component.
- Files focused and small: 200–400 lines typical, 800 hard maximum.
- Organize by feature/domain, not by type.

## Feature-based architecture

**Default structure** — use this unless the client specifies otherwise. Domain code
lives in self-contained feature slices — `src/features/<domain>/` with sub-folders
for pages, components, services, queries, validators, types, etc. Routing stays thin
(re-exports only). Never import another feature's internals — promote shared logic to
the top-level foundation instead.

Top-level shared foundation:

- `src/libs/api.ts` — centralized API client (auth headers, envelope unwrapping, base URL). All API calls route through here; never call `fetch` directly from a component.
- `src/libs/utils.ts` — global utility functions shared across features.
- Other shared infrastructure (formatters, validators, constants) lives in `src/libs/` as well.
- `src/components/` — shared UI (split into `ui/`, `widgets/`, `providers/` — see `ui-rules.md`).
- `src/hooks/` — shared React hooks.
- `src/layout/` — shell layout components (see `ui-rules.md`).

## State and auth

- **Server state:** use a dedicated data-fetching library (e.g. TanStack Query) for all
  client-side reads — never `useEffect + fetch`.
- **Client/UI state:** use a lightweight store (e.g. Zustand) for cross-component UI state.
- **Session:** auth tokens live in httpOnly cookies — never in `localStorage` or
  `sessionStorage`. Never store tokens in the browser's writable storage.

## Error handling

- Never an empty catch block; never silently swallow errors.
- User-facing surfaces show friendly messages; logs carry the detailed context.
- Prefix log messages with their context: `console.error("[auth/login] …", err)`.
- Fail fast on invalid state with clear messages.

## Testing

- **Where tests live (HARD):** every test file goes in `test/` (`main`, `app`, `setup`, `helpers`, `e2e/`), at the path that
  mirrors its source file — see `architecture.md` → **Test structure**. Never beside a
  source file, never inside a module/feature folder. `setup` keeps the suite
  self-contained: tests run on a clean checkout with no developer `.env`.
- New behavior ships with tests: happy path plus at least one edge/error case.
- Tests must be deterministic and isolated; fix the implementation, not the test
  (unless the test is wrong).
- Pre-existing tests stay green — a change that breaks them is not done.

## Comments and TODOs

- Comments explain *why*, only where the code can't say it.
- No TODO/FIXME/HACK without a linked bug or feature — the gates reject unlinked deferred work.

## Dependencies

- Prefer battle-tested libraries over hand-rolled utilities — but adding a new
  dependency requires developer approval; list it in the build report .
- Never install an alternative to a library the project already uses.
- Before using any third-party library, load its installed skill if present, or
  verify against the installed version's documentation — library APIs change;
  training data goes stale.
- **Never hand-write files that a library's CLI generates.** Run the CLI instead:
  - shadcn components → `npx shadcn@latest add <component>`
  - ORM migrations → the ORM's generate/migrate command
  - API types → the project's codegen command (e.g. `pnpm gen:api`)
  - Any other scaffolded or generated artifact — same rule.
  Hand-writing generated files creates drift that breaks future CLI runs and
  violates the library's own upgrade path. If the CLI is unavailable in the
  current environment, stop and surface it to the developer — do not improvise.

## Security

- No secrets in source — environment variables only; validate required env vars at startup.
- Parameterized queries only; sanitize anything rendered as HTML.
- Auth and ownership checks before business logic on protected operations.
- Never log tokens, passwords, or personal data.
