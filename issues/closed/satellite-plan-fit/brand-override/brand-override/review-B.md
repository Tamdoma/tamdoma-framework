# Review B: brand-override

Date: 2026-10-17
Phase: check.review
Base: `4df23a318952ac59dec0a1922c55e7e4eec6666c`
Reviewed head: `c17c1b67dc7285b0ae20fff5b069125e5e6edcaf`
Verdict: **ready**

## Findings

No Fixes or Nits. Reviewed all four changed files against the brief, design, plan and implementation report. Debate is off, so no positions/rebuttal artifacts were expected. The worktree is clean.

The schema admits the optional string with `minLength: 1` without changing required fields. Config validation runs before planning, so empty and non-string values fail with the site's `/sites/0/business_name_override` path. `effectiveSite` carries the field into the real persona generator, including redraws. The conditional spread omits it for sites without the field. `working_title` remains unread. No changes to generator selection, seeds or serialization affect existing override-free configs.

The integration test runs real init and plan, reads the overridden name from the produced persona, and compares the other site's persona bytes to the existing direct-generator probe using the same seed and blacklist. This establishes the plan's fixed-input byte-identity interpretation. No unit under test is mocked. The boundary test covers both invalid inputs named by criterion 3.

## Verification evidence

Read the following saved logs through `akrogon log`; paths below are relative to this leaf's `implementation/` directory.

| Evidence | Result | Kept log |
|---|---|---|
| `check brand-override persona forwarding` | exit 0, 35 pass / 0 fail, including criteria 1 and 2 | `check-brand-override%20persona%20forwarding-1792273153516-2270135.log` |
| `check brand-override persona boundary` | exit 0, 13 pass / 0 fail, including criterion 3 | `check-brand-override%20persona%20boundary-1792273148908-2269638.log` |
| `verify cheap` | exit 0, recorded green receipt on reviewed head | `check-cheap-1792273189153-2271228.log` |
| Pre-implementation forwarding proof | exit 1, new test fails at config admission | `check-brand-override%20persona%20forwarding-1792272875819-2120778.log` |
| Pre-implementation boundary proof | exit 1, new test fails at config admission | `check-brand-override%20persona%20boundary-1792272871666-2119914.log` |

The report ran both exact planned test commands and `akrogon verify` on the reviewed head. Both green test logs postdate the final changes to their tests, helpers and fixtures. No planned test, filter or runner configuration was removed or disabled. Existing assertions are unchanged. The red logs demonstrate the feature's absence before implementation, and the green logs exercise the added cases. No rerun was needed because there is no code change, missing proof or unresolved concern.

## Docs and scope

Read `docs/reference-index.md`, `.claude/skills/AREA.md`, the planner and entity generator `SKILL.md` pages, the satellite-network README and the relevant runbook config guidance. The new field is documented in its schema description and agrees with the generator's existing optional input contract. No existing documented behavior changed. No AREA.md, documentation index or lesson file is in the diff. No live service, credential or operator action is required.

## Test-Change trailers

Both trailers below belong to `96a29fa1406c1b6fb58e549a8cd1135605f69041` in `4df23a318952ac59dec0a1922c55e7e4eec6666c..HEAD`. Both paths match the `src/test-files.ts` test-path rule. Each change adds coverage tied directly to the cited brief criteria and changes no previous expectation. Accepted.

```text
Test-Change: .claude/skills/arch-plan-satellite-network/test/network-plan.test.ts citing brief criteria 1 and 2: a plumbing two-site config overrides site-1 and leaves site-2 untouched; the planned persona for the override site must carry the configured name and the untouched site's persona must equal the probe file writeSizedPools generated without an override, byte-identical; verified red at SATELLITE_CONFIG_INVALID because the field is not yet admitted.
Test-Change: .claude/workspaces/seo/satellite-network/test/satellite-ledger-core.test.ts citing brief criterion 3: accepts a string override and rejects empty and non-string overrides with HALT: SATELLITE_CONFIG_INVALID naming /sites/0/business_name_override, not the unknown-property guard; verified red at /sites/0 must NOT have additional properties.
```

## Operator actions

None.

## Merge attempt 2026-10-18: stack red

Attempt: `b8547398-8180-401d-87d5-8235e21fc3d9`.
Rebase target / built-on base: `1715eedf9dbcf4d587e43b77352e70be9ded7de7`.
Tested stack top: `b608a10c37d8544201ff4b5e93a5c1078c11c9e6`.
Prior reviewed holder head: `c17c1b67dc7285b0ae20fff5b069125e5e6edcaf`.
The command had already applied the stack with 16 members. No fetch, rebase, code change or commit was made by this seat.

