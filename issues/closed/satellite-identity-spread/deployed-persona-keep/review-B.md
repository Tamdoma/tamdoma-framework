# Review B: deployed-persona-keep

Phase: initial `check.review`. Verdict: **fix**.

Base: `6e35a47d87923b895ca84898d4b6f997bd4bab1c`.
Reviewed head: `667b457d05a1ee355b8b6ea2561e56491259b1de`.
Worktree was clean. No code changed or commits made during review.

## Findings

### F1 — Fix: collision retry passes retired kept identity IDs to the generator

Location: `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts:852`.

Realistic source: an operator updates `arch-define-entity/data/editorial-identities.json`, removing an identity held by a deployed site, then runs an update containing that kept site, another kept site whose ID remains in the pool, and a snapshot-less site ordered before that second kept site. This is the pool-change input the keep rule addresses. The snapshot remains valid because its identity ID is schema-validated as a string pattern, not against today's pool. If the fresh site's deterministic initial pick is the second kept site's ID, the existing collision retry is reached. The committed C4 test already demonstrates this collision source with a fresh site preceding a kept site.

Trace: the pre-scan adds both recorded IDs to `reservedIdentityIds` at line 720. The guard at lines 861–863 filters only the config-order `identityBlacklist` push. The retry at line 852 still spreads the entire unfiltered `reservedIdentityIds` into `drawPersona`. That calls `generatePersona` at lines 827–840, whose `validateHandoff` rejects every non-pool ID at `generate-persona.ts:280–285` before selection. Therefore the retired recorded ID causes `invalid_identity_blacklist` on the fresh site, even with enough unused current identities available.

Consequence today: a supported pool edit stops the update instead of preserving deployed personas and assigning an available identity to the fresh site. This contradicts plan D3's explicit non-pool-ID handling and the report's claim that such IDs never re-enter validation. It is a product defect traced through the real update entry, not merely an assertion about a handcrafted generator input.

Repair: restrict IDs passed to the generator on retry to current pool members, while retaining the full reservation set for collision checks. Add a red-before/green-after regression for the mixed retired/current kept-ID scenario. The current C4 case contains only a current-pool kept ID and cannot catch this failure.

Evidence: `check review-b-contracts: 0 implementation/check-review-b-contracts-1792585030654-3796286.log`, `check review-b-validation: 0 implementation/check-review-b-validation-1792585040304-3800692.log`, and `check review-b-proof-mapping: 0 implementation/check-review-b-proof-mapping-1792585063605-3805335.log`. This finding uses source tracing, not a newly executed end-to-end reproduction.

## Verification and scope

Read brief, design, plan, implementation report, ponytail guidance, standing design, the changed Route plan documentation, reference index and affected persona/snapshot/draw contracts. No debate artifacts exist (`debate: no`). Reviewed all three changed files and their consumers. No `AREA.md` or lesson changes occur in the diff. The added documentation describes the intended keep behavior, subject to F1.

Existing kept logs were read through `akrogon log`:

- C1 red before implementation: `check deployed-persona-keep-t1: 1 implementation/check-deployed-persona-keep-t1-1792584595938-3450300.log`, with `PLAN_DRIFT` on `site-1/01-persona/persona.json`.
- Combined criterion run: `check deployed-persona-keep-tests: 0 implementation/check-deployed-persona-keep-tests-1792584896958-3652953.log`, six passing cases covering C1, C2, snapshot-less C3, C4 and both C5 outcomes. Its union of the planned selectors preserves their scope.
- Full changed test file: `check deployed-persona-keep-file: 0 implementation/check-deployed-persona-keep-file-1792584911902-3661024.log`, 43 passing tests, including the fresh two-city case and deterministic reruns for C3.
- Required configured check: `verify leaf 667b457d05a1ee355b8b6ea2561e56491259b1de: green`; `verify cheap: 0 implementation/check-cheap-1792584952459-3685405.log`. This cheap command does **not** include `test:satellite-network-plan`, contrary to the report's parenthetical. The separate full-file run supplies that evidence. `package.json` puts the suite in `framework:verify:rest-d`, reached by full verification at merge.

