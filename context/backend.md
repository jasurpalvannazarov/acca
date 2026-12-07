# Backend

Everything server-side in the one Next.js app: rules, the response envelope, auth, the
database contract, Redis usage, and the endpoint registry. Agents read this whole file
before backend work; `/review` checks code against it (gate 7). Changes to the schema,
envelope or auth model are developer decisions.

## 1. Where server code lives

- **Server Actions** (`src/features/<f>/actions.ts`) — mutations triggered by the UI.
- **Route Handlers** (`src/app/api/**/route.ts`) — JSON endpoints for anything outside the
  UI (webhooks, external clients, polling).
- **Services** (`src/features/<f>/service.ts`) — business logic and all Prisma/Redis access.
- Pages may read data by calling a service directly from a Server Component.

Actions and handlers stay thin: parse → validate (Zod) → authorize → call service → return envelope.

## 2. Rules

1. **Validate at the boundary.** Every input (form data, body, params, query) is parsed with
   the feature's Zod schema before any logic. Failure → 400 / `{ success: false }`.
2. **One envelope** (§3) for every Route Handler and Server Action result.
3. **Auth before logic.** Everything is protected by default; public endpoints are marked in
   the registry. Ownership checks return 404 for resources the caller must not see.
4. **Prisma only** — no string-built SQL. Multi-write mutations run in `prisma.$transaction`.
5. Errors: the client gets a friendly message; the server log gets the context, prefixed
   `[feature/operation]`. Never leak stack traces, SQL or secrets. Never log credentials or personal data.
6. No raw Prisma records to the client — map to types in `schema.ts`.

## 3. Response envelope (no exceptions)

Defined once in `src/lib/result.ts`:

```ts
type Result<T> = {
  success: boolean;
  data: T | null;        // payload on success
  error: string | null;  // user-friendly message on failure
  meta?: { total: number; page: number; limit: number }; // paginated lists
};
```

Route Handler status codes: 200/201 success · 400 validation · 401 unauthenticated ·
403 forbidden · 404 not found · 409 conflict · 500 unexpected (generic message).

## 4. Conventions

- REST paths: plural nouns (`/api/projects/:id/members`); GET / POST / PATCH / DELETE.
- Pagination from day one: `?page=1&limit=20`, max limit 100, `meta` in the envelope.
- Filtering/sorting via query params checked against an allowlist.

## 5. Auth model

- Mechanism: TBD (decided in `/setup`). Sessions live in httpOnly cookies — never localStorage.
- How server code gets the current user: TBD.

## 6. Database (PostgreSQL + Prisma)

- Schema: `prisma/schema.prisma`; migrations only via `npx prisma migrate dev --name <change>`
  (never hand-edited, forward-only); seed in `prisma/seed.ts`.
- Primary keys: TBD (e.g. `cuid()` or `uuid()`)
- Timestamps: `createdAt` / `updatedAt` on every model, stored as `timestamptz`
- Soft delete: TBD (e.g. `deletedAt`, or hard delete)
- Naming: models PascalCase singular, mapped to snake_case plural tables (`@@map`), fields
  camelCase mapped to snake_case columns (`@map`)

### Tables by feature

One `### NN <feature>` block per feature, in feature order:

```
### NN <feature>

| Model | Field | Type | Null | Default | Notes |
| --- | --- | --- | --- | --- | --- |
```

### Integrity rules (HARD)

Uniqueness, foreign keys, cascade behaviour, status transitions: TBD.

### Migrations log

Dated, newest first: what changed and which feature asked for it.

## 7. Redis

- One client in `src/lib/redis.ts`; keys namespaced `acca:<feature>:<entity>:<id>`.
- Every key has a TTL unless the registry below says otherwise.
- Redis is a cache — Postgres stays the source of truth; code must work after a Redis flush.

| Key pattern | TTL | Purpose | Feature |
| --- | --- | --- | --- |

## 8. Endpoint registry (living)

Updated by the build with every Route Handler or Server Action it adds; checked before adding
one (reuse over duplicate).

| Kind | Name / path | Auth | Feature | Purpose |
| --- | --- | --- | --- | --- |
