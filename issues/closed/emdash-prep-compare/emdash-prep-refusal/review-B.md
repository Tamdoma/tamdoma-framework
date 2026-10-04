# Review B: emdash-prep-refusal

Date: 2026-10-03. Phase: check.review. Verdict: **fix**.

Base: `c0e313137ae24f0d2e9428a6b9c2f908719a4dc2`.
Reviewed head: `977c5a8562d28b3eed149541eed690d2e7b96400`.
Worktree clean before and after review. No code edits or commits.

## Inputs and scope

Read akrogon config, brief.md, plan.md, design.md, implementation/report.md and check-issue/ponytail.md. Debate is off, so positions-B.md and rebuttal-B.md do not exist. Reviewed all six changed files and traced runPrep → runJoinPrep → buildAtCommit/captureSite/compareSites → artifact/halt/evidence. Did not read the peer review.

Opened the changed quickref.md plus the unchanged deployment SKILL.md and prep/emit-deploy-config.md, and EmDash add-offer-check.md. The quickref halt list includes the new code and agrees with the runtime/schema additions. No AREA.md changed. Documentation exposes no additional defect.

## Fixes

### F1: Existing diff halt suppresses the required EmDash refusal

Location: `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:1660-1670`.

Source: an EmDash offer join using the supported `worker.liveness_routes` config where a protected prerendered page exists at the recorded live commit and is removed in candidate HEAD. The existing static dropped-route integration already models this real build operation. The design explicitly supports prerendered EmDash routes and requires the missing-side refusal for each protected route. Trace: liveness_routes → joinRoutesFor.required → protectedRoutes; live capture contains `/about`, candidate capture does not; compareSites records a missing diff and returns pass:false, while uncompared includes `/about`.

Consequence today: runJoinPrep writes the correct failed artifact, then throws UNCHANGED_OUTPUT_FAILED before reaching UNCHANGED_OUTPUT_NOT_COMPARED. The error and workers-deploy-error.json omit the uncompared route list. The same suppression occurs when another output difference accompanies an absent protected route.

Contract: brief What, design binding 1a and rule/order, and plan D1/D2/D4 require the named refusal whenever an EmDash protected route lacks a successful response on either side. D4 specifically places this halt before the existing !gate.pass check. The report documents the reversed order while claiming no deviation.

Verification: made a temporary copy of the existing deploy-core test source under exported TMPDIR, resolving its imports to the reviewed worktree. Added a probe copied from the existing dropped-route integration, set runtime:emdash, declared `/about` plus `/emdash-hub` as liveness routes, and expected UNCHANGED_OUTPUT_NOT_COMPARED with `/about,/emdash-hub,/offer-a`. Ran:

```text
bun test <TMPDIR>/emdash-review-B-jbe5ja4r/review.test.ts -t 'review B emdash dropped protected route refusal'
```

Terminal result: exit 1, 0 pass, 1 fail, 264 filtered out, 62.15s. Expected UNCHANGED_OUTPUT_NOT_COMPARED and uncompared_routes. Received `[DeployHalt: UNCHANGED_OUTPUT_FAILED: candidate build changed running-offer output beyond the declared additions]`.

Log: `/tmp/akrogon-1000/emdash-prep-refusal-c74af15fbfb5/review-B-precedence.log`. Temporary test copy and node_modules link removed after the run. This failure is directly caused by the new halt's placement, so no base comparison is needed.

Repair: after writing the failed gate artifact, halt UNCHANGED_OUTPUT_NOT_COMPARED before checking !gate.pass whenever runtime is emdash and uncompared is non-empty. Preserve the existing output-difference halt for static joins and fully compared EmDash joins. Add the mixed missing-route/output-difference regression at the existing join-prep boundary. Current new tests cover only otherwise-passing gate results and do not catch this branch.

## Verification and acceptance criteria

The implementation report records C1 fail-before/pass-after, C2 partial route identities, C3 full comparison with joining routes absent, C4 unchanged static regressions, C5 captured 404 rejection, and C6 enum agreement plus schema validation. The diff and assertions support these recorded outcomes. C7 evidence is recorded at the reviewed head: hooks:parity 17/0, contracts:verify exit 0, hooks:selftest 2066/0. test/test_changed compose parity+contracts with AKROGON_BASE supplied. Full deploy-core.test.ts: 264/0. Related EmDash consumers: 113/0. Supporting typecheck: exit 0.

