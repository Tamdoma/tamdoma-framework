# Check review B

- Date: 2026-11-22
- Base: `2b53b7fb3c8c9162cf44c2b0ccaf176962d2db42`
- Reviewed head: `2eb7433c5c0e07dafc812a2245b0af5a6533c76d`
- Verdict: **fix**

## Fixes

**F1. The approval transaction can act on a gate other than the stamped gate the script read.** The main orchestrator's approve command checks the stamp and `awaiting_user` before calling the resolver. A concurrent SKIP, checkpoint rearm, or satellite stop can change the gate before `withProgression` reads it. If the gate vanished, the resolver returns `resolved` with no advancement or receipt and the script prints approval. If the same phase was rearmed, the resolver has no phase-entry, status, or stamp check for approval. The stamp hook has the corresponding window: it rechecks status while locked, but writes onto any awaiting gate it finds, including the next gate armed by the previous transition. A prompt captured for the old gate can satisfy the new gate's stamp prerequisite. The shared progression path explicitly arms the next manual gate, and the lease replay drives approval and competing progression in parallel. Validate the same gate entry and its required stamp at the point of resolution, and bind the stamp write to the gate observed by the hook. This hits C2, C3 and the design's single-use condition. See `.claude/workflow/scripts/approve-checkpoint.ts:35–69`, `.claude/hooks/userprompt/userprompt-controls.ts:269–288`, and `.claude/hooks/infrastructure/hook-state-checkpoint.ts:402–484,574–599`.

**F2. Satellite partial reject cannot advance a normally armed human gate on the legacy branch.** A satellite operator naming rejected sites on a 0.3.0 ledger, or on a 0.4.0 ledger without an update cycle, enters the approve branch documented in `.claude/skills/admin-satellite-reject/SKILL.md:37–40`. The shipped blueprint declares `approval_skill: admin-satellite-approve` at `.claude/workspaces/seo/blueprints/satellite-network-v2.md:76–80`; the arming path copies this onto the gate, as `checkpoint-approval-skill.test.ts:198–206` verifies. Reject passes `admin-satellite-reject`, so the resolver returns `invalid-gate`; no site is halted and the remaining sites cannot advance. The real reject CLI on the temporary satellite fixture with the live owner and phase tuple reproduced both refusals. The existing reject tests pass with a gate missing the owner and without entering blueprint mode. C5 and D9 require this legacy behavior; the correction must also preserve the skill-ownership guard for generic approval. See `.claude/skills/admin-satellite-reject/scripts/resolve-gate.ts:33–44` and `.claude/hooks/infrastructure/hook-state-checkpoint.ts:477–484`.

**F3. The legacy reject branch can advance before a site rejection succeeds.** The gate type explicitly supports persisted gates armed before the owner field existed (`.claude/hooks/infrastructure/hook-state-core.ts:62`). For a no-cycle ledger using that persisted gate, a mistyped site ID reaches the real reject CLI. It advances to `per-site-domain-purchase` and deletes the gate before `writeHaltReasons` checks the ID and throws `SATELLITE_SITE_NOT_FOUND`. The site stays live. Main validates and writes the halt before releasing the gate. The armed fixture probe reproduced the nonzero exit with the phase advanced and the site unchanged. Preserve C5's site-level rejection when a downstream ledger write fails, while keeping a refused gate resolution free of network writes. See `.claude/skills/admin-satellite-reject/scripts/resolve-gate.ts:33–44` and `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts:462–475`.

**F4. The framework still directs the orchestrator to the removed word match.** The live invocation guide, linked from `.claude/workflow/orchestrator.md:9`, still says checkpoint approval is `A`/`Approve` at `.claude/workflow/orchestrator/invoke-contract.md:77`. Those prompts now leave the gate open. Also, a later-slot Skill call on the real satellite human gate receives a block message that directs the orchestrator to a generic script that always refuses that gate. Give the phase-specific script command for generic gates and name the owning skill for skill-owned gates. Retire the adjacent comment attributing stopped gates to `D) Stop` at `.claude/hooks/infrastructure/enforcement/rules/checkpoint-gate.ts:76`; the changed message is at line 176. This hits C7 and the C3 owner contract.

**F5. The locked phase and owner guards are bypassed when the blueprint cannot be read.** A satellite reject call on a persisted gate can hit the existing `unavailable` branch when saved state is missing or the blueprint is unreadable (`.claude/hooks/infrastructure/phase-actor.ts:577–585`). Before checking the caller's phase or owner, the resolver deletes the gate and returns `resolved` without advancing or recording an outcome (`.claude/hooks/infrastructure/hook-state-checkpoint.ts:415–442,468–484`). The satellite caller treats that result as success and writes ledger state; the generic script also reports successful approval if its earlier checks passed. The temporary satellite fixture probe without an effective blueprint showed a skill-owned gate disappear and a site write succeed under the reject owner; the same CLI and gate with the blueprint phase loaded refused the mismatched owner. This hits C2, C5 and D4. The locked checks must govern every resolution branch.

**F6. The criterion proofs miss named refusal, control and satellite outcomes.** C3’s wrong-phase test at `.claude/hooks/tests/checkpoint-approval-by-agent.test.ts:339–351` accepts any nonempty message, so it misses the reason and single-line output. C4's focused file at `.claude/hooks/tests/checkpoint-approval-by-agent.test.ts:410–452` exercises notifications, RESUME and SKIP. The parallel-override parser test at `.claude/hooks/tests/write-lane-reachability.test.ts:480–487` has no awaiting gate, and no hook test exercises compact handling with a gate awaiting. Keep the existing completion-notice coverage in `userprompt-deliverable-gate.test.ts:222` and add the missing C4 cases through the same hook harness. For C5, `resolve-gate.test.ts:575–595` checks that the owning skill advances and writes ledger state but never reads `checkpoint_outcomes`; the listed tests also do not drive a refused **resolution** through a satellite script and compare the ledger. The tests of early audit/caps/intent rejection return before the resolver. The reject-branch suite is outside the planned C5 command and its gate omits the fields that expose F2. Cover the owner in the outcome, the unchanged ledger on a resolver refusal, and real phase/owner data on the legacy approve path.

