# Feature NN — <Title>

<!-- Copy this file to NN-<module>.md (e.g. 03-billing.md), zero-padded NN matching FEAT-NN.
     Write the Goal and the capabilities (all [ ]), then build it or run /review NN. -->

- Feature ID: FEAT-NN
- Status: todo
- Depends on: FEAT-MM | none
- App: `acca`
- Out of scope: anything ambiguous you explicitly do NOT want built (and which feature owns it)

## Goal

One or two sentences: who can do what when this feature is done.

## Capabilities

`[x]` = available in this app (checked by `/review`). `[ ]` = not available yet.

- [ ] Capability (`METHOD /path` or `/route`) — what proves it works
- [ ] Another capability — one line each, small enough to build and test on its own

## Contract

Server Actions and Route Handlers (name/path, status codes), Prisma models (from
`context/backend.md` §6), Redis keys; for UI: routes, actions used, shadcn/ReUI components.

## Notes

Rules and edge cases that remove guesswork: validation, permissions, statuses, what must never happen.

## Implementation home

Where the code lives, per `context/architecture.md`: `src/features/<feature>/`, routes in
`src/app/…`, tests in `test/features/<feature>/`.

## Check log

<!-- Written by /review. Leave empty. -->
