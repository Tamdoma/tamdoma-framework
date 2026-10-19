# Review B

Date: 2026-10-18. Phase: check.review. Verdict: **fix**.

Base: `d7fa9693a77811943ef7a0334de634071c85b3ae`.
Reviewed head: `47adc6103e80f2da47e898410b3807788751a056`.
Initial blind review. No peer review read. Debate is off, so no B positions or rebuttal exist. Worktree clean. No code changed or committed during review.

## Fixes

### F1: The proof rejects the kit's correct 416 response

Location: `test/live/media-range-live.ts:196,336-342` under the Workers deploy skill.

Source: the brief's mandatory `bytes=99999999-` request reaches the unchanged kit's `serveMediaRange`, which returns an empty 416 with `Content-Range: bytes */624577`. The case sets `slice: null`, and `requestCase` interprets that as requiring the full fixture body for every GET. Consequently `bytes_ok` is false on the correct response and criterion 2 cannot pass even after the network failures are resolved.

Verified by extracting the committed `requestCase` function and passing the required request through the actual kit handler with the committed fixture as its asset source. Output: `status:416`, `content_range_ok:true`, `bytes:0`, `bytes_ok:false`. This is a criterion-named outcome and a trace through the actual handler, not an invented edge case.

Correction: distinguish an unsatisfiable response's body from a full GET's body expectation. This corrects a test expectation, so the repair split assigns it to A.

Evidence: `check review-unsat: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/video-range/media-range-live/media-range-live/implementation/check-review-unsat-1792337066385-698920.log` (read back with `akrogon log`).

### F2: Readiness cannot distinguish successive deployed configurations

Location: `test/live/media-range-live.ts:202-204,246-274,289-300`.

Source: the planned five-version live pass writes every configuration's sentinel, with the same pass nonce, into one site directory before its first deployment. Every version deploys that same directory. Thus the assets-only version already serves the exact review-on, review-off, upload and planted sentinel values that later `waitLive` calls accept. A request served by the preceding configuration passes readiness. The additional fixed 20-second sleep does not validate the serving version.

Consequence today: the harness attributes requests to a configuration without proving that configuration is serving them. The recorded pass actually exhibits marker-less full 200s during review-on, so this is material to interpreting criteria 2 and 3 and the checker in criterion 5. This does not establish the cause of the socket resets or prove a product routing defect.

Correction: make the untouched sentinel response distinguish the currently deployed version from every earlier version, while keeping readiness off case paths. Verify the earlier configuration cannot satisfy the next configuration's readiness condition.

Evidence: `check review-focused: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/video-range/media-range-live/media-range-live/implementation/check-review-focused-1792337048719-682081.log`; source listing read back with `akrogon log`. Recorded live trace: `check live-pass: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/video-range/media-range-live/media-range-live/implementation/check-live-pass-1792325906167-2899028.log` (read back).

## Operator actions

O1: Resolve the acceptance contract for missing criteria 2–5. The report records an operator decision accepting the three failed passes and prohibiting further live passes. Respect that restriction. The locked brief still requires the successful range/routing/checker outcomes and explicitly says no MISS means criterion 4 is not passed. The saved report has c2–c5 `fail`, review-off/upload absent, and planted checker `not-run`. The committed connection/settle changes have no live run. Acceptance of partial evidence is recorded, but it does not demonstrate those outcomes or repair F1/F2.

Owner: operator. Exact action: either amend the locked brief/design to explicitly accept the recorded partial outcomes, or explicitly authorize a further bounded G3b pass after the doable harness repairs. No further pass is authorized by this review. Existing identity: `TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN` on tamdoma-primary, credentials supplied through `bun --env-file`. Prior attempted operation: the planned live test, last kept result exit 1 after four suffix-request ECONNRESET attempts, followed by delete exit 0 and authenticated 404/[10007]. No live operation attempted by B. This action gates criteria and therefore holds merge, but is not a Fix for the repair seat. Finish doable repairs before any operator-only stop.

## Verification and scope

