# Review B: d1-location

Date: 2026-10-18
Phase: check.review
Base: 5319be6502399d03d1aa668cfd3b963a0cb1afb2
Reviewed head: 6cad4c7c8caae540a36dd98cd832b5888b901df3
Verdict: ready

## Findings

No Fixes, Nits or operator actions.

Reviewed the entire initial diff against the brief, design, plan and implementation report. Debate is disabled, so positions-B.md and rebuttal-B.md are not expected. No peer review was read. No code or commits changed during this review.

The optional hint is validated by the launch intake boundary, both JSON schemas and the prep owned-region projection. Prep preserves stored values over handoff values. Allocation requires the hint only when neither an existing UUID nor a name can be reused, before D1/KV/R2 creation. Both D1 create sites pass --location. Allocation evidence records the requested hint for a create and null for reuse, avoiding a claim about an existing database's placement. Drill refusal occurs before manifest access, worktree creation and external mutation, with failure evidence still written.

Read docs/reference-index.md, .claude/skills/AREA.md, the prep emit-deploy-config page, restore-drill page and unchanged launch-preflight page. The changed docs match the new handoff and drill contracts. No AREA.md changed and no affected index pointer needs updating. No lesson was removed.

## Verification

Existing evidence was read back with akrogon log. No proof inputs changed after the recorded green criterion runs on the reviewed head, so those runs were reused. The required checks receipt is green on that same head. Planned filtering is limited to the criterion commands already specified in plan.md. No runner configuration, required command or existing test was disabled.

- C1/C2/C4/C5: `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t 'd1-location'`. Four pass, zero fail. `check d1-location-deploy: 0 implementation/check-d1-location-deploy-1792311454164-2481382.log`.
- C3: `bun test ./.claude/skills/admin-emdash-fleet/test/restore-drill.test.ts -t 'd1-location'`. Two pass, zero fail. `check d1-location-drill: 0 implementation/check-d1-location-drill-1792311454608-2481884.log`.
- C6: `bun test ./.claude/skills/dev-build-emdash/test/launch-sequence.test.ts -t 'd1-location'`. One pass, zero fail. Real preflight, handoff, prep writer and bring-up allocation execute with external services stubbed. The test asserts the location-bearing argv and rerun reuse before the planned later INVALID_CONFIG halt. `check d1-location-launch: 0 implementation/check-d1-location-launch-1792311458823-2484018.log`.
- C6 invalid intake: `bun test ./.claude/skills/dev-build-emdash/test/launch-preflight.test.ts -t 'd1-location'`. One pass, zero fail. `check d1-location-preflight: 0 implementation/check-d1-location-preflight-1792311459140-2484214.log`.
- Required `akrogon verify`: `verify cheap: 0 implementation/check-cheap-1792311490719-2485079.log`. Log identifies this base and reviewed head. No missing required check evidence.

Read the synthesis red logs for deploy, drill, launch and preflight: check-d1-location-deploy-1792310652274-1621715.log, check-d1-location-drill-1792310656682-1628281.log, check-d1-location-launch-1792310714173-1716036.log and check-d1-location-preflight-1792310723647-1733911.log. They show the missing schema/handoff behavior, missing refusal and unflagged create before implementation. The corrected C6 test has a later current green run. The report's earlier red C6 run is superseded by that run.

The C6 correction reflects the real prep registry lookup. Its same-file launch rerun cannot supply a different hint independently of stored config. The different-hint precedence outcome remains exercised by C5 at the real prep writer boundary. The copied launch fixture adjustment affects only the new cases and leaves old regression assertions intact. No live call was required by the design or made during review.

## Test-Change trailers

All five trailers in base..HEAD were inspected against their cited sources and the path rule in akrogon/src/test-files.ts. All changed existing test paths are covered.

Commit d476e073721b65957c61440a839ccfd3a43e743c:

- `Test-Change: .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts added d1-location cases C1/C2/C4/C5 and updated the emdash bring-up argv expectation to d1 create --location wnam per brief criterion 1`. Accepted: criterion 1 explicitly changes the create command. The spawn state transition and fixture hint match that command.
- `Test-Change: .claude/skills/admin-emdash-fleet/test/restore-drill.test.ts added d1-location criterion-3 cases and a default location in input(); no existing expectation changed`. Accepted: criterion 3 requires the hint for every drill create, including successful existing test inputs.
- `Test-Change: .claude/skills/dev-build-emdash/test/launch-sequence.test.ts added the d1-location criterion-6 real-boundary case; no existing expectation changed`. Accepted: new C6 case, old assertions preserved.
- `Test-Change: .claude/skills/dev-build-emdash/test/launch-preflight.test.ts added the d1-location invalid-hint refusal case; no existing expectation changed`. Accepted: new invalid-intake case required by C6.

Commit 6cad4c7c8caae540a36dd98cd832b5888b901df3:

- `Test-Change: .claude/skills/dev-build-emdash/test/launch-sequence.test.ts corrected the d1-location criterion-6 case against real output: prep requires the spec-path deploy config and registry (deploy-core.ts joinRegistryPath), and the rerun asserts the reachable rerun behavior (stored wnam kept, no create) because a differing handoff hint is unrepresentable in the launch path`. Accepted: joinRegistryPath and the shared intake/config path support both corrections. C5 retains the different-hint precedence assertion.

## Merge attempt 4ddd297c-cc8b-466a-b369-c9c9990e09af

Rebase target: `975f25d9c747f3dc9dacfeaf6d582ffc51879960` (`origin/main`). Prior reviewed head: `6cad4c7c8caae540a36dd98cd832b5888b901df3`. Old AKROGON_BASE: `5319be6502399d03d1aa668cfd3b963a0cb1afb2`. Resolved head: `534eedd20b6ea607c0af3ebbd49cde008a892057`.

The rebase conflicted in launch-core.ts because main moved prep before the Access gate and made preflight read-only. Kept main's sequence and receipt parser, added emdash_location to the moved prep handoff, and retained this leaf's validation and bring-up dependency injection. No test expectations changed. The initial resolution command used stdin through run-check, which did not forward it, leaving markers in the rebased commit. Corrected immediately in scoped commit 534eedd20 before running tests. Final source diff contains only the intended location changes and no conflict markers.

`git range-diff 5319be6502399d03d1aa668cfd3b963a0cb1afb2..6cad4c7c8caae540a36dd98cd832b5888b901df3 origin/main..534eedd20b6ea607c0af3ebbd49cde008a892057` is preserved in `check merge-conflict-correction: 0 implementation/check-merge-conflict-correction-1792327141604-3445526.log`, read back with akrogon log. Three original commits and the criterion correction replay unchanged. The launch change is resolved as above with a follow-up mechanical correction. Final net source diff: `check merge-launch-preflight-source: 0 implementation/check-merge-launch-preflight-source-1792327163868-3448784.log`, read back. Retired-lesson helper: `check merge-retired-lessons: 0 implementation/check-merge-retired-lessons-1792327124076-3442372.log`, output none, no removal commit needed.

### F1: Criterion 6 expectation contradicts current preflight

Command: `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts ./.claude/skills/admin-emdash-fleet/test/restore-drill.test.ts ./.claude/skills/dev-build-emdash/test/launch-sequence.test.ts ./.claude/skills/dev-build-emdash/test/launch-preflight.test.ts -t d1-location`.

`check merge-d1-criteria: 1 implementation/check-merge-d1-criteria-1792327153525-3447007.log`, read back. Seven pass, one fails. launch-sequence.test.ts:1009 expects preflightConfig.worker.runtime to be emdash, receives undefined. Current main intentionally leaves intake unchanged during preflight and runs prep later inside runLaunch. The new criterion test still assumes the old preflight writer. C6 stops before reaching allocation, so its integrated proof is red. This is an integration-caused expectation mismatch, not an intermittent failure. The merge seat cannot correct test expectations. Slot A must align the test with current preflight while preserving proof of location-only intake through the real handoff, prep writer, allocation, and reuse path. Inspect the remainder of the case for old launch assumptions. No live action or outside fixture created. No push attempted.