`akrogon verify --attempt b8547398-8180-401d-87d5-8235e21fc3d9` exited 1. Setup passed. The configured merge check failed:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Receipt: `verify verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-plan-fit/brand-override/brand-override/implementation/check-verify-1792293916438-329870.log`. Read through `akrogon log`. `hooks:selftest` finished with 4181 pass and 11 fail, causing `framework:verify:fast` and `framework:verify` to exit 1.

Failures grouped by mechanism:

1. **F1 — Pages replay test omitted from the test command.** `prereq-fails.test.ts` fails because `test:cf-pages-deploy` does not include the newly added `wrangler-replay.test.ts`. The file was added by stacked pages-replay commits, including `ed80766dd` and `41655eb7b`. The real required merge check detects this current runner omission.
2. **F2 — Cadence manifest expectation is stale.** `validate-handoff-schema.test.ts` expects `network_root` for `write-satellite-publish-cadence/phases/dry-run`, while the changed manifest requires `network_id`. Trace: stacked cadence-inputs commit `693f9eac0` changes that declared input. The required test fails with `required should list network_root: ["network_id"]`. A correction of an existing expectation belongs to A, not this merge seat.
3. **F3 — Recorded extraction now fails.** `writer-proof.test.ts`, `proof extraction check > recorded pair passes with zero findings`, receives exit 1 instead of 0. The checker reports `water-heater-plans pricing-tiers unresolved-ref blocks[1].heading=Essential: $9/mo` and the same error for `blocks[2].heading=Complete: $19/mo`. Stacked extracted-entries commits change the checker this real recording invokes (`bd34617cf` through `0a673b46f`). The unchanged real recording no longer passes its required regression check.
4. **F4 — Recorded snapshot hashes no longer match.** Eight `unit-outcome-spine.test.ts` cases fail during materialization, stages 1–4 for satellite-update and rendered-review. Errors name the seeded configs under `.spec/workspaces/seo/satellite-network/u7-update-net/` and `u7-review-net/`. Stacked cadence-inputs commit `6ab24be83` changes those fixture bytes under `.claude/hooks/tests/fixtures/unit-outcome/`, leaving the recorded hash contracts mismatched. The recorded replay cannot start.

Cause evidence, both read back with `akrogon log`:

- `check merge red cause trace: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-plan-fit/brand-override/brand-override/implementation/check-merge%20red%20cause%20trace-1792293936435-385983.log`
- `check merge fixture hash trace: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-plan-fit/brand-override/brand-override/implementation/check-merge%20fixture%20hash%20trace-1792293945279-387318.log`

Identity evidence: `check merge stack identity: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-plan-fit/brand-override/brand-override/implementation/check-merge%20stack%20identity-1792293882091-355551.log`, read back with `akrogon log`; HEAD matched the assigned top and the worktree was clean.

These failures have direct plausible causes in the stack diff, so the unrelated-red retry and known-red exception do not apply. A stack with members cannot be repaired in place. No push, completion or broadcast occurred. Requesting the prescribed stack rejection and holder-alone restart.

Actual phase result: `akrogon phase brand-override check.fix --slot B --attempt b8547398-8180-401d-87d5-8235e21fc3d9` exited 0 and printed `stack red; holder turn restarts alone`. The command rejected the stack rather than moving this leaf to check.fix. This pass ends here.

## Merge attempt 2026-10-18: memberless verification green

Attempt: `18d8e377-5fcc-492f-8fa4-7bb039a35f87`.
Built-on base: `1715eedf9dbcf4d587e43b77352e70be9ded7de7`.
Tested head: `b8d61283a32c5435b92bd7e9e383470a1c3e11bc`.
The command supplied an applied top with no members. The diff contains only the original four brand-override files, +49/-1, in three rebased commits. No manual rebase, repair or commit was required.

Identity evidence: `check memberless merge identity: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-plan-fit/brand-override/brand-override/implementation/check-memberless%20merge%20identity-1792293998211-396022.log`, read through `akrogon log`; HEAD matches the assigned top and the worktree is clean.

`akrogon verify --attempt 18d8e377-5fcc-492f-8fa4-7bb039a35f87` exited 0. Setup and the full configured merge check passed. Receipt: `verify verify: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-plan-fit/brand-override/brand-override/implementation/check-verify-1792294708151-395441.log`, read through `akrogon log`. Final result: `verify merge b8d61283a32c5435b92bd7e9e383470a1c3e11bc: green`. No advisory checks are configured. The rejected stack's member changes are absent from this attempt.

Read both satellite-plan-fit leaf briefs and the epic index for completion context before the push.

`akrogon phase brand-override merged --slot B --check --attempt 18d8e377-5fcc-492f-8fa4-7bb039a35f87` exited 0 with `ok`. The final `merged` call with the same attempt exited 0 and printed `moved merged` and `deployed 1715eedf9dbc..b8d61283a32c`. No issue-complete or epic-complete line was printed, so no broadcast was required. Brand-override is merged.
