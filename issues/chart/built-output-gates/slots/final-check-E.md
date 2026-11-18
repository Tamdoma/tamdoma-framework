# Final check E: built-output-gates round 1

Checks of `[corr]` items only, at head `def6a2465a`, 2026-11-18.

F1: none. The recording claim holds: `ingest-recording.test.ts` reads recorded `output/findings.json` and asserts on it (`:226`, `:270-282`, practitioner), it never reruns the mapper.

F2: the build-record-wins correction contradicts the injector's contract. `inject-schema-facts.ts:14-19` (practitioner) merges globals, then route facts, then the plan's route tokens, with producer-stamped values winning, and the worker emits that graph verbatim (`schema-graph-rendering.md:30`). So a route `[site-url]` that differs from `fileUrl('index.html', policy)` is a legal emitted `@id` under the batch contract, and the verifier would flag it `SCHEMA_MISSING_ID`. No pick aligns the injector or scopes the leaf to it. The committed fixture shows the same split today: dist ids use `https://shop.example/` while its `.build-origin.json` site is `https://example.com`, so the fixture rebuild must align record, plan tokens and emitted ids together, not only the dist file shape.

F3: one documented caller survives broken. `whole-skill-default.md:1206` runs the verifier with `--strict` and no `--dist-root` at `post_verification`, where a dist exists. Under O3 that still exits `DIST_ROOT_MISSING` (ran at head: `DIST_ROOT_MISSING: no --dist-root supplied`, practitioner). The shape fixes the binding and self-tests but names no removal for this caller, and `whole-skill-default.md` is not the hash-pinned file.

F4: none

F5: none

F6: none

F7: none

F1: ok
F2: block: build-record-wins contradicts inject-schema-facts merge order, with no pick aligning the injector
F3: block: whole-skill-default strict invocation has no --dist-root and stays DIST_ROOT_MISSING
F4: ok
F5: ok
F6: ok
F7: ok