### F2: Required merge verify rejects undeclared emdash_location input

`akrogon verify --attempt 4ddd297c-cc8b-466a-b369-c9c9990e09af` on tested head `534eedd20b6ea607c0af3ebbd49cde008a892057`, rebase target `975f25d9c747f3dc9dacfeaf6d582ffc51879960`, exits 1. Required check command: `akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''`.

`verify setup: 0 implementation/check-setup-1792327148162-3446353.log`.
`verify verify: 1 implementation/check-verify-1792327220210-3446353.log`, read with akrogon log. Runner completed: hooks:selftest reports 4277 pass, 1 fail, framework:verify exits 1.

Failing output: `New runner input reads undeclared by the owning skill manifest: .claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:emdash_location`. Test: `input-manifest-vocabulary > live runner scripts carry no unlisted undeclared input reads` at validate-handoff-schema.test.ts:2047. This leaf adds the input read but omitted the owning skill manifest declaration. Slot A should declare the optional input consistently with the handoff schema and prep docs. Do not allowlist or disable the check. No unchanged-head rerun is warranted because the error names this diff's new input. F1 already requires check.fix, so no in-place mechanical repair attempted.

Merge verdict: check.fix required for F1 and F2. No advisory failures. No push, broadcast, fixture or cleanup pending.

## Re-check after check.fix, 2026-10-18

Verdict: ready. Base `975f25d9c747f3dc9dacfeaf6d582ffc51879960`. Prior rejected/rebased head `534eedd20b6ea607c0af3ebbd49cde008a892057`. Reviewed repair head `d3e8a0bb0a183a210e28ace10bec056c5d08a6b9`. No Fixes, Nits or operator actions remain.

Reviewed only the repair diff: f90ad9bdc changes the C6 runtime assertion at the correct stage, and d3e8a0bb0 declares the optional emdash_location enum. Computed `git range-diff 975f25d9c747f3dc9dacfeaf6d582ffc51879960..534eedd20b6ea607c0af3ebbd49cde008a892057 975f25d9c747f3dc9dacfeaf6d582ffc51879960..d3e8a0bb0a183a210e28ace10bec056c5d08a6b9`; the earlier six commits are unchanged and only those two repairs are added. Evidence: `check recheck-repair-diff: 0 implementation/check-recheck-repair-diff-1792327517476-3633248.log`, read back with akrogon log. Worktree clean. No AREA.md or index changes.

F1 resolved: current launch-preflight docs and implementation both leave deploy config untouched. The corrected test retains the location intake assertion, real runLaunch handoff, real prep writer, post-prep runtime and location assertions, allocation argv with --location wnam, and no-create reuse rerun. No criterion outcome or existing regression protection was removed. F2 resolved: SKILL.md's optional enum matches all six literals and optional presence in the prep subroutine and handoff schema. No allowlist or runner relaxation.

Repair Test-Change trailer on f90ad9bdc: `.claude/skills/dev-build-emdash/test/launch-sequence.test.ts corrected the d1-location criterion-6 case against real merge-attempt output: current main preflight is read-only on the intake config and prep runs later inside runLaunch, so the runtime assertion moves to the post-prep written config and the preflight step asserts the unchanged location intake instead`. Accepted against the rejected run's actual output, current implementation and unchanged preflight documentation. This is the only changed test path in the repair range. Previously accepted trailers remain unchanged.

Read back the rejected-head reproductions: `check d1-location-c6: 1 implementation/check-d1-location-c6-1792327319695-3519972.log` and `check d1-location-f2: 1 implementation/check-d1-location-f2-1792327321281-3521462.log`. They reproduce F1 and the same undeclared-input hook failure from the rejected full merge run. The report records the original commands, exact narrowed reproducing commands and arguments, rejected base/head and repaired base/head.

