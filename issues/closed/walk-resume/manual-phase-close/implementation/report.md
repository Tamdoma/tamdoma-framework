# Implementation report — manual-phase-close

Base: `b800b57920d74f10898f0f475bb6433efe9086f9` (origin/main at refresh; rebase was a no-op — branch tip already on it).
Committed head: `b5a10c97423a65229a5d37541054a1553aba5b27`.

## check.fix round 1 (2026-10-17)

B's re-check handed F1 to A (test-expectation/missing-capture exception): the C5 HEAD-delta compared against pre-preflight, so preflight/crawl commits satisfied it while `seo-analysis` committed `nothing changed`.

Repair: C5 now captures HEAD immediately before `seo-analysis` and asserts (a) HEAD unchanged — the analysis outputs are promoted `.spec/shared` runtime state that a git commit never carries — and (b) the promoted pack at `.spec/shared/deliverables/seo/technical-seo-audit/` carries `promotion.yaml`, `fixture-site/findings.json` and `fixture-site/remediation-plan.md` before the caller is restored, with `promotion.yaml` `original_path` matching the canonical workspace path. That is the phase-specific durable evidence F1 allows for outputs that are never git-committable by design.

Repair commit: `d27ce3e7e` (pre-refresh) → `c804fcd60` post-rebase, with `Test-Change:` trailer citing review F1.

Refresh: rebased onto `origin/main` `77fe461d005a3f5bbb3f670ca55c779a1e88eb9e` (prior base `b800b579`, prior head `b5a10c97`; handed-off base `77fe461d`, head `c804fcd60`).

Proof on the repaired, refreshed head:

| Command | Commit | Result | Log |
|---|---|---|---|
| `bun test --isolate ./.claude/hooks/tests/manual-phase-close.test.ts ./.claude/hooks/tests/blueprint-checkpoint-cadence.test.ts` | `c804fcd60` | 20/20 green | `check checkfix-leaf-tests: 0` `...8065-380309.log` |
| `akrogon verify` | `c804fcd60` | green, ~50s | `verify leaf c804fcd60: green` `check-cheap-1792264788617-381145.log` |

## Changed files and reasons

| File | Reason |
|---|---|
| `.claude/hooks/tests/manual-phase-close.test.ts` (new, 622 lines) | U1: scenario tests for done-criteria 1,2,4,5,6,7 — in-process drives of `enterBlueprintChecked`, `armManualCheckpointGate`, `resolveCheckpointGate`, `openDeclaredOutputAuthority` + `completeDispatch` on the real shipped blueprints under a temp git root. |
| `.claude/hooks/tests/blueprint-checkpoint-cadence.test.ts` | U2: `manualCheckpointViolations()` audit, ten new `EXPECTED_CHECKPOINTS` entries, live + planted-blueprint tests. |
| `.claude/workflow/orchestrator/blueprint-call.md` | U3: Drive step 2 names `CHECKPOINT OVERRIDE: SKIP` as the decline answer; step 8 names approval-after-return and skip; Abort Rule names the same operator answer for fresh-run and parked-run paths. |
| 7 blueprint files | U4: `checkpoint: false` → `true` on ten `skill: manual` phases; matching Phase-Index and `**Checkpoint:**` prose flips; three website Phase-0 prose blocks drop `/admin-project-init`, `/admin-activate-workspace`, `/admin-select-blueprint` pre-entry steps. |

Commit order: `7e82c7b52` tests red → `2cdebed15`, `539499e51`, `b5a10c974` test-fixture corrections (Test-Change trailers) → `604e63a2e` runbook (U3) → `c17e802e1` blueprints (U4).

## Worker returns (folded)