Accepted these existing runs without repeating them because the reviewed head is unchanged and the report supplies the evidence. Reran only the specific halt-order concern above. No merge_checks run during review. No external mutations or credentials needed.

## Test-Change trailers

Commit `395b2e79746f8810dd32a45c2b9da7d97e757f05`:

```text
Test-Change: .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts added emdash join-prep refusal cases U1; no existing expectation changed
```

The path matches akrogon's src/test-files.ts rule. The diff adds tests and extends their shared fixture helper without changing or deleting existing assertions, fixtures or recorded expectations. The added scenarios follow brief criteria 1, 2, 3, 5 and 6. Trailer accepted. No other Test-Change trailers in base..HEAD.

## Operator actions

None.

## 2026-10-03 check.repair

F1 repaired. A's review has no Fixes. No Handed to A items or operator actions remain. Plan/design unchanged. Code diff is only the halt order plus one new boundary regression. No existing test expectation changed.

Commits:

- `cb682aeb5421b045055282db44791a1da35264c1`: add the F1 regression using the existing join repo fixture and a candidate commit dropping `/about`. Includes Test-Change trailer citing review F1 and the brief's refusal contract. Existing static dropped-route test remains unchanged.
- `5d872edc4f9c4b208746a9c950df0e39ed216951`: move the EmDash uncompared-route halt before the existing output-difference halt. Artifact write remains first, and static joins keep UNCHANGED_OUTPUT_FAILED.

### Fail-before / pass-after

Command for both runs:

```text
bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t 'protected live-built route is dropped'
```

Before fix: exit 1, 0 pass, 1 fail, 264 filtered out, 60.05s. Expected UNCHANGED_OUTPUT_NOT_COMPARED with `/about,/emdash-hub,/offer-a`; received DeployHalt UNCHANGED_OUTPUT_FAILED. After fix: exit 0, 1 pass, 0 fail, 264 filtered out, 8 assertions, 61.14s. The regression also proves failed artifact with both uncompared routes and missing diff, schema-valid error record carrying the route list, and no workers-prep.json or DONE marker.

An initial command without the leading `./` did not resolve the hidden test path and ran no tests. It was corrected before the fail-before run above. No base run needed: the failure directly reproduces F1 in the leaf diff.

### Required proof at repaired code tree

All proof below used the code now committed at `5d872edc4f9c4b208746a9c950df0e39ed216951`.

```text
bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t 'join prep|deploy error schema halt enum'
```

Exit 0: 11 pass, 0 fail, 254 filtered out, 131 assertions, 172.09s.

- C1: all-missing EmDash refusal, each route named, failed artifact, schema-valid error record, no prep evidence/DONE. Original fail-before remains recorded in implementation/report.md.
- C2: partial comparison names only the absent protected route.
- C3: all protected routes compared and unchanged passes despite absent joining routes.
- C4: all three existing static tests pass unchanged: byte-identical config/hub fields with candidate evidence, unbuilt liveness route as notBuilt, and dropped live-built route as UNCHANGED_OUTPUT_FAILED.
- C5: dotted protected route returning 404 refuses and capture records documentStatus 404.
- C6: halt enum/schema/quickref agreement passes; C1 and F1 validate written error records.
- F1: dropped protected live-built route returns UNCHANGED_OUTPUT_NOT_COMPARED and includes the complete route list even when the gate also records an output diff.

C7: every configured checks command ran successfully, with each terminal exit retained before reading its log:

| Check | Command | Result |
| --- | --- | --- |
| parity | `bun run hooks:parity` | exit 0, 17 pass / 0 fail |
| contracts | `bun run contracts:verify` | exit 0, contracts: ok |
| test | `bun run hooks:parity && bun run contracts:verify` | exit 0, 17 pass / 0 fail, contracts: ok |
| test_changed | `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` | exit 0, base env supplied, 17 pass / 0 fail, contracts: ok |
| selftest | `bun run hooks:selftest` | exit 0, 2066 pass / 0 fail, 95.13s |

