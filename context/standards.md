# Standards

Rules for all code. UI rules live in `ui.md`, backend rules in `backend.md`, placement in
`architecture.md`.

## Mindset

1. Read the feature file and context before writing code.
2. Build what the capability says — nothing more.
3. Every change is verifiable (test or command), or it isn't done.
4. Clean over clever; one thing at a time (no refactors mixed into feature work).
5. Fix root causes; handle errors as normal flow.

## TypeScript

- Strict mode; no `any` (use precise types or `unknown` + narrowing); no `as` to silence errors.
- Explicit return types on exported functions.
- Named exports only (except where Next.js requires a default export: `page`, `layout`, etc.).
- Immutability: `{ ...obj, x }` and `[...arr, item]`, never mutation.
- Functions under 50 lines; files 200–400 lines typical, 800 max; one component per file.
- Line width 120 (Prettier); comments explain *why* only.
- No TODO/FIXME without a linked bug or feature ID.

## State

- Server data: read in Server Components through services; mutate through Server Actions,
  then `revalidatePath` / `revalidateTag`. No `useEffect` + `fetch` for data.
- Client state: React state/context only. No extra state or data-fetching libraries without approval.

## Testing

- Tests live in `test/` at the mirrored path (`architecture.md` → Test structure).
- New behaviour ships with a happy-path test plus at least one error/edge case.
- Deterministic and isolated; the suite runs with no developer `.env`.
- Existing tests stay green.

## Dependencies

- The allowed stack is in `architecture.md`; anything new needs developer approval and is
  listed in the build report. Never add an alternative to a library already in use.
- Check the installed version's types/source in `node_modules/` before using an API — never guess.
- Never hand-write CLI-generated files: shadcn/ReUI components → `npx shadcn@latest add …`;
  migrations → `npx prisma migrate dev`; Prisma client → `npx prisma generate`. If the CLI
  can't run, stop and tell the developer.

## Security

- No secrets in source — `.env` only, validated in `src/lib/env.ts`.
- Auth + ownership checks before business logic.
- Sanitize anything rendered as HTML; never log tokens, passwords or personal data.
- Role checks (FEAT-14): content-changing actions call `requireAdmin()` (403 `forbidden`) and their pages
  `requirePageAdmin()`; pages hide edit controls with `canEdit = user.role === "admin"`. Reads of content go through
  `readableCourse` / `readableExam` (`src/lib/access.ts`); every per-user sub-select (attempts, completions, practice)
  filters by the reader's `userId`; 2026-12-15.
- A dialog that must outlive its own action's revalidation (e.g. one showing a password once) is rendered where the
  re-render keeps it mounted — not inside an empty state that the new data replaces; 2026-12-15.