The tests were committed before product implementation and were not edited afterward. No planned test, selector or runner configuration was changed, skipped or disabled by this diff. Existing proof is sufficient for the covered scenarios, so no redundant full checks were run. F1 exposes a separate reachable gap.

## Test-Change trailers

`10afa4bd374dd8defff289abfe43a789f3ffd8a5`:

> Test-Change: .claude/skills/arch-plan-satellite-network/test/network-plan.test.ts added five deployed-persona-keep cases (T1-T5); no existing expectation changed

The path matches `src/test-files.ts`. The diff adds five cases and imports, changing no existing assertions or fixtures. The cases map to the brief's criteria, so this trailer is supported. No other Test-Change trailers occur in the reviewed range.

## Operator actions

None.

## Disposition

Request `check.repair` for F1. No Nits.

## 2026-10-21 check.repair

Prior reviewed head: `667b457d05a1ee355b8b6ea2561e56491259b1de`. Repaired head: `1469557adafb23c765059138597f996af27568f0`. Base unchanged. Read both initial reviews. Both Fixes are repaired, with no locked-decision change, operator action or handoff to A.

### review-A F1: complete cell comparison

- Test commit `f8291b478`, fix commit `ad99d3b02`.
- Added one reproduction using the existing `runPlan`/snapshot boundary: change only site-2's recorded temperament, publish the snapshot and update site-2. Before repair the run completed without rejecting it. The guard now compares temperament as well as persona ID and brand archetype and halts naming site-2.
- `check repair-a-f1-red: 1 implementation/check-repair-a-f1-red-1792585159318-3809562.log` (`Received: "plan completed"`).
- `check repair-a-f1-green: 0 implementation/check-repair-a-f1-green-1792585168827-3809940.log` (one passing reproduction).

### review-B F1: retired IDs excluded from retry handoff

- Test commit `b92f284ad`, fix commit `1469557ad`.
- Added one reproduction using three real planned sites: snapshot-less site-1 collides with site-2's kept current ID while site-3 keeps a schema-valid retired ID (`ed-99`, asserted absent from the actual pool). This represents the post-pool-maintenance state without modifying the shared pool file. Both snapshots must remain byte-identical, the fresh pick must differ from the kept current ID, and the run must complete.
- Retry input now filters the combined blacklist/reservation IDs through the current pool. The full reservation set is retained for collision checks. The config-order push already applies the same pool-membership rule for kept IDs. Search found one retry expansion of `reservedIdentityIds`; it is now filtered. The existing non-affected-peer push is unchanged and is outside this kept-site finding.
- `check repair-b-f1-red: 1 implementation/check-repair-b-f1-red-1792585188461-3810407.log` (`invalid_identity_blacklist`, entry `ed-99`, site-1).
- `check repair-b-f1-green: 0 implementation/check-repair-b-f1-green-1792585201100-3810966.log` (one passing reproduction).

### Current verification

- Setup completed through the configured locked install before proofs.
- `check repair-criteria: 0 implementation/check-repair-criteria-1792585206338-3811166.log`: 45 tests pass on the repaired committed head, including all planned C1–C5 cases, fresh/deterministic existing coverage, and both reproductions. No test or helper changed after this run. This reruns every criterion affected by the product changes and includes the planned proof cases written by A, so acceptance does not rely solely on B's reproductions.
- `check repair-final-diff: 0 implementation/check-repair-final-diff-1792585215495-3811603.log`: clean worktree, no whitespace errors, two product-line changes and two added regression cases. Both test commits carry `Test-Change` trailers naming their respective finding and source. Existing expectations remain unchanged.
- All cited repair logs were read back through `akrogon log`. No temporary scripts, external fixtures or live resources were created. No reusable Nit is held by B. A's deferred N1/N2 remain non-blocking and unchanged.
- Required `akrogon verify` passed on the repaired committed head: `verify leaf 1469557adafb23c765059138597f996af27568f0: green`; `verify cheap: 0 implementation/check-cheap-1792585242951-3811510.log`. Read the kept log. No `merge_checks` run in this pass.

Repair disposition: both Fixes resolved, no `Handed to A` items and no operator actions. Request merge.
