# Review B: block-ledger

Date: 2026-10-16
Base: 4eb9edec683936980a17d0847b046959c891e41b
Reviewed head: 35dc87c36408c6cf2b69d4fb1be34c2dd5a1c07e
Verdict: fix

## Scope

Initial blind review of the whole implementation against brief, design, plan and implementation report. Debate is disabled, so positions-B.md and rebuttal-B.md are not expected. No peer review was read. No code changed or committed.

Read docs/reference-index.md, .claude/hooks/AREA.md, .claude/hooks/README.md, .claude/docs/validation.md and .claude/workflow/AREA.md. The added AREA entry correctly describes the new side effect. The live listing of every repository path named in the changed AREA file found all paths present. Trace: check review-b-contract-trace: 0 implementation/check-review-b-contract-trace-1792159782046-1963016.log. No existing documented enforcement decision changed.

## Fixes

### F1: contracts-verify drops the known file for singular-reference findings

Location: .claude/workflow/scripts/contracts-verify.ts, findingRefs / fileBeforeColon (lines 1245–1256).

Source and trace: collectLiveSingularSubroutineReferences scans actual files under .claude for removed handoff.subroutine / inputs.subroutine accesses and returns their repository-relative paths. Those path strings contain no ': '. findingRefs passes them through the shared colon parser, which replaces them with null. This is a supported finding category, not an invalid scanner return value.

Consequence today: its ledger line retains kind and sha but loses the only reference to the offending file. Once the verify output disappears, the ledger cannot locate that finding. Brief criterion 3 requires one line per finding with kind, file and sha. The design's contracts-verify interface requires a repository-relative file. Plan D8's colon rule and the implementation report's acknowledged limitation conflict with that outcome.

Concrete criterion proof: in a disposable committed Git repository, copy the current skill-dependencies.yaml and log-facts-contract.md and add .claude/workflow/legacy-dispatch.md containing `Use handoff.subroutine for dispatch.`. Run the current contracts-verify.ts CLI with --root pointing to that repository and TAMDOMA_TEST_RUN=review-B-C3. It exits 1 and appends exactly one singular-subroutine-reference entry whose file is null, although the collector identified .claude/workflow/legacy-dispatch.md. The assertion that this finding retains its path fails. This is a criterion-named outcome and blocks independently of production incident evidence.

Evidence: check review-b-finding-file-executed: 1 implementation/check-review-b-finding-file-executed-1792159822194-1988436.log, read back with akrogon log. Excerpt: `"kind": "singular-subroutine-reference", "file": null` and `AssertionError: C3 requires the known finding file, got null`. Fixture cleanup completed through TemporaryDirectory. The temporary probe script was deleted.

Repair: preserve the path directly for this category. Add a reproduction test at the CLI boundary proving the emitted file equals the scanner's known path. The current C3 test checks only that each entry has a file key and that one frontmatter finding has its expected path, so it misses this defect. No brief/design change is required.

## Verification evidence

Retained implementation evidence was read back with akrogon log. No full suite rerun was needed because HEAD is unchanged and the report provides current green checks. The specific C3 concern above received a separate boundary probe.

- Planned ledger proof: check block-ledger: 0 implementation/check-block-ledger-1792159530080-1749502.log, 8 pass. Tests were last changed in 030504f8079bf75c2de903f997364f890150bf65 before this run. Base red: implementation/check-block-ledger-1792158871328-1621693.log, 6 fail and 2 pass.
- Planned typecheck: check typecheck: 0 implementation/check-typecheck-1792159532539-1749882.log.
- Planned regression command: check regress: 0 implementation/check-regress-1792159535457-1750112.log, 131 pass across the four named files.
- Marker suite on reviewed head: check suite-marker: 0 implementation/check-suite-marker-1792159672937-1805088.log, 3741 pass, 0 fail, 2 ledger lines and 0 unmarked lines in the disposable clone. This run follows the latest root-state fixture correction.
- Required akrogon verify on reviewed head: verify cheap: 0 implementation/check-cheap-1792159708405-1848535.log. The report records the green receipt at 35dc87c36408c6cf2b69d4fb1be34c2dd5a1c07e. No test runner or configured check was filtered or disabled by this diff.

C1/C2 exercise shared common-dir writes, exactly one line per refusal, the empty-message outside-engine path, and allow-without-append. C4 proves refusal and visible write error survive an unwritable ledger. C5 covers explicit/inherited markers and the whole hook suite. C6 checks the guard pointer and unchanged decision-record keys. C3's general findings/clean-run cases pass but do not cover F1.

The initial review-b-finding-file command returned 0 without executing its stdin script because run-check did not forward that stdin. It is not proof. The replacement used a temporary script passed as a file and produced the retained failing result above.

## Test-Change trailers

Inspected target/base..HEAD trailers against src/test-files.ts in the installed akrogon repository. All changes to existing matching test paths have trailers.

- d0b4662f40ab551358af368cc230f857252c5bd4: `.claude/hooks/tests/harness/spec-sandbox-preload.ts plan D9: the test preload sets TAMDOMA_TEST_RUN=bun-test so test-run ledger lines are marked; harness setup only, no existing expectation changed`. Accepted: directly required by criterion 5 and plan D9.
- 030504f8079bf75c2de903f997364f890150bf65: `.claude/hooks/tests/block-ledger.test.ts C3 fixture SKILL.md gains disable-model-invocation so it yields the planned frontmatter finding; real output: check-u3-ledger-1792159378966-1684022.log showed no finding naming test-bad`. Accepted: read that log back and confirmed the missing expected finding. The fixture now supplies the bad frontmatter required by plan C3, with no assertion weakened.
- 35dc87c36408c6cf2b69d4fb1be34c2dd5a1c07e: `.claude/hooks/tests/run-with-root-state-guard.test.ts fixture dependency list adds block-ledger.ts, no assertion changed; real source: selftest failed with Cannot find module './block-ledger' (check-suite-marker-1792159596456-1753633.log)`. Accepted: read that failure log and the later passing suite. The fixture copies the new real import dependency.

