# Review A: chain-recorded-audit

Base `287a6d5c2`, reviewed head `e9c70eeca`. Blind initial review.

## Evidence

- `akrogon verify` on `e9c70eeca`: green (receipt from implement pass).
- `check recorded-audit-final: 0` — all 6 criterion tests + 5 chain-building tests green on the reviewed head.
- `check recorded-suite-r2: 0` — shimmed suite, 170 pass, zero `*.called` markers.
- `check fixture-entry-wrapped: 0` — `bun run test:satellite-fixture-network` under the new `timeout` wrapper completes (~10.5 s, determinism clean, all phases pass).
- Diff read in full: run-fixture-network.ts, capture-chain-evidence.ts, package.json, three test files.

## Findings

### Fix

**F1 — Stale comment splice on `withChainRunRoot` (run-fixture-network.ts ~816).** The old header's first two lines survived the rewrite:

```text
// The env/cwd/reset seating a chain render wave needs: the audited pass runs
// real lighthouse + blepsis (review-B F2), so no recorded outputs are staged
// The env/cwd/reset seating a chain render wave needs. audit 'recorded' ...
```

Source: the implementation diff itself (leftover lines above the new doc). Consequence today: the comment states the audited pass runs live tools and stages no recorded outputs — the exact behavior this leaf removed — directly contradicting the function's default. The next reader maintaining this seating is told to restore live-tool behavior, reversing criterion 1's outcome. Criteria hit: 1/2 (doc describes the opposite of the seated contract). Also sweep the `execChainSiteRender` header line "a dev-source pass feeds the recorded audit evidence" for the same stale wording (evidence is replayed, not fed).

### Nits

- **N1 — T4 proves the kill mechanism, not the wiring.** The committed test runs its own hardcoded `timeout --signal=KILL 2s` command; it does not assert the `--child` spawn or the package entry actually carry the wrapper. A regression that removes `timeout` from the spawn cmd would pass every committed test. Deferred: proving the wired command needs an env knob or a stalled real child — disproportionate to the two-line spawn change, and the mechanism itself is proven. Promotes to a Fix if the wrapper is ever removed or renamed silently.
- **N2 — `exitCode === 137` label.** A `--child` SIGKILLed by any cause (OOM killer, `akrogon stop-run`) prints "TIMED OUT after 35s". Cosmetic mislabel; deferred — the failure still fails.
- **N3 — Mismatch diffs enumerate `Object.keys(current)` only.** A manifest-only input key (present in the recording, absent in recomputed inputs) would be unreported. Cannot occur while `chainEvidenceInputs` writes the full captured set; promotes if the input schema diverges.
- **N4 — Suite proof command correction recorded correctly.** `recorded-suite` (raw `test:satellite-network` under shims) failed only on the prerequisite's font-gate tests (capture machinery, live blepsis by design); the corrected `--path-ignore-patterns` run kept every audited-path test. Judged sound under the plan.synthesis equivalence guard — recorded, no work.
- **N5 — `runOnce`'s ambient `12.4.0` pin remains** for the non-chain audited network (unchanged behavior, plan D7). No consequence today.

## Doc/index check

`fixture-network/README.md` `audit-evidence/` line names the recorded replay — accurate. `docs/reference-index.md` unchanged and accurate. No AREA.md in the diff.

## Verdict

`fix` — F1 (stale comment contradicting the seated contract), plus five Nits.