**F7. C5's proof-command correction is missing from the report.** The plan names one four-file command. It fails to load `intent-approve.test.ts` due to shared module state (`satellite-network-v2 has no phase network-human-gate`). The report records separate runs and a base observation, but omits the proof correction record and the equivalence check required by the plan-synthesis rule. The configured hook runner uses `--isolate` and running the same four files with that flag passed all 77 cases at the reviewed head. Have A record the old and corrected commands, the reason, the same-case evidence and the proof that still catches a break for the changed C5 behavior. No configured check failure remains.

## Verification

- Read the plan's main-red log, `implementation/check-checkpoint-approval-by-agent-red2-1795360373611-4114915.log` (1 pass, 16 fail), and the matching green focused contract log, `implementation/check-contract-final-1795362669489-1821852.log` (17 pass). C1's fixed-word cases are red first. The grouped held list is covered at the approval CLI by `checkpoint-skip.test.ts:800–835`.
- Read the configured `cheap` check log, `implementation/check-cheap-1795363799969-3206609.log`; the report and timing entry record green on the reviewed head. `git diff --check` passed. No test runner config or replay recording changed.
- The report's claimed lane replay rerun was red in `implementation/check-u4a-replays-1795363501851-2809490.log`. Ran the exact planned C6 command at the reviewed head through `akrogon run-check`. `check review-b-c6: 0 implementation/check-review-b-c6-1795363978624-3423091.log` (62 pass).
- Read `implementation/check-c5-retry-1795362733017-1886918.log` and the report's detached-base log `implementation/check-c5-base-direct.log`. Both show the same module-load error and 65 completed passes. The three-file run and the isolated intent run reached 65 and 12 passes respectively. Ran all four with per-file isolation. `check review-b-c5-isolate: 0 implementation/check-review-b-c5-isolate-1795364045648-3533085.log` (77 pass). The isolation run is evidence for F7, separate from the configured receipt.
- Ran the existing reject suite. `check review-b-satellite-reject: 0 implementation/check-review-b-satellite-reject-1795364007143-3487325.log` (14 pass). Used its temporary network fixture and subprocess CLI for the phase/owner and invalid-site scenarios. `check review-b-satellite-owner: 0 implementation/check-review-b-satellite-owner-1795364030765-3533082.log` (without effective phases, gate dropped and site halted). `check review-b-satellite-armed: 0 implementation/check-review-b-satellite-armed-1795364080137-3683822.log` (two owner refusals, plus a misspelled-site failure after the phase advanced on the legacy unowned gate). The probe's own exit reports completion; the child exits are in the log.
- C7 was read as prose against live call sites. Examined the changed checkpoint docs, template, schema, skill guidance and block message as well as the linked invocation and blueprint-call guides. The old command in the live guide and incorrect block direction are in F4. No changed `AREA.md` or index paths.
- No paid or live operations in the plan, report, kept proof logs or timing entries. Review checks used temporary local projects, cleaned by the harness. The implementation has a clearance record for the aborted local U4 run and no grant-owned external fixtures.
- Fixture provenance: the report disclosed transcript-derived payloads in place of a live stdin capture. The notification fixture drives the stamp preservation test; the operator-prompt fixture is present but the tests currently drive manually assembled input. The planned live capture remains unverified in this pass.

## Test-Change trailer audit

Each line is in `2b53b7fb3c..2eb7433c5`. The named paths match the installed `src/test-files.ts` rule. The cited source and judgment follow each group.

`512db85c1a` — C3 requires an open deliverable failure. The corrected handoff uses the existing deliverable-path contract so the verifier sees the missing output. Accepted.

```text
Test-Change: .claude/hooks/tests/checkpoint-approval-by-agent.test.ts seed handoff declares outputs.deliverable_path matching userprompt-deliverable-gate.test.ts seedFailure
```

`837314ddbc` — D3 changes the literal resolver call and D10 removes the review/changes actions. The existing callers keep their advancement, intake, progression and step-commit assertions. The sweep fixture now supplies a completed manual handoff and DONE log for the new deliverable recheck. Accepted.

```text
Test-Change: .claude/hooks/tests/hook-state.test.ts resolveCheckpointGate now takes phase/owner; deleted review/changes cases cite the fixed-word ceremony removal
Test-Change: .claude/hooks/tests/manual-gate-entry.test.ts resolveCheckpointGate now takes phase/owner
Test-Change: .claude/hooks/tests/manual-phase-close.test.ts resolveCheckpointGate now takes phase/owner
Test-Change: .claude/hooks/tests/phase-advance-decisions.test.ts resolveCheckpointGate now takes phase/owner; sweep seed claims the manual skill and writes its DONE log so the approve-path deliverable recheck sees a real completion
Test-Change: .claude/hooks/tests/progression-field-write.test.ts resolveCheckpointGate now takes phase/owner
Test-Change: .claude/hooks/tests/step-commit-baseline.test.ts resolveCheckpointGate now takes phase/owner
Test-Change: .claude/hooks/tests/step-commit-retry-ownership.test.ts resolveCheckpointGate now takes phase/owner
Test-Change: .claude/hooks/tests/validate-photo-intake.test.ts resolveCheckpointGate now takes phase/owner
Test-Change: .claude/hooks/tests/validate-video-intake.test.ts resolveCheckpointGate now takes phase/owner
```

`197817c75f` — C1–C2 and D3/D10 require the stamp→CLI driver, named phase and owner, and removal of the old reviewing state. Existing assertions carry forward. Remaining satellite gate coverage is in F6.

```text
Test-Change: .claude/skills/admin-satellite-discard/test/intent-approve.test.ts resolveCheckpointGate call contract gained phase/owner; reviewing seed removed with the deleted statuses
Test-Change: .claude/skills/test-audit-live-site/test/blueprint-checkpoint.test.ts resolveCheckpointGate call contract gained phase/owner; prompt now only stamps, approve-checkpoint.ts resolves
```

`bcec382225` — C6 and the promotion-recheck integration require replacing the old hook driver with the phase-named CLI. Phase/hold assertions remain; no recording change. Accepted.

