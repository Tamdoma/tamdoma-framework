# Cheap checks: blind position B

## 1. Pick, reason and cost

**D1. Use one canonical fast entry before merge, shared with full verify.** Add `test:schema-version-bumps` to `framework:verify:fast` and remove its invocation from rest-a so full verify runs it once. Keep lint, the existing typechecks, parity, contracts, self-tests and secret-env validators in that entry. Keep its sequential all-failures behavior. Moving a check earlier changes where defects are found, not the proof required at merge.

**D2. Replace overlapping lifecycle check commands with that one entry, and make the worker command reach it.** Under the present no-selector configuration, use `checks.test_changed` as the sole canonical fast command, retaining its required `AKROGON_BASE` guard. This lets workers run the same proof as work lands and lets A/B run it once through the checks collection. Remove the redundant parity/contracts/test/selftest entries from that collection, not their standalone package scripts. Update `merge_covers` to the final checks names actually covered by full verify, here `[test_changed]`. Its existing five names cannot remain after their config keys are removed.

If selector-lock instead authorizes affected tests at seats, settle the final `test_changed` command and check keys there. Do not implement both choices or quietly wire the existing selector during this fork. The architectural choice remains one shared fast entry, rather than another maintained list of its individual suites in config.

**D3. Validate functional coverage and record actual cost.** Extend the existing alias checks to establish that fast reaches the required cheap proofs, full verify reaches them, and schema-version checking is invoked once across fast/core. Preserve full verify's existing proof set and ordering prerequisites. Update obsolete baseline assertions deliberately. Demonstrate lint, typecheck and missing-schema-bump defects fail the configured pre-merge command. Record wall time, revision, Bun version, host load and exit status for the changed command, without a ceiling. Do not label the whole current fast entry “seconds” without measurement.

Reason: the same entry at seats and merge prevents the two command lists from drifting. Earlier defects stop increasing the serial merge queue, while collapsing duplicate lifecycle commands avoids paying for the same parity/contracts/self-test proof several times. Cost: every worker invocation now includes the full fast set, including a substantial hooks self-test. This catches the cheap reported classes, but does not alone establish the intake's stronger goal that every same-head defect is found before merge. Satellite/audit/factory test coverage is a separate material decision, addressed through selector-lock or an explicitly chosen full pre-merge proof.

## 2. Rejected options

- **O1. Add a fast entry while retaining all existing checks.** The configured collection would repeat parity, contracts and self-tests inside and outside fast. It increases work without increasing coverage.
- **O2. Maintain lint, typechecks and schema checking as separate config entries.** Valid execution, but a second manually maintained suite list can drift from merge. Per-suite visibility can come from fast's output and timing without duplicating membership.
- **O3. Point checks at today's fast unchanged.** It still omits the schema producer gate, one of the reported merge-only defect classes.
- **O4. Wire `run-test-changed.ts` as part of this decision.** The selector has a separate open fork and ownership-map implications. Its existence is not authorization to use it.
- **O5. Run full framework verify at every worker iteration.** This moves all merge proof earlier but repeats heavy browser/deploy work across seats, increasing the load involved in the named flakes. It is a distinct coverage/cost choice, not a cheap-check repair.
- **O6. Combine this change with merge fail-fast or lane cancellation.** Those choices are still open and affect the every-failure lock. Fast remains all-failures here.

## 3. Evidence

All sources inspected 2026-10-10. HEAD: `b7ff45e46e014d544e34291b40497e110682a078`.

