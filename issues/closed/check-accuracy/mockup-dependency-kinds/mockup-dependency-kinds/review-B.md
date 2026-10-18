# Review B: mockup-dependency-kinds

Date: 2026-10-17. Phase: check.review. Verdict: ready.

Base: `96edc7a12f6df5e56cc28ecaf29257bc13189f80`.
Reviewed head: `477f170aa1489439cdb70598612cccacf273b6bd`.

## Findings

No Fixes, Nits or operator actions. Reviewed the whole three-file diff against the brief, design, plan and implementation report. Debate is off, so positions-B.md and rebuttal-B.md are absent as expected. No peer review was read.

The classification lives in mapMockupReferences, shared by closure discovery and import rewriting. The selection, active-set, freshness, review-evidence and staging consumers use the resource set consistently. Existing file-resolution and symlink containment checks remain intact. No AREA.md or lesson file changed.

Opened docs/reference-index.md, the workflow and skills area entry points, the selection CLI's contract, and design-create-mockup/subroutines/targeted/apply-change.md. The latter's selection-refresh obligation remains accurate. The changed dependency semantics are documented in the shared reader and import header. No additional human-facing documentation claim needs correction.

## Verification

Reused current committed-head evidence rather than rerunning unchanged checks. Read the following logs with akrogon log, using their absolute leaf paths. Paths below are relative to this leaf.

- C1: `check selection-import: 0 implementation/check-selection-import-1792269623336-4001709.log`, 9 pass, 0 fail. The navigation case checks import, exact copied HTML except the resource rewrite, exact resource closure and subsequent selection.
- C2: The same log covers stylesheet, script/module closure, images, srcset, poster, CSS url() and @import through the existing closure case plus the navigation fixture. Deleting assets/pic.png fails naming it. The existing unresolved-file case also checks state and destination bytes remain unchanged.
- C3: The same log covers extensionless data/ext entering the closure, deletion naming data/ext, and an escaping symlink refusing with ESCAPE.
- C4: Both operations call the same mapper. The navigation test checks rewriting and subsequent selection on the same artifact. Recorded generated variants also import and select through the real CLI. Injected variations are explicitly labelled synthetic.
- P1: `check selection-import: 1 implementation/check-selection-import-1792269528987-3943298.log` proves the new cases fail before the product fix. The post-fix run is after the latest test and product changes. The unchanged symlink guard already passed before the fix.
- P2: Required cheap verification passed on the reviewed head, as recorded by akrogon verify in implementation/report.md. Read `check cheap: 0 implementation/check-cheap-1792269657517-4003484.log`. The diff changes no runner configuration, skips, filters or planned command. No known-red or inconsistent result is used. Merge checks remain for merge.

Additional retained inspection evidence, all exit 0:

- E1: `check review-B-context: 0 implementation/check-review-B-context-1792269712772-4063070.log` records the clean worktree, head, commits and Test-Change trailer.
- E2: `check review-B-diff: 0 implementation/check-review-B-diff-1792269716515-4067371.log` records the full diff, shared mapper and importer.
- E3: `check review-B-docs: 0 implementation/check-review-B-docs-1792269728940-4077778.log` records the CLI contract and consumer locations.
- E4: `check review-B-final-contract: 0 implementation/check-review-B-final-contract-1792269735630-4081808.log` records the caller contracts and git diff --check with no diagnostics.
- E5: `check review-B-doc-page: 0 implementation/check-review-B-doc-page-1792269740680-4085159.log` records the unchanged selection-refresh documentation.

## Test-Change trailers

In base..HEAD, commit `50c464c02e2a9868df4faad0e7769b9fa4ceb810` carries:

> Test-Change: .claude/hooks/tests/selection-import.test.ts added cases for navigation-vs-resource reference classification (brief criterion 1-4 of mockup-dependency-kinds); no existing expectation changed

The file matches src/test-files.ts's tests path rule. The trailer cites the actual brief outcomes. Existing expectations remain, with an additional missing-file-path assertion required by criterion 2. The added cases exercise the real CLI and reader rather than mocking the unit under review. No test change lacks a source and no criterion lacks a failure-catching assertion.