```text
Test-Change: .claude/hooks/tests/phase-advance-replays.test.ts approval driver step now sends the prompt then runs approve-checkpoint.ts under checkpoint-approval-by-agent
Test-Change: .claude/hooks/tests/session-lease-replay.test.ts approval driver step now sends the prompt then races approve-checkpoint.ts under checkpoint-approval-by-agent
Test-Change: .claude/hooks/tests/promotion-recheck.test.ts checkpoint approval step now sends the prompt then runs approve-checkpoint.ts under checkpoint-approval-by-agent
```

`704217e090` — C1 and C3 move owner refusal from the prompt hook to the CLI. The owner, gate and no-outcome assertions are present in the script refusal test. Accepted.

```text
Test-Change: .claude/hooks/tests/checkpoint-approval-skill.test.ts generic approve prompts now only stamp the gate; the approval_skill refusal moves to approve-checkpoint.ts
```

`3c58ea01f7` — C2 and C5 change the approval invocation and stdout framing. The grouped held and SKIP assertions stay in place. Accepted.

```text
Test-Change: .claude/hooks/tests/checkpoint-skip.test.ts approve prompts now stamp then approve-checkpoint.ts runs under checkpoint-approval-by-agent
```

`c99620420b` — C3 and C4 move deliverable refusal to the script and leave notice delivery on the prompt. The failure cases and notice observation carry forward. Accepted.

```text
Test-Change: .claude/hooks/tests/userprompt-deliverable-gate.test.ts approve prompts stamp then approve-checkpoint.ts emits the deliverable-failure refusal; the notice drains on the stamping prompt
```

`26ef1fa132` — C1/C4 support the added distinction between operator prompts and notifications. Existing notification expectations remain. Accepted.

```text
Test-Change: .claude/hooks/tests/userprompt-controls.test.ts approve-shaped prompts return null from batchCompletionLine so the checkpoint stamping path sees them
```

`8c3826f3fc` — C3 and D8 add the forked Bash invocation and its main-session control. Existing lease assertions remain. Accepted.

```text
Test-Change: .claude/hooks/tests/pretool-bash-lease.test.ts forked approve-checkpoint.ts command refused naming the guard; same command without agent_id passes
```

`1f21d77346` — The installed hook TypeScript check requires handling the subprocess buffer/string output type. The conversion keeps the previous test conditions. Accepted.

```text
Test-Change: .claude/hooks/tests/pretool-bash-lease.test.ts buffer stdout/stderr wrapped for tsconfig.hooks strict typing
```

## 2026-11-22 check.repair B

Repaired head `289c4bd55`. No paid or live operations.

- F1 fixed in `317e0936a` after reproduction commit `3959409ec`. The hook compares the gate entry before writing a stamp. The CLI passes the gate and stamp it read, and the locked resolver refuses a replacement gate or stamp. `check repair-f1-red: 1 implementation/check-repair-f1-red-1795364479441-265805.log` showed approval incorrectly exit 0 after rearm. `check repair-f1-green: 0 implementation/check-repair-f1-green-1795364548137-344057.log` passed all 18 cases.
- F3 fixed in `289c4bd55` after reproduction commit `de16c4d00`. The legacy site reject stages a validated ledger under its lock and commits the staged file after gate validation and before advancement. A refused transition discards the staged file. `check repair-f3-repro-red: 1 implementation/check-repair-f3-repro-red-1795367657460-1795716.log` showed a mistyped site return an error after deleting the open gate.
- F4 fixed in `2fa991bfc`. The invocation guide previously named `A`/`Approve`, and the later-phase block directed every gate to the generic script. The guide and block now direct approval to the phase-named script or the gate's owning skill. Directly read both changed surfaces and confirmed removal of the stale stopped-gate comment.
- F5 fixed in `ec378bb90` after reproduction commit `df158895f`. The phase and owner checks precede the legacy clear. Stamped CLI approvals refuse unavailable phase context and preserve the gate. `check repair-f5-red: 1 implementation/check-repair-f5-red-1795364607686-426352.log` reproduced a wrong-phase approval resolving despite the armed guard. `check repair-f5-green: 0 implementation/check-repair-f5-green-1795367512955-1606485.log` passed all 33 cases, including the matching-phase legacy clear.

### Repaired-head verification

- `check repair-f3-repro-green: 0 implementation/check-repair-f3-repro-green-1795368821056-2150181.log`. The same invalid-site command now keeps the gate, phase, and ledger unchanged.
- `check repair-f3-armed: 0 implementation/check-repair-f3-armed-1795368821982-2348265.log`. The valid legacy gate advanced and recorded the selected halt. Resolver refusal of the skill-owned gate preserved the original ledger and gate. Both cases cleaned up the staged ledger file.
- `check repair-criterion-proofs: 0 implementation/check-repair-criterion-proofs-1795368930930-2329101.log`. Hook and skill type checks passed. The exact C1–C4 planned file passed 18 tests and the exact C6 two-file command passed 62. The four C5 files with `--isolate` passed 77 tests, and the existing reject suite plus the F3 reproduction passed 15. A owns the C5 proof-command correction record.
- `git diff --check` passed and the worktree is clean.

## Handed to A

- F2 — Locked authorization and provenance decision. C5 preserves legacy site-level reject advancement, while the live gate names `admin-satellite-approve` and the locked guard accepts its owner only. Settle the authorized legacy route and truthful `origin` before changing it. The owner refusal and the unowned valid path remain covered by the armed probe.
- F6 — Existing test expectations and missing cases. Keep the C3 wrong-phase refusal to its reason and one line, add compact and parallel override with an awaiting gate using the existing prompt-hook harness, and use the existing satellite CLI fixtures for C5 owner provenance, unchanged ledger on resolver refusal, and a normally armed legacy reject.
- F7 — Proof-command correction. Record the original C5 command, isolation correction, equivalence evidence, and fail-before/pass-after evidence for the C5 behavior. The isolated run in this pass exercises the same four planned test files.

## 2026-11-22 check.review B, round 1

- Base: `a17c7e8269094bc4eb5b4bc65db38e470828f4ef`
- Reviewed head: `a083544321e8045dcf0efe7d4f65334d457d9377`
- Verdict: **fix**

Computed the range-diff from the report's prior base and reviewed head to the refreshed base and current head. All 13 original commits matched, and a second range-diff matched all seven of B's repair commits without changes. The two A commits reviewed were `a8e3b5ec59` and `a083544321` after the rebased handoff `e55daf444c`.

