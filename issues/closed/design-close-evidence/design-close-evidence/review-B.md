# Review B — design-close-evidence

Date: 2026-11-18. Phase: `check.review`. Verdict: **fix**.

- Base: `513133c1e0e9aa8fab4de7d18913c5e4077a31ae`.
- Reviewed head: `8af27f007d99707ac93425dcf049a7245143598d`.
- Reviewed all seven changed files against brief C1–C5, design, plan D1–D8 and implementation report. Initial review remained blind. No product edits or commits.

## Fixes

### F1 — Recovery for a record without work_identity omits the required binding

Location: `.claude/workflow/scripts/advance-phase.ts:957`.

Real source: brief C4 and plan D4 explicitly support legacy records with no stored identity, attributed through `record.skill` and `opened_at`. The current C4 fixture includes precisely this record (`gone-noid`). The active workspace snapshot still carries `blueprintBindings.network_id`, but `unresolvableTiedRecords` obtains bindings only from `record.work_identity`.

The refusal for that record prints:

```text
enter-blueprint.ts satellite-network-v2 --at network-build
```

Executing those arguments against the same fixture exits 1 with `BLUEPRINT_BINDING_INVALID`, naming `network_id`. `enterBlueprintChecked` requires every declared blueprint binding (`hook-state-checkpoint.ts:963`); SKILL.md step 7 supplies `--bind network_id=<id>`.

Consequence today: the named recovery for a supported legacy record is unusable, leaving the operator at another refusal. This violates brief C4, plan D4 and design's named-recovery requirement. Carry the active walk's bindings into this recovery when the legacy record has none. Add a reproduction that exercises the printed command or checks its executable arguments, including the binding. The current C4 assertion checks only the script/blueprint and destination, so misses this defect.

Evidence: `check b-boundary-diagnostics: 1 implementation/check-b-boundary-diagnostics-1795033447094-2434223.log`, read with `akrogon log`. The C4 diagnostic passed while observing the defect and the printed command's failed execution; the enclosing diagnostic run was red for the separate fixture setup error documented below.

### F2 — The frozen inventory survives into later phase entries

Location: `.claude/skills/design-satellite-homepage/scripts/design-prep.ts:860`–`889`.

Real source: returning operators may enter `network-homepage-design` with existing directions (blueprint `satellite-network-v2.md:99`), and production `affectedSites` selects only the current update cycle's open sites (`update-cycle.ts:136`). A discarded update restores the site's deployed tree without changing the network's design manifest or outcome store (`admin-satellite-discard/scripts/discard-update.ts:91`–`134`). That restore can make the preceding design outcome stale. A subsequent partial entry can legitimately omit that site.

Prep treats the presence of any numeric `inventory_generation` as proof that the manifest belongs to this entry. It never checks the phase-entry identity and only appends new ids. The preceding entry's sites therefore remain mandatory forever when directions stay valid.

Representative invocation through the real prep, admission hook, evaluator, phase close and checked blueprint re-entry:

1. Prepare and finish site-1 plus a revision-2 repair of an already packaged site-2, then close successfully. Keep site-2's prior package bytes.
2. Restore site-2's prior package bytes, matching discard's relevant output effect, then run `enter-blueprint.ts satellite-network-v2 --bind network_id=fixture-network-2026-q1 --at network-homepage-design` successfully.
3. Use the committed fixture's schema-valid network config and a production partial-update ledger with only site-1 open. Request site-1's redesign and invoke prep without `--root`.
4. Prep emits only `site-1.json`, but its manifest still contains `[site-1, site-2]`. Admit and finish site-1, then invoke the manifest close.

Observed close: exit 1, `missing unit outputs: site-2`. Site-2 is outside this entry's affected set, so another prep does not emit work that can clear it.

Consequence today: a finished partial design entry is blocked by another entry's stale inventory. This violates brief item 2 and design's explicit per-phase-entry freeze. Scope the retained inventory to the active phase entry, preserving it across that entry's repair/zero-unit rounds and using the existing inventory transition for set changes. Add the reproduction at the real prep/close boundary; existing tests cover only one entry per fixture.