- Read brief, design, plan including implementation notes, implementation report, readiness grants, skill references, full changed code, and the media delivery contract in `.claude/skills/dev-cf-workers-deploy/SKILL.md:272,276`. No documented product behavior changed. README describes the new proof. No AREA.md changed. No lesson removal exists.
- All ten pre-existing Workers test files remain in the explicit `test:cf-workers-deploy` command. Only the new live test is excluded, as the plan's implementation notes require. It must remain separate from automated verify because it deploys real resources.
- Read the kept cheap check output at `implementation/check-cheap-1792336710402-127228.log`. It contains the planned cheap suite, but does not cover this deliberately separate live proof. No new full-suite run was needed to reach the concrete Fixes. No green live proof exists. Known-red comparison cannot substitute for missing live outcomes and was not run. Existing test assertions were retained when the report path and failure diagnostics changed.
- Read the surviving JSON report `test/live/out/report-1792325861222.json`: kit revision `d6cb9e76828c62a032fdbaaee8d0007ea1d23469`; Worker `probe-20261018-mediarange-1`; versions assets-only `74ef3422-cc09-444a-ad2b-e166055f3a63`, review-on `7c35a18d-bbda-4b42-8830-3c5faa38e7f4`; authenticated absence 404/[10007]. No retained resource claimed.
- `review-unsat` is an offline diagnostic proving F1, not a replacement for the planned live proof. No dependencies were installed, secrets opened, or live resources mutated.
- A broad read-only discovery run was stopped using `akrogon stop-run e0e4250e-7ae1-49ee-96ee-5d540105969a`; its exit 143 is incomplete evidence, not a test failure. Focused reads replaced it. Read-only listing commands that ended on missing paths are likewise not product checks.

## Test-Change trailers

Only commit `47adc6103e80f2da47e898410b3807788751a056` supplies trailers in base..HEAD:

1. `.claude/skills/dev-cf-workers-deploy/test/live/media-range-live.test.ts` — “plan.synthesis criterion test, modified during implement to keep the report under out/ and surface stdout on failure”. Source fits: the original criterion assertions remain intact, while failed-pass evidence now survives for the brief's report requirement.
2. `.claude/skills/dev-cf-workers-deploy/test/live/media-range-live.ts` — “brief criteria 1-6 live harness added under test/live during implement”. New proof harness required by the brief. F1/F2 judge its correctness independently of the trailer.
3. `.claude/skills/dev-cf-workers-deploy/test/live/README.md` — “live-proof doc added under test/live during implement”. New proof instructions required by the plan.

All three paths match the `test` path-segment rule in akrogon's `src/test-files.ts`. No changed old assertion was removed or weakened. Verdict remains **fix** for F1/F2 and unresolved operator action O1.

## check.repair — 2026-10-18

Starting head: `47adc6103e80f2da47e898410b3807788751a056`.
Repaired head: `55ba08732b76f3ed2d2dc2168e1d0ed7ab6404e8`.
Read both initial reviews and current brief, design, plan, report and grants. No branch refresh or live action occurred.

### Repairs

- F-A2: cleanup now tracks an attempted deployment before calling `deploy`, so a Wrangler error after remote creation still executes deletion and the authenticated absence read. The offline reproduction runs the actual CLI script with only Wrangler and HTTP replaced, simulating a remotely created script followed by a local deploy error. Test commit `fc16821fd`, fix `a4324c5ca`. Red output had absence `{status:0,codes:[]}`. Green output confirms 404/[10007].
- F2: each deploy now overwrites one `/sentinel.txt` with that configuration's nonce-bearing value. No future configuration's sentinel is published in an earlier version. The reproduction runs the actual script through baseline cases and its real checker, snapshots the asset directories at consecutive Wrangler calls, and confirms the old version cannot serve the next version's sentinel value. Test commit `33d3291ee`, fix `5bcb38663`, strict fixture typing correction `55ba08732`. The red run observed identical next-version sentinel bytes in both versions. Both regressions pass after the fixes.

The tests are in `test/media-range-live-harness.test.ts`, included in the ordinary Workers test command. Their preload intercepts every HTTP request and Wrangler subprocess, uses dummy credentials, rejects unexpected requests/commands, and leaves kit/checker/harness logic real. It replaces sleeping only in the offline readiness scenario. Both tests remove their temporary outputs in `finally`; the actual script removes its staging directory. No test expectation was changed by B.

### Evidence

All cited logs below were read back with `akrogon log`.