### Findings

**F8. Legacy partial reject clears a stopped, skill-owned checkpoint without RESUME.** The documented whole-network reject command first sets the gate to `stopped`. Its documented named-site form then reaches the repaired legacy approve branch, which passes the owning skill's name. The locked resolver enforces `awaiting_user` only for stamped CLI calls and refuses stopped state only for SKIP. The previous reject caller failed the owner check on this normally armed gate. On the repaired head, the real CLI on a temporary 0.3.0 network returned success for both calls, removed the stopped gate, halted the selected site and advanced to `per-site-domain-purchase`. A stopped gate must stay stopped until RESUME, as required by C5 and `.claude/skills/admin-satellite-reject/SKILL.md:44–49`. Refuse before the staged ledger is committed. Trace: `.claude/skills/admin-satellite-reject/scripts/resolve-gate.ts:37–52`, `.claude/hooks/infrastructure/hook-state-checkpoint.ts:432–437,481–488,532–540,602–609`. Evidence: `check rereview-b-stopped-and-replays: 0 implementation/check-rereview-b-stopped-and-replays-1795376908182-1078375.log` reports both child exits and the changed state.

**F9. Legacy partial reject can advance the checkpoint of a different network.** The satellite blueprint binds a network in `blueprint_bindings.network_id` (`.claude/workspaces/seo/blueprints/satellite-network-v2.md:97–101`), but the reject skill accepts a positional network ID (`.claude/skills/admin-satellite-reject/SKILL.md:27–38`). The CLI stages the ledger selected by that argument and authorizes the active gate by phase and owner alone. For two existing networks, a valid site rejection for the other network therefore halts that site's row and advances the currently bound network. The former owner mismatch blocked this route on the skill-owned gate. In the temporary two-network probe, the CLI returned 0 and removed the gate for `discard-fixture-2026-q4`, moving that network to `per-site-domain-purchase`, while the named site on `discard-other-2026-q4` was halted. C5 expects the satellite script to resolve the gate for its network; the repair must verify the binding before both writes. Trace: `.claude/skills/admin-satellite-reject/scripts/resolve-gate.ts:27–52,146–150`, `.claude/hooks/infrastructure/hook-state-checkpoint.ts:518–529,602–609`. Evidence: `check rereview-b-network-binding: 0 implementation/check-rereview-b-network-binding-1795376876330-1171355.log`.

### Prior findings and proof

- F1, F3, F4 and F5 carried forward unchanged in the rebase. The current C5 run passed the updated invalid-site case, and the exact C6 replay command passed 62 tests on the reviewed head in `check rereview-b-stopped-and-replays`.
- F2 demonstrates the intended success on an awaiting owner gate, with a truthful reject origin. The baseline negative and the worker's 16 passing reject tests are in `implementation/check-fix-f6-reject-branch-1795369719288-2541661.log` and `implementation/check-uf2-reject-1795371742174-3905541.log`. The baseline actually reports `SATELLITE_RESOLVE_REFUSED` naming the owning skill; the report's `CHECKPOINT_APPROVAL_UNAUTHENTICATED` label is inaccurate. F8 and F9 cover the cases introduced by the new permission.
- F6 covers the required single-line wrong-phase refusal, the two awaiting-gate controls, owner/reject origins, and a refused resolution leaving the ledger unchanged. The post-fix contract run passed 20 in `implementation/check-uf2-contract-1795372582340-3118457.log`; the corrected C5 run below includes the final satellite cases.
- F7's corrected command retains the four planned files and uses configured per-file isolation. The base log shows the old module-load failure, and the isolated origin mutation fails the two provenance assertions (`implementation/check-c5-isolate-break-1795370329877-2972344.log`). The corrected four-file command passed 79 on the reviewed head (`implementation/check-fix2-c5-isolate2-1795375614926-2781809.log`). Read the clearance record for the interrupted local run.
- The current-head configured check receipt `3176290c-bf83-4c80-83b6-9d51600bdda7` records `cheap` green, with `implementation/check-cheap-1795376292775-4191537.log`. The worktree is clean, and `git diff --check` passed. No repair `AREA.md` or index changes. Reviewed the current satellite skill and blueprint docs for F8 and F9. No paid or live review runs, and no product proof reservation found for this leaf.

### Test-Change audit

All four paths in `a8e3b5ec59` are under the installed test-file rule. The first trailer cites F6's C3/C4 coverage, and the remaining three cite F6's C5 gate provenance and refusal cases. The fixture's owner option is additive; its use in the invalid-site test keeps the original no-write and no-advance expectations while using the live gate owner.

```text
Test-Change: .claude/hooks/tests/checkpoint-approval-by-agent.test.ts new C4 compact/parallel cases plus the C3 wrong-phase refusal tightened to its reason and one line, under check.fix F6
Test-Change: .claude/hooks/tests/resolve-gate.test.ts armed approve asserts outcome origin, added refused-resolution ledger-unchanged and legacy-reject origin cases, under check.fix F6
Test-Change: .claude/skills/admin-satellite-discard/test/reject-branch.test.ts armed legacy gates with approval_skill, added refused-resolution unchanged-ledger case, under check.fix F6
Test-Change: .claude/skills/admin-satellite-discard/test/fixture.ts writeGate gains an approvalSkill option so armed gates carry real owner data, under check.fix F6
```

## 2026-11-22 check.repair B, round 2

- Reviewed head: `a083544321e8045dcf0efe7d4f65334d457d9377`
- Repaired head: `7ca4fd82f87351c060b71b7b85d4f84b36982dd3`

**F8.** Reproduction `d8ea9ba38`, fix `acfd15837`. The earlier approval race fix checked stopped status on stamped CLI approvals, and the existing stopped guard lived only on SKIP. The separate skill-owner route exposed that gap. Checked all three production approve callers and SKIP. The shared locked transition now refuses a stopped gate before advancement or a prepared ledger write. The regression runs whole-network reject followed by partial reject and checks that the gate, phase and ledger bytes remain unchanged.

