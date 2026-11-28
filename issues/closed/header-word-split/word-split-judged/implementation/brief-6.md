# Worker brief 6 — check.fix W2: re-derive the four cases with recorded-tuple reconciliation (F1 cascade + F2)

## Context

Leaf `word-split-judged`, check.fix. Two inputs:

1. **F1 cascade.** W1 has rewritten word grouping in `page-measure.mjs`. `measurementIdentity()` hashes `page-measure.mjs` into every capture manifest's `measurement_hash`, so every real (non-stub) capture in all four rendered-review cases is stale and must be re-measured. This is exactly U4's D12 re-derivation, repeated.
2. **F2 (review-B.md).** Slot B found that U4's re-derivation let the capture tuple set drift: nav-groups tuples were added and scrolled tuples re-picked by the current capture protocol, and the recorded `site-review.json` P1 entries cover none of them — the recording no longer stands for the evidence it replays. B's verdict: preserve the recorded tuple set when remeasuring (the repair), or pay for a fresh recorded pass (rejected: the design locked no-model re-derivation, and a re-roll can contradict the case shape). B also found the original `unit-outcomes.json` Test-Change trailers mis-cited ("post-run bytes preserved" while `input_revision` was rebound) — corrected citations ride this repair's new trailers.

Read before starting: plan.md Implementation notes (the `2026-11-26 (A check.fix, F1 repair decisions)` block — F1-D3, F2-D1, F2-D2), U4's report section in implementation/report.md, and the U4 driver `implementation/rederive-cases.mjs` — it is your starting point, written against the u4 worktree path, so copy and adapt it. The scratch driver again lives under `implementation/`, never committed to the repo lane.

## Owns

- `.claude/hooks/tests/fixtures/unit-outcome/rendered-review/**` — the four cases (stub, nav-wrap, photo-carry, distinct-15), their recording mirrors, seeded-files.json, evidence.json, unit-outcomes.json rebinds.
- Nothing else. No product source, no test files except the fixture tree above (same artifact-authorship exception as U4).

## The work

### 1. Re-measure every real capture through captureSite (U4's mechanism, verbatim)

For photo-carry (both sites), distinct-15 (all 15), nav-wrap (u7-judge through the builder path it used before — see below), scripted per-site re-capture: copy the committed site tree to scratch, remove `08-review`, run real `captureSite`, apply the same `request_hosts` normalization, run the zero-check (pass gate + broken census) BEFORE copy-back. Any nonzero `broken_labels`, any pass-gate failure, any missing field: STOP and report as a mismatch — never patch a measured value.

- nav-wrap: repeat exactly what U4 did (its builder path copies stub/case first — so ordering: stub case edits, then nav-wrap builder run, then photo-carry, then distinct-15). If U4's report says the builder re-runs cleanly, use it; otherwise use scripted per-site capture on u7-judge as the fallback.
- stub case: authored channel unchanged — its capture files are all `"stub": true` and gain nothing new this round. BUT its manifests carry `measurement_hash` if the schema includes it there — check: if the committed stub manifests bind `measurement_hash`, recompute `measurementIdentity()` honestly (hash the real sources) and update those fields, the same deterministic derivation the builder would do. Record how the field is normally written before deciding.

### 2. Recorded-tuple reconciliation (F2-D1) — after zero-check, before copy-back

For each re-measured site:

1. Read the case's recorded review — `prior-review.json` in the committed case tree (e.g. `<case>/case/sites/<site>/08-review/prior-review.json`). Build the P1 tuple set `url_path|width|state`.
2. Walk the fresh capture manifest. Every capture tuple with NO P1 entry is dropped: delete its measured JSON and PNG, remove the capture entry from the manifest, and drop any page left with zero captures. Expected drops: all `*|1024|nav-groups` and `*|1440|nav-groups` tuples (no recording predates them with entries), and the re-picked scrolled tuples like `/<city>-s<N>-areas/downtown|1440|scrolled`. Verify this expectation against reality per site and report the actual drop table.
3. Tuples the current protocol no longer produces (dropped default pages, the original `/contact/thank-you|1440|scrolled` targets) are simply absent — never resurrected. Their recorded P1 entries stay in the review files untouched.
4. Authored-stub captures (the stub case, nav-wrap's u7-peer) are exempt from reconciliation — they are authored inputs, not measured evidence.
5. Copy the pruned capture dir back over the case capture dir (replacing it wholesale, as U4 did).

photo-carry site-1 has no nav groups and no drift — expect zero drops there. Report any surprise.

### 3. Fixed-point loop, mirror, evidence (U4 steps verbatim)

- `seed-fix` per case until seed reproduces the case bytes exactly; mirror regeneration with byte-identity verification; seeded-files.json regeneration.
- evidence.json per case: `rubric_blob` unchanged (recompute to confirm it matches the current rubric blob id), `re_derived` updated honestly — `at` the repair date, `revision` the rebased rubric commit `228f972b28` (verify this commit contains the current rubric text before using it; if the shape differs, report instead of guessing), `reason` extended with one sentence for the repair re-derivation (F1 measure re-measure + F2 recorded-tuple reconciliation). Nothing mechanical reads `re_derived` — it is provenance.
- `input_revision` rebind in the mirror `unit-outcomes.json` and the evidence dispositions — exactly U4's approach: recompute per `inputRevisionFor` semantics, rewrite ONLY those fields, no judgment/fact/disposition/artifact/log-fingerprint changes.

### 4. Green proof

```
akrogon run-check --name w2-proof --leaf <leaf> -- bun test ./.claude/workflow/scripts/check-unit-outcome-proof.test.ts
akrogon run-check --name w2-spine --leaf <leaf> -- bun test --timeout=120000 ./.claude/hooks/tests/satellite-review-spine.test.ts
akrogon run-check --name w2-zero-check --leaf <leaf> -- node implementation/rederive-cases.mjs zero-check
akrogon run-check --name w2-verify --leaf <leaf> -- bun test ./.claude/skills/test-audit-satellite-network/test/verify-rendered-review.test.ts
```

All exit 0. (`<leaf>` is `/home/ivan/Work/infra/tamdoma/framework/issues/open/header-word-split/word-split-judged`.) If the proof or spine halts on the pruned capture sets (a consumer demanding tuple shapes the reconciliation removed), that is a mismatch — stop and report the exact output; do not weaken a test or inject entries.

## Commits

One commit per case (mirroring U4's granular history), plus the builder/misc commit if one is needed. Every touched fixture path gets a single-line `Test-Change:` trailer with the ACCURATE reason — for `unit-outcomes.json` paths the reason must describe the deterministic input_revision rebind (never "bytes preserved"), for dropped capture paths the reason names the recorded-tuple reconciliation (no recorded P1 entry), for re-measured captures the F1 re-measure. One line per path, no wrapping.

## Report back

- Commit hashes in order, the four green log lines, the per-site drop table (tuple → reason), any deviation with evidence.
- Total capture counts before/after per case.
