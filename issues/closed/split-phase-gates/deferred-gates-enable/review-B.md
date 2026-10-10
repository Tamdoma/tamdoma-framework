# Slot B review

Date: 2026-10-08
Base: `0892ca8e2e395504a1bafdbf727d74a50714faa8`
Reviewed head: `7d7b27ce61070d904311346a6f87ff3d2185361d`
Verdict: **nits**

## Scope and evidence

Read the brief, design, plan including implementation notes, implementation report, reference index, affected area pointers, live post-build procedure, hook launch/binding code, real verifier boundaries, fixture, and whole leaf diff. Debate is off, so no positions-B.md or rebuttal-B.md are expected. No AREA.md changed. No peer review was read. No code was edited or committed.

The registry change removes only the four disabled markers. Blocking flags, routes, published-root arguments, and the schema plan argument remain intact. The temp-skill entries match the live registry and execute real scripts. The changed live-list handoff supplies the newly required schema input. The stale decoy occupies the default dist directory while the published output occupies build, exercising the former guessed-root failure directly.

After the configured locked dependency setup, reran:

`bun test --isolate ./.claude/hooks/tests/deferred-gates-enable.test.ts ./.claude/hooks/tests/gate-route-binding-live-list.test.ts ./.claude/hooks/tests/gate-route-binding-replay.test.ts ./.claude/hooks/tests/verification-gates.test.ts`

Result: exit 0, 69 pass, 0 fail, 357 assertions, 4 files. This focused run checks the newly active verifier wiring and the two changed existing tests.

- C1: Correct published fixture passes all four real scripts through completeDispatch and separate gate-list launches. Live-list tests cover direct default/build-verify/page-assembly-finalize, split finalize, resumed redispatch, and repair followed by build.
- C2: Four mutations produce the expected functional failures through the hook, with the correct pending gate. Separate script runs prove each mutation leaves the other three gates green.
- C3: The broken populated stale dist does not affect the hook's published build. Breaking the published sitemap pends sitemap-shape. All four scripts explicitly pointed at the stale build reject it with DIST_ROOT_FOREIGN_BUILD. The per-gate direct negative runs also execute with that stale directory present.
- C4: Static registry order places composition coverage before architecture. Live-list ordered equality verifies that launch order on the full enabled set, including split and resumed runs.

Reused the implementation report's completed parity, contracts, and full selftest evidence (2687 pass, 6 todo, 0 fail). No code changed and no specific concern justifies repeating those checks. `git diff --check 0892ca8...HEAD` exits 0. No required live external operation or credential is involved.

The unchanged post-build gate-list procedure documents the enabled flag and exact published-root binding correctly. Activation needs no change to that procedure. Its schema packaging checklist has the pre-existing concern N1 below.

## Test-Change trailers

Commit `664386bf7` has both trailers required by akrogon's `src/test-files.ts` path rule:

```text
Test-Change: .claude/hooks/tests/gate-route-binding-live-list.test.ts brief deferred-gates-enable C1: the enabled schema gate needs schema_recommendations_path in the stub handoff
Test-Change: .claude/hooks/tests/gate-route-binding-replay.test.ts brief deferred-gates-enable C1: the build-verify recording predates the four enabled gates, exclude them from the exact-order match
```

Both cite the actual changed outcome. Adding the plan input preserves launch coverage. The replay adjustment preserves the historical eleven-gate recording, whose old equality to the current registry became false when C1 enabled four more gates. Full current launch/order coverage remains in gate-route-binding-live-list.test.ts and real-script behavior in deferred-gates-enable.test.ts. It does not prove a fresh agent recording of the fifteen-gate run, but this leaf does not require that model stage. All other test/fixture paths are newly added, so require no change-of-existing-test trailer.

## Findings

No Fixes or operator actions.

N1: Pre-existing schema packaging checklist drift. `post-build-gate.md:131` and its report checklist at line 245 describe exactly one JSON-LD script/graph, while `verify-schema-conformance.js:271-286` puts multiple blocks and graph packaging in review findings and still checks functional content. Concern: a reader could treat packaging alone as a manual failure despite a successful enabled gate. Reproduction evidence: `bun .claude/skills/dev-build-astro/scripts/verify-schema-conformance.js --self-test` exits 0 and the double-jsonld case emits `SCHEMA_REVIEW:DOUBLE_JSONLD:/`, followed by the fixture-suite PASS. This is a handcrafted fixture, not evidence of a real producer build rejected by a reader. Defer because the text predates this diff, plan D2 excludes edits to this document, and no realistic blocking consequence has been established. Promote to Fix with a real producer/integration build carrying valid planned content across multiple blocks plus a trace of this checklist rejecting it, which would violate C1 and the design's non-blocking form rule.

Reusable N1 recorded in the registered checkout's learnings/LESSONS.md and learnings/history/2026-10-08-gate-activation-packaging-checklist-drift.md, left uncommitted for the operator.

## Phase result

`akrogon phase deferred-gates-enable merge --slot B --verdict nits` returned `moved merge`.