## Disposition

Ready. No repair or reusable Nit remains. Request merge through the phase command, subject to its aggregate result.

## Merge attempt 2026-10-18

Attempt: `bd25f8df-64fa-4b64-80d7-e7fa8063e0f1`. Applied stack with 16 members. Rebase target / built-on base: `dc1c6286aaba1a799c334d393aaf267ef5e86ec4`. Tested top: `a5f0051bf8cb674a6caea54a740434d1ea34e483`. Worktree was clean and matched the supplied top. No fetch, rebase, commit or push performed by the seat.

`akrogon verify --attempt bd25f8df-64fa-4b64-80d7-e7fa8063e0f1` exited 1: `verify merge a5f0051bf8cb674a6caea54a740434d1ea34e483: red`.

Failing configured command, exactly as invoked:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Evidence: `verify verify: 1 implementation/check-verify-1792282725043-2720200.log`, read through akrogon log. The hooks suite reports 4145 pass and 9 fail. Two causes are traced to changes in the cadence-inputs stack member:

- F1: `validate-handoff-schema.test.ts` / `leaf single-entry manifests resolve every touched subroutine declared keys` fails with `write-satellite-publish-cadence/phases/dry-run: required should list network_root: ["network_id"]`. Commit `add4234fc` changes the subroutine's required input to network_id while the existing contract test still expects network_root. This requires reconciling the test with the new approved contract, not weakening the subroutine at merge.
- F2: Eight unit-outcome replay tests fail before replay with `seeded file sha mismatch` for the satellite-update and rendered-review satellite-network-config.json files. Commit `ae4555570` changes those recorded files without updating the snapshot hashes consumed by materialize. Both files are in the stack diff. The recorded snapshots must be made consistent with the approved config migration.

Read causal evidence: `check merge-red-trace: 0 implementation/check-merge-red-trace-1792282736964-2777568.log`. The diff shows both exact recorded-file changes and the dry-run input change. These are stack-caused failures, so the unrelated-red retry and known-red procedure do not apply. No repair is allowed on a top with members. No merge receipt was green, no merged --check was requested, and nothing was published or broadcast.

Completion briefs for all stacked leaves and the open sibling briefs under their epic owners were gathered before the ending. Requesting check.fix under this attempt returns the red stack to the queue and restarts the holder alone, rather than assigning these member defects to this holder's implementation.

Observed phase result: `stack red; holder turn restarts alone`. This pass ends here. No leaf completion or broadcast occurred.

## Memberless merge attempt 2026-10-18

Attempt: `cc83be08-54a3-46f4-a829-5ebe3d657e62`. Supplied and tested top: `8ce4ac0ff79fbf3278d369ba076964e9fa386fdb`. Base: `dc1c6286aaba1a799c334d393aaf267ef5e86ec4`. No members. The command already applied the rebase. Worktree is clean, and the range contains only the reviewed three files, in rebased commits `6576bcfbb` and `8ce4ac0ff`.

`check merge-alone-context: 0 implementation/check-merge-alone-context-1792282771341-2783642.log`, read with akrogon log, records this head, base and range.

`akrogon verify --attempt cc83be08-54a3-46f4-a829-5ebe3d657e62` exited 0: `verify merge 8ce4ac0ff79fbf3278d369ba076964e9fa386fdb: green`.

Evidence: `verify verify: 0 implementation/check-verify-1792283490141-2783723.log`, read with akrogon log. Full framework verification passed, including fast and core stages. The earlier cadence-inputs failures belonged to excluded members. No retry, known-red exemption, advisory failure or repair is used on this attempt.

The completion owner's brief and ISSUE.md have been read. Requesting merged --check, then the command-owned push. No manual fetch, rebase or code change was needed.

`merged --check --attempt cc83be08-54a3-46f4-a829-5ebe3d657e62` returned `ok`. The final merged call exited 0 and printed `moved merged` and `deployed dc1c6286aaba..8ce4ac0ff79f`. No issue complete or epic complete line was printed, so no broadcast was required.
