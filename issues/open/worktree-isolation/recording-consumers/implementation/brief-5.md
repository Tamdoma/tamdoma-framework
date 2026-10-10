# Brief 5 — U5: remaining `run-*-proof.ts` drivers dispose their consumer

## 1. Goal

Ten proof drivers get `consumer.dispose()` in `finally` after their evidence copy. Plan decision D6 applied to the shared `CONSUMER_ROOT` lane and default-root drivers.

## 2. Numbered acceptance criteria

1. In each file, the section after `createAcceptanceConsumer(...)` through the last consumer read/evidence write is wrapped in `try { ... } finally { consumer.dispose(); }` (or the returned object is disposed in a `finally` in `main()`/top-level).
2. Evidence copies (`copyEvidence`, `copyTree`, `writeJson` to run/evidence dirs) stay inside the `try` — they land before dispose.
3. Header comments that say the consumer is "rebuilt at run time" are updated to also state it is deleted when the run ends; no other prose changes.
4. No driver keeps a live consumer reference after `main()` returns.

## 3. Read-first list

Each file's `createAcceptanceConsumer` call site and its evidence-copy function:

- `.claude/workflow/scripts/run-analytics-docs-proof.ts` (:627, `copyEvidence` :650)
- `.claude/workflow/scripts/run-apply-change-proof.ts` (:301; restage comment :201)
- `.claude/workflow/scripts/run-docs-identity-proof.ts` (:577, `copyEvidence` :601)
- `.claude/workflow/scripts/run-extract-worker-reads-proof.ts` (:384)
- `.claude/workflow/scripts/run-internal-gate-function-proof.ts` (:872, `consumerStageValid` :614 — special case below)
- `.claude/workflow/scripts/run-log-facts-proof.ts` (:159, `releaseLease` :98 — keep it)
- `.claude/workflow/scripts/run-lookup-tools-proof.ts` (:509)
- `.claude/workflow/scripts/run-offer-reservation-proof.ts` (:174)
- `.claude/workflow/scripts/run-residue-triage-proof.ts` (:274, `releaseLease` :78 — keep it)
- `.claude/workflow/scripts/run-unit-outcome-proof.ts` (:1058)

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Files you own: the ten files listed above, and only those.

Interface (landed on lane HEAD):

```ts
const consumer = await createAcceptanceConsumer(...); // consumer.dispose(): void
```

Pattern per file — pick the smallest diff that enforces dispose-before-exit:

```ts
const consumer = await createAcceptanceConsumer(...);
try {
  // existing seeds, session runs, evidence copies
} finally {
  consumer.dispose();
}
```

For drivers that assign `consumer` inside a `try` already or pass `consumer.root` around, dispose where the reference is visible. Do not reorder stages or seeds.

`releaseLease` helpers (in `run-log-facts-proof.ts`, `run-residue-triage-proof.ts`) remove the `.session-lease.json` inside the consumer — keep them where they are; they run inside `try`, and `dispose()` wiping the folder afterwards makes them harmless.

Special case — `run-internal-gate-function-proof.ts`: it has a `consumerStageValid(outDir, revision)` cache (:614) that returns a synthetic `AcceptanceConsumer` (no `dispose` — this is also a typecheck error at HEAD after the interface change) to skip rebuilding when the `consumer-build` stage manifest is valid. A cached surviving consumer contradicts this leaf's contract. Fix: delete the `consumerStageValid` skip — always `createAcceptanceConsumer`, write the `consumer-build` manifest, and wrap the RUN_STAGES loop + `writeRecordings` + report section in `try`/`finally { consumer.dispose() }`. Keep the other stage-manifest caching (`runStageValid` for `run-*` stages) untouched — those cache stage *outputs*, not the consumer. Note in your report that the `consumer-build` stage manifest now always records a fresh build (harmless; the manifest is informational).

## 5. Do-not, reasons and exceptions

- Do NOT touch `run-context-acceptance.ts`, `record-composition-spine.ts`, `record-mockup-*.ts`, `run-variant-count-proofs.ts`, `check-variant-count-proofs.ts`, `run-shape-inline-trace.ts`, `run-excluded-worker-proof.ts`, `run-satellite-*.ts`, `run-batch-lane-trace.ts`, `run-gate-receipts-live.ts`, or any fixture script — sibling units own or out-of-scope.
- Do NOT remove `releaseLease` calls — they release orchestration state before dispose, not after.
- Do NOT keep a consumer-reuse path in `run-internal-gate-function-proof.ts` — delete `consumerStageValid` entirely per the special case above.
- Do NOT introduce a shared dispose helper across drivers — one `try/finally` per file is the minimal change.
- Do NOT change evidence paths, session launch code, or seeds.
- Return a mismatch with evidence instead of widening scope if a driver structures its consumer use so a `finally` cannot cover it.

Reasons restated: ownership disjointness across the wave; preserving stage order and seeds keeps recordings reproducible; per-file `finally` is the smallest diff that satisfies criterion 1.

## 6. Ordered steps

Advisory size: 10 files, under 55 turns (mechanical, ~4 turns/file; internal-gate slightly more).

1. For each file: read the `createAcceptanceConsumer` call site and the surrounding `main()`/top-level flow.
2. Wrap the post-build region in `try/finally { consumer.dispose(); }`. For drivers that `return 1`/`process.exit` inside the region, ensure the dispose still runs (convert to `process.exitCode = ...` or restructure so `finally` executes before exit — a `return` inside `try` runs `finally` fine; a `process.exit` inside `try` skips it).
3. `run-internal-gate-function-proof.ts`: apply the special-case edit (delete `consumerStageValid`, always build, try/finally dispose).
4. Update the header line(s) that describe rebuild behavior to mention end-of-run deletion.
5. After all ten: run section-7 command.
6. Commit `feat(proof-drivers): dispose lane consumer in finally on all run-*-proof drivers`.

## 7. Commands

```
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

with `AKROGON_BASE=35bd4ce02db82187c70f687f8e65d9fcc378eecf`. Do NOT run these drivers — live sessions.

## 8. Done-when, evidence and report

Done when: criteria 1–4 hold for all ten files and the section-7 command passes. No `Test-Change:` trailer expected. Return the commit ID and:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