Evidence: `check b-entry-inventory: 0 implementation/check-b-entry-inventory-1795033492507-2477182.log`, read with `akrogon log`. This diagnostic intentionally asserts the observed refusal so its green exit is evidence of the defect, not acceptance of it.

## Verification and proof audit

- Existing head evidence: `akrogon verify` reports green for the exact reviewed head. Read back `implementation/check-cheap-1795033162026-2389717.log`; no configured checks were changed, filtered or disabled in the diff. No full-suite rerun was needed on the unchanged head.
- C1–C5 current proof: `implementation/check-design-prep-rebased-1795033101915-2352298.log`, read with `akrogon log`: 67 pass, 0 fail, including all four new criteria cases and the existing pruning cases. This run follows the seed correction and final product changes. C4's narrow assertion does not cover F1, and none of these cases crosses phase entries as in F2.
- Read the C1/C2/C3 pre-product red logs `check-c1-plan-site-repair-close-1795030883993-1095019.log`, `check-c2-site-only-close-1795030887434-1096875.log`, and `check-c3-missing-site-refusal-1795030889743-1099187.log`: repair inventory loses site-2, zero-unit inventory becomes empty, and deferred site-1 is omitted, respectively. The later whole-file run supplies current green evidence.
- C4's original red predates its strict-state seed correction. Supplemented it using the current, corrected C4 case against `advance-phase.ts` extracted from the reviewed base, with imports resolved to the unchanged runtime interfaces in this checkout. `check b-c4-base-reader: 1 implementation/check-b-c4-base-reader-1795033557227-2555438.log`, read with `akrogon log`: expected refusal, actual successful advance. This is a focused pre-change-reader comparison, not a whole-base verification run.
- Review diagnostic commands ran through `akrogon run-check --name <label> -- bun test <temporary-copy.test.ts> -t <selected-case>`. Copies reused the existing fixture/admission/evaluation helpers with absolute module paths, and printed the observations above. Temporary source copies and fixture roots were removed on exit. No committed test or product source was changed.
- The first inventory diagnostic used the existing admission fixture's `attempt-network` id with production config, which schema validation correctly rejected. That red is diagnostic setup error, not a base red or product finding. The corrected run uses the committed config's valid `fixture-network-2026-q1` id and reaches the defect. F1's independent observation from the first run remains valid.
- The report's ad-hoc combined-file order failures are not offered as known-red coverage here. Required configured verification and the planned criterion file have current green evidence. No proof-command correction of a planned criterion, no skipped planned case and no changed runner configuration were found.
- `grants: []`; no live or paid product operations launched. No abandoned run-check capture lacking a final `check` line was created by this review.

## Test-Change trailers

The only changed test path matches `src/test-files.ts`'s `test/` segment and `.test.ts` basename rules. Both commits touching it have final-block trailers:

- `189bf0a26befe6c407b30b3fa77185b90a91d862`: `Test-Change: .claude/skills/design-satellite-homepage/test/design-prep.test.ts added criterion cases in 'design-phase close survives pruned handoffs'; no existing expectation changed`. Accepted: additions map to brief C1–C4, existing expectations are unchanged.
- `3ac43fd90affc92a11eb2a7902c05f219d6597c9`: `Test-Change: .claude/skills/design-satellite-homepage/test/design-prep.test.ts seeding fix in 'design-phase close survives pruned handoffs' criterion 4; real output showed seeds discarded by preserveStrictOwnedState`. Accepted: the strict-state writer restores disk-owned dispatches, so direct `writeHookState` discarded the intended seed. The correction uses the existing locked mutation boundary and keeps all expectations. Current green evidence follows it.

## Documentation

