# Review B: liveness-prepass

Date: 2026-11-14
Phase: check.review, initial blind review
Base: f3bd730ecc4824e001accae024b24e64339e4195
Reviewed head: 1721821d02c2b0a2cd53fad218d3bc13934fb25f
Verdict: fix

## F1: Criterion 2's no-URL outcome is not implemented or proven

Brief done-criterion 2 and design C2 explicitly require a target citing no URL to produce `DILUTOR_LIVENESS_FAILED` and appear by site without a URL. The plan's conflict C1 and the implementation report acknowledge that this outcome cannot occur, but neither changes the locked requirement.

At the actual `renderSites` boundary, a no-URL manifest instead produces `RenderNetworkHalt('DILUTORS_INVALID', 'site-2', ...)`. Trace: `render-sites.ts:767` calls `runNamedCheck`; `audit-core.ts:1215` calls `dilutorsManifest`/`loadDilutors` before constructing evidence rows; `write-network-link-plan/dilutors.schema.json` requires at least one page and one dilutor per page. Its schema refusal becomes an `AuditHalt`, which `render-sites.ts:791-792` converts into the immediate site-specific halt. It never reaches the zero-row aggregation branch. This contradicts the named outcome and can stop collection before later targets. The existing criterion-2 test at `dilutor-liveness-prepass.test.ts:427` covers only a 404.

Evidence: `check review-b-no-url: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/live-dilutor-repair/liveness-prepass/implementation/check-review-b-no-url-1794611777795-673635.log`, read back with `akrogon log`.

The review proof ran the committed fixture's criterion-2 test in a temporary copy, changing only `writeDilutors("site-2", ["/missing"])` to `writeDilutors("site-2", [])` plus absolute import/HERE paths needed to execute that copy outside the worktree. It ran `bun test <temporary-copy>/no-url.test.ts -t 'criterion 2'` after the configured locked setup. The failed assertion reports expected `DILUTOR_LIVENESS_FAILED`, received `DILUTORS_INVALID`. The temporary copy and fixture were removed. No tracked test or product code changed.

This is blocking because the brief explicitly names the no-URL scenario, regardless of whether the current schema admits it. It is not a speculative malformed-input test gap. Resolve the locked contract conflict through A's permitted path and supply a current boundary proof of the settled outcome. Do not silently weaken schema validation or change the excluded audit outcomes to satisfy it. The existing disclaimer and unreachable branch do not satisfy the criterion.

## Verification evidence

The recorded `bun test ./.claude/skills/dev-render-satellite/test/dilutor-liveness-prepass.test.ts` run on the reviewed head has 5 pass, 0 fail, 41 assertions. Read back `implementation/check-impl-proofs-1794611572858-577660.log` with `akrogon log`. This proves criteria 1, 3, 4, 5 and the 404 portion of criterion 2. Tests and their helpers/fixtures were not changed after that run. No planned command was filtered, disabled or corrected for that green run. The report correctly discloses the unproven portion of criterion 2.

The five plan-time red logs were read back: criteria 1/2/4/5 received `NETWORK_BUILD_FAILED` instead of the required early halt, and criterion 3 observed one probe instead of two. The implementation's deliberate-break logs were also read back: removing the dev_source guard makes criterion 5 fail, and throwing the first `CheckResultHalt` instead of collecting makes criterion 1 fail.

Configured checks already have a completed green receipt for this exact head: run `74a30dd5-6538-4379-8aee-bf423752db6d`, scope `leaf`, setup exit 0, cheap exit 0, completed `2026-11-13T23:13:53.530Z`, in the registered checkout's `issues/verify-runs.jsonl`. Read back `implementation/check-cheap-1794611633527-589134.log`. No full-suite rerun was needed for this unchanged head. No known-red exemption is claimed for F1, which is the leaf's own required outcome.

## Test-Change trailers

Commit `3d9db3b9bf31c7a61cdbddb05a87d7ac30522fa5` has the sole trailer in base..HEAD:

```text
Test-Change: .claude/skills/dev-render-satellite/test/dilutor-liveness-prepass.test.ts brief criteria 1-5: new file — loopback-server challenge/404/live routes in rewritten manifests prove the aggregated UNVERIFIED/FAILED halt with one recorded network-build failure and no writes, the DILUTORS_MISSING early stop, the dev_source no-request skip plus audited companion, and the all-live audited render whose audit keeps liveness evidence; no existing test changed
```

The path matches `src/test-files.ts` through its `test` segment and `.test.ts` basename. It is new, and no old assertion, fixture, snapshot or runner configuration was changed. The cited brief supports the new tests. Its criteria-1–5 description is incomplete for criterion 2 as recorded in F1, rather than a justification for waiving that outcome.

## Documentation, scope and live surface

Read the changed renderer SKILL.md plus the renderer's run subroutine and quickref, the audit SKILL.md and liveness subroutine, and the reference index. The new halt documentation matches the implemented audited pre-pass and retained per-site evidence owner. No AREA.md or index pointer changed. The diff contains only the planned renderer block/imports, halt documentation and new test file. No lessons file changed or was used as review input.

The block is after the site-package pre-pass and before intent/assignment writes. It calls the unchanged throwing audit entry, aggregates structured liveness failures, retains audit evidence ownership and skips dev_source. The local proof uses the existing non-loopback stub and a test-owned loopback server. No model, outside stage, paid activity or granted live operation was launched. `readiness.yaml` has no grants, so there is no covered-launch count to audit. No abandoned capture or retained fixture remains from this review.

## Nits

None.

## Operator actions

None.