Current proof, all read back with akrogon log:
- `check d1-location-criteria: 0 implementation/check-d1-location-criteria-1792327445316-3575603.log`: all four planned d1-location test files, 8 pass, 0 fail, covering C1–C6 after the latest test change. Filtering matches the planned commands.
- `check d1-location-f2-verify: 0 implementation/check-d1-location-f2-verify-1792327446773-3576043.log`: the exact hook test rejected at merge passes after the manifest repair.
- Required review checks: `verify cheap: 0 implementation/check-cheap-1792327475065-3576148.log`, receipt reports `verify leaf d3e8a0bb0a183a210e28ace10bec056c5d08a6b9: green`.

No evidence predates its relevant repair. The narrowed hook reproduction proves the rejected failure is corrected; fresh full merge_checks remain the merge seat's next gate. No need to duplicate these current green runs during re-check. No code, commits, live resources or external mutations made in this review.

## Merge attempt 25fb3ae1-c232-4022-be7e-a73cea4e40ad

Applied stack: holder d1-location at reviewed head d3e8a0bb0a183a210e28ace10bec056c5d08a6b9, member url-serving at original head 1eb96a8346f49cfab8ed586df64875b681d5c76e, recorded member tip / stack top 2aa069cfe63c082718222093708db5a29fd7be07. Built on 975f25d9c747f3dc9dacfeaf6d582ffc51879960. Worktree clean and HEAD equals the supplied top, as shown by `check stack-initial-state: 0 implementation/check-stack-initial-state-1792328576202-4108802.log`, read back with akrogon log.

Re-read holder brief, design, plan, implementation report and both reviews. Read member brief, design, implementation report and B review, reference index and skills AREA. Gathered every leaf brief under both completion owners (emdash-launch and satellite-deploy-truth) plus both EPIC.md files. No fetch, rebase, edits or commits on this applied stack. No live probes or fixtures needed. Running the required full merge verification on the exact stack top.

Standing operator rule received during this attempt: Claude-backed runs are final evidence only, at most one per leaf/pass after offline green, never rerun for review/merge, no probes or delayed relaunches, pinned models unchanged. This merge uses offline configured checks and recorded evidence only; no Claude-backed run requested.

### Required verification result: stack red

`akrogon verify --attempt 25fb3ae1-c232-4022-be7e-a73cea4e40ad` exited 1 on tested top `2aa069cfe63c082718222093708db5a29fd7be07`, built on / rebase target `975f25d9c747f3dc9dacfeaf6d582ffc51879960`.

- `verify setup: 0 implementation/check-setup-1792328586021-4118999.log`.
- `verify verify: 1 implementation/check-verify-1792329390237-4118999.log`, read back with akrogon log. Full runner completed and framework:verify:core exited 1.

Exact failing configured command:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Failures with direct causes in the stack, so no unchanged-head retry or known-red comparison applies:

- **M-F1 (d1-location):** `test:recording-replay`, `criterion 1: every case resolves to its pin file and the pin content equals every case version`, recording-replay.test.ts:39. Expected case count 52, received 53. This leaf adds p3-d1-create-location but the fixed total still excludes it. Suite completed 15 pass, 1 fail. Repair must retain real pin/version checks and correct the outdated count against the new recording, preferably avoiding a second hardcoded inventory.
- **M-F2 (d1-location):** `test:cf-workers-deploy`, `owned-region manifest matches lifecycle ownership and resolves every schema path`, deploy-core.test.ts:1261. Received the new emdash_location region absent from the expected manifest, with path worker/emdash/location, optional presence, owner prep, writers prep. The leaf adds this region in contracts.ts but did not update this existing assertion. Suite completed 523 pass, 1 fail. This is a test expectation correction for A with a Test-Change trailer citing the brief and actual manifest.
- **M-F3 (url-serving):** `test:cf-pages-deploy`, two tests in url-smoke.test.ts fail against current renderer output. `a redirecting emitted URL halts the smoke naming the URL and status` targets hardcoded /custom-shower-systems-and-body-sprays/pie-allen and succeeds unexpectedly because that URL is not emitted. `a page whose canonical is not itself halts the smoke` tries to open dist/products-we-use/index.html and gets ENOENT. Suite completed 155 pass, 2 fail. Both cases copy the real shared renderer fixture, so negative mutations must select routes that fixture actually emits and still prove redirect/canonical rejection. No production smoke call may be disabled.