## Nits

None.

## Operator actions

None.

## 2026-10-16 check.repair

Prior reviewed head: 35dc87c36408c6cf2b69d4fb1be34c2dd5a1c07e.
Repaired head: fc9c3cc98cebdf23faf11e919c12b2af8def1b4a.
Disposition: F1 repaired. A's review has no Fixes. No operator actions or handoffs remain.

F1 repair: singularReferenceHits are already file paths, so findingRefs now maps them directly rather than parsing them as colon-delimited messages. Added one CLI reproduction to block-ledger.test.ts, using the existing temporary repository and cleanup helpers. No existing expectations changed. The planned C3 proof not authored by B also passes on the repair, together with the other original cases.

Commits:
- 0b845829b9e18c24fee710088d58e85e996c205c: reproduction test, committed after observing it red on the pre-fix product. Test-Change trailer cites F1 and brief criterion 3, explaining the scanner-known path lost at the CLI boundary.
- fc9c3cc98cebdf23faf11e919c12b2af8def1b4a: one-line product fix.

Added one dated implementation note to plan.md before repair, reconciling D8's colon rule with brief criterion 3 and the design's file interface. Brief and design remain unchanged. No extra features or refactors.

Evidence, read back with akrogon log:
- check repair-b-setup: 0 implementation/check-repair-b-setup-1792159908949-2035539.log. Configured frozen install ran under the shared install lock before dependency-using proofs.
- check repair-b-f1-red: 1 implementation/check-repair-b-f1-red-1792159909746-2035642.log. Eight original cases passed; the new reproduction failed because expected .claude/workflow/legacy-dispatch.md was null.
- check repair-b-f1-green: 0 implementation/check-repair-b-f1-green-1792159918816-2039314.log. Same complete planned command, `bun test --timeout=60000 ./.claude/hooks/tests/block-ledger.test.ts`: 9 pass, 0 fail after the product fix. This reruns C1–C6 after the test and contracts-verify input changed.
- check repair-b-regress: 0 implementation/check-repair-b-regress-1792159937622-2043652.log. Planned hooks:typecheck and the four named regression test files: 131 pass, 0 fail.
- check repair-b-suite-marker: 0 implementation/check-repair-b-suite-marker-1792159966956-2043438.log. Disposable clone at repaired committed HEAD, --no-hardlinks, setup and selftest under set -e, shared ledger path constrained to that clone, and no `"test_run":null` entry. Full hook suite: 3742 pass, 0 fail. The clone was removed by the exit trap on completion. This reruns C5(b), since the test suite changed.
- akrogon verify at fc9c3cc98cebdf23faf11e919c12b2af8def1b4a: verify cheap: 0 implementation/check-cheap-1792159969801-2052426.log; green leaf receipt. No merge_checks run.
- check repair-b-final-diff: 0 implementation/check-repair-b-final-diff-1792159939339-2054728.log. Clean worktree, git diff --check passed, two changed files only (one new test and the product mapping).

The original green evidence is superseded by these current runs for affected proofs. No skipped or filtered tests. B holds no reusable Nits. A's N1/N2 remain design-permitted limitations and require no repair in this leaf.

### Handed to A

None.

## 2026-10-16 merge

Attempt: 8bcc8e40-f780-4e1b-95c7-40b6bf438341. No members.
Built on: d61a8993be0d427a3c850d85e05d8a7d521db09e.
Tested top: 866a435b4b99e8a2b037782dfb30bb3021aa2461.
Prior repaired head: fc9c3cc98cebdf23faf11e919c12b2af8def1b4a.

The command applied the rebase. B did not fetch, rebase or commit. The worktree was clean. `git range-diff 4eb9edec683936980a17d0847b046959c891e41b..fc9c3cc98cebdf23faf11e919c12b2af8def1b4a d61a8993be0d427a3c850d85e05d8a7d521db09e..866a435b4b99e8a2b037782dfb30bb3021aa2461` showed all eight commits equal, including the F1 reproduction and repair. `git diff --check` passed. Evidence: check merge-b-ancestry: 0 implementation/check-merge-b-ancestry-1792160060727-2116758.log, read back with akrogon log.

`akrogon verify --attempt 8bcc8e40-f780-4e1b-95c7-40b6bf438341` passed on the tested top. Evidence: verify verify: 0 implementation/check-verify-1792160360372-2115296.log, read back with akrogon log; `verify merge 866a435b4b99e8a2b037782dfb30bb3021aa2461: green`. The configured merge check covers cheap and ran the full framework verification. No advisory failures configured. No code repair needed.

Completion context gathered: agent-latitude/ISSUE.md and all six leaf briefs (block-ledger, check-defect-statements, outcome-delivery, output-dirs-after-admission, pilot-trials, new-rules-pilot). The initial context command assumed an owner brief.md; it returned 1 because the owner uses ISSUE.md, then the actual owner index and all briefs were read. This was an artifact lookup error, not a verification failure.
