# replay-consumer-cost notes: slot A (2026-11-23, HEAD cd021adb3d)

Written before reading replay-cost-B.md or replay-cost-C.md.

## Which tests still pay for a real consumer

- `capture-review.test.ts:14-85` spawns the fixture driver `capture-review.ts --case record`, whose `createReplayConsumer` (fixture `capture-review.ts:478`) runs `git archive` of the tree, `tar`, `git init` and `bun install --frozen-lockfile` (`satellite-replay-consumer.ts:188-228`). The preload mocks only `allowDirtySource` and `runSession`. Its own comment says "10.6 s alone, 106-171 s under framework:verify load" (`:81-82`). Alone on HEAD it took 3.7 s (lookup, 2026-11-23). The asserted property is ordering: a verifier refusal (`VERIFY_PHASE_ENTRY`) leaves the prior fixture untouched and exits 1 (`:75-77`).
- `capture-failure-mode.test.ts` and `capture-failure-layouts.test.ts` reach real consumers through spawned drivers (`capture-failure-layouts.test.ts:24`, comment in `capture-review.test.ts:81`). Their properties are evidence layout and cleanup on failure (`capture-failure-mode.test.ts:15-31`, layouts tests `:123-286`).
- `satellite-replay-consumer.test.ts` shims bun on PATH for all 7 builds, and four recorder tests mock the builder (lookup). They pay no install.

## Pick

The real install is incidental to all three properties: ordering, kept-evidence layout and cleanup. None asserts anything about `node_modules` or the lockfile. Removal: prove each property where it lives, in-process on the capture-shared functions with a prepared minimal root, and delete the driver spawn. The repo already did this once. Leaf fixture-flakes (cfc9a1aeed, 2026-10-24) moved two `capture-failure-mode` witnesses to in-process calls of `cleanup()`/`finishEvidenceRun()` with "spawnCalls delta 0" (`capture-failure-mode.test.ts:32-36,336-400`). The same move applies to the remaining driver-spawning cases: the record-ordering check in `capture-review.test.ts` and the per-driver layout cases. Cost: a test no longer runs a driver end to end, so a driver that skips the shared record step would pass. Removed by the check below.

## Rejected

- One shared consumer per suite run (a cache or a `beforeAll` across files): new machinery, cross-test state, and bun's `--isolate` runs files in separate processes, so sharing needs a file-system cache with its own staleness rule (signpost 1a).
- A bun shim on PATH, as `satellite-replay-consumer.test.ts` does: the driver later runs framework scripts inside the consumer that may import packages, so a shim install can break the verifier step the test needs to reach (unverified, low confidence).
- Raising the 300 s limit or moving the tests to another lane: signpost 5a.

## Evidence

- better-than-training: `capture-review.test.ts:14-85`, `capture-failure-mode.test.ts:15-36,79-82,336-400`, `capture-failure-layouts.test.ts:24,107-119,123-286`, `satellite-replay-consumer.ts:188-240`, commit cfc9a1aeed. Read 2026-11-23.
- practitioner (merge record): B's map and verify-load notes: "satellite record keeps the prior fixture" timed out in 19 kept red logs, 104 s median and 184 s p90 at merge.

## Pitfalls

- A driver that never calls the shared record or cleanup step passes the in-process proof. Charting probe: grep each driver for the shared step it relies on, `finishEvidenceRun` and the record writer, and list any driver with its own copy. A copy is the real defect (signpost 3a).
- The ordering property may live in the driver, not in capture-shared. Charting probe: read fixture `capture-review.ts` around the record step and name the function that writes `verify-network.json` after the verifier.
- Deleting the end-to-end spawn loses the only run of a driver against a real consumer in the merge verify. That run belongs to the paid capture path, which runs every driver for real when a recording is made.

## Question the fork does not ask

Do the layout cases in `capture-failure-layouts.test.ts` each need a driver, or does one shared failure path (the file's own comment at `capture-failure-mode.test.ts:26-28`, "the failure path after it is the one caller mode runs on every driver") make one witness enough?
