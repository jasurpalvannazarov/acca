# Feature 01 — Auth

- Feature ID: FEAT-01
- Status: todo
- Depends on: none
- App: `acca`
- Out of scope: social sign-in, password reset by email, multiple users/roles (single owner only)

## Goal

The owner can create the one account, sign in with email + password, and sign out; every
app page is private. Includes the project foundation the first build needs.

## Capabilities

- [ ] Project foundation — Next.js app, Tailwind v4 + shadcn/ui initialised with the Quiet study tokens and fonts, Prisma connected to Docker Postgres, Redis client, `src/lib/env.ts` validation; `npm run lint`, `typecheck`, `build` and `test` pass
- [ ] Sign-up (`/sign-up`) creates the first account with email + password — proven by a test that signs up and gets a session
- [ ] Sign-up is closed once an account exists — the page redirects to `/sign-in` and the server rejects the request with 403
- [ ] Sign-in (`/sign-in`) with valid credentials starts a session (httpOnly cookie) and lands on `/dashboard`; wrong credentials show an inline error
- [ ] Sign-out from the app shell ends the session and returns to `/sign-in`
- [ ] Every app route redirects to `/sign-in` when signed out, and `requireUser()` returns 401 in actions/handlers
- [ ] Redis-backed auth — Better Auth uses Redis as secondary storage, and repeated sign-in attempts from one IP are rate-limited (429); sign-in still works when Redis is down
- [ ] App shell (`src/components/layout/`) — sidebar with Dashboard, Courses, Mock exams; header with theme toggle and sign-out

## Contract

- Better Auth handler: `src/app/api/auth/[...all]/route.ts`
- Routes: `/sign-in`, `/sign-up` (auth shell), `/dashboard` (placeholder until FEAT-05)
- Tables: Better Auth tables + `UserSettings` (`backend.md` §6 → 01 auth)
- Components: shadcn `form`, `input`, `button`, `card`, `sidebar`, `dropdown-menu`, `sonner`

## Notes

- Password: minimum 8 characters (Better Auth setting).
- The sign-up closure is checked on the server in the same request that creates the user.
- Signed-in users visiting `/sign-in` or `/sign-up` go to `/dashboard`.
- Rate-limit window and attempt count: Better Auth defaults unless the developer sets them.
- Propose the shell, auth-form and feedback recipes (`ui.md` §7) for approval before building those screens.

## Implementation home

`src/features/auth/`, `src/lib/auth.ts` + `src/lib/auth-client.ts`, `src/app/(auth)/…`,
`src/app/(app)/layout.tsx`, `src/components/layout/`; tests in `test/features/auth/`, `test/e2e/auth.e2e-spec.ts`.

## Check log

<!-- Written by /review. Leave empty. -->