## check.repair — 2026-11-14

Base remains `f3bd730ecc4824e001accae024b24e64339e4195`; handed-off head remains `1721821d02c2b0a2cd53fad218d3bc13934fb25f`. Read both initial reviews: A has no Fixes; B's F1 is the sole Fix. The worktree is clean and unchanged from the reviewed head.

No Fix is repairable by B within the locked scope. F1 conflicts with design C2's required no-URL `DILUTOR_LIVENESS_FAILED` outcome and the same design's unchanged-check/outcome exclusion. The existing schema rejects an empty manifest before the unchanged check produces rows. Reclassifying that refusal, bypassing validation, or relaxing the schema would change the locked behavior. B does not edit the brief/design or weaken those contracts. A's N1 is the same case; it remains blocking under the named done-criterion rule, as the initial F1 explains.

No code, tests, plan or design changed, and no commits were made. Earlier passing proofs and the exact-head green receipt remain applicable to their recorded outcomes. F1's current-head red boundary evidence remains `check review-b-no-url: 1`, `implementation/check-review-b-no-url-1794611777795-673635.log`. No rerun is needed for this unchanged head, and the check.fix handoff requires no verify run. No paid/live operation or fixture was launched. No operator access action is open.

### Handed to A

- F1: resolve the locked brief criterion-2/design-C2 no-URL conflict with the existing schema and unchanged-audit exclusion, then prove the settled outcome; exception: a change to a locked brief or design decision. The existing `bun test ./.claude/skills/dev-render-satellite/test/dilutor-liveness-prepass.test.ts` runner, `writeDilutors`, and audited `renderSites` fixture already support the missing no-URL case, so proof machinery is present and no other leaf is needed.

Requested destination: check.fix for A. F1 remains unresolved.

## check.review re-check — 2026-11-14

Previous base/head: `f3bd730ecc4824e001accae024b24e64339e4195` / `1721821d02c2b0a2cd53fad218d3bc13934fb25f`.
Handed-off base/head: `15b0555a5b4239ebfcec10d687005f8b145dcadd` / `e167e326d629cd00af174c5d47c709ab480d93db`.
Verdict: ready. This entry supersedes the initial fix verdict and the unresolved handoff above.

### F1 resolved

The current brief's criterion 2 now requires only the 404-only `DILUTOR_LIVENESS_FAILED` outcome. A's report and resolution entry record the operator's amendment dropping the no-URL sentence. The schema and unchanged audit still reject a no-URL manifest as `DILUTORS_INVALID`; the design's check-level zero-row behavior remains preserved without bypassing validation. The blocked requirement was removed through the recorded contract decision, not waived by an implementation limitation. No additional no-URL test is required under the amended criterion.

### Repair scope

Computed `git range-diff f3bd730ecc4824e001accae024b24e64339e4195..1721821d02c2b0a2cd53fad218d3bc13934fb25f 15b0555a5b4239ebfcec10d687005f8b145dcadd..e167e326d629cd00af174c5d47c709ab480d93db` through run-check. Both commits are `=`: test commit `3d9db3b9bf` became `cea96147ca`, implementation `1721821d02` became `e167e326d6`. No repair code, changed commit or conflict resolution needs further review. The 11 changed paths between old and new heads are inherited main changes, outside this repair's scope. No AREA.md or documented runtime behavior changed in the repair. The renderer halt documentation and the audit liveness subroutine remain consistent with the implementation.

Evidence: `check review-b-range-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/live-dilutor-repair/liveness-prepass/implementation/check-review-b-range-diff-1794612616808-1000125.log`, read back with `akrogon log`.

### Current verification

The report's statement that the old and rebased heads have the same repository tree is inaccurate: their trees are `6d66b8f5dcd534b7f37c9ab30b046083e819acb4` and `98d7e8240ef41645f440804ffeca68a826194f37`. Verification here relies on current-head evidence instead.

Reran the exact planned command, `bun test ./.claude/skills/dev-render-satellite/test/dilutor-liveness-prepass.test.ts`, after the configured locked setup on `e167e326d629cd00af174c5d47c709ab480d93db`: 5 pass, 0 fail, 41 assertions. All five amended done-criteria pass. Evidence: `check review-b-rebased-proofs: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/live-dilutor-repair/liveness-prepass/implementation/check-review-b-rebased-proofs-1794612646319-1002137.log`, read back with `akrogon log`. No test/helper/fixture changed after this run. No proof-command correction, filtering or test-expectation change occurred.

The registered checkout's `issues/verify-runs.jsonl` also contains current-head leaf receipt `b886a047-869d-4e96-889a-9cd1b895b37b`, setup 0, cheap 0, completed `2026-11-13T23:29:33.660Z`. Read back `implementation/check-cheap-1794612573657-977563.log`. No additional full-check rerun or known-red judgment is needed. This was not a repair after a red merge.

### Test-Change trailers and remaining findings

The sole trailer in the handed-off base..HEAD is on `cea96147caf0bbcfc036a63eac76c6994260ec2a`: `Test-Change: .claude/skills/dev-render-satellite/test/dilutor-liveness-prepass.test.ts brief criteria 1-5: new file` followed by the unchanged rationale reproduced in the initial review. It still concerns a new file matching the test-path rule. The cited source now supports every required outcome covered by its five tests. No existing expectation was changed or deleted.

No remaining Fixes, Nits held by B, or operator actions. No lessons were retired or transferred. No covered paid/live operation was launched; the new proof used only the local stub and test-owned loopback server, with fixture cleanup completed. Worktree clean at the reviewed head.
