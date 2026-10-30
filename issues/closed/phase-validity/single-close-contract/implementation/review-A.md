# Review A: single-close-contract

Base: `dbeb9a1de9` (origin/main at review). Reviewed head: `e113bbf0b519efccddf4ec2c39f29518a69f09dc`.

## Evidence

- Diff read in full: `phase-actor.ts` (+17/−1), `advance-phase.ts` (+4/−6), `blueprint.schema.yaml`, both website blueprints (−1 line each), three test files.
- Criterion proofs on head (all `akrogon run-check`, exit 0): `check c1-actor: 0` (39 pass), `check c13-advance: 0` (109 pass), `check c2-cadence: 0` (9 pass), plus `u1/u2/u3-verify` reruns after each cherry-pick. `akrogon verify` on the head: green.
- `akrogon status`/`akrogon config` checked; no leaf grants or env needed beyond repo checks.

## Judgment against plan and design

- D1: `composeEffectivePhases` scans the composed list (baseline + inserted extension phases) after the selection-failure early return; any `parallelizable === true && repairs_with !== undefined` phase yields `invalid-selection` with one conflict entry each. Matches the design's corrected compose placement. Extension phases cannot be dual (`coercePhase` never reads `repairs_with`), so the only reachable dual source is a baseline blueprint — the scan covers it unconditionally.
- D2: `InvalidSelectionFailure` widened in place (`reason` union + optional `flags`), not a discriminated union. Census holds: `formatInvalidSelection` is the only reader of `.findings`; `decide`/`resolve-gate`/`validate-*` either format or carry `failures` opaquely. Verified by grep — no consumer discriminates on `reason`.
- D3 (revised): `Invalid extension selection` prefix kept; the `phase-conflict` arm prints `<phase> (phase-conflict: declares parallelizable and repairs_with)` — self-describing, names phase and both flag literals as the test asserts. Keeping the pinned literal avoids churn across five assertions in four files. Acceptable.
- D4: both `development-render-verify` blocks drop only `parallelizable: true`; prose grep found no claims the phase is parallelizable. `local-business-website` unchanged and still the reference shape.
- D5: dual close branch deleted; `needsGate`/`needsManifest` and the two disjoint refusals byte-identical. The branch is genuinely unreachable — `decide` composes through `parseEffectivePhases`, which now refuses a dual blueprint before `fromPhase` exists (proven by the rewritten T2 green).
- D7: schema descriptions record the exclusion; version bumped 1.0.3 (producer-gate requirement).
- Test deletions judged: both removed tests exercised a deliberately dual fixture blueprint — a state the leaf makes unreachable; each is replaced by a stronger equivalent (refusal assertions on the same fixture, shipped-blueprint advance). Deletion cites the brief outcome (composition refusal), not a convenience. Legitimate.
- Docs: `invoke-contract.md`, `orchestrator.md`, `parallel.md` already describe `--manifest` vs `--gate-handoff` as an either/or ("instead"); the diff makes that disjointness real. One line: no documented behavior changed.
- `AREA.md` listing: all named paths exist (checked in one pass; none missing).

## Findings

Nit N1: `InvalidSelectionFailure.flags` is populated (`['parallelizable','repairs_with']`) but never read by any consumer today — additive metadata symmetric to `findings[]`, kept for the structured record. Deferred: zero cost, and removing it later is a one-line change. Promotes to a Fix only if a consumer begins discriminating conflicts and needs the field but the schema changed, or if a policy lands against unread optional fields.

Nit N2: the `checkManifestRule` comment names the `test-adv-par` fixture — test-name coupling in product text; a fixture rename makes the comment stale though the behavior stays correct. Deferred: wording only, no behavior, and the coupling documents a real reachability witness. Promotes if comment references to test fixtures multiply or the fixture is renamed.

No Fixes. No operator actions. No LESSONS.md lines touched.

## Verdict

`nits`