- **E1 · operator · `issues/chart/merge-gate/INTAKE.md`, #207 and #212 reports and priority correction.** Reports associate repeated merge bounces with checks first run at merge. Cheap lint/schema defects and omitted affected-suite tests are distinct mechanisms. The classification and historical durations remain reported observations, not independently reproduced measurements in these notes.
- **E2 · operator · `issues/chart/verify-speed/forks/verify-shape.md`, Taken rounds 3 and 4; current merge-gate selector-lock and fail-fast forks.** Full merge proof, no merge selector/dependency map, all failures and recorded times without a ceiling remain binding. Seat-time selection and merge fail-fast are separate questions.
- **E3 · better-than-training · `package.json:131,162-166`; `issues/config.yaml:8-16`.** Fast contains lint/typechecks but not schema-version checking, which sits in rest-a. Current test and test_changed duplicate parity/contracts. Full verify contains fast and core; merge_covers is already applied.
- **E4 · better-than-training · `.claude/skills/admin-factory-update/scripts/schema-producer-gate.ts:48-117,151-155`.** The producer gate examines indexed, worktree and untracked schema changes against the merge base of local main and HEAD. Moving it earlier retains its actual baseline semantics. Replacing it with a superficially similar diff check would change proof.
- **E5 · better-than-training · `/home/ivan/.codex/skills/implement-issue/SKILL.md:41,55,63,68`.** A runs the checks collection before slow proof and at implementation completion, while workers receive the resolved changed-tests command. Merely adding a separate fast check can leave worker iterations on the old placeholder. All configured checks block.
- **E6 · better-than-training · `/home/ivan/Work/infra/akrogon/src/config.ts:48-50,65-77`.** Check names are configurable, but merge_covers must reference existing names and requires merge checks. Config keys and coverage must change together. This validation does not prove semantic containment of the commands.
- **E7 · better-than-training · `.claude/hooks/tests/verify-aliases.test.ts:11-22,246-282,388-394`.** Current assertions freeze the exact fast baseline and preserve the full proof closure. They must account for moving the producer gate out of core while retaining full coverage, rather than either block the intended move or permit silent proof loss.
- **E8 · better-than-training · `issues/closed/verify-speed/verify-lanes/review-B.md:137-144`.** A recorded prior run reports fast at 167.42 seconds and standalone hooks self-test at 154.7 seconds. This is historical evidence that the whole entry is not merely a seconds-long check. Current runtime and parallel-seat impact remain unmeasured.
- **E9 · better-than-training · `.claude/workflow/scripts/run-test-changed.ts:46-49,66-121`.** The selector excludes fast and uses skill-folder ownership plus an explicit ownership map; unmatched changed paths select all leaves. Wiring it is an additional coverage mechanism with its own decision and tests.

## 4. Pitfalls and what removes each

- **R1. Early checking still omits schema bumps.** Move the real producer gate into fast, remove its core invocation, and plant an unbumped schema change to prove the configured command fails.
- **R2. One wrapper masks repeated suite invocations.** Remove overlapping config entries and assert the final command closure. Count invocation paths, not only unique script names.
- **R3. Workers keep running only parity/contracts.** Make the configured changed-tests command reach canonical fast and verify command resolution in the actual implementation workflow.
- **R4. Stale merge_covers skips uncovered checks or becomes invalid.** Recompute it against the final config and full verify closure. Full merge verification stays required on the applied/rebased stack.
- **R5. Alias guards reject the schema move or allow proof to disappear.** Update them around retained functional coverage and single invocation. Preserve intentional sequencing dependencies without adding a new ownership registry.
- **R6. More seat checks amplify load flakes.** Keep fast sequential, remove duplicate invocations, record representative runtime/load and route demonstrated test flakes to load-flakes. Do not silently raise deadlines or change lane concurrency here.
- **R7. Cheap coverage is presented as the whole #207 outcome.** Record exactly which failure classes the pre-merge entry covers. Resolve affected consumer suites in selector-lock before claiming merge reveals only integration/drift defects.

## 5. Questions the fork does not ask

- **Q1. Is catching the cheap classes sufficient for this leaf, or must it catch every listed same-head defect?** The latter needs satellite/audit/factory coverage too. One fast entry cannot promise that without a separate coverage decision.
- **Q2. How often must the full fast set run as work lands?** The current worker contract resolves test_changed for that purpose. Its self-test cost is material, so settle any different frequency explicitly rather than retain a placeholder that misses defects.
- **Q3. What happens when a new expensive proof is added to fast?** Preserve the recorded-time/no-ceiling rule and require its retained benefit and observed cost in review. A suite name is not evidence that it is cheap.
- **Q4. Which final check names does selector-lock choose?** If it changes test_changed, revisit both duplicate coverage and merge_covers before handoff. Do not assume today's five-name coverage remains valid.

No checks were executed and no source, config or lifecycle state was changed. This is the requested blind return.