- `check repair-cleanup-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/video-range/media-range-live/media-range-live/implementation/check-repair-cleanup-red-1792337332402-1004609.log`.
- `check repair-cleanup-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/video-range/media-range-live/media-range-live/implementation/check-repair-cleanup-green-1792337348500-1020540.log`.
- `check repair-readiness-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/video-range/media-range-live/media-range-live/implementation/check-repair-readiness-red-1792337426920-1150919.log`.
- `check repair-readiness-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/video-range/media-range-live/media-range-live/implementation/check-repair-readiness-green-1792337442075-1176978.log`.
- Latest fixture and test run: `check repair-harness-final: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/video-range/media-range-live/media-range-live/implementation/check-repair-harness-final-1792337470270-1200704.log` (2 pass, 0 fail).
- Strict typecheck over both live files and both offline test files: `check repair-typecheck: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/video-range/media-range-live/media-range-live/implementation/check-repair-typecheck-1792337469234-1199209.log`.
- `akrogon verify` on committed repaired head: `verify leaf 55ba08732b76f3ed2d2dc2168e1d0ed7ab6404e8: green`; `verify cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/video-range/media-range-live/media-range-live/implementation/check-cheap-1792337524681-1228065.log`.
- Ordinary Workers suite, including the new regressions: `check repair-workers: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/video-range/media-range-live/media-range-live/implementation/check-repair-workers-1792337613929-1247731.log` (522 pass, 0 fail across 11 files; read back). This is the local `test:cf-workers-deploy` command, not `merge_checks` or a live pass.

The first readiness diagnostic exposed a missing HTML-directory mapping in the offline fixture, corrected before the definitive red run. Strict typecheck caught the fixture's Buffer response type, corrected and rerun green before final verification. An earlier verify completed green on `5bcb38663`; the attempted `stop-run` of its outer verify ID was rejected as not a run owned by this scope, so it was allowed to finish. The final-head verify above supersedes it. No process was killed by pattern.

### Handed to A

- F1 / F-A1: correct the `range-unsat` body expectation. Exception: correction of a test expectation belongs to A. The current expectation remains untouched by B.

### Operator actions still open

O1 remains as recorded above. The planned live proof exercises the changed harness, so its old failed runs cannot validate this head. No additional live pass was attempted: the recorded operator restriction and exhausted G3b pass bound remain in force. The local regressions establish the harness repairs only, not live criteria 2–5. With the test-expectation handoff also outstanding, route to `check.fix`; A completes its repair before the operator-only stop required by the skill. No product code or locked decision was changed.

## Re-check after check.fix — 2026-10-18

Verdict: **ready**, with the operator-accepted live evidence limits recorded below. No new Fix or Nit in the repair diff.

Prior reviewed base: `d7fa9693a77811943ef7a0334de634071c85b3ae`.
Prior reviewed head: `47adc6103e80f2da47e898410b3807788751a056`.
Rechecked head: `0346ed1e4ae2dca1bfecc86bea811534daf7ffc5`.
Reviewed only the repair diff from the prior reviewed head, including B's already recorded repairs and A's expectation correction. The report records no refresh, and the base is unchanged, so no range-diff is required. No code changes or commits during this review. Worktree clean and diff whitespace check passed.

### Finding disposition

- F1 / F-A1 resolved by `0346ed1e4`: `requestCase` now treats the expected unsatisfiable 416 as empty, while preserving full-body GET, sliced GET and HEAD expectations. The brief's 416 outcome and unchanged kit handler justify correcting this false expectation. B independently executed the committed `requestCase` function against the actual kit with the committed fixture: 416 had `bytes:0, bytes_ok:true`, full GET had `bytes:624577, bytes_ok:true`, and HEAD had `bytes:0, bytes_ok:true`.
- F2 and F-A2 remain resolved by the repair commits recorded above. A's change does not affect deployment, sentinel publication or cleanup. The saved post-correction harness run contains both passing regressions.
- O1 resolved as an explicit operator acceptance exception recorded in `implementation/report.md`, section `check.fix / Operator action O1 disposition`: accept the existing three passes and their partial outcomes, permit no additional live pass, and finish for merge. This supersedes the earlier request for a locked-document amendment. It does not turn partial criteria into passed criteria. Criteria 2–5 and the repaired harness remain unproven live to the extent already recorded. No further mutation is authorized or attempted here.

### Evidence

Read back with `akrogon log`:

- Independent current-function check: `check recheck-unsat: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/video-range/media-range-live/media-range-live/implementation/check-recheck-unsat-1792337958782-1527975.log`. This verifies the repaired expectation locally, not live edge delivery.
- A's before/after kit observation: `check fix-unsat-expectation: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/video-range/media-range-live/media-range-live/implementation/check-fix-unsat-expectation-1792337863800-1461069.log`, showing `bytes_ok_old:false, bytes_ok_new:true` for the real empty 416.
- Post-correction regressions: `check repair-harness: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/video-range/media-range-live/media-range-live/implementation/check-repair-harness-1792337869297-1468430.log` (2 pass, 0 fail).
- Post-correction typecheck: `check typecheck-live: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/video-range/media-range-live/media-range-live/implementation/check-typecheck-live-1792337872415-1472181.log`.
- Required checks: `verify cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/video-range/media-range-live/media-range-live/implementation/check-cheap-1792337901448-1474050.log`. The implementation report records `verify leaf 0346ed1e4ae2dca1bfecc86bea811534daf7ffc5: green`.

These runs follow the saved expectation correction. No helper, fixture, assertion or runner changed afterward. Earlier full Workers-suite evidence is retained for the unchanged cleanup/readiness tests, alongside their current focused run. No planned command was filtered or disabled by this repair. No merge checks, live deployments or known-red comparison were run in this re-check.

### Repair Test-Change trailers

The original review already lists trailers through `47adc6103`. Additional trailers in the repair interval, all matching the test path-segment rule, are:

- `fc16821fd`: `test/media-range-live-harness.test.ts` cites F-A2's remotely created probe/local deploy failure; `test/fixtures/media-range-live/preload.ts` cites the same source and offline Wrangler/HTTP substitution.
- `a4324c5ca`: `test/live/media-range-live.ts` cites F-A2's deployment-attempt cleanup requirement.
- `33d3291ee`: the offline test and preload each cite F2's previous-version sentinel collision and actual manifest snapshots.
- `5bcb38663`: `test/live/media-range-live.ts` cites F2's requirement that the preceding configuration cannot satisfy readiness.
- `55ba08732`: the preload cites F2's strict response-body typing correction.
- `0346ed1e4`: `test/live/media-range-live.ts` cites brief criterion 2 and F1/F-A1's false full-fixture expectation for 416.

All cited sources fit the changes. No valid prior expectation was removed. The existing README and media-delivery contract were checked for the repaired behavior. No documented product behavior changed, no AREA.md changed, and no lesson removal exists. No reusable Nit is held by B in this re-check. Request merge with verdict **ready**.

## Merge attempt e93aad51-f1b0-4058-a519-33d246559d37 — 2026-10-18

Applied stack, built on `07c25cf8a24ce252ac15bd6903bba6c0a6fbfef2`.
Tested top: `7a17d852a74c62fd5dd4b2b90f236ad2240b1a23`.
Holder's pre-stack reviewed head: `0346ed1e4ae2dca1bfecc86bea811534daf7ffc5`.
Members: persona-text-bounds, purchase-facts, launch-recovery, neutral-identities, url-serving, frozen-assignment.
HEAD matched the assigned top and the worktree was clean. No fetch, rebase, commit or code edit was performed by B on this stack.

### Verification: red

Invoked `akrogon verify --attempt e93aad51-f1b0-4058-a519-33d246559d37`.
It ran the configured merge check exactly as follows:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Result: `verify merge 7a17d852a74c62fd5dd4b2b90f236ad2240b1a23: red`.
Kept evidence: `verify verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/video-range/media-range-live/media-range-live/implementation/check-verify-1792354706413-693697.log`, read back with `akrogon log` including each actual failing test and assertion.

F-M1: `test:cf-workers-deploy`, invoked as `bun test --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/access-gate.test.ts ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts ./.claude/skills/dev-cf-workers-deploy/test/emdash-build-site.test.ts ./.claude/skills/dev-cf-workers-deploy/test/emdash-profile.test.ts ./.claude/skills/dev-cf-workers-deploy/test/media-checker.test.ts ./.claude/skills/dev-cf-workers-deploy/test/media-range.test.ts ./.claude/skills/dev-cf-workers-deploy/test/media-range-live-harness.test.ts ./.claude/skills/dev-cf-workers-deploy/test/upload-review-rejection.test.ts ./.claude/skills/dev-cf-workers-deploy/test/upload-worker.test.ts ./.claude/skills/dev-cf-workers-deploy/test/wrangler-replay.test.ts ./.claude/skills/dev-cf-workers-deploy/test/wrangler-spawn-scan.test.ts`, reports 528 pass and 1 fail. Failure: `listDeployments parses the recorded real deployments response`, `deploy-core.test.ts:8000`. The exact-object expectation has only id/created_on, while actual output additionally carries `versions: [{version_id:"048db193-db7f-4489-b50d-08e2c2ae40da",percentage:100}]`. The stack's launch-recovery change explicitly preserves versions in the production `cf-rest.ts` deployment projection; the existing recorded-response expectation was not updated. This is directly caused by the stack, not unexplained flakiness.