- U3 `47eabac0d` cherry-picked as `604e63a2e`: runbook only, `check u3-runbook-test: 0`.
- U4 `46176e999` cherry-picked as `c17e802e1`: seven blueprints, `check u4-cadence: 0`, `check u4-scenarios: 1` (expected-red C6 runbook + C5/C7 fixture reds).
- U4 returned two mismatches in the committed test fixture, both confirmed against source and fixed by A in `2cdebed15`, `539499e51`, `b5a10c974`:
  - M1: session lease lives at the root control plane (`session-lease.ts` `leasePath()`), not `workspaces/<ws>/`; also non-manual checkpoints arm at verified completion, not entry, and non-checkpoint completions purge dispatch records on auto-advance.
  - M2: `checkpoint: false` legitimately remains on non-manual phases; the audited invariant is `skill: manual` ⇒ `checkpoint: true` (0 violations).
  - One more defect found under `--isolate`: `opened_at <= phase_entered_at` same-millisecond refusal — deterministic `+1` stamp matching production process separation.

## Commands run

| Command | Commit | Result | Log |
|---|---|---|---|
| `bun test manual-phase-close.test.ts blueprint-checkpoint-cadence.test.ts` (shared) | `7e82c7b52` | red (expected, pre-flip) | `check manual-phase-close-tests: 1` `...1452-3991470.log` |
| `bun test manual-phase-close.test.ts` | `7e82c7b52` | 12 red on current tree | `check manual-phase-close-scenarios: 1` `...3888-4007150.log` |
| `bun test blueprint-checkpoint-cadence.test.ts` | `7e82c7b52` | new check lists exactly the ten phases | `check manual-phase-close-cadence: 1` `...6345-4018844.log` |
| `bun test manual-phase-close.test.ts` (post-U3 pick) | `604e63a2e` | C6 runbook green, 11 red (expected) | `check post-pick-u3: 1` `...1890-108982.log` |
| `bun test both files` (post-U4 pick, shared) | `c17e802e1` | pollution reds | `check post-pick-u4: 1` `...4801-110077.log` |
| `bun test manual-phase-close.test.ts` | `c17e802e1` | 11/12 (C5 gate-timing wrong) | `check scenarios-isolated: 1` `...8801-112018.log` |
| `bun test manual-phase-close.test.ts` | after `539499e51` | 12/12 green | `check scenarios-isolated-3: 0` `...4179-137645.log` |
| `bun test --isolate both files` | `539499e51` | 19/20 — C5 same-ms opened_at refusal | `check leaf-tests-isolate: 1` `...1944-141589.log` |
| `bun test --isolate both files` | `b5a10c974` | 20/20 green | `check leaf-tests-isolate-2: 0` `...2688-150203.log` |
| `checks.cheap` (flock install + guard + `framework:verify:cheap`) | `b5a10c974` | exit 0 | `check cheap: 0` `...4322-151215.log` |
| `akrogon verify` | `b5a10c974` | green, ~50s wall | `verify leaf b5a10c97...: green` `check-cheap-1792264494566-163741.log` |

## Done-criteria → proof

1. Entry arms gates on `project-init` in all four phase-0 blueprints — C1×4.
2. Phase-0 prose: business-input setup kept, no pre-entry commands — C2.
3. Manual-checkpoint audit in cadence test, live + planted — `u4-cadence` green.
4. `pr-final-review` + `consumption-finalize` approval completes the walk — C4×2.
5. `seo-audit-call` gate survives workspace-switch excursion, approval lands `seo-fix-call` — C5.
6. Decline/abort: skip on caller gate → `skipped` outcome, `seo-fix-call` — C6 abort/decline/runbook.
7. `fixture-setup` approval → extension phases → `fixture-final-check` — C7.

## check.fix round 2 — blocker (2026-10-17)

Ended `failed` on the locked-wording conflict before recognizing the distinction that resolves it — recorded here for the round.

## check.fix round 3 — plan correction (2026-10-17)