Source inspection: `check stack-red-causes: 0 implementation/check-stack-red-causes-1792329404825-572054.log`, read back with akrogon log. No repair permitted on a top with members. No advisory failures, live action, created resources, push or completion broadcast. Route the red stack through check.fix so the command restores the holder and restarts its merge turn alone.

Observed phase result: `akrogon phase d1-location check.fix --slot B --attempt 25fb3ae1-c232-4022-be7e-a73cea4e40ad` printed `stack red; holder turn restarts alone`. This is a stack reset, not a move into check.fix. The holder restarts alone under a new merge attempt. No push occurred.

## Memberless merge attempt e094c434-6bb8-4874-a03a-ad141bb87b77

Supplied and observed top: d3e8a0bb0a183a210e28ace10bec056c5d08a6b9. Built-on / rebase target: 975f25d9c747f3dc9dacfeaf6d582ffc51879960. No members. Worktree clean. Re-read skill, brief, design, plan, implementation report and both reviews. No fetch, rebase, edit, commit or live action. Standing Claude-run limit honored: offline checks and recorded evidence only.

`check alone-head-evidence: 0 implementation/check-alone-head-evidence-1792329462636-605630.log`, read back with akrogon log, confirms HEAD and the clean worktree. The recording-replay test, owned-region test and contracts are identical between this head and the rejected stack top 2aa069cfe63c082718222093708db5a29fd7be07, so the prior M-F1/M-F2 failures remain directly attributable to this leaf. Required full verification started under this attempt ID; no expectation correction is permitted by merge B.

### Memberless verification and repair handoff

`akrogon verify --attempt e094c434-6bb8-4874-a03a-ad141bb87b77` exited 1 on tested head `d3e8a0bb0a183a210e28ace10bec056c5d08a6b9`, target/base `975f25d9c747f3dc9dacfeaf6d582ffc51879960`.

`verify setup: 0 implementation/check-setup-1792329465562-605795.log`.
`verify verify: 1 implementation/check-verify-1792330257693-605795.log`, read back with akrogon log. The full runner completed; framework:verify:core and framework:verify exited 1.

Exact failing configured command:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

- **M-F1 confirmed:** `test:recording-replay` fails `criterion 1: every case resolves to its pin file and the pin content equals every case version`, recording-replay.test.ts:39. Expected 52, received 53. Suite completed 15 pass, 1 fail. This leaf adds the new p3-d1-create-location recording. A must correct the obsolete fixed-total expectation while retaining real pin/version validation. Prefer a functional property over a duplicated hardcoded inventory. Cite the new recording and brief in the Test-Change trailer.
- **M-F2 confirmed:** `test:cf-workers-deploy` fails `owned-region manifest matches lifecycle ownership and resolves every schema path`, deploy-core.test.ts:1261. Actual manifest adds emdash_location, optional path worker/emdash/location, owner prep and writers prep, absent from the expected object. Suite completed 523 pass, 1 fail. A must correct the expectation against the brief and actual manifest without dropping ownership or schema resolution checks, with a Test-Change trailer.
- **M-F4 observed, outside this diff:** `test:remote-image` exits 1 with `no network attempts during build: CONNECT cdn.shopify.com:443` and `no network attempts during build: GET /; GET /`. No relevant product, fixture or runner path is changed by d1-location. This is not adjudicated as a new leaf Fix. The two proven leaf-caused failures already require check.fix, so no unchanged-head full retry or known-red run is useful to clear this attempt. On the repaired head, if this remains the only failure, apply the required retry/known-red disposition then. Do not change unrelated remote-image code based on this observation alone.

