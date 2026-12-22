# Brief: lens-module-load

## What

`integrations/lens/` is marked as an ES module folder, so Node can load the shared file-type table. The loader workaround in the first-paint gate is deleted.

## Why

Tamdoma/tamdoma-framework#1083. The Lighthouse gate stops under Node because the repo's root marks every `.ts` file as CommonJS. The first-paint gate carries its own workaround for the same cause.

## Done-criteria

1. Importing `.claude/skills/_shared/libraries/static-http.mjs` works under Node with no loader hook, and under Bun. On the base revision the Node import fails.
2. `runSampledPages` of `verify-lighthouse-floor.js`, run under Node with one page to measure and an injected `runPage`, serves that page from its own local server. On the base revision it stops at the import.
3. `verify-first-paint.js` holds no module hook, and its run under Node gets past the server start on a small built site.
4. `bun integrations/lens/scripts/check-mockup-types.ts --recorded integrations/tests/fixtures/lens-mockup-types/recorded.ts`, the lens integration tests and the typechecks give the same results as before.
5. A release build and a consumer update carry the new file.
