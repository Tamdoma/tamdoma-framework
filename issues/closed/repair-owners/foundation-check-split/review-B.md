# Review B: foundation-check-split

Date: 2026-10-08
Phase: check.review (initial, blind)
Base: 9d839dc0bb0b022437788e26c9576845851eb1f7
Reviewed head: dc43c9a02322cf4cadd3122e1f58235382cb09c4
Verdict: fix

## Fixes

### F1: Script-page findings cannot enter their declared data repair lane

Location: `.claude/skills/test-verify/subroutines/verify/content-extraction-coverage.md:67` and `.claude/hooks/tests/gate-repairs-adapter.test.ts`'s script-producer case.

Realistic source: the normal template-family extraction flow, documented in `dev-build-astro/subroutines/prep/compute-content-batch-assignments.md:113-117,142-157`. It runs `scripts/extract-template-family.ts` for non-representative family pages that deliberately have no manifest unit. The new data-check instructions at line 67 explicitly turn a missing field in one of those generated files into a `missing_fields` finding with `unit_id`, `producer`, `spec_path`, `path`, and `items`. Unlike the unit-backed branch, this branch supplies no `context_paths`. The new script-producer test emits exactly that incomplete shape.

Trace: gate-repairs emit preserves the finding, then `batch-lane.ts:401-414` copies its keys into a repair unit without adding `context_paths`. Its fit step calls the real context builder. `dev-extract-batch/SKILL.md:24` requires `spec_path`, `path`, and `context_paths` for every repair. `context-build.ts:333-340` rejects the missing key. The existing prep contract at `compute-content-batch-assignments.md:218` explicitly requires the key even when empty. There is no manifest unit from which this branch can implicitly inherit it.

Consequence today: a normal foundation data-check failure on a non-representative script-generated page emits a repairs envelope but cannot dispatch the promised dev-extract-batch correction. The foundation barrier stays blocked. Producer naming alone does not make this repair dispatchable.

Criterion/gap: brief criterion 1 requires each dispatch to carry the inputs its owner needs. Plan D8 and the changed verifier instructions promise that the data lane corrects this file. The script-producer test stops at emit, so it misses the failure at the actual repair boundary.

Verification: constructed the repair unit by applying batch-lane's documented transformation to the new script-finding shape, using an existing data fixture and the real producer script for existing-file reads. These probes corroborate the traced live producer/consumer mismatch, rather than supplying the source of the finding:

- `bun .claude/skills/_shared/scripts/check-batch-reads.ts dev-extract-batch <items.json>` exited 1: `check-batch-reads: unit script:services/braunfels mode repair missing required key context_paths`.
- `bun .claude/skills/_shared/scripts/inject-context.ts dev-extract-batch <handoff.json>` exited 1: `inject-context: batch-missing-read: unit script:services/braunfels mode repair missing required key context_paths`.

Required repair: define complete owner inputs for the script-page branch, including explicit `context_paths` and the source context needed to correct the flagged data, while retaining the named producer. Extend the script-page proof through the real batch repair dispatch and context injection. Do not weaken the existing required-read contract.

## Whole-diff assessment and evidence

Read the brief, plan, design, implementation report, reference index, skills/workflow area entry points, changed skill/subroutine pages, shared apply-change skeleton, live extraction prep contract, adapter, context builder and batch repair consumer before the verdict. No debate artifacts exist on this debate:no leaf. No peer review was consulted.

Reviewed all 20 changed files. No AREA.md is changed or deleted. Changed behavior is documented in test-verify's split routes, both verifier mappings, apply-change's optional repair input, the orchestrator repair lane and the three blueprints. F1 is the functional documentation mismatch found on those live surfaces.

D1-D7/D9-D11 are reflected in the diff: sequential data/component phases, owner-specific route kinds, direct apply-change input, legacy route retention, existing phase acceptance machinery, and cited test migrations. The unchanged acceptance rule is exercised by the new replay. Out-of-scope blueprints and advance-phase/batch-lane code have no diff. D8's producer naming is present, but its data-lane dispatch is incomplete as F1 explains. D12 allows crafted findings and requires no live model run.

Setup: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'` completed successfully, no dependency changes.

Specific-concern rerun: `bun test ./.claude/hooks/tests/gate-repairs-adapter.test.ts ./.claude/hooks/tests/inject-context.test.ts ./.claude/hooks/tests/blueprint-phase-split.test.ts ./.claude/hooks/tests/foundation-split-acceptance.test.ts` completed with 82 pass, 0 fail, 3694 assertions. The green script case proves envelope emission only. Mixed dispatch covers a manifest-backed data unit with context_paths, not the new script-page branch. Other acceptance/owner cases passed.

