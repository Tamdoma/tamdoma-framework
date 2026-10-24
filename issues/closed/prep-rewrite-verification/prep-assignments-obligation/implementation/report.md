# Implementation report: prep-assignments-obligation

Serial-solo run (plan wave 1 holds one unit). No workers, no sub-briefs.

## Changed files and reasons

| Commit | File | Change | Reason |
|--------|------|--------|--------|
| fb6a38bc8 (rebased: 4ba52175a) | `.claude/hooks/tests/deliverable-verification.test.ts` | Three prep-route `routeHandoff` cases (rewrite, full, candidate-only); `routeHandoff` `inputs` widened to `Record<string, unknown>` | Plan D3/D4; tests committed before product code, all red on base for the intended cause |
| da6d0be8b | `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` | Removed `outputs_written:` block (its only entry was the candidate) | D1: the candidate is staging only — renamed on fit, removed on refusal, never written in rewrite mode; declaring it failed every correct prep run |
| da6d0be8b | `.claude/skills/write-content/subroutines/prep/init-manifest.md` | Added `outputs_written:` with `path: "[spec_path]/_batch-assignments.yaml"`, publish description, no `ownership` | D2: the published file is the end state of both modes, declared by the step that publishes it |
| da6d0be8b | `.claude/hooks/tests/deliverable-verification.test.ts` | Each criterion case now uses its own spec dir under the shared test spec root | The shared `prep-obligation` dir let the published file from the rewrite/full cases satisfy the candidate-only case; `criterion-tests` rerun after the product commit showed case 3 red, tracing the leak |

No other files touched. `git diff 38d00fdb8...HEAD` is exactly these three files.

## Base and head

- Prior base: `92aeae9ca` (fetched, refresh no-op at pass start)
- Refresh mid-pass: `origin/main` advanced to `38d00fdb8`; branch rebased, both commits replayed clean. New `AKROGON_BASE`: `38d00fdb821e40f729ed80d3bca7f95a2c085cee`
- Committed head: `da6d0be8bcaf5c1ed966e587717fe71a88e0447c`

## Commands and results

| Command | Commit | Exit | Log |
|---------|--------|------|-----|
| `akrogon run-check --name criterion-tests-red -- bun test … -t 'batch assignments'` | plan.synthesis, base | 1 (intended red: C1, C2 name the candidate) | `implementation/check-criterion-tests-red-1792577131300-281141.log` |
| `akrogon run-check --name criterion-3-red -- bun test … -t 'staged candidate'` | plan.synthesis, base | 1 (intended red: verification wrongly passed) | `implementation/check-criterion-3-red-1792577138198-291304.log` |
| `akrogon run-check --name criterion-tests -- bun test …` | uncommitted post-edit | 1 (case 3 red → shared spec-dir fixture defect) | `implementation/check-criterion-tests-1792577221410-326315.log` |
| `akrogon run-check --name criterion-tests -- bun test …` | uncommitted fixture fix | 0, 23 pass | `implementation/check-criterion-tests-1792577242803-327376.log` |
| `akrogon run-check --name criterion-tests -- bun test …` | da6d0be8b (post-rebase) | 0, 23 pass | `implementation/check-criterion-tests-1792577270137-328580.log` |
| `akrogon verify` (runs `checks.cheap`) | da6d0be8b | `verify leaf …: green` | `implementation/check-cheap-1792577300720-328786.log` |

## Done-criteria proof

| # | Criterion | Proof | Result |
|---|-----------|-------|--------|
| 1 | Rewrite handoff, published file, no candidate → pass, no failed obligation naming the candidate | `prep rewrite handoff passes over the published batch assignments without a candidate` in `bun test ./.claude/hooks/tests/deliverable-verification.test.ts` on da6d0be8b | Pass; red on base naming `…/_batch-assignments.candidate.yaml` |
| 2 | Full handoff, published file, no candidate → pass | `prep full handoff passes over the published batch assignments without a candidate`, same run | Pass; red on base for the same cause |
| 3 | Candidate-only spec dir → fail naming `_batch-assignments.yaml` | `a staged candidate alone does not satisfy the published assignments obligation`, same run | Pass (verification fails naming `.spec/writing/context/prep-obligation-candidate/unit-specs/_batch-assignments.yaml`); red on base because the candidate satisfied the old declaration |

All proof commands match plan.md unchanged. No model or outside stage; no slow runs; no env, grants or operator actions needed. `git status` clean; no `issues/` artifacts on the branch.

## check.fix repair — 2026-10-21

Review-B merge ending rejected `da6d0be8b` on `verify` run `9d72dcaa-6a35-4605-bf66-e84425f5535e` (attempt `af7d4f74`): seven hook tests red, all `subroutine-output-placeholder-unresolved: write-content/prep/init-manifest outputs_written path [spec_path]/_batch-assignments.yaml still contains unresolved [spec_path]` — the prep handoff carries `spec_output_path` (first-entry contract) and never guarantees `spec_path`, so admission refused every valid prep dispatch. Two unrelated reds in the same log (`test:remote-image` CONNECT, shared-browser parity status 11) are outside this leaf's diff; not relied on, repair fixes the leaf-caused cause.

- Rejected run: base `38d00fdb821e40f729ed80d3bca7f95a2c085cee`, head `da6d0be8bcaf5c1ed966e587717fe71a88e0447c`, command `akrogon run-check --name 'verify' -- sh -c '… bun run framework:verify'`, log `implementation/check-verify-1792577632318-338790.log` (exit 1).
- Reproducing command (narrowest red on the rejected head): `akrogon run-check --name 'checkfix-repro' -- bun test ./.claude/hooks/tests/thin-admission.test.ts -t 'write-content prep'` → exit 1, `implementation/check-checkfix-repro-1792577771612-509361.log`.
- Repair (commit `905eb1491`, one-line): `init-manifest` declares `[spec_output_path]/_batch-assignments.yaml`; obligation stays on the publishing step, resolved at admission and completion by the contract-carried key. Plan updated under `## Implementation notes`.
- Reruns on `905eb1491` (same base `38d00fdb8`; refresh was a no-op, `origin/main` unchanged): `checkfix-repro` full `thin-admission.test.ts` exit 0 (7 pass) `check-checkfix-repro-1792577776560-509647.log`; `checkfix-admission` (`validate-handoff-schema.test.ts -t 'handoff-schema-subroutine-contracts'`) exit 0 (128 pass) `check-checkfix-admission-1792577793268-510302.log`; `criterion-tests` exit 0 (23 pass, all three criteria) `check-criterion-tests-1792577776731-509731.log`; `akrogon verify` → `verify leaf 905eb1491c7a01939c14ec6bca249b14a524d0f7: green` `check-cheap-1792577838992-510818.log`.

## Known limitations

None. All three done-criteria verified; unverified set empty. The rejected run's two unrelated failures (`test:remote-image`, shared-browser parity) were not re-verified by this leaf and remain out of scope.