Re-read on resume: the locked texts (brief criterion 5, `design.md`) say "final step commit" — the synchronous step-commit completion Drive step 7 defines — and never say "git commit" or "new HEAD". The new-HEAD requirement existed only in plan D7 and its criterion-to-observation mapping, which is plan-level wording contradicted by shipped contracts, not a locked decision. Under `check.fix` plan-correction rules A corrected plan.md with a dated `## Implementation notes` entry: `seo-analysis`'s declared outputs are the canonical `.spec` pack, blocklisted from commits by design (`step-baseline.ts:18-20`) and promoted to `.spec/shared` inside verified completion, so its commit evaluation legitimately completes `nothing changed`.

Criterion 5's proof, now established as the synchronous completion plus durable artifact: C5 asserts HEAD is unchanged by `seo-analysis` and the promoted pack at `.spec/shared/deliverables/seo/technical-seo-audit/` carries `promotion.yaml` (`original_path` matching the canonical workspace path), `fixture-site/findings.json` and `fixture-site/remediation-plan.md` before caller restore; the run shows `[step-commit] ... nothing changed` finishing synchronously before `phase-auto-advanced`.

Refresh this round: rebased `c804fcd60` onto `origin/main` `04adae8c48be92a9353623df78e3eaaae3f776a1`; head `748e8ef790944dfaeb6defa7624e7454c7b3b035`.

Proof on the repaired, refreshed head:

| Command | Commit | Result | Log |
|---|---|---|---|
| `bun test --isolate ./.claude/hooks/tests/manual-phase-close.test.ts ./.claude/hooks/tests/blueprint-checkpoint-cadence.test.ts` | `748e8ef79` | 20/20 green | `check checkfix-r3-leaf-tests: 0` `...0100-1679090.log` |
| `akrogon verify` | `748e8ef79` | green, ~55s | `verify leaf 748e8ef79: green` `check-cheap-1792265301038-1682424.log` |

## check.fix round 4 — red-merge repair (2026-10-17)

Merge attempt `019e9188-607b-4813-8a0d-3240051b036f` ran `framework:verify` (merge_checks.verify) red on rejected head `356e01d89` (applied memberless top), base `916a0e59b`: `phase-actor.test.ts` `parses local-business-website blueprint` expected `phases[0].checkpoint === false` — a stale expectation the intentional flip invalidates (`verify verify: 1`, `check-verify-1792266852433-3757943.log`).

Repair commit `18dafae74`: expectation corrected to `true` (cited brief criterion 1, `Test-Change:` trailer) and `actor: system` pinned on ecommerce + national-brand `project-init` (the flip made them infer `user`; their Type prose and sibling blocks say system).

Refresh: base already `916a0e59b`; rebase was a no-op, head `18dafae74`.

Reproducing command and rerun (red-merge rule): the recorded merge command `akrogon run-check --name 'verify' -- sh -c 'flock ... && akrogon guard own-modules && bun run framework:verify'` reran in the leaf worktree on `18dafae74`.

| Command | Commit | Result | Log |
|---|---|---|---|
| `bun test --isolate phase-actor + manual-phase-close + cadence` | `18dafae74` | 54/54 green | `check checkfix-merge-repro: 0` `...5142-227447.log` |
| `akrogon verify` | `18dafae74` | green | `verify leaf 18dafae74: green` `check-cheap-1792267040625-265993.log` |
| full `merge_checks.verify` rerun | `18dafae74` | exit 0, wall 809s | `check verify: 0` `check-verify-1792268566250-1137875.log` |

## Known limitations

- `bun test` run without `--isolate` across multiple hook test files shows cross-file pollution (`parseBlueprintPhases` returning null in the cadence file's pre-existing research tests); the suite's own `hooks:selftest` runs `--isolate`, and both leaf files are green there. This predates the leaf and is left alone.
- Worker-noted nits: `bun test` needs `./` before dotfile paths (brief text only); no production impact.

## Unverified criteria

None. Criterion 5 is proven under the corrected plan reading (synchronous step-commit completion plus promoted pack, see check.fix round 3); a literal new git commit from `seo-analysis` cannot exist under the `.spec` blocklist and is no longer the plan's expectation. All seven done-criteria have green proof on `748e8ef79`.