**F9.** Reproduction `836c490b1`, fix `ddc3f8427`. The earlier owner/provenance repair authorized a phase and owning skill without comparing the target ledger to the network binding in the saved walk. Found the same mismatch risk on ordinary satellite approval, which also serves intent approval. Both satellite approval callers now pass the requested network to the locked resolution, which rejects a mismatch before executing the staged write or advancing. The binding check applies when the saved state declares that binding. The regression exercises two valid network IDs in one workspace and checks that both ledgers, the gate and the phase remain unchanged. Test follow-up `7ca4fd82f` compares the persisted gate fields because the existing state writer strips a trailing newline from the fixture on refusal. The before-fix CLI still fails the same first assertion, since it exits 0.

The pre-fix `bun test ./.claude/skills/admin-satellite-discard/test/reject-branch.test.ts` run reproduced F8 and F9 because both child CLIs erroneously returned 0. Recorded as `check repair-round2-red: 1 implementation/check-repair-round2-red-1795377636642-2264459.log`. Two existing renderer tests also hit Bun's 5-second test timeout on this run.

### Repaired-head verification

- `check repair-round2-reject-retry: 0 implementation/check-repair-round2-reject-retry-1795379080676-820876.log`. Same 18-case command and both regressions passed. The existing renderer cases that timed out earlier passed on this retry. The intermediate run (`implementation/check-repair-round2-proofs-1795378310820-3772477.log`) showed F8 green, the F9 refusal firing, and the fixture formatting mismatch. This renderer timeout was on a different test and did not recur.
- `check repair-round2-criteria: 0 implementation/check-repair-round2-criteria-1795379111033-823283.log`. Planned C1–C4 contract passed 20, planned C6 replays passed 62, and the recorded isolated C5 command passed 79. No replay recordings changed.
- `akrogon verify` returned green on `7ca4fd82f87351c060b71b7b85d4f84b36982dd3`. Leaf receipt `5b0773c4-dcf3-479e-aa49-c1495294b883`, configured log `implementation/check-cheap-1795379107538-843284.log`. `git diff --check` passed and the worktree was clean.
- No paid or live operations. The satellite tests used temporary local projects.

## 2026-11-22 check.repair B, red merge exit

- Rejected run: `3415d3ea-1861-48d4-a44f-c897d567a712`
- Rejected top and worktree head: `72a6ae976fa50c60b0ffacf66b8416658a5bd702`
- Merge receipt patch base: `bbc90fb60ac1fb422974f52a3daa6c6c33ea3875`. The exit recorded no separate base verdict or gate refusal.
- Rejected command: `bun run framework:verify`, exit 1, `implementation/check-verify-1795383423193-329664.log`.

**F13. Main's recorded-pass chain timeout probe uses the old deadline.** Main commit `793f363567`, already in `bbc90fb60`, changed `chain-evidence-replay.test.ts`'s worker watchdog from 15 s to 34 s. `chain-timeout.test.ts:15–17,46–48` still sets 15 s and only delays the checker 17 s, so the injected delay no longer forces a timeout. The land log shows the child replay exiting 0 in roughly 23 s and the outer assertion failing. The two tests, watchdog helper, and fixture runner have no diff from the recorded base. The same named test also failed in a standalone check on a different leaf at the same merge base (`effort-from-transcript/implementation/check-merge-red-chain-deadline-1795383462744-403736.log`, exit 1, run `ed449d84-ae35-4203-8026-22d688fa7e55`). The run recorded no main-red cover. Tracked `origin/main` advanced during triage to `f0c8cf52def548f077d07e3b7b742e551b37d362`, which shares `RECORDED_REPLAY_LIMIT_MS` between probe and worker and derives the outer test bound. Its commit records both watchdog tests and the satellite-network alias green (209 passed). Slot A's required refresh brings in the fix.

### Narrow checks on the rejected head

- `bun test --timeout=30000 --isolate ./.claude/hooks/tests/userprompt-deliverable-gate.test.ts ./.claude/hooks/tests/phase-decomposition-rules.test.ts ./.claude/hooks/tests/validate-yaml-frontmatter.test.ts` reproduced all 15 F10–F11 failures (30 passed). `check merge-red-checkpoint-hooks: 1 implementation/check-merge-red-checkpoint-hooks-1795384185846-1478616.log`.
- `bun run test:satellite-network-blueprint` reproduced F12. `check merge-red-satellite-blueprint: 1 implementation/check-merge-red-satellite-blueprint-1795384185648-1478614.log`.
- `bun test --isolate ./.claude/workspaces/seo/satellite-network/test/chain-timeout.test.ts -t 'the recorded-pass chain test enforces its measured deadline'` reproduced F13 on the old base. The child passed in 21.38 s. `check merge-red-chain-deadline: 1 implementation/check-merge-red-chain-deadline-1795384206135-1478615.log`.

## Handed to A

- **F10. Approval test project lacks its blueprint.** Six successful branches in `.claude/hooks/tests/userprompt-deliverable-gate.test.ts` now use the stamped script, which correctly requires a computable transition. The fixture creates `u3-bp` state and a pending gate but copies schemas and skill metadata without providing the blueprint. Supply a resolvable temporary blueprint and phase tuple, then exercise the existing deliverable recheck, acceptance, and drain outcomes. This is a fixture correction for C2–C4.
- **F11. Strict blueprint validator fixtures use a legacy pin.** The leaf bumped the schema from 1.0.4 to 1.0.5. The nine red assertions in `phase-decomposition-rules.test.ts` and `validate-yaml-frontmatter.test.ts` still pin 1.0.4. The existing validator returns early in compatibility mode, so the strict negative fixtures now report allowed. Exercise strict validation on the current version and preserve fixtures that explicitly exercise legacy handling.
- **F12. Satellite blueprint verifier uses a gate bound to the entry probe's network.** `validateEntryPhases` leaves `fixture-entry-net` in saved state, then `validateCheckpointBehavior` arms a gate and calls reject for `coordination-registry-2026-q2`. F9 correctly refuses. The same child command fails the scratch-writer test. Seed the actual effective blueprint, phase index and network for the coordination and fixture positive rejection probes, and keep F9's mismatch refusal. This is a C5 fixture correction.

No production or test changes on this branch in this pass. F10–F12 require existing fixture corrections. F13 was fixed on main independently. Refresh to current main before repairing F10–F12 and rerun the narrow proofs on the repaired head.

