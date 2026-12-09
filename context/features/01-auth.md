# Feature 01 — Auth

- Feature ID: FEAT-01
- Status: done
- Depends on: none
- App: `acca`
- Out of scope: social sign-in, password reset by email, multiple users/roles (single owner only)

## Goal

The owner can create the one account, sign in with email + password, and sign out; every
app page is private. Includes the project foundation the first build needs.

## Capabilities

- [x] Project foundation — Next.js app, Tailwind v4 + shadcn/ui initialised with the Quiet study tokens and fonts, Prisma connected to Docker Postgres, Redis client, `src/lib/env.ts` validation; `npm run lint`, `typecheck`, `build` and `test` pass — evidence: `src/lib/env.ts`, `src/lib/db.ts`, `src/lib/redis.ts`, `src/app/globals.css`; `npm run lint`, `typecheck`, `build`, `test` pass; `test/lib/env.spec.ts`
- [x] Sign-up (`/sign-up`) creates the first account with email + password — proven by a test that signs up and gets a session — evidence: `src/features/auth/components/SignUpForm.tsx`; e2e "sign-up creates the first account and lands on the dashboard" (`test/e2e/auth.e2e-spec.ts`)
- [x] Sign-up is closed once an account exists — the page redirects to `/sign-in` and the server rejects the request with 403 — evidence: `src/lib/auth.ts` (user.create.before), `src/app/(auth)/sign-up/page.tsx`; `test/lib/auth.spec.ts`, e2e "sign-up is closed once the account exists"
- [x] Sign-in (`/sign-in`) with valid credentials starts a session (httpOnly cookie) and lands on `/dashboard`; wrong credentials show an inline error — evidence: `src/features/auth/components/SignInForm.tsx`; e2e "sign-up creates…" (httpOnly cookie), "wrong credentials show an inline error"
- [x] Sign-out from the app shell ends the session and returns to `/sign-in` — evidence: `src/components/layout/SignOutButton.tsx`; e2e "sign-out ends the session and returns to /sign-in"
- [x] Every app route redirects to `/sign-in` when signed out, and `requireUser()` returns 401 in actions/handlers — evidence: `src/proxy.ts`, `requirePageUser`/`requireUser` in `src/lib/auth.ts`; `test/proxy.spec.ts`, `test/lib/auth.spec.ts`, e2e "a signed-out visitor is sent to /sign-in"
- [x] Redis-backed auth — Better Auth uses Redis as secondary storage, and repeated sign-in attempts from one IP are rate-limited (429); sign-in still works when Redis is down — evidence: `src/lib/auth-storage.ts`, `src/lib/auth.ts`; `test/lib/auth-storage.spec.ts`, e2e "repeated sign-in attempts from one IP are rate-limited"; manual 2026-12-07: Redis container stopped → `POST /api/auth/sign-in/email` 200 and `/dashboard` 200
- [x] App shell (`src/components/layout/`) — dark-navy sidebar with Dashboard, Courses, Mock exams and the profile (initials, name, email) at its foot; header with page title, language switch, theme toggle and sign-out; works from 360 px (sidebar becomes a sheet) — evidence: `src/components/layout/*`, `src/app/(app)/layout.tsx`; e2e "signing in restores the saved language…" (360 px: no overflow, sheet menu with profile)
- [x] Interface languages — next-intl with `messages/uz.json`, `ru.json`, `en.json` (same keys); Uzbek by default; the UZ / RU / EN switch (header, and on the sign-in/sign-up pages) changes every interface string at once and is saved to `UserSettings.locale` (a cookie before sign-in) — proven by a test that switches to Russian and sees Russian text after reload — evidence: `src/i18n/request.ts`, `messages/*.json`, `src/features/auth/actions.ts`; `test/i18n/request.spec.ts` (same keys), `test/features/auth/actions.spec.ts`, e2e "the language switch changes every string and survives a reload"

## Contract

- Better Auth handler: `src/app/api/auth/[...all]/route.ts`
- Routes: `/sign-in`, `/sign-up` (auth shell), `/dashboard` (placeholder until FEAT-05)
- Tables: Better Auth tables + `UserSettings` incl. `locale` (`backend.md` §6 → 01 auth)
- i18n: `src/i18n/request.ts`, `messages/{uz,ru,en}.json`
- Components: shadcn `form`, `input`, `button`, `card`, `sidebar`, `dropdown-menu`, `sonner`

## Notes

- Password: minimum 8 characters (Better Auth setting).
- The sign-up closure is checked on the server in the same request that creates the user.
- Signed-in users visiting `/sign-in` or `/sign-up` go to `/dashboard`.
- Rate-limit window and attempt count: Better Auth defaults unless the developer sets them.
- Better Auth error messages are mapped to message keys, so they appear in the chosen language.
- Propose the shell, auth-form and feedback recipes (`ui.md` §7) for approval before building those screens.

## Implementation home

`src/features/auth/`, `src/lib/auth.ts` + `src/lib/auth-client.ts`, `src/app/(auth)/…`,
`src/app/(app)/layout.tsx`, `src/components/layout/`; tests in `test/features/auth/`, `test/e2e/auth.e2e-spec.ts`.

## Check log

<!-- Written by /review. Leave empty. -->

### 2026-12-09 — /solve: BUG-01-a, BUG-01-b, BUG-01-c closed by the developer's decisions
- Decisions applied ("всё по рекомендациям"): BUG-01-a: A) keep the letter mark until a real logo exists → wont-fix; BUG-01-b: A) keep the auth panel as in the approved canvas → wont-fix; BUG-01-c: A) allow the generated overlay blur → solved
- All capabilities ticked; no open bugs
- Gates: lint ✓ typecheck ✓ build ✓ vitest 141/141 ✓ playwright 32/32 ✓ design lint 0

### 2026-12-09 — /solve: BUG-01-d solved
- Prettier config added (`printWidth: 120`), hand-written files formatted; Project foundation re-ticked
- Gates: lint ✓ typecheck ✓ build ✓ vitest 138/138 ✓ playwright 31/31 ✓

### 2026-12-07 — /review: 6/9 available, 4 open (BUG-01-a/b/c needs-decision, BUG-01-d open)
- [x] Project foundation — works (gates green), but BUG-01-d (minor): no Prettier config, 120-column width not enforced
- [x] Sign-up, sign-up closed (403), sign-out, route guards / 401, Redis-backed auth, languages — specs in `test/features/auth`, `test/lib`, `test/proxy.spec.ts` and e2e `auth.e2e-spec.ts` pass
- [x] Sign-in — waits on BUG-01-a/b (needs-decision)
- [x] App shell — waits on BUG-01-c (needs-decision)
- Gates: lint ✓ typecheck ✓ build ✓ test ✓ (vitest 134/134, playwright 31/31) · design lint 0 errors (9 warnings, generated shadcn files only)