The implementation report records successful parity, contracts and full selftest (2510 pass, 2 todo). No unexplained red check required a base comparison. Probe temporary files and the composition test's scratch folder were removed. No code edits or commits were made during review.

## Test-Change trailers

Inspected the path rule in `/home/ivan/Work/infra/akrogon/src/test-files.ts` and all trailers in base..HEAD. Every changed pre-existing test has a trailer. The new acceptance test needs none.

- `0daa494c0`: `.claude/hooks/tests/gate-repairs-adapter.test.ts` — added split-phase route, cross-kind refusal and script-producer cases; no existing expectation changed. Matches D3/D8 and brief criteria 2/4.
- `c28843054`: `.claude/hooks/tests/inject-context.test.ts` — added cross-owner refusal and acceptance; no existing expectation changed. Matches D6 and criterion 2.
- `59a63fea3`: `.claude/hooks/tests/blueprint-phase-split.test.ts` — migrated test (d) per D10 and added split-phase assertions. D10 explicitly authorizes direct-repair allowlisting, and criterion 5 supplies the new behavior.
- `dc43c9a02`: `.claude/hooks/tests/phase-actor.test.ts` — criterion 5 changes LBW count 48 to 49 and landing count 36 to 37. Real blueprint diff adds one phase each.
- `dc43c9a02`: `.claude/hooks/tests/hook-state.test.ts` — criterion 5 shifts final-phase indices by one. Real blueprint diff supports it.
- `dc43c9a02`: `.claude/hooks/tests/user-phase-gate.test.ts` — criterion 5 shifts post-split indices by one. Real blueprint diff supports it.
- `dc43c9a02`: `.claude/hooks/tests/validate-handoff-schema.test.ts` — D7 catalogs the new repair object input. The routed manifest introduces that object; existing assertions remain.
- `dc43c9a02`: `.claude/hooks/tests/validate-phase-sequence.test.ts` — criterion 5 replaces old foundation skip entries with both new phase names. Matches the actual new sequence and preserves skip behavior.

No unsupported changed/deleted old expectation found. No additional Nits or operator actions.


## 2026-10-08 check.repair

Repaired both seats' F1 and A's F2. Head: bfa15c5e5. No Handed to A items and no operator actions remain.

### F1 repaired

- Fail-first commit: `d8ccbff08` extends the existing script-producer case through real bound-receipt batch repair and context injection, keeping the original assertions.
- Before evidence: `bun test ./.claude/hooks/tests/gate-repairs-adapter.test.ts` exited 1, 26 pass/1 fail. The script-producer case failed at dispatch: `batch-missing-read: unit script:services/braunfels mode repair missing required key context_paths` (expected exit 0, received 1).
- Fix commit: `38b5abf0c` declares context_paths in the script-page finding instructions and updates that finding fixture with existing writer/composition reads. Producer and spec_path still name the real generator per D8. The actual batch handoff preserves those fields and context_paths, and real inject-context accepts the handoff.
- After evidence: the same command exited 0, 27 pass/0 fail, 183 assertions. The new case now emits one dev-extract-batch repair handoff and injects targeted/missing-fields successfully.
- Documentation before: the script-page branch named unit_id/producer/spec_path/path without context_paths. After: it explicitly supplies the writer source resolved through the writer manifest, the family's composition map, and shared meta lookup when present, with the required key retained even for an empty list.
- Existing fixture change is justified by the live `dev-extract-batch/SKILL.md:24` reads.repair contract and extraction-prep's source-context contract at lines 216-223. No existing assertion was removed or weakened. Both repair commits modifying the pre-existing test carry Test-Change trailers citing F1 and these source contracts. checksums.json was regenerated after the final hook test edit.

### F2 repaired

Commit: `bfa15c5e5`, docs only.

Before: LBW repeated index 43 at site-client-review/deployment-go-live and ended at url-indexing 47. Landing repeated index 30 at pre-deploy-validation/deployment-prep and ended at deployment-go-live 35.

After: LBW deployment-go-live..url-indexing now use 44..48. Landing deployment-prep..deployment-go-live use 31..36. A functional comparison parsed the blueprint frontmatter with js-yaml and checked each table's numeric index against phases[index].name: all 49 LBW rows and all 37 landing rows agree. No wording-based test added.

### Final proof

Logs: `/tmp/akrogon-1000/foundation-check-spl-61f2461f968e/foundation-check-split-repair-ucm3v235/`.

