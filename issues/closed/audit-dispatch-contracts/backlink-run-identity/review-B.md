# Review B: backlink-run-identity

Date: 2026-10-12
Phase: check.review (initial, blind)
Base: 2e5b2aaf3a374db74f89e0a20e6792f50fbbf2b9
Reviewed head: fb3be0d356024498ff9d6bf4985e5cc4cd447111
Verdict: fix

## Fixes

### F1: Blueprint setup resume mints a new identity

Location: `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md:170`.

Real source: an operator explicitly resumes a backlink audit at setup. The blueprint instructs the orchestrator to run the new-audit resolver command before setup and merely add `resume` to the resulting handoff. SKILL.md Dispatch points at this blueprint section, so this is the live execution instruction.

Trace: with an existing run initialized from resolver output, follow that command again: `resolve-run-identity.ts --root ROOT --target-url https://example.com` returns a different run_id. Passing its identity to the documented init command with `--resume` exits 1, `HALT: IDENTITY_MISMATCH`. In the review probe the recorded ID was `2026-10-12T09-26-27Z-5f926ac6` and the resumed setup was given `2026-10-12T09-26-27Z-6ce1bdbb`. Calling `resolve-run-identity.ts --manifest EXISTING_MANIFEST` instead exits 0 and returns the original identity.

Consequence today: the documented explicit setup resume cannot continue the recorded run. It fails initialization even though the manifest is valid.

Contract: design 2a and done-criterion 5 require explicit resume to keep recorded identity. Correct the blueprint to distinguish new setup from resumed setup, using manifest mode for the latter, retaining setup's required target_url and passing resume=true. The existing CLI resume tests do not exercise this blueprint command sequence.

### F2: Bare domain with port is mistaken for a scheme

Location: `.claude/skills/test-audit-backlink-portfolio/scripts/resolve-run-identity.ts:82`.

Real source: the operator supplies a protocol-free website/domain target containing a port, through the blueprint's target URL argument. Setup accepts a website URL or domain, and plan D2 preserves no-protocol normalization while ignoring ports.

Trace: the scheme regex accepts `example.com:` as a protocol prefix. Consequently `example.com:443/path` never receives `https://`; URL parsing yields no hostname and the resolver rejects the target. CLI probe with a seeded `seo/example.com/target-vocabulary.yaml`:

- `--target-url example.com:443/path`: exit 1, `HALT: INVALID_TARGET_URL: example.com:443/path`.
- `--target-url https://example.com:443/path`: exit 0, site_slug `example.com`.
- `--target-url //example.com:443/path`: exit 0, site_slug `example.com`.

Consequence today: valid protocol-free targets with ports halt before setup instead of resolving the same site identity.

Contract: criterion 1's existing backlink normalization and plan D2 (bare host becomes HTTPS, port ignored). Distinguish an actual URL protocol from a host/port separator and add a CLI reproduction test. Existing tests cover only an explicitly schemed host with path/query.

## Verification

Read brief, design, plan including implementation notes, implementation report, skill ponytail guidance, reference index and affected Skills/Hooks entry points. Debate is disabled, so positions-B/rebuttal-B are absent as expected. No peer review was read. Reviewed all 31 changed files. No AREA.md file is changed. No lesson line is removed. Human behavior documentation changed in SKILL.md, URL normalization library, setup/target-resolution and blueprint Handoffs. F1 records the incorrect live instruction.

Current head verification:

- `bun test ./.claude/hooks/tests/backlink-run-identity.test.ts ./.claude/skills/test-audit-backlink-portfolio/scripts/test/`: 53 pass, 0 fail, including all 18 new cases.
- Configured `test` run-check (frozen setup, own-modules guard, hooks:parity + contracts:verify): exit 0. Log: `implementation/check-test-1791797188479-1243542.log`.
- Configured `test_changed` run-check (same setup/guard, required AKROGON_BASE, hooks:parity + contracts:verify): exit 0. Log: `implementation/check-test_changed-1791797188470-1243541.log`.
- Configured `cheap` run-check (same setup/guard, framework:verify:cheap): exit 0, typechecks and checks green. Log: `implementation/check-cheap-1791797171772-1242226.log`.
- Existing report evidence on the reviewed head: parity 23 pass/0 fail, contracts `contracts: ok`, selftest 3688 pass/0 fail. Read selftest log terminal result. Logs: `implementation/check-parity-1791796941392-1176056.log`, `implementation/check-contracts-1791796940661-1176057.log`, `implementation/check-selftest-1791797027418-1176634.log`. No source or test changed after those runs.