## 2026-11-22 check.review B, round 2

- Rejected merge run `3415d3ea-1861-48d4-a44f-c897d567a712`, base `bbc90fb60ac1fb422974f52a3daa6c6c33ea3875`, head `72a6ae976fa50c60b0ffacf66b8416658a5bd702`. The receipt and `implementation/check-verify-1795383423193-329664.log` confirm `bun run framework:verify` exited 1 with the six deliverable approval failures, nine strict validation failures, satellite blueprint and scratch probe failures, and watchdog failure.
- Reviewed base `f0c8cf52def548f077d07e3b7b742e551b37d362`, head `573726be5f91f9b96eaac4051c066902fe0b9031`. Range-diff shows all 27 rejected-head patches replayed unchanged and three fixture commits added: `16d5ac557b`, `670a69f9bb`, `573726be5f`. The repair leaves the earlier authorization, STOP and network binding fixes intact. Repair diff whitespace check passed.

### Findings and verification

- **F10 resolved.** The temporary `u3-bp` manifest and single-phase blueprint make the armed phase resolvable and keep the residue assertions meaningful. Existing acceptance, deliverable recheck and notice drain assertions are intact.
- **F11 resolved.** The strict fixtures now exercise schema 1.0.5. Intentional legacy and unpinned cases remain covered.
- **F12 resolved.** The checkpoint and both rejection probes now seed workspace and gate state for the same network and the effective `network-human-gate` phase. The positive rejects still assert each intended ledger change. The worker's reject-branch suite passed all 18 cases, including F9's wrong-network refusal, and the scratch writer suite passed all 8 (`implementation/check-u12-scratch-1795386227520-3377848.log`).
- **F13 cleared by refresh.** The reviewed base carries main's shared watchdog deadline commit. The named watchdog test passed on the reviewed head.

| Reproducing command | Rejected run or base | Reviewed head |
| --- | --- | --- |
| `bun test --timeout=30000 --isolate ./.claude/hooks/tests/userprompt-deliverable-gate.test.ts ./.claude/hooks/tests/phase-decomposition-rules.test.ts ./.claude/hooks/tests/validate-yaml-frontmatter.test.ts` | Exit 1, 15 failed, `implementation/check-merge-red-checkpoint-hooks-1795384185846-1478616.log` | Exit 0, 45 passed, `implementation/check-fix3-hooks-1795387277900-3658919.log` |
| `bun run test:satellite-network-blueprint` | Exit 1, the gate was bound to `fixture-entry-net` while the probe requested `coordination-registry-2026-q2`, `implementation/check-merge-red-satellite-blueprint-1795384185648-1478614.log` | Exit 0, all 17 probe rows passed, `implementation/check-fix3-blueprint-1795387280414-2024022.log` |
| `bun test --isolate ./.claude/workspaces/seo/satellite-network/test/chain-timeout.test.ts -t 'the recorded-pass chain test enforces its measured deadline'` | Exit 1 on the rejected base, `implementation/check-merge-red-chain-deadline-1795384206135-1478615.log` | Exit 0, one passed, `implementation/check-fix3-chain-deadline-1795387317363-3658918.log` |

Configured `cheap` passed on the reviewed head and tree. Leaf receipt `3b95773a-8aa5-4db0-bbfb-61375b51bef5`, `implementation/check-cheap-1795388102649-2212198.log`.

### Test-Change audit

Earlier trailers replayed unchanged. The three new trailers match the observed merge failures and preserve the existing assertions.

```text
Test-Change: .claude/hooks/tests/userprompt-deliverable-gate.test.ts fixture gains a resolvable u3-bp blueprint plus the global package manifest the resolver needs; no existing expectation changed
Test-Change: .claude/hooks/tests/phase-decomposition-rules.test.ts strict fixtures re-pinned to schema 1.0.5 so the strict validator runs, under merge-round F11 repair; legacy probes unchanged
Test-Change: .claude/hooks/tests/validate-yaml-frontmatter.test.ts strict fixtures re-pinned to schema 1.0.5 so the strict validator runs, under merge-round F11 repair; legacy probes unchanged
```

The satellite blueprint probe path falls outside the installed test-file matcher. Its F12 fixture change is supported by the red and green probe logs above.

Verdict: `ready`.

## 2026-11-23 check.repair B, second red merge exit

- Rejected run `b4823b1c-48f8-4334-a161-0b19ee73ef32`, head `9781794079fa48efad9135b90f65c927595e4cb8`, receipt patch base `9f7c505bc67603261555d941ec2c229bff147e6d`. The exit recorded no separate base verdict or refusal. `bun run framework:verify` exited 1, `implementation/check-verify-1795389273861-1218283.log`.
- Range-diff against the previous review shows all 30 leaf patches replayed unchanged. The rejected run passed all 5,663 hook tests and all 209 satellite-network tests.
- The immediately preceding whole-green merge receipt `f70bf035-ca32-4ce9-8c93-58970a1c4f85` is for the exact base SHA. Its kept log shows both named tests passed. Both also passed in the following whole-green `csp-finds-fonts-and-outputs` merge, receipt `4d0caa91-cfae-45aa-a1be-096ab541ed08`, on the same base.

### Narrow reruns on the rejected head

- EmDash deadline: the merge test reported one PID in the fixture directory when it checked cleanup after the deadline. The launcher, fixture, test and runner inputs are outside the leaf diff. `bun test --isolate ./.claude/skills/dev-build-astro/test/emdash-kit/local-dev-deadline.test.ts -t 'startLocalEmDash rejects at its deadline and leaves no child on the port'` passed in 7.47 s. `check merge-red-emdash-deadline: 0 implementation/check-merge-red-emdash-deadline-1795389973127-2495422.log`.
- First-publication reconcile: Bun hit its 5 s limit during the unrecorded redeploy and killed the child. The following exit 143 was from that teardown. The offline deploy caller uses the ordinary two-argument ledger update. The leaf's optional staged commit is used by satellite rejection, outside this call path. `bun test --isolate ./.claude/skills/dev-cf-pages-deploy/test/redeploy-reconcile.test.ts -t 'recorded-id first publication reconciles; unrecorded resets and redeploys; foreign recorded id halts UNRESOLVED'` passed in 1.91 s under the original timeout. `check merge-red-deploy-reconcile: 0 implementation/check-merge-red-deploy-reconcile-1795390555342-4106836.log`.

