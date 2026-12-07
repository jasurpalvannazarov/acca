# API Context — Backend Surface

Machine-readable backend contract: the envelope, auth model, shared conventions,
and the living endpoint registry. `api-rules.md` says how to build endpoints; this
file IS the contract they share. Lock the envelope and auth model before the first
backend build.

## Response envelope (every endpoint, no exceptions)

```ts
type ApiResponse<T> = {
  success: boolean;
  data: T | null;        // payload on success, null on error
  error: string | null;  // user-friendly message on error, null on success
  meta?: {               // present on paginated lists
    total: number;
    page: number;
    limit: number;
  };
};
```

## Auth model

- Mechanism: _e.g. session cookie via auth provider / JWT access 15m + refresh 30d_
- Identity in handlers: _how a handler gets the current user, e.g. `await auth()`_
- Default: all endpoints protected; public ones explicitly marked in the registry.
- Ownership: resource access checks the resource belongs to the caller (or role
  permits) — 404 for resources the caller must not know exist.

## Pagination convention

- Query params: `?page=1&limit=20` (max limit _e.g. 100_).
- Response: `meta` block per the envelope.

## Validation convention

- Library: _e.g. Zod_. One schema per endpoint input, colocated with the handler
  or in a shared `schemas/` module per `architecture.md`.
- Validation failure → 400 with the first human-readable issue in `error`.

## Events / background jobs (if applicable)

- _Queue/event system, naming convention (`feature.entity.action`), where handlers live._

## Endpoint registry (living document)

Updated by the build with every endpoint they add or change; checked before adding
new ones (reuse > duplicate); audited by /review. One row per endpoint:

| Method | Path | Auth | Feature | Purpose |
| --- | --- | --- | --- | --- |
| _(empty — first row added by the first backend build)_ |

## Invariants

1. No endpoint outside the registry.
2. No response outside the envelope.
3. Types shared between client and server are defined once and imported — never
   duplicated by hand on the client.