The report runs the planned proof commands and records red-first tests at the test commit plus base admission parity refusal. No planned test was skipped or disabled. Admission/declaration and angle-placeholder scans pass. Preserved Python illustration paths are outside the declared-output criterion, as D10 states. Smoke-promotion uses concrete paths and requires no spelling update. No merge_checks command was run in review. No failed check needed comparison. Probe workspaces were created through the OS temp directory and removed on exit. Code worktree remains unchanged.

## Test-Change trailers

One trailer in base..HEAD, commit dc8b4cba1729769177cd8b6b70e33c89ec1363ac:

`Test-Change: .claude/hooks/tests/backlink-run-identity.test.ts real validator output — manifest_path inputs must be repo-relative strings`

Accepted: the correction passes the fixture's repository-relative path into handoff inputs while preserving its absolute CLI resolver path. `validate-handoff-schema.ts:858-859` calls `validatePathSecurity`; `path-security.ts:92` rejects absolute non-repository paths. The old fixture input contradicted the live boundary contract. No assertion or production behavior was weakened. The latest test correction precedes the reported and current passing runs.

## Nits and operator actions

None.


## check.repair — 2026-10-12

Prior reviewed head: fb3be0d356024498ff9d6bf4985e5cc4cd447111
Repaired head: b7bf200b8e793e4ce2d62597c8d919250d341990

Read both reviews. A has no Fixes. Repaired both B Fixes with separate commits. No plan/design change, test expectation correction, required live dependency run or operator action is needed. No item is handed to A. No reusable Nit is held by B.

### F1 repaired

Commit: `caf52f0bc`.

Before: blueprint said, “Before the setup dispatch it runs `--root <workspace root> --target-url <url>`,” adding resume only afterward. The review probe showed this minted a new ID and init --resume exited 1 with IDENTITY_MISMATCH.

After: blueprint now distinguishes new setup from explicit setup resume. Resume runs `--manifest <manifest_path>` against the existing run, carries the returned identity, retains required target_url and sets resume=true.

Verification: executed the corrected CLI sequence in an OS-temp workspace: create initial identity and manifest, resolve that manifest, invoke init with the recorded identity and --resume. Resolver returned the exact original identity, init exited 0, manifest stayed byte-identical. Temporary workspace removed on exit. This is a command/documentation correction, so no prose-wording test was added.

### F2 repaired

Reproduction test commit: `00ba917d6`, with Test-Change trailer citing review-B F2 and the operator's domain-with-port input.
Fix commit: `b7bf200b8`.

Before fix, `bun test ./.claude/skills/test-audit-backlink-portfolio/scripts/test/run-identity.test.ts` exited 1: 6 pass, 1 fail. New case “new audit normalizes a bare domain with a port” expected exit 0 but received exit 1, `HALT: INVALID_TARGET_URL: example.com:443/path`.

After fix, the exact command exited 0: 7 pass, 0 fail. Scheme detection requires ://, so a bare host's port separator no longer prevents HTTPS normalization. No existing expectation was changed. Manual CLI checks also returned site_slug=example.com, exit 0 for bare domain with port, explicit HTTPS with port, protocol-relative with port, www host with port, and bare credentials/host/port.

### Done-criteria verification on repaired head

`bun test ./.claude/hooks/tests/backlink-run-identity.test.ts ./.claude/skills/test-audit-backlink-portfolio/scripts/test/`: exit 0, 54 pass, 0 fail, 198 assertions. Covers criteria 1–8 through the real resolver, manifest-init and handoff-validation boundaries, plus the new F2 reproduction. F1's corrected command sequence separately proves setup resume retains identity without rewriting its manifest. Contracts acceptance was also rerun through the configured contracts check. The existing recorded base refusal remains the red side of criterion 2.

All six configured checks ran with frozen setup under the install lock, followed by `akrogon guard own-modules`, and exited 0. The wrapper was `akrogon run-check --name NAME -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c <quoted proof>'`. Each proof and log:

- parity: `bun run hooks:parity`; `implementation/check-parity-1791797500495-1250558.log`.
- contracts: `bun run contracts:verify`; `implementation/check-contracts-1791797500880-1251060.log`.
- test: `bun run hooks:parity && bun run contracts:verify`; `implementation/check-test-1791797502225-1251198.log`.
- test_changed: `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`; `implementation/check-test_changed-1791797503566-1251702.log`.
- selftest: `bun run hooks:selftest`; 3688 pass, 0 fail, `implementation/check-selftest-1791797585706-1252275.log`.
- cheap: `bun run framework:verify:cheap`; `implementation/check-cheap-1791797593067-1316491.log`.

No red configured check required comparison. No merge_checks command was run. `git diff --check` passed and the code worktree is clean. Repair diff contains only the blueprint correction, one reproduction test and the resolver scheme detection fix.

Disposition: all Fixes repaired; move to merge.

## Merge verification — 2026-10-12

Attempt: cda6067e-7b0a-4549-94ef-66559d8011e2
Tested base / batch built_on: 2e5b2aaf3a374db74f89e0a20e6792f50fbbf2b9
Tested top: b7bf200b8e793e4ce2d62597c8d919250d341990
Holder saved/restored head: b7bf200b8e793e4ce2d62597c8d919250d341990
Carried members: none.

Exact rejected command:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Terminal result: exit 1. Fast stage exited 0, including the full hooks suite. Core stage exited 1 because two backlink checks failed. Full log: `implementation/check-verify-1791797990990-1320743.log`. Other printed FAIL labels in variant/offer fixtures are intentional negative scenarios in passing commands, not extra failing checks. No merged --check or push ran. No comparison/retry is appropriate because both failures trace directly to this leaf's changed declarations/prose. Code was not edited or committed in merge. Removed verification-created scripts/__pycache__; worktree is clean.

### F3: Canonical-pull verifier still requires the old competitor placeholder spelling

Real source: configured framework:verify runs framework:verify:rest-b, which runs test:backlink-canonical-pull-fixture. The verifier's assert_endpoint_default_context_docs compares endpoint docs to `data/ahrefs-anchors-pull@competitor:<slug>` (and sibling endpoint spellings), but leaf commit 6fe2049d7 changed those same declarations/prose to `[slug]`.

Direct diagnostic command: `bun run test:backlink-canonical-pull-fixture`, exit 1:

`endpoint competitor-context contract missing data/ahrefs-anchors-pull@competitor:<slug> in ahrefs-anchors-pull.md`

Consequence: configured merge verification cannot pass on the intended new path/placeholder contract. Gap: unchanged verifier expectations contradict the shipped respelling in plan D4 and implementation U3. Route to A because B does not correct test expectations at merge. Review the verifier's remaining literal-placeholder expectations as part of the same correction, without changing actual endpoint behavior.

### F4: Toxicity verifier still requires the old output path declarations

Real source: the same configured merge command runs test:backlink-toxicity-spam-kits. `scripts/verify-toxicity-and-spam-signals-kits.py:212-213` (skill-relative) compares the actual toxicity-tiering outputs_written against angle-spelled paths. Commit 6fe2049d7 changed those outputs to `seo/[site_slug]/backlink-pulls/[run_id]/raw/...`.

Direct diagnostic command: `bun run test:backlink-toxicity-spam-kits`, exit 1:

`toxicity subroutine missing output path: seo/<site-slug>/backlink-pulls/<timestamp>/raw/toxic-links-summary.json`

Consequence: required merge check rejects the leaf's declared outputs. Criterion 3 requires removing angle placeholders in outputs_written, so the old expectation contradicts that result. Plan D10 called these paths illustrative, but assert_subroutine_contract actively enforces them against the live declaration. This is a missing plan step and a test expectation correction, both assigned to A. Correct the verifier while retaining its actual output contract checks.

Disposition: `akrogon phase backlink-run-identity check.fix --slot B --attempt cda6067e-7b0a-4549-94ef-66559d8011e2 --culprit backlink-run-identity` printed `ejected backlink-run-identity` and `moved check.fix`. A must repair F3/F4 and replay the exact rejected command with base/head evidence in implementation/report.md. No completion owner was closed and no broadcast was sent.

## Re-check after check.fix — 2026-10-12