Disposition: both failures are inconsistent. The exact head passed both isolated reruns, and the diff supplies no cause for either failure. The worktree is clean at the rejected top. Return it unchanged to merge.

## 2026-11-23 check.repair B, third red merge exit

- Rejected run `9cbb30b5-f5c4-47f5-8ede-734b644573db`, head `d4f7525db8194eb23493accdec98464515c0fde7`, receipt patch base `0ee676c3253991791236a6acdd6d1abb81a11b69`. No separate base verdict or refusal was recorded in the exit. `bun run framework:verify` exited 1, `implementation/check-verify-1795392806522-1293909.log`.
- Range-diff from the last rejected base and head shows all 30 patches replayed unchanged. The exact new base has a whole-green merge receipt `06cc39dd-9ed4-4d92-8b5a-fccb7077e7d8`. Both named failures from the preceding exit passed in this run.

### Narrow reruns on the rejected head

- `bun test --isolate --parallel=4 ./.claude/skills/test-audit-satellite-network/test/photo-carry.test.ts` passed all 28 cases. The merge log places the unnamed audit unit failure under this file and reports a hook timeout at 5.32 s. The file and its local fixture cleanup are outside the leaf diff.
- `bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate --parallel=8 --timings=.claude/hooks/selftest-timings.json ./.claude/hooks/tests/fixture-weave-recorder-repair.test.ts -t 'F1: baseline precedes writing and a new outside finding refuses without fixture changes'` passed in 2.24 s. The merge hit the 30 s test limit. The fixture stubs paid launches, and its replay invokes ordinary content-phase advancement, outside the checkpoint approval path or the changed live replay pending-status check.
- `bun test --isolate ./.claude/workspaces/seo/satellite-network/test/chain-evidence.test.ts -t 'capture starts live collection when a matching state has a missing recording|matching capture leaves manifest bytes unchanged and starts no audit tools'` passed both cases in 2.65 s and 1.54 s. The merge log shows both reaching the 15 s limit. The capture CLI, fixtures, and runner inputs are outside the leaf diff. Both focused cases use local tool stubs.

All three commands exited 0 with the original limits. `check merge-red-timeouts: 0 implementation/check-merge-red-timeouts-1795392864474-3367798.log`.

Disposition: the timeout failures are inconsistent. The targeted reruns all passed on the exact rejected head and the leaf diff supplies no cause. The worktree is clean. Return the rejected top to merge.

## 2026-11-23 check.repair B, fourth red merge exit

- Rejected run `d34b4a17-1933-4e0d-93d9-f52f16518687`, head `d4f7525db8194eb23493accdec98464515c0fde7`, receipt patch base `0ee676c3253991791236a6acdd6d1abb81a11b69`. No separate base verdict or refusal was recorded in the exit. `bun run framework:verify` exited 1, `implementation/check-verify-1795393627041-3456446.log`.
- The previous merge run at the same head and base passed both newly failing cases at 28.68 s and 22.48 s. All failures from the previous run cleared in this run. The exact base has whole-green merge receipt `06cc39dd-9ed4-4d92-8b5a-fccb7077e7d8`.
- The two new failures are `F3: chrome-only recording reaches the real chrome repair handoff without page sessions` and `B-F3: a three-handoff copy repair launches within the shared batch pool and records nothing`. Both hit the 30 s test limit. The recorder child exit was null at both failed assertions. The leaf leaves the fixture, recorder and runner unchanged. The only diff in the shared replay script changes the pending gate status list used by the separate trial setup path. The fixtures intercept the paid launch entry points.

### Narrow rerun on the rejected head

Command: `bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate --parallel=8 --timings=.claude/hooks/selftest-timings.json ./.claude/hooks/tests/fixture-weave-recorder-repair.test.ts -t 'F3: chrome-only recording reaches the real chrome repair handoff without page sessions|B-F3: a three-handoff copy repair launches within the shared batch pool and records nothing'`.

Both cases passed on the rejected head in 4.93 s and 4.27 s. `check merge-red-fixture-weave-repairs: 0 implementation/check-merge-red-fixture-weave-repairs-1795394314727-2330563.log`.

Disposition: inconsistent timeouts. Both cases passed at this exact head in a previous full merge and in the targeted rerun under the original limit. The leaf diff supplies no cause. The worktree is clean. Return the rejected top to merge.

## 2026-11-23 check.repair B, fifth red merge exit

- Rejected run `3595b5c1-b9cb-4c34-82f3-284e2cc53dec`, head `d4f7525db8194eb23493accdec98464515c0fde7`, receipt patch base `0ee676c3253991791236a6acdd6d1abb81a11b69`. No refusal was recorded. `bun run framework:verify` exited 1, `implementation/check-verify-1795395750658-2920939.log`.
- Recorded base verdict `06cc39dd-9ed4-4d92-8b5a-fccb7077e7d8` is a completed whole-green `verify` run on that exact base. The repeated fixture-weave titles both exhausted their 30 s test limits and their children returned null exit codes. The earlier failures under those titles were also timeouts. They do not meet the repeated named failure rule. Each case has passed on the same head in a full merge and a prior targeted rerun.
- The consumer without framework history failed because its nested satellite-content suite timed out at the 5 s limit on `recorded-fit-pages > criterion 5: a fresh plan refuses a fit bound to other pages`. The same fit case passed in 0.23 s in the merge's separate satellite-content lane. The consumer assertion passed on this exact head in both preceding land runs and took 345.89 s in the rejected run, within its own 831 s limit.
- The fixture-weave recorder, consumer harness, nested test, runner configuration and lockfile are outside the leaf diff. The recorder cases stub paid launches and exercise ordinary content-phase paths. The shared replay script's one-line change checks pending gate statuses in separate trial setup. The rejected log traces the consumer failure to the nested timeout.

### Narrow rerun on the rejected head

Command: `bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate --parallel=8 --timings=.claude/hooks/selftest-timings.json ./.claude/hooks/tests/fixture-weave-recorder-repair.test.ts ./.claude/hooks/tests/verify-history-free.test.ts -t 'F1: baseline precedes writing and a new outside finding refuses without fixture changes|F3: chrome-only recording reaches the real chrome repair handoff without page sessions|a consumer repo with no framework objects > test:satellite-content exits 0'`.