Supporting `bun run test:migrate-deploy-workers:typecheck`: exit 0. `git diff --check`: clean. Contracts retains the already-recorded warnings in unrelated test-audit-backlink-portfolio docs. No merge_checks ran. No new reusable lesson beyond the existing plan's halt-order contract.

Logs (supplementary to the durable terminal evidence above):
- `/tmp/akrogon-1000/emdash-prep-refusal-c74af15fbfb5/repair-B-F1-before.log`
- `/tmp/akrogon-1000/emdash-prep-refusal-c74af15fbfb5/repair-B-F1-after.log`
- `/tmp/akrogon-1000/emdash-prep-refusal-c74af15fbfb5/repair-B-criteria.log`
- `/tmp/akrogon-1000/emdash-prep-refusal-c74af15fbfb5/repair-B-parity.log`
- `/tmp/akrogon-1000/emdash-prep-refusal-c74af15fbfb5/repair-B-contracts.log`
- `/tmp/akrogon-1000/emdash-prep-refusal-c74af15fbfb5/repair-B-test.log`
- `/tmp/akrogon-1000/emdash-prep-refusal-c74af15fbfb5/repair-B-test_changed.log`
- `/tmp/akrogon-1000/emdash-prep-refusal-c74af15fbfb5/repair-B-selftest.log`
- `/tmp/akrogon-1000/emdash-prep-refusal-c74af15fbfb5/repair-B-typecheck.log`

Disposition: all Fixes repaired, all required proof passed. Request merge for slot B.

## 2026-10-03 merge

Prior reviewed/repaired head: `5d872edc4f9c4b208746a9c950df0e39ed216951`.
Old base: `c0e313137ae24f0d2e9428a6b9c2f908719a4dc2`.
Fetched origin and rebased onto origin/main `f4a41391407873c6aceb12dd8ac25b1a71c9cc93` without conflicts.
Rebased head: `a591cccb6ad01482ac9d0336bb8e24077576d568`.
Refreshed AKROGON_BASE from akrogon config and supplied `f4a41391407873c6aceb12dd8ac25b1a71c9cc93` to checks.

Range comparison:

```text
git range-diff c0e313137ae24f0d2e9428a6b9c2f908719a4dc2..5d872edc4f9c4b208746a9c950df0e39ed216951 origin/main..HEAD
1: 395b2e797 = 1: 6b924247e Add fail-first emdash join-prep refusal cases U1
2: 977c5a856 = 2: f3c05bb43 Refuse emdash join prep when protected routes were not compared
3: cb682aeb5 = 3: bfcdc29b8 Test EmDash refusal when a protected live route is dropped
4: 5d872edc4 = 4: a591cccb6 Prioritize EmDash uncompared-route refusal in join prep
```

All configured checks completed on the rebased code with exit 0: parity (17/0), contracts (contracts: ok), test (parity + contracts), test_changed (required refreshed base + parity + contracts), selftest (2052/0, 133 files, 102.26s). Upstream changed the hook test suite since repair, accounting for the different count. Contracts retained the existing unrelated warnings. No advisory commands configured. Worktree clean, no outstanding scoped changes. No B-held reusable Nit to record.

Merge check `bun run framework:verify` running. Logs under exported TMPDIR as `merge-B-{parity,contracts,test,test_changed,selftest,verify}.log`. No push yet.

Merge verification completed: `bun run framework:verify` exit 0 on rebased head `a591cccb6ad01482ac9d0336bb8e24077576d568`. Both fast and core groups passed; core completed in 1050.84s. Full deployment suite included all EmDash criteria and the F1 dropped protected route regression (pass, 59208.82ms). Navigation E2E also passed (353839.25ms). Lighthouse warnings during satellite audit did not fail the configured check. Log: exported TMPDIR/merge-B-verify.log. Final worktree status and diff check are clean. `akrogon phase emdash-prep-refusal merged --slot B --check`: exit 0, `ok` (trailers accepted).

Completion context gathered before moving the folder: emdash-prep-compare/ISSUE.md lists only this leaf; its brief covers false success with missing request-rendered pages, named route refusal, no prep success evidence, successful captures on both sides, and unchanged static joins. No new external probe or live mutation grants required.

Push confirmed: `git push origin HEAD:main` exit 0, fast-forward `f4a413914..a591cccb6` on origin/main. No retry needed.