Prior reviewed base: 2e5b2aaf3a374db74f89e0a20e6792f50fbbf2b9
Prior reviewed head: b7bf200b8e793e4ce2d62597c8d919250d341990
Repaired head: 83c5b7060cbe187bbc2afb6e2c734ad0474e0ea3
Verdict: fix

Reviewed only b7bf200b8..83c5b7060: one commit changes three literal expectations in two Python verifiers. No branch refresh is reported and no range-diff is required. Worktree is clean; git diff --check passes.

F3 and F4 are repaired. The verifier expectations now match the declarations that caused the prior merge failures. All comparisons and failure paths remain intact. The commit cites review-B F3/F4 as the source of the old expectations' contradiction. Neither script matches src/test-files.ts, so no Test-Change trailer is required for this repair. F1/F2 remain unchanged from B's proven repairs.

Replay evidence: implementation/report.md records the exact rejected verify wrapper and arguments, rejected head b7bf200b8, repaired head 83c5b7060, and exit 0. Its unchanged base is 2e5b2aaf3a374db74f89e0a20e6792f50fbbf2b9. Read implementation/check-verify-83c5b7060-fixed.log: canonical pull verification passes, toxicity/spam verification passes, framework:verify:fast exit 0 at 89.4s, framework:verify:core exit 0 at 231.2s. The recorded run follows the final verifier edits. No rerun is needed for these unchanged comparisons.

### F5: Repaired cheap verifiers remain reachable only through merge checks

Real source: the configured review checks run parity, contracts, selftest and framework:verify:cheap. The repair now edits verify-canonical-pull-fixture.py and verify-toxicity-and-spam-signals-kits.py, which only framework:verify:rest-b invokes through test:backlink-canonical-pull-fixture and test:backlink-toxicity-spam-kits. No configured review check invokes either verifier.

Trace: package.json:164 lists framework:verify:cheap without either check; package.json:167 invokes both in framework:verify:rest-b, reached by the configured merge verify command. The successful full replay records these checks taking roughly 47ms and 25ms. The earlier merge failure proves that the review check set can be green while these live declaration contracts are broken.

Consequence today: edits to the two newly changed verifier scripts are not verified by the configured pre-merge checks, preserving the same late failure route exposed by F3/F4. This repair introduces script changes covered by the check-issue requirement that cheap checks of a changed merge-run script be reachable through an existing checks command.

Required correction: route the existing test:backlink-canonical-pull-fixture and test:backlink-toxicity-spam-kits commands through framework:verify:cheap in package.json. This is a repository script edit that an existing configured checks command already runs, so no operator config action is required. Preserve the checks' behavior. The existing passing replay proves F3/F4, but does not fix the missing wiring.

No other new defect found. No reusable Nit or operator action is held. Requested disposition: check.repair for F5.

## check.repair — F5 — 2026-10-12

Prior reviewed head: 83c5b7060cbe187bbc2afb6e2c734ad0474e0ea3
Repair head: 964cd5926d7e8e104cf65cc1d7fbb5eac6f96775

F5 repaired in commit `964cd5926`: append the existing test:backlink-canonical-pull-fixture and test:backlink-toxicity-spam-kits commands to framework:verify:cheap. No verifier behavior, existing expectation or other script changed. This command wiring correction adds no reproduction test.

Before: package.json:164 ended the cheap list at test:sb-offer-forms. After: it includes both backlink verifier commands. Configured cheap check exit 0 now prints `test:backlink-canonical-pull-fixture | canonical pull fixture verification passed` and `test:backlink-toxicity-spam-kits | toxicity and spam-signal kits verified`.

Done-criteria proof: `bun test ./.claude/hooks/tests/backlink-run-identity.test.ts ./.claude/skills/test-audit-backlink-portfolio/scripts/test/`, exit 0, 54 pass, 0 fail. Log: implementation/f5-direct-proof.log. Contracts acceptance also passed.

Configured checks used the existing frozen-install/own-modules wrapper and these exact proof commands:

- parity: `bun run hooks:parity`, exit 0; implementation/check-parity-1791799003576-2299437.log.
- contracts: `bun run contracts:verify`, exit 0; implementation/check-contracts-1791799003965-2299893.log.
- test: `bun run hooks:parity && bun run contracts:verify`, exit 0; implementation/check-test-1791799005307-2299987.log.
- test_changed: `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`, exit 0; implementation/check-test_changed-1791799006643-2300461.log.
- cheap: `bun run framework:verify:cheap`, exit 0; implementation/check-cheap-1791799013988-2300961.log.
- selftest: `bun run hooks:selftest`, exit 1, 3687 pass / 1 fail; implementation/check-selftest-1791799096757-2302021.log.