- Criteria suite: `bun test --isolate` on gate-repairs-adapter, inject-context, blueprint-phase-split and foundation-split-acceptance: exit 0, 82 pass, 0 fail, 3701 assertions (`criteria-isolated.log`). Criteria 1/2: mixed owner dispatch plus both cross-owner refusals and script dispatch. Criterion 3: own fresh empty-envelope acceptance, stale/cross-handoff refusal and both phases before prep. Criterion 4: script producer preserved through emit and real data repair. Criterion 5: split blueprint/owner assertions, exact table-index comparison and contracts verification; untouched national-brand/ecommerce/satellite blueprint diff remains empty.
- Every configured checks command ran with its exact installation wrapper and successful exit: parity (23 pass), contracts (ok), test (parity + contracts), test_changed (required AKROGON_BASE set to 9d839dc0bb0b022437788e26c9576845851eb1f7), selftest (2510 pass, 2 todo, 0 fail across 176 files, 17447 assertions). Logs use those command names. Existing backlink warnings are unchanged. No merge_checks ran.
- An exploratory combined command also included phase-advance-replays without the repository's --isolate harness mode. It exited 1 (131 pass, 2 fail: bind trio and offer-walk re-entry). That invocation shares cached repo roots across fixture suites, while each suite switches cwd/spec roots. The configured selftest explicitly uses --isolate. Corrected the invocation to that supported mode for the criteria suite, and phase-advance-replays alone passed all 51 cases, including both failures. The final full configured isolated selftest passed. This was an invalid combined harness invocation, not evidence of a base code defect; no code or expectation was changed to address it. Its original terminal result is retained in criteria.log.
- Worktree tracked state clean after all three repair commits. Removed the adapter and foundation-composition scratch folders created by these proofs. No temporary helper scripts were added.

### Retained Nit

A's N1 remains deferred: parallel.md's cohort example names route foundation-verify, which the live route map does not declare. It predates this leaf and no runtime reader consumes the example. Evidence of a reader building a dispatch from it would promote it to a Fix. Recorded its reusable mechanism in the registered checkout's learnings/LESSONS.md and learnings/history/2026-10-08-foundation-example-route-drift.md, left uncommitted for the operator as required.

Repair result: ready for merge with the retained Nit. Both Fixes are resolved.


## 2026-10-08 merge attempt d38061f0-923e-443a-ae92-1390e7e9022d

Solo rebase target: origin/main c5cf3bf4700ce5a7d41ab91b3c61ae7d2b35918c.
Prior reviewed/repaired head: bfa15c5e54e67f8180629ff9126394ce71c48937.
Old base: 9d839dc0bb0b022437788e26c9576845851eb1f7.
Resolved head: cf0b32e8fc2a77befc48747333c931e1eca39810.
Refreshed AKROGON_BASE from akrogon config: c5cf3bf4700ce5a7d41ab91b3c61ae7d2b35918c.

Only checksums.json conflicted, during three commits. Regenerated it from the full current hook tree each time with the target branch's generator, preserving both branches' real hook/test files and the target generator's deterministic format. Range-diff shows all non-checksum changes preserved. Full `git range-diff <old-base>..<prior-head> <target>..<resolved-head>` output is saved beside this review in merge-range-diff.txt. Worktree clean before checks.


Merge checks on cf0b32e8fc2a77befc48747333c931e1eca39810: every configured checks command and merge_checks.verify completed with exit 0, with exact configured install wrappers. AKROGON_BASE was c5cf3bf4700ce5a7d41ab91b3c61ae7d2b35918c throughout.

- parity: 23 pass.
- contracts: ok, existing backlink warnings only.
- test: parity and contracts passed.
- test_changed: required base present, parity and contracts passed.
- selftest: 2559 pass, 6 todo, 0 fail across 180 files, 17638 assertions.
- verify: bun run framework:verify passed both fast and core checks, including typechecks, isolated hook tests and integration/browser fixture suites.

Full terminal output for each command is retained under /tmp/akrogon-1000/foundation-check-spl-61f2461f968e/foundation-check-split-merge-4p28yie0/ in parity.log, contracts.log, test.log, test_changed.log, selftest.log and verify.log. No advisory commands are configured. No new Nit from the merge run. Prior deferred example-route Nit remains recorded in learnings.

Completion context gathered before push: repair-owners/ISSUE.md plus both leaf briefs (gate-run-receipts and foundation-check-split). The receipt leaf is already merged, so this solo leaf can close repair-owners. Its outcomes include separate receipt evidence per run, receipt-bound readers, separate data/component checks and repair owners, acceptance before page assembly, and named producers for generated-page findings.

First merged --check refused because framework:verify left an untracked Python __pycache__ under test-audit-backlink-portfolio/scripts. Removed that generated cache. No source or tested commit changed.