The combined filter selected only the recorder cases. Both passed at 2.23 s and 4.90 s. `check merge-red-recorder-consumer: 0 implementation/check-merge-red-recorder-consumer-1795396420034-1752236.log`.

Consumer rerun uses the same runner and original limits with the actual test title: `bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate --parallel=8 --timings=.claude/hooks/selftest-timings.json ./.claude/hooks/tests/verify-history-free.test.ts -t 'test:satellite-content exits 0'`.

The history-free consumer case and its nested suite passed in 32.24 s. `check merge-red-history-free-consumer: 0 implementation/check-merge-red-history-free-consumer-1795397092473-3822506.log`.

Disposition: inconsistent timeouts. The exact rejected head passed both recorder cases and the consumer test with their original limits. The leaf diff supplies no cause and the worktree is clean. Return the rejected top to merge.

## 2026-11-23 check.repair B, sixth red merge exit

- Rejected run `c7ca0b86-fd49-4ab5-8e1e-9ece9d047f5b`, head `a29e0e78c0faa6b63d3a1fb4d93a6b85c5891e43`, receipt patch base `5cc9735d5820f292b0b60f5bb74136d05d66db55`. No separate base verdict or refusal was recorded in the exit. The preceding merge of the exact base was green, receipt `b45e27c7-0c61-4302-8b6c-8228296d618e`. All 30 leaf patches replayed unchanged.
- `bun run framework:verify` exited 1, `implementation/check-verify-1795397742872-2099784.log`. Only `anchor capture reports the truth when every h2 id is hidden` failed. Visibility passed. The fixture expected `/hit-sec-1.png` and recorded only `/all-hidden.html`.
- `bun test --isolate --parallel=4 ./.claude/skills/_shared/libraries/page-measure.test.ts -t 'anchor capture reports the truth when every h2 id is hidden'` passed on the rejected head in 1.27 s. `check merge-red-hidden-anchor: 0 implementation/check-merge-red-hidden-anchor-1795397779050-25627.log`. Browser runtime cleanup completed.
- The same assertion and request list failed on a checkout without this leaf, receipt `b82ae8c8-4c9f-46b9-856a-5342fa673e69` at `a17c7e8269094bc4eb5b4bc65db38e470828f4ef`. It also failed on `record-amend-skill`, receipt `5cedcaba-882d-48ae-80c9-445b85c1f556`. The test, capture module and static server are byte-identical between the earlier checkout, the current base and this leaf.
- Main's fixture polls for the fragment's CSS request only after `captureAnchor` resolves (`page-measure.test.ts:581` and `:590`). The capture settles fonts and animations, then calls `closePage` before resolving (`page-measure.mjs:90`, `:1626`). There is no wait for the generated image request before the tab closes. A correctly chosen fragment can therefore lose its test witness when the request is late. The rejected log records the witness failure and does not establish a wrong fragment.

Disposition: main-owned hidden-anchor test race with no cover. Stop the leaf pending a reliable fragment observation on main. The worktree is clean at the rejected head.

## 2026-11-23 check.review B, hidden-anchor recovery

- Reviewed base `5cc9735d5820f292b0b60f5bb74136d05d66db55` and head `a29e0e78c0faa6b63d3a1fb4d93a6b85c5891e43`, the exact base and head recorded for rejected merge `c7ca0b86-fd49-4ab5-8e1e-9ece9d047f5b`. The worktree is clean. The handoff adds evidence and makes no code changes.
- The configured `cheap` check passed on the exact reviewed head and tree, receipt `da980398-e244-4d67-b652-2b7272f9f028`, `implementation/check-cheap-1795418264505-835483.log`. The handoff's isolated hidden-anchor case passed again in 1.42 s, `implementation/check-a-hidden-anchor-1795418184741-733890.log`.
- The remote `main` ref still points to the rejected merge's base. [Framework issue #847](https://github.com/Tamdoma/tamdoma-framework/issues/847) is open and records the same assertion, the earlier failure on a checkout without this leaf, and the order of tab teardown and request polling. The new isolated pass adds another green sample but leaves the full-run failure mechanism in place.

Disposition: the uncovered main red still blocks recovery. There is no repair to review on this leaf. Resolve the hidden-anchor fixture on main before recovering this leaf.

## 2026-11-23 check.review B, hidden-anchor blocker cleared

- Compared the rejected base and head `5cc9735d5820f292b0b60f5bb74136d05d66db55..a29e0e78c0faa6b63d3a1fb4d93a6b85c5891e43` with the handed-off range `1fe507e27f75630ae516125e55fd1ce6f403b411..38e715bef4e80dfe21dc5eb9d1a38875907fc4a5`. All 30 patches and their Test-Change trailers replayed unchanged. The worktree is clean.
- Rejected merge `c7ca0b86-fd49-4ab5-8e1e-9ece9d047f5b` ran `bun run framework:verify` and exited 1. The hidden-anchor fixture recorded only `/all-hidden.html` and missed `/hit-sec-1.png`. Main commit `1fe507e27f` replaces the CSS image request with a fragment-specific `sendBeacon` that can finish after the tab closes. It retains the source-first, wrong-fragment and visibility assertions. [Framework issue #847](https://github.com/Tamdoma/tamdoma-framework/issues/847) is closed.
- `bun test --isolate --parallel=4 ./.claude/skills/_shared/libraries/page-measure.test.ts -t 'anchor capture reports the truth when every h2 id is hidden'` passed on the handed-off head in 2.49 s, `implementation/check-a-hidden-anchor-2-1795419786517-3484291.log`. Configured `cheap` passed on the exact head and tree, receipt `98d637e6-efb8-4bd9-b632-f108b3bde8b2`, `implementation/check-cheap-1795419876597-991784.log`.
- Current remote main `ade36d37df56db5f0dfc2d00ee24e55a132e6904` contains the fixture fix and has a whole-green merge receipt `a42afb4c-427c-46a2-a343-fbbb379f9b99`.

Verdict: `ready`. The main blocker is resolved and the rebase introduces no leaf repair changes.