The selftest run was `akrogon run-check --name selftest -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run hooks:selftest'\'''`.

### F6: Verification alias expectation requires the previous cheap command list

Real source: configured selftest runs .claude/hooks/tests/verify-aliases.test.ts. The test at lines 252–260 requires framework:verify:cheap to equal fastBaseline exactly. The F5 command wiring repair adds the two required verifier commands, which are absent from that expected baseline.

Failure: `verify-aliases > framework:verify:fast is cheap plus hooks:selftest, and cheap is exactly the baseline`. Expected string ends at test:sb-offer-forms; received string also has test:backlink-canonical-pull-fixture and test:backlink-toxicity-spam-kits. This is the sole failing unit. Cause is directly in commit 964cd5926, so no retry/base comparison is appropriate.

Consequence: selftest blocks completion of F5 until its alias expectation follows the required command list. Source for the old expectation's contradiction is F5's live configured-check wiring requirement. Keep the alias test's actual command validation and align its expected commands with that requirement.

## Handed to A

- F6: updating the existing verify-aliases.test.ts expectation belongs to A under check-issue's test expectation correction rule. F5's implementation is committed and its cheap run proves both verifiers execute. A must correct F6 and rerun the affected checks.

No merge_checks command ran. No reusable Nit or operator action is held. `git diff --check` passes and the worktree is clean. Disposition: check.fix for the remaining expectation correction.

## Re-check after F6 correction — 2026-10-12

Prior reviewed base: 2e5b2aaf3a374db74f89e0a20e6792f50fbbf2b9
Prior reviewed head: 964cd5926d7e8e104cf65cc1d7fbb5eac6f96775
Reviewed repair head: 1b8d3a4373f3a6b898d1634b330a83ac5465a056
Verdict: ready

Reviewed only 964cd5926..1b8d3a437: one commit adds the two F5-required command names to verify-aliases.test.ts's expected cheap baseline. Command validation logic and every assertion remain intact. The expectation now matches package.json's existing cheap script. F6 is repaired; F1–F5 remain resolved. No branch refresh is reported, so no range-diff is required. No documented behavior changes in this repair and no AREA.md changes.

Test-Change trailer in commit 1b8d3a437: `.claude/hooks/tests/verify-aliases.test.ts review-B F6 — the F5 wiring requires both backlink verifier commands inside framework:verify:cheap, so the fastBaseline expectation must name them; command validation logic unchanged`. Accepted: F6's real selftest failure showed that the old command list contradicted required F5 wiring. Exact command validation concerns executable text and is retained.

Read the current implementation report and post-edit logs. Direct verify-aliases proof reports 17 pass / 0 fail. implementation/check-selftest-f6-1b8d3a437.log ends with 3688 pass / 0 fail across 253 files. implementation/check-cheap-f6-1b8d3a437.log confirms both backlink verifiers execute and pass. These runs follow the final expectation correction on the recorded repair head. The prior merge replay evidence for F3/F4 remains present; this pass came from F6's selftest repair, not a new rejected merge. No check rerun is needed because current evidence covers the sole changed test and its command wiring.

No new defect, Nit, operator action or unfinished Fix. Worktree is clean and git diff --check passes. Disposition: merge.


## Merge attempt 573575ab-c117-478d-8ea5-dc3e90ee18b6 — 2026-10-12

Batch base: 2e5b2aaf3a374db74f89e0a20e6792f50fbbf2b9
Tested top: 1b8d3a4373f3a6b898d1634b330a83ac5465a056
Members: none. Worktree matches recorded top. No fetch, rebase or commit performed.

Ran configured merge verify with frozen install under the install lock and own-modules guard:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Exit 0. Full evidence: implementation/check-verify-1791799672756-2445843.log. Both fast and core stages exited 0. All configured checks are covered by this merge command. No advisory or comparison records required. Removed verification-generated Python cache; no tracked code changed.

Completion owner context gathered: audit-dispatch-contracts/ISSUE.md and both audit-phase-inputs/brief.md and backlink-run-identity/brief.md. Prior sibling is merged. This leaf completes the standalone issue when pushed.