Opened the changed behavior's skill page (step 7), blueprint's returning-entry contract, `orchestrator/parallel.md`'s checked-close contract, and the reference index's hooks/workflow/skills entries. Their documented behavior remains applicable; F1 and F2 are implementation violations. No `AREA.md` or documentation file changed, and no deleted area/index pointer requires review.

## Nits

None.

## Operator actions

None. Both Fixes are code repairs within the locked scope.

## 2026-11-18 check.repair — B

Repair start: `8af27f007d99707ac93425dcf049a7245143598d`. Repaired head: `94414f37b97d76f2b400a660f761c38c7b82bb5a`. Read both initial reviews; the complete Fix set was B-F1 and B-F2. No locked brief/design changes, live actions, test-expectation corrections or proof-command corrections were required.

### F1 repaired

- Reproduction commit `ce1807016`: admit and finish a real site dispatch, remove its identity to represent a pre-upgrade record, delete its handoff file, then execute the recovery arguments printed by the real close. No existing test expectation changed.
- Repair commit `53d8c1fb9`: pass the active snapshot's bindings into legacy recovery; emit one `--bind key=value` argument per binding. A record's stored bindings still take precedence when present.
- Red: `akrogon run-check --name b-f1-red -- bun test ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts -t 'legacy recovery without stored identity'` → `check b-f1-red: 1 implementation/check-b-f1-red-1795033800212-2710956.log`, `BLUEPRINT_BINDING_INVALID (network_id)` when executing the printed command.
- Green: `akrogon run-check --name b-f1-green -- bun test ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts -t 'legacy recovery without stored identity|criterion 4'` → `check b-f1-green: 0 implementation/check-b-f1-green-1795033814398-2720159.log`, 2 pass. The same recovery now enters `network-build` successfully.

### F2 repaired

- Reproduction commit `2a4f28625`: finish one design entry, restore an unrelated site's prior package and remove the later repair request (the relevant effects of discard), re-enter through the real checked entry command, finish only the requested site's redesign, then close after a zero-unit prep. It uses the existing `--root` fixture boundary and real admission, evaluator and close. No new proof machinery and no existing test expectation changed.
- Repair commit `94414f37b`: store the active `phase_entered_at` in the existing site manifest. A new entry publishes its owed set through `transferInventory` at the next inventory generation, without carrying previous-entry proof for newly owed work. Within an entry, repair and zero-unit rounds preserve the manifest bytes and inventory growth keeps the existing transfer behavior. Plan-only manifest output remains unchanged. No new store was introduced.
- Appended the single dated implementation note in `plan.md`, tracing the phase-entry step to brief item 2 and the locked design's per-entry freeze.
- Red: `akrogon run-check --name b-f2-red -- bun test ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts -t 'a later design entry closes'` → `check b-f2-red: 1 implementation/check-b-f2-red-1795033894056-2756094.log`, close refuses with `missing unit outputs: site-2`.
- Green: the same command with `--name b-f2-green` → `check b-f2-green: 0 implementation/check-b-f2-green-1795033929886-2763980.log`, 1 pass. The subsequent entry closes with only site-1 in its manifest and generation incremented by one.
- An earlier reproduction setup run, `implementation/check-b-f2-red-1795033851293-2731687.log`, wrote revision 1 for the second-cycle fixture output even though the emitted redesign spec requires revision 2 (`design-prep.ts` uses `currentRevision + 1`). Corrected that fixture input before the repair and repeated the red proof above. All assertions stayed unchanged.

### Current-head verification

All cited logs were read back with `akrogon log`. Dependencies were prepared with the configured locked setup before the proof commands.