The member's URL-smoke failures do not recur without that member. The two leaf-caused failures are expectation corrections, expressly excluded from merge B's mechanical repair permission. No code/test edits, commits, live sessions, resources, push or broadcast. Hand M-F1/M-F2 to A through check.fix. The recorded rejected command above and its reproducing subcommands (`bun run test:recording-replay` and `bun run test:cf-workers-deploy`, or exact named-test reproductions) must be red before correction and green afterward, with rejected/repaired base/head in the implementation report.

## Re-check after check.fix round 2, 2026-10-18

Verdict: ready. Base `975f25d9c747f3dc9dacfeaf6d582ffc51879960`. Rejected/prior reviewed head `d3e8a0bb0a183a210e28ace10bec056c5d08a6b9`. Reviewed repaired head `de2373e86239c5ddca90e9a99dc62d7e1b4d157a`. Worktree clean. No new Fixes, Nits or operator actions.

Reviewed only repair commit de2373e86, two test files. Independently computed `git range-diff 975f25d9c747f3dc9dacfeaf6d582ffc51879960..d3e8a0bb0a183a210e28ace10bec056c5d08a6b9 975f25d9c747f3dc9dacfeaf6d582ffc51879960..de2373e86239c5ddca90e9a99dc62d7e1b4d157a`; all eight prior commits are unchanged, with only the repair added. No conflict resolution or main change enters this repair. Evidence: `check recheck-round2-diff: 0 implementation/check-recheck-round2-diff-1792330620461-1356322.log`, read back with akrogon log.

- **M-F1 closed:** recording-replay criterion 1 walks each unique recordings root once, ignores pending hidden captures, validates every canonical case's declared pin against the real pinned version, rejects duplicate case names and requires a nonempty set. The obsolete fixed count is removed. Existing replay, ambiguity and missing-recording tests remain. This preserves the functional contract while allowing this leaf's added recording.
- **M-F2 closed:** the expected owned-region entry exactly matches contracts.ts: optional worker.emdash.location, owned and written by prep. Existing ownership entries and schema-path resolution checks remain intact.
- **M-F4 disposition accepted as inconsistent:** the repaired-head `bun run test:remote-image` command exits 0. Its log contains both `remote-image proxy control: attempted fetch rejected` and `remote-image: all assertions passed`. Inspected proxy-control.js: its deliberate fetch child must exit 1, and its stderr is forwarded, explaining the expected FAIL line in an otherwise green run. The earlier merge run additionally reported unexpected GET / traffic in the real no-request proof. No relevant file changed in the leaf. Keep that earlier red and this green log as inconsistency evidence; no unrelated repair or known-red base run is needed after the green retry. Fresh full merge verification remains required.

Accepted both repair Test-Change trailers on de2373e86:

- `.claude/skills/_shared/scripts/recording-replay.test.ts criterion 1 replaced the stale fixed total of 52 with a resolve-every-case-to-a-known-pin property because this leaf adds the p3-d1-create-location recording (plan D9); every case.json still resolves its declared pin file with matching version and case names stay unique`. Supported by the actual added recording and rejected output.
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts owned-region manifest expectation gains emdash_location (path worker.emdash.location, optional, owner/writers prep) matching the new region this leaf adds in contracts.ts per plan D3; ownership and schema-resolution checks unchanged`. Supported by contracts.ts, brief criterion 5 and the prep writer contract.

Both paths match installed src/test-files.ts. No existing regression case was disabled, skipped or removed. Opened the recording README and prep emit-deploy-config procedure. No documented product behavior changed in this test-only repair. No AREA.md, index, lesson, production code, fixture, helper, config or lockfile changed.

Read back these rejected-head and final-head logs with akrogon log:

- `check mf1-repro: 1 implementation/check-mf1-repro-1792330342531-1140080.log`: exact recording criterion reproduces 52 vs 53 on rejected head.
- `check mf2-repro: 1 implementation/check-mf2-repro-1792330344218-1141160.log`: exact owned-region test reproduces missing expected entry on rejected head.
- `check recording-replay-suite: 0 implementation/check-recording-replay-suite-1792330488686-1295855.log`: all 16 tests pass after the final change.
- `check cf-workers-deploy-suite: 0 implementation/check-cf-workers-deploy-suite-1792330589345-1297147.log`: all 524 tests pass after the final change, including owned regions and the existing location criteria.
- `check d1-location-criteria: 0 implementation/check-d1-location-criteria-1792330366368-1158616.log`: all 8 planned criterion cases pass on the repaired head.
- Required `akrogon verify`: `verify cheap: 0 implementation/check-cheap-1792330397838-1161593.log`, report records `verify leaf de2373e86239c5ddca90e9a99dc62d7e1b4d157a: green`.
- `check mf4-remote-image: 0 implementation/check-mf4-remote-image-1792330408244-1204746.log`: green retry for the prior outside-diff failure in `implementation/check-verify-1792330257693-605795.log`.

The implementation report includes the rejected command, exact red reproducing commands and arguments, rejected base/head, repaired base/head and current green reruns. All proof follows the relevant final changes. Existing evidence is sufficient, so no duplicate proof run, Claude session, live mutation, code edit or commit was made during this re-check. Earlier accepted findings remain closed. Request merge.

## Merge attempt 36450660-4748-4fde-9f09-eee2494b65a9

Applied top `6b659c7399ee7ca1a7e99a43e0345143d45cdf24`, built on `9859d460af75756ba63a0519207be6b15f878038`. Holder reviewed head de2373e86239c5ddca90e9a99dc62d7e1b4d157a. Members: image-delivery, registered-rule-loading, project-status-pages, purchase-facts, formspark-settings-update, shown-prop-coverage, export-ingest, url-serving. No fetch, rebase, code edit or commit on this applied stack. HEAD matches supplied top and worktree is clean: `check batch9-initial: 0 implementation/check-batch9-initial-1792331144742-1526185.log`, read back using akrogon log.

Re-read skill, holder brief, design, plan, report and reviews. Read reference index and skills AREA. Gathered all leaf briefs under emdash-launch, emdash-speed, forms-wiring, product-facts-intake and satellite-deploy-truth, their EPIC.md files, and the standalone registered-rule-loading and export-ingest briefs for every completion owner this stack could close. Full configured verification is running on the supplied top. Standing operator rule honored: offline checks and existing recorded evidence only, no Claude-backed session, probe, live replay or live proof started. No live fixtures or cleanup required.

### Required result: stack red

`akrogon verify --attempt 36450660-4748-4fde-9f09-eee2494b65a9` exited 1 on top `6b659c7399ee7ca1a7e99a43e0345143d45cdf24`, target/base `9859d460af75756ba63a0519207be6b15f878038`.

`verify setup: 0 implementation/check-setup-1792331148737-1526271.log`.
`verify verify: 1 implementation/check-verify-1792331227990-1526271.log`, read back with akrogon log. hooks:selftest completed 4339 pass, 2 fail across 288 files. framework:verify:fast stopped on this red; core suites did not run.

Exact failing configured command:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

- **B9-F1, formspark-settings-update:** `scratch-root inventory > no scratch root reachable from framework:verify:core or hooks:selftest is anchored inside the checkout` fails at scratch-root-inventory.test.ts:285. It reports `checkout-write integrations/tests/formspark-update.test.ts:123,124,130,131`. makeRepo anchors fixtureBase at REAL_INTEGRATIONS/../.temp, then creates the fixture and shared library there. This member adds that test. Keep the integration proof and dependency resolution, but move fixture scratch outside the checkout using the repository's existing fixture/dependency approach. Do not exempt these writes from the guard.
- **B9-F2, purchase-facts:** `input-manifest-vocabulary > live runner scripts carry no unlisted undeclared input reads` fails at validate-handoff-schema.test.ts:2050. Output names `.claude/skills/write-content/scripts/check-purchase-facts.ts:purchase_facts`. The member's new CLI validator reads spec.inputs.purchase_facts, which the runner-input scan treats as a handoff input undeclared by the skill. Resolve the real interface distinction or declaration at its source while preserving the guard and facts validation; do not blindly allowlist it or remove validation. This needs no new live or Claude-backed run.

Both errors directly name new member files in the stack diff. No unchanged-head retry or known-red comparison applies. Source evidence: `check batch9-red-causes: 0 implementation/check-batch9-red-causes-1792331240088-1585056.log`, read back with akrogon log. No code or test edits permitted on a top with members. No advisory failures or operator blocker. No push, created resources, cleanup or completion broadcast.

Route through the red-stack check.fix ending. The command will restore the holder and restart its turn alone; this call does not move the holder into check.fix.

Observed phase result: `stack red; holder turn restarts alone`. The holder restarts alone under a new attempt, with no push or completion.

## Memberless merge attempt 026f3157-fb4a-4122-9813-f7dbee864e0f

Supplied/observed top `5f0162a20b83b77cb5ce878bb58789ec4dee3c65`, built on `9859d460af75756ba63a0519207be6b15f878038`, no members. Clean worktree. `check final-alone-initial: 0 implementation/check-final-alone-initial-1792331294183-1592133.log`, read back with akrogon log, confirms all nine leaf commits are patch-equivalent to reviewed head de2373e86239c5ddca90e9a99dc62d7e1b4d157a after the command's rebase. No conflict resolutions or new repair patches. No fetch/rebase/edit/commit by this seat. Re-read merge skill, brief, design, plan, report and reviews, reference index, and gathered every emdash-launch completion-owner brief plus EPIC.md. Running required full verification at this exact head. No Claude-backed sessions, live probes, fixtures or new external mutations requested.

Required `akrogon verify --attempt 026f3157-fb4a-4122-9813-f7dbee864e0f` passed on `5f0162a20b83b77cb5ce878bb58789ec4dee3c65` over `9859d460af75756ba63a0519207be6b15f878038`.

`verify setup: 0 implementation/check-setup-1792331296207-1592253.log`.
`verify verify: 0 implementation/check-verify-1792332072798-1592253.log`, read back with akrogon log. `verify merge 5f0162a20b83b77cb5ce878bb58789ec4dee3c65: green`. Full runner completed, including the previously rejected recording/owned-region suites and remote-image check. No advisory failures. No code or integration changes since the run. Proceed to merge-receipt and trailer check, then the command-owned push.

`akrogon phase d1-location merged --slot B --check --attempt 026f3157-fb4a-4122-9813-f7dbee864e0f` returned `ok`. The final `merged` command exited 0 and printed `moved merged`. The command-owned push landed tested head 5f0162a20b83b77cb5ce878bb58789ec4dee3c65. `check merged-tracking-head: 0 implementation/check-merged-tracking-head-1792332118425-2090744.log`, read back, confirms origin/main and HEAD both equal that SHA. State reports phase merged.

Post-merge self-update warning: `Cannot sync over ignored operator paths` under `.claude/skills/write-satellite-publish-cadence/test/fixtures/satellite-network/drip-cadence-fixture/.spec/.../deployed/`. The merge remains complete. No ignored files removed or overwritten by this seat. A separate direct ls-remote read could not obtain HTTPS credentials in the bare shell, so it adds no remote proof; the command's successful push, moved state and updated tracking ref are the completion evidence.

No `issue complete` or `epic complete` line was printed, so no broadcast is due. The emdash-launch epic still contains unfinished leaves. Final result: merged, with self-update warning only.