F-M2: `test:satellite-network`, invoked as `bun test ./.claude/workspaces/seo/satellite-network/test/`, reports 77 pass and 1 fail. Failure: `fixture-network-bookstore > same seed and config select identical cells and identities`, `fixture-network-bookstore.test.ts:151`. For site-1 the recorded expectation is pragmatic/warm, persona `97a2689dddba96ea`, identity `ed-13`; actual includes luxury, persona `a2f449e142d645f7`, identity `ed-01`. The test hashes the real plumbing fixture's full control config into its draw seed. The stack changes that fixture config for frozen hosting assignments. The test and fixture are both in this stack's diff, so the old seed-dependent expectation has a concrete integration cause.

F-M3: `test:satellite-network-plan`, invoked as `bun test ./.claude/skills/arch-plan-satellite-network/test/`, reports 166 pass and 1 fail. Failure: `criterion 1: plumbing fixture outputs stay byte-identical to the recorded baseline`, `site-draws-preview.test.ts:120`. `site-1/01-persona/persona.json` expected hash `6e63765dfe13f8ccba903e9a3fc81997fb39737dd2926e5ffc78017a2100caf9`, actual `79cdb6fa2fe87127b93d95ebeb43f99acc9af6532de31c633904484053869f8f`. The stack changes editorial identity text and warm archetypes under neutral-identities, which feed written personas; this test still compares output with the earlier `fixtures/plumbing-plan-baseline.json`. This is a plausible direct stack cause, not an unrelated environment failure.

Causal reads are kept as `check merge-causal-trace: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/video-range/media-range-live/media-range-live/implementation/check-merge-causal-trace-1792354737062-1034619.log` and `check merge-seed-trace: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/video-range/media-range-live/media-range-live/implementation/check-merge-seed-trace-1792354745907-1035005.log`; both read back. The three red units have causes in the stack, so the unrelated-red retry/known-red rule does not apply. No expectation was corrected by B, and no commit is permitted on a stack with members.

Completion context was gathered for all six owning epics and their leaf briefs before landing, but nothing was pushed and no completion or broadcast occurred. No live proof was attempted; the recorded partial-live-evidence acceptance remains unchanged. Request `check.fix --attempt e93aad51-f1b0-4058-a519-33d246559d37` to record the rejected stack and restart the holder alone, per the stack-red ending.

Observed command result: exit 0, `stack red; holder turn restarts alone`. This rejects the member stack and restarts media-range-live's merge turn alone; it does not move the holder to check.fix. Pass ended without a push.

## Memberless merge attempt f9b6e1cb-2278-4a84-810c-0823ed11e420 — 2026-10-18

Built on `07c25cf8a24ce252ac15bd6903bba6c0a6fbfef2`; assigned and verified top `14a85b3b5553861b6a53cbc32b7d0f3dd896a739`. The command rebased the reviewed holder head `0346ed1e4ae2dca1bfecc86bea811534daf7ffc5` mechanically; no members were recorded. HEAD matched the assigned top and the worktree was clean. The diff contains only the seven media-range-live files, with none of the rejected stack's integration changes. B performed no fetch, rebase, code change or commit.

`akrogon verify --attempt f9b6e1cb-2278-4a84-810c-0823ed11e420` passed: `verify merge 14a85b3b5553861b6a53cbc32b7d0f3dd896a739: green`.
Evidence: `verify verify: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/video-range/media-range-live/media-range-live/implementation/check-verify-1792355575830-1041565.log`, read back with `akrogon log`. The full configured `bun run framework:verify` merge check passed without a retry or known-red allowance. No advisory checks are configured.

Read both video-range leaf briefs and EPIC.md for completion context. The operator-accepted partial live outcomes and prohibition on additional live passes remain recorded; this merge check is local verification, not new live proof. No resource mutation or cleanup was attempted.