- Planned C1–C5 proof, written by A: `akrogon run-check --name b-planned-design-prep -- bun test ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts` → `check b-planned-design-prep: 0 implementation/check-b-planned-design-prep-1795033990607-2766030.log`, 69 pass. This reruns every planned criterion after the final repair and both test additions, including A's original criterion cases, existing pruning protections and B's two reproductions.
- Close/transfer regression check: `akrogon run-check --name b-phase-advance -- bun test --isolate ./.claude/hooks/tests/phase-advance-decisions.test.ts ./.claude/hooks/tests/phase-advance-replays.test.ts ./.claude/hooks/tests/unit-outcome-transfer.test.ts ./.claude/hooks/tests/unit-outcome-spine.test.ts` → `check b-phase-advance: 0 implementation/check-b-phase-advance-1795033976661-2766031.log`, 227 pass across 4 files.
- Configured checks: `akrogon verify` → `verify leaf 94414f37b97d76f2b400a660f761c38c7b82bb5a: green`. No known-red cover or retry was needed. No `merge_checks` command was run.
- `git diff --check 8af27f007..HEAD` passed; the code worktree is clean. Only the three repair/reproduction files changed. Both reproduction commits carry `Test-Change` trailers citing their realistic sources and reasons.
- No paid or live product launches, abandoned captures or retained fixtures. Fixture roots are removed by the existing cleanup paths on success and failure. No reusable Nit remains held by B.

### Handed to A

None.

### Operator actions

None.

Repair disposition: F1 and F2 resolved; ready for the `merge` phase.

## 2026-11-18 merge — red wake

Attempt: `fa964e33-5c96-4976-90d8-28dafe77d757`. Applied rebase target: `0b8ae046ae8be815e8fdb85345c837b95f0be1b0`. Tested top: `a7062d76dbecbdbe44855729464efbd46a31a6fb`. Original reviewed/repaired head: `94414f37b97d76f2b400a660f761c38c7b82bb5a`. Worktree is clean and HEAD equals the handed-off top. No fetch or rebase performed by B.

`git range-diff 513133c1e0..94414f37b 0b8ae046ae8be815e8fdb85345c837b95f0be1b0..HEAD` pairs all ten commits with `=`; the command-applied rebase introduced no changed commits or conflict resolutions.

Initial red run: `b854d82f-38e3-4b4b-9876-c9565153848f`. Its receipt records the configured merge command exactly as `bun run framework:verify`; failure output is preserved in `implementation/check-verify-1795037920584-218263.log`, inspected through `akrogon log`.

Failure: `test:satellite-content` reports `content-forecast > content run baseline: the settled run reproduces base bytes` timed out after its 5000 ms bound (54845.64 ms observed). The continuing test reports `MISSING_INPUT: providers_path /var/tmp/akrogon-content-run-baseline-repo/seo/satellite-network/prep-test-2026-01/00-network/providers.json`. The following test, `content-forecast > forecast answers the real run per site (title, add, drop, sibling)`, then fails with a missing `_content-manifest.yaml`. The runner finishes with 926 pass, 2 fail, 1 error in that lane, and `framework:verify` exits 1.

Cause judgment before retry: no plausible cause in the leaf's diff. The content preparation script, forecast test, fixture setup, providers, evaluator and package runner configuration are unchanged. This test takes a shared fixed-path fixture lock, and the timeout is followed by cleanup-related missing-input failures. Treating it as an unrelated inconsistent-run candidate, not a passing check. Following the lifecycle rule, rerun `akrogon verify --attempt fa964e33-5c96-4976-90d8-28dafe77d757` once on the unchanged top before any merge decision or repair.

Retry run `c7344b11-89a6-49b4-b03f-69eb45b7e223` completed green on that identical top: `verify verify: 0 implementation/check-verify-1795038706430-681820.log`; `verify merge a7062d76dbecbdbe44855729464efbd46a31a6fb: green`. Read its log back with `akrogon log`. The originally failing baseline and forecast cases both pass (27.63 ms and 47.34 ms), the hook suite reports 5566 pass, and the homepage-design suite reports 245 pass, including the leaf's criteria and repaired cases. The final general group completes normally in 673.24 seconds.

Disposition: initial red **inconsistent**, supported by the original red log and this unchanged-head green retry. No code changes, test changes, timeout changes or known-red cover were used. No base-red issue is filed for a green retry. Proceeding to the tested-head merge gate under the same attempt.
