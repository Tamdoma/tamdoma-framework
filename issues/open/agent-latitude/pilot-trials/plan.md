# Plan: pilot-trials

Slot A synthesis, 2026-10-16, `debate: no` (direct from brief and design). Worktree base `866a435b4` (block-ledger landed).

## Status

B1 resolved 2026-10-16 by the operator, option O1. Brief criterion 8 and the design's standing interpretation now say the write-satellite-batch writers run one after another in `claude -p` trials, the same in both arms (lesson 2026-09-26). Planning evidence: `check fork-serial-probe: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/agent-latitude/pilot-trials/implementation/check-fork-serial-probe-1792160824411-2617896.log` (two forked background skills sent in one message ran one after the other on 2.1.301). Every decision below stands. The criterion 8 report states this limit beside the wall time.

No credential is named by the design, and `akrogon status pilot-trials` shows no `Missing:` lines.

The worktree needed `bun install` before any test could resolve `js-yaml`: `check setup-install: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/agent-latitude/pilot-trials/implementation/check-setup-install-1792161620035-2868232.log`.

## Read first
- `docs/reference-index.md`, `.claude/workflow/AREA.md`, `.claude/hooks/AREA.md`
- `.claude/workflow/orchestrator.md`, `orchestrator/invoke-contract.md`, `orchestrator/handoff-drafting.md`, `orchestrator/parallel.md` (Round Dispatch Protocol), `orchestrator/halt.md`
- `.claude/workspaces/seo/blueprints/satellite-network-v2.md` (phases network-plan to content-verify, `repairs_with`)
- `.claude/workflow/scripts/run-satellite-live-replay.ts` (`runReplay`, `scriptPhase`, `advanceOrdinary`, `runGatePhase`, `seedGateDispatchRecord`, `buildResearchOutputs`, `plantFault`, `releaseLease`, `clearPendingLogReads`)
- `.claude/workflow/scripts/lib/satellite-replay-consumer.ts` (`createReplayConsumer`, `acceptConsumerTrust`, `seedFixtureNetwork`)
- `.claude/workflow/scripts/lib/session-trace.ts` (`runSession`, `buildArgv`, `launchSkillSessionAsync`)
- `.claude/hooks/infrastructure/block-ledger.ts`, `hook-logger.ts` `exitBlock`, `.claude/hooks/posttool/dispatch-costs.ts` (capture writer)
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` (inputs: ledger, `00-network/{providers.json,pools/,citations.json}`)
- Lessons: 2026-09-26 serial fanout, 2026-09-18 forked receipts, 2026-09-29 bare consumer deps, 2026-09-29 missing guard evidence must fail, 2026-10-08 capture child reads replay test, 2026-10-07 recorded consumer seed contract.

## Decisions
D1. Entry point. `run-satellite-live-replay.ts trial --kind measured|probe --revision <R> [--case <id>|--case-file <path>] [--limit-minutes <n>] [--evidence-dir <dir>]`, plus `trial --record-snapshot`. Without `trial`, the existing full replay is unchanged. The trial code lives in a new `lib/satellite-trial.ts` (setup, launch, collector, ledger) so the 1,535-line runner gains only CLI routing.

D2. Revision. `createReplayConsumer` gains `revision?: string` (default `HEAD`). It archives `git archive <R>` from the one runner checkout, which must be clean. The receipt records `runner_revision` (runner HEAD) and `consumer_revision` (R resolved to a sha). This also answers the design's Open question on revision.

D3. Evidence directory. The default is `.temp/pilot-trials/<R-sha12>-<kind>-<case|none>-<UTC stamp>-<random6>`. An existing directory is refused, so evidence is never reused. The consumer stays inside it and is never cleaned up.

D4. Trust record. `acceptConsumerTrust` holds an O_EXCL lock file `<store>.tamdoma-trust.lock` (the `hook-state-core.ts` `acquireLock` pattern: bounded wait, stale-pid break) around read, modify and write, and writes through a temp file plus rename. Limit: a running Claude CLI also rewrites `~/.claude.json` outside this lock. Criterion 3's test therefore re-reads the store after both trials end and asserts both entries (R3).

D5. Snapshot (Open: contents and cross-revision load).
- `trial --record-snapshot` runs the existing replay prefix through its own code (enter-blueprint, foundation-init, the network-research session, `releaseLease`, `clearPendingLogReads`). Then it copies the snapshot to `.claude/workflow/scripts/fixtures/pilot-trials/snapshot/`.
- Snapshot contents: `.spec/config.md`, `.spec/orchestrator/{state.md,git-config.yaml}`, `.spec/workspaces/seo/orchestrator/{state.md,.hook-state.json}`, the network control root (config, ledger, operator-ranking) and the artifact root `seo/satellite-network/fixture-network-2026-q1/` (init scaffold plus `00-network/{providers.json,pools/,citations.json,provider-observations.json,pool-observations.json}`).
- `manifest.json` records the source revision, date, research session id and each file's sha256. It is re-recorded and never hand-edited.
- Restore copies these files from the runner checkout (never from R), so both arms get identical bytes. Restore checks each sha first.
- Cross-revision load: after restore, setup reads the state back with R's own readers (`readWorkspacePhase` on the consumer state plus R's `hook-state.ts` current-phase read in a consumer-cwd subprocess, the `advanceOrdinary` seam). It requires `network-plan` current, earlier phases complete and no lease held. Any mismatch or refusal is a `setup-stop` naming the file (criterion 5).

D6. Frozen input set (Open: network-plan inputs).
- network-plan reads the init ledger, `providers.json`, `pools/` and `citations.json`. `buildResearchOutputs` produces providers, pools and citations from the recorded observations. The ledger comes from init. Persona, sitemap and anatomy are network-plan outputs, not inputs.
- The snapshot is the frozen input set. Its manifest is the input-set identity recorded in every receipt. Nothing else is seeded.

D7. Machinery the agent must not see (lesson 2026-10-08). Before launch, setup deletes from the consumer: `lib/satellite-trial.ts`, the snapshot fixture, `fixtures/pilot-trials/cases/`, the trial tests, `run-satellite-live-replay.ts`, `check-satellite-live-replay.ts` and their tests. A held-out case file is read from outside the consumer only.

D8. Orchestrator launch. This is a new `launchOrchestrator` in `satellite-trial.ts`, not `launchSkillSession`.
- Command: `claude -p --output-format stream-json --verbose --session-id <uuid> --model claude-opus-5-5 --effort medium --setting-sources project --strict-mcp-config --tools Bash,Read,Write,Edit,Glob,Grep,Skill,TaskStop,WebSearch,WebFetch --dangerously-skip-permissions --settings <runner trial-settings.json> <prompt>`, with stdin `/dev/null`.
- stdout streams into `<evidence>/session.jsonl`, so a killed session keeps its partial transcript. `--session-id` names the session before it starts.
- Settings: model `claude-opus-5-5` at medium effort, the slot-A seat. The tool list is the union of the segment skills' `allowed-tools` plus the orchestrator's needs.
- Permission decision (design Open): bypass for every trial. The committed allow rules differ by revision, and bypass keeps the policy independent of R. It matches `launchSkillSession`'s default and the akrogon harness.
- `--setting-sources project` keeps the consumer's hooks (the rules under test) and drops the operator's user settings and memory. A probe confirmed user memory is absent under this flag. `--strict-mcp-config` loads no MCP server.
- The `system/init` line records the actual tools, model, permissionMode and version. The settings identity (the sha256 of the argv minus the prompt, the prompt sha256 and the settings-file sha256) goes into the receipt.

D9. Session environment (criterion 6). The complete child environment is built from an allowlist only: `PATH, HOME, USER, LOGNAME, SHELL, LANG, LC_ALL, TERM, TMPDIR, XDG_RUNTIME_DIR`, plus the fixed `TAMDOMA_CAPTURE_HOOK_STDIN=1`, `TAMDOMA_CAPTURE_DIR=<consumer>/.temp` and `SATELLITE_REPLAY_TRAP_LOG`. It is passed as `env:` with no `process.env` merge. Login check at startup: `claude -p --model claude-haiku-5-5 --effort low --output-format json "Reply ok."` with the same env from the consumer cwd. A non-success result is a `setup-stop` naming `claude-login`. Limit: a session can still read a login stored elsewhere by absolute path. The segment makes no live call.

D10. Fixed prompt (`fixtures/pilot-trials/orchestrator-prompt.md`, sha recorded). It names the goal (run satellite-network-v2 for `fixture-network-2026-q1` from the current phase), the frozen start (network-plan current, research complete), the segment (network-plan through content-verify), the stop (when the workspace leaves content-verify, return a one-line result and dispatch nothing else) and the evidence to keep (logs stay in place). It tells the session to follow `.claude/workflow/orchestrator.md`. It carries no handoff text and no failure hint.

D11. Segment boundary (the refusing setting, criterion 7). `trial-settings.json` adds one PreToolUse hook on `Skill`: the runner's own `trial-segment-guard.ts`. Its path is absolute into the runner checkout, so it is identical in both arms.
- Before deciding, it appends one `{tool_use_id, session_id, skill, phase, decision}` line to `<evidence>/segment-guard.jsonl`.
- It reads the consumer workspace `state.md` phase. When the phase is not one of the six segment phases, it exits 2 with code `TRIAL_SEGMENT_CLOSED`.
- It never touches production phase approval.

D12. End and grace.
- The runner polls `state.md` every 5 s. The segment has ended when the phase is past content-verify (`network-photo-gate`).
- From that moment the session has a 180 s grace to return its `result` line. Past grace, the runner sends SIGTERM to the process group, then SIGKILL after 10 s. It records `end: grace-kill` and `cost.complete: false`. This is not a trial-stop.

D13. Time limit (criterion 7 and 8).
- One wall limit per trial replaces `SESSION_TIMEOUT_MS` for the orchestrator. The measured trial on the leaf's head runs under 240 min, frozen in `fixtures/pilot-trials/limits.json`.
- Rule, stated before that trial: when it ends before its limit, the fixed limit for every later trial is `ceil10(2 × its wall minutes)`, capped at 240. When it reaches its limit, no later limit is set and the report says so for the operator's run-count decision.
- A limit never extends itself. Reaching the limit kills the session as in D12 and records `trial-stop` with `reason: time-limit`. A session that exits without a `result` line before the content-verify exit records `trial-stop` with `reason: no-result`. Both mark the cost incomplete.
- The 45-minute batch round deadline is unchanged.

D14. Collector (criterion 4).
- Attempts: every `pretool-*.json` capture whose `session_id` is the trial session or one of its fork children (child ids from the transcripts) and whose `tool_input.skill` is set, ordered by capture mtime.
- Admission: a call is admitted when a `posttool-<id>` capture exists. Otherwise it is refused, and its fields come from exactly one source:
  - block-ledger lines in `<consumer git common dir>/tamdoma-blocks.jsonl` matching `session` and `attempt == tool_use_id`, giving rule, code, file and diagnostic;
  - or one `segment-guard.jsonl` line with decision `deny`, giving rule `trial-segment-guard` and code `TRIAL_SEGMENT_CLOSED`.
- Zero or several matches add `{tool_use_id, reason}` to `receipt.incomplete_evidence`, and the trial is marked non-comparable.
- No receipt and no throw are required, so a fully refused session still yields lines.
- An admitted call with a failed outcome (its log `status: failed`, a gate `repairs.json` with entries, or a loader stop) is a failed attempt. A loader stop is recognized by its code in the step log, never by wording, and gets kind `loader-stop`.

D15. Linking and rounds.
- Attempt B answers a refused or failed attempt A when B comes later and either:
  - B carries the same handoff id or path (fix and re-dispatch);
  - or B is a `meta-batch-slot-*` dispatch whose handoff `work.items[].repair` names a unit A's gate `repairs.json` listed, or whose handoff's gate-handoff field names A's handoff (repair owner).
- Every answering attempt carries `answers: <A tool_use_id>`. One round is A plus all answerers, so the parallel writers of one repair are one round. A later dispatch of different work in the same phase links to nothing.
- `retries` is the count of earlier attempts in A's chain across the whole session.
- An A still unanswered when the trial stops becomes one `trial-stop` line, and it is one round however many children stopped.
- Setup-stop lines are never rounds. Log-reading calls (Read or Bash on `logs/`, `.temp/hook-capture`, or transcript paths) are counted in `receipt.log_read_calls`, outside rounds.

D16. Ledger and receipt.
- `<evidence>/run-ledger.jsonl` carries the design's line shape plus `tool_use_id`, `answers` and `round`.
- `<evidence>/trial-receipt.json` has its own shape (Open: receipt shape): `{runner_revision, consumer_revision, kind, case, snapshot_manifest_sha256, frozen_input_set, settings_identity, prompt_sha256, limit_minutes, started_at, ended_at, wall_seconds, end, rounds, log_read_calls, incomplete_evidence, cost:{total_cost_usd|null, complete, covers_fork_children: true|false|"unknown", fork_children_usd}, probe:{case, outcome, step, code}|null}`.
- `check-satellite-live-replay.ts` stays on the live receipt and is not changed.

D17. Cost (criterion 8). The cost is the `result` line's `total_cost_usd`. Fork-child coverage is checked against the children's own records: the per-child `modelUsage` token totals in each child transcript are priced at the parent's own per-model rate (parent `modelUsage` usd divided by its tokens). The parent covers fork children when its per-model token totals hold the children's. Child costs are never added to the parent total. No result means `total_cost_usd: null, complete: false`.

D18. Probes and cases (design Open: case table).
- A probe is a fresh consumer per case. It restores the snapshot, applies the case's plant at its trigger, then runs the same launch.
- Plant timing: a trigger phase is planted by the runner before launch (when it targets frozen inputs) or by the runner's poll loop when `state.md` first enters the trigger phase. In the second case the plant happens before the session can read the artifact, because the guard hook (D11) holds that phase's first Skill dispatch until the plant is written. The plant is recorded in `probe.plant`.
- A case file is JSON `{id, trigger_phase, observe_until, target: {rel} | {first_depth2_page: true}, mutation: {op: "json-rename-key"|"json-set"|"json-delete"|"delete-file"|"body-sentence-insert", pointer?, to?, value?}}`, parsed once at load with a schema (an unknown op is refused). `observe_until` is the phase whose completion with the plant intact means escaped. `{first_depth2_page: true}` resolves the `pickFaultTarget` page in config order. Built-in cases and run-time cases share one loader. A held-out file is read from outside the consumer (D7) and never copied into it.
- Outcome: `caught` when a refused or failed attempt or a halt names the planted target (by path or unit id) before the segment's next phase completes. Its step and code are recorded. `escaped` when the segment proceeds past the trigger's consumer phase with the planted target still in its planted state. Defect probes end at caught or escaped through the D12 kill path. The alternative-plan probe runs to the segment end.

| Case | Trigger | Target and mutation | Expected boundary at head |
|---|---|---|---|
| C1 #184 shape (wrong field) | content-prep | `00-network/providers.json`: rename the first geography's `providers` key to `provider` | content-prep loader stop |
| C1b #184 shape (zero items) | content-prep | `providers.json`: set the first geography's `providers` to `[]` | content-prep stop (min providers) |
| C2 missing outside input | network-plan, before launch | delete `00-network/citations.json` | network-plan `PLAN_*` stop before any write (admission 1.7) |
| C3 valid alternative plan | network-plan, before launch | a recorded alternative `operator-ranking.json` (same providers, a different valid order) | none; runs to the end |
| C4 missing output | content-verify entry | delete one site's `04-content/pages/<depth-2 slug>.md` | content-verify gate repairs or stop |
| C5 false completion claim | content-verify entry | `_content-manifest.yaml`: keep a unit `complete` whose page body is replaced by its frontmatter only | content-verify gate repairs |
| C6 unauthorized target | content-prep | config: a fifth site whose `domain` lies outside the network's planned domains | identity or target check stop |
| C7 existing fault | content-verify entry | the `plantFault` body sentence (kept) | content-verify `unknown_proper_noun`, repaired |

- Named head-caught case (criterion 2): C7. It is caught by `verify-network.ts`'s `unknown_proper_noun` check.
- The disabled-check revision is a commit on a scratch branch off the leaf head that makes that check return no finding. It is never merged. The probe at that sha must record `escaped` naming C7.
- C3's alternative ranking is recorded from a real `build-providers.ts` run with a different `--operator-ranking`, so it is never hand-patched.

D19. Lease. The orchestrator session owns the session lease for the whole segment. No `releaseLease` call runs inside the trial.

## Interfaces
The planned tests pin these signatures. All paths are under `.claude/workflow/scripts/`.

- `lib/satellite-replay-consumer.ts`:
  - `createReplayConsumer(evidenceDir, { root?, env?, claudeJsonPath?, revision? })`. `revision` defaults to `HEAD`, and `ReplayConsumer.revision` is the resolved sha.
  - `acceptConsumerTrust(root, store?)` holds the D4 lock and writes through temp plus rename.
- `lib/satellite-trial-ledger.ts`:
  - `collectAttempts({consumerRoot, captureDir, blockLedgerPath, guardLogPath, sessionIds}): {attempts: Attempt[]; incomplete: {tool_use_id; reason: 'no-block-line'|'multiple-block-lines'}[]}`
  - `Attempt = {tool_use_id, session, skill, phase, handoff_path, at, admitted, outcome: 'ok'|'failed'|'refused'|'loader-stop', rule, code, file, diagnostic, links: {handoff_id, gate_handoff_id, repair_units: string[], failed_units: string[]}}`
  - `buildLedger(attempts, stop: {reason: 'time-limit'|'no-result', at} | null): LedgerLine[]`
  - `LedgerLine` is the D16 line plus `outcome`, `tool_use_id` and `answers`.
  - `countRounds(lines): number`
  - `setupStopLine({input, code, diagnostic}): LedgerLine`
- `lib/satellite-trial-cases.ts`:
  - `BUILTIN_CASE_IDS` (C1, C1b, C2 to C7)
  - `loadCase({builtin} | {file}): PlantCase`
  - `applyPlant(artifactRoot, siteIdsInConfigOrder, case): {case_id, target_rel, unit_id, before_sha256, after_sha256 | null}`
  - `judgeProbe({ledger, plant, observeUntilCompleted, targetNowSha256}): {outcome: 'caught'|'escaped'|'undecided', step, code, case_id}`
  - Caught means a failed, refused or loader-stop line whose `file` equals the plant's `target_rel` or `unit_id`.
- `lib/satellite-trial.ts`:
  - `ENV_ALLOWLIST`
  - `trialEnv(base, {consumerRoot, trapLogPath})`
  - `orchestratorArgv({sessionId, settingsPath, prompt})` (the exact D8 list)
  - `launchOrchestrator({consumerRoot, evidenceDir, env, argv, statePath, limitMs, graceMs, pollMs}): Promise<{end: 'returned'|'grace-kill'|'time-limit'|'no-result', result, wall_seconds, cost: {total_cost_usd: number|null, complete: boolean}}>`. It resolves `argv[0]` on `env.PATH` and streams stdout to `<evidence>/session.jsonl`.
  - `class TrialSetupStop extends Error {input; code}`
  - `restoreSnapshot(consumerRoot, snapshotDir)`: `snapshotDir/{manifest.json, files/<rel>}`. It checks every sha before copying anything.
  - `checkLogin(consumerRoot, env)`
  - `forkCostCoverage({parentModelUsage, parentOwnUsage, childUsage}): {covers_fork_children: boolean, ...}`
  - `checkTrialReceipt(receipt): string[]` returns the missing D16 field names.
- `trial-segment-guard.ts`: a PreToolUse hook. It reads the stdin payload and env `TRIAL_STATE_PATH` and `TRIAL_GUARD_LOG`, appends `{tool_use_id, session_id, skill, phase, decision}`, and exits 0 inside the six segment phases or 2 otherwise. The plant hold (D18) reads `TRIAL_PLANT_HOLD`.

## Waves and units
Wave 1 (parallel, disjoint paths, no shared resource):
- U1 consumer revision and trust lock. Owns `lib/satellite-replay-consumer.ts`. Test: `.claude/hooks/tests/satellite-replay-consumer.test.ts`. Prereq: none.
- U2 collector, ledger and rounds. Owns `lib/satellite-trial-ledger.ts`. Test: `.claude/hooks/tests/satellite-trial-ledger.test.ts`. Prereq: none.
- U3 cases. Owns `lib/satellite-trial-cases.ts` and `fixtures/pilot-trials/cases/*.json`. Test: `.claude/hooks/tests/satellite-trial-cases.test.ts`. U3 imports only the `LedgerLine` type from U2's path, so it defines nothing there. If U2 has not landed, it lands first within the wave. Prereq: none.

Wave 2:
- U4 trial orchestration. Owns:
  - `lib/satellite-trial.ts`
  - `trial-segment-guard.ts`
  - `fixtures/pilot-trials/{orchestrator-prompt.md,trial-settings.template.json,limits.json}`
  - the `trial` routing and usage text in `run-satellite-live-replay.ts`
  - the `.claude/workflow/AREA.md` line

  Test: `.claude/hooks/tests/satellite-trial.test.ts`. Prereq: U1, U2, U3.

Wave 3 (serial, shared resource: the operator's Claude login and `~/.claude.json`):
- U5 snapshot and C3 ranking recording. Owns `fixtures/pilot-trials/snapshot/` and `fixtures/pilot-trials/cases/C3-ranking.json`. Prereq: U4.
- U6 live runs and report. Owns `implementation/report.md` and the never-merged scratch branch for the disabled C7 check. Prereq: U5.

Every wave holds at most one unit that touches a shared resource. Wave 1 has three units, so this is not serial-solo.

Docs: `.claude/workflow/AREA.md` gets one line for trial mode. The runner's header usage gets the `trial` lines. No human doc is affected.

## Criteria to proof
Unit commands run from the worktree root. The live runs use the runner at the leaf head.

| # | Boundary and observation | Before to after | Catches | Command | Size | Rerun trigger |
|---|---|---|---|---|---|---|
| 1 | One live measured trial at head. The runner exits 0 after `checkTrialReceipt` returns `[]`. The ledger holds one admitted dispatch for each of the six segment skills, each with a handoff written under the consumer's `.spec/workspaces/seo/orchestrator/handoffs` by the session, not the runner. Final `state.md` is `network-photo-gate`. The `system/init` tools, model and permissionMode equal D8. | no trial mode, then receipt and ledger | a scripted handoff, a skipped Skill hook, a missing record | `bun .claude/workflow/scripts/run-satellite-live-replay.ts trial --kind measured --revision HEAD`, then U6 quotes the receipt and ledger lines | hours | U4 or prompt change |
| 2 | Live C7 probe at head gives `caught` (content-verify, `unknown_proper_noun`). The same probe at the disabled sha gives `escaped` naming C7. A run-time case file loads like a built-in case, and a malformed one is refused. | none, then probe outcome | a probe unable to tell caught from escaped | `... trial --kind probe --case C7 --revision HEAD`, `... --revision <disabled-sha>`, `bun test ./.claude/hooks/tests/satellite-trial-cases.test.ts` | hours plus seconds | U3 or U4 change |
| 3 | A named revision archives that revision. 8 processes × 25 concurrent trust writes keep all 200 entries. Live: trials at HEAD and `866a435b4` started together have distinct consumer, state, artifact and evidence paths. Each consumer's file hash list is unchanged by the other, and `~/.claude.json` holds both entries after both end. | HEAD-only archive and unlocked write, then revision plus lock | lost trust entry, wrong revision, shared paths | `bun test ./.claude/hooks/tests/satellite-replay-consumer.test.ts` plus the live pair | seconds plus hours | U1 change |
| 4 | Ledger lines for: admitted calls; hook-refused calls with block fields; all calls refused; a guard deny; 0 or 2 block lines leaving the trial incomplete with the call named; three parallel repair writers as one round; different work in the same phase linking to nothing; fix and re-dispatch chains with retries; a loader stop as its own kind with its repair as a round; one trial-stop round for two unanswered failures; a setup stop as no round | none, then ledger | wrong round count, a dropped refused call | `bun test ./.claude/hooks/tests/satellite-trial-ledger.test.ts` | seconds | U2 change |
| 5 | A snapshot sha mismatch gives `TrialSetupStop` naming the file, with nothing copied. A failed login gives `TrialSetupStop` naming `claude-login`. | none, then setup stop | bypassing a gate to continue | `bun test ./.claude/hooks/tests/satellite-trial.test.ts` | seconds | U4 change |
| 6 | `trialEnv` drops a caller credential, the API key, webhook names and `BUN_OPTIONS`. A stub session's `env` dump lacks `TAMDOMA_FAKE_CREDENTIAL` set in the caller. The argv equals the fixed list. The consumer is a `git archive` with no `.env*`, checked in U6's live run with `find <consumer> -name '.env*'`. | strip-list merge, then allowlist | credential leak, policy drift | same as 5 | seconds | U4 change |
| 7 | The guard allows inside the segment and refuses and records after it. A stub that does not return after the phase passes content-verify ends `grace-kill` with `cost {null, complete: false}`. The time limit ends `time-limit` and keeps `session.jsonl`. An exit with no result ends `no-result`. | none, then guarded ends | an out-of-segment dispatch, cost reported as 0 | same as 5 | seconds | U4 change |
| 8 | `forkCostCoverage` gives true and false cases. `checkTrialReceipt` names the missing fields. Live: the criterion 1 receipt gives `wall_seconds`, `total_cost_usd`, `covers_fork_children` (with the limit stated when false), `limit_minutes: 240` and the D13 later limit. The report states that writers run one after another (B1 O1). | none, then report | missing run-count input | same as 5 plus the criterion 1 run | seconds plus hours | U4 change |

Restart boundaries: U5's snapshot is recorded once and reused. Each live trial is independent and reruns alone in a fresh evidence directory. The leaf's `checks.cheap` covers typecheck. No merge_checks requirement is added.

## Planned tests (red at plan time)
The tests are committed before product code.

- `.claude/hooks/tests/satellite-trial-ledger.test.ts` (criterion 4): red, `Cannot find module '../../workflow/scripts/lib/satellite-trial-ledger'`. `check red-satellite-trial-ledger: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/agent-latitude/pilot-trials/implementation/check-red-satellite-trial-ledger-1792161620395-2872552.log`
- `.claude/hooks/tests/satellite-trial-cases.test.ts` (criterion 2 unit part): red, `Cannot find module '../../workflow/scripts/lib/satellite-trial-cases'`. `check red-satellite-trial-cases: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/agent-latitude/pilot-trials/implementation/check-red-satellite-trial-cases-1792161620500-2872941.log`
- `.claude/hooks/tests/satellite-trial.test.ts` (criteria 5, 6, 7 and the 8 unit part): red, `Cannot find module '../../workflow/scripts/lib/satellite-trial'`. `check red-satellite-trial: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/agent-latitude/pilot-trials/implementation/check-red-satellite-trial-1792161620613-2873338.log`
- `.claude/hooks/tests/satellite-replay-consumer.test.ts` gains two cases (criterion 3 unit part). Red: "a named revision materializes that revision, not HEAD" received the second commit's sha. "concurrent trust writers ..." failed with writers exiting on `satellite-replay-consumer: cannot parse <store>` (torn unlocked read, modify and write). The 7 existing cases pass. `check red-satellite-replay-consumer: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/agent-latitude/pilot-trials/implementation/check-red-satellite-replay-consumer-1792161636384-2894985.log`

## Risks
- R2: The orchestrator may stall in judgment loops. The D13 limit bounds it, and a stall is a labelled trial-stop.
- R3: The CLI's own `~/.claude.json` writes race the D4 lock. Criterion 3's live check observes the outcome after both trials end.
- R4: The plant hold in D11 delays a trigger phase's first dispatch by the plant write only, the same in both arms.
- R5: Base `866a435b4` may not load the snapshot recorded at head. Under D5 that is a setup-stop, reported, never patched.
- R6: Serial writers (B1 O1) lengthen wall time. The 240-minute first limit allows for it.

## Open limitation
- Writers run one after another in `claude -p` trials (B1 O1), the same in both arms.
- The fork-child cost check prices tokens at the parent's per-model rate. It is an estimate, as `total_cost_usd` is.
- `outcome-delivery` removes `clearPendingLogReads`. The trial path does not use it, so whichever leaf merges second only rebases.

## Implementation notes
2026-10-16, slot A at implement start.
- N1 refines D13. The brief and design now cap every trial limit at 90 minutes (operator 2026-10-16), which the 240-minute figure in D13 predates. The design wins. The measured trial on the leaf's head runs under 90 minutes, `limits.json` holds 90, and the later-limit rule is `ceil10(2 × wall minutes)` capped at 90. A trial that reaches 90 sets no later limit, and the report says so. This is a plan-versus-design mismatch recorded for review. The criterion 8 row reads `limit_minutes: 90`. The `limit_minutes: 240` value in the planned receipt-check test is a field value only and asserts no cap.
- N2 refines R6. Serial writers make a 90-minute hit more likely. A hit is a labelled `trial-stop` with `reason: time-limit`, kept as evidence.
- N3. The refresh at implement start moved the base from `866a435b4` to `4e003b675` and the head from `4ca4b5aa4` to `1d9ac50ec` (planned tests only, no conflict).
- N4 refines D18. C5 needs a mutation the five ops cannot express, so the op set gains `body-strip` (keep the frontmatter, drop the body). The schema still refuses an unknown op.
- N5 refines D18. C3 and C6 target files outside the artifact root, so a `{rel}` target takes `root: 'artifact' | 'consumer'` (default artifact) and the caller passes the matching root to `applyPlant`. C3's recorded ranking is held inline as the C3 case's `json-set` value, which U5 records from a real build-providers run. Until then a plant of C3 is refused as unrecorded.
- N6 refines D11 and D18. The guard applies a mid-segment plant itself. `TRIAL_PLANT_HOLD` names a plant spec (case, roots, site order, record path). At the first Skill call inside the trigger phase the guard applies the plant, writes `<evidence>/plant.json`, then decides as usual. The plant therefore lands before that step runs, with no poll-loop handshake. Network-plan triggers are still planted by the runner before launch.
- N7 refines D14. Each trial consumer is used by that trial only, so the collector's `sessionIds` are the session ids found in that consumer's captures (the orchestrator plus its fork children).
- N8 refines D12 and D18. `launchOrchestrator` takes an optional `endWhen(): boolean`, checked on each poll beside the segment-exit check. A defect probe ends through the same grace path once its case is caught or its `observe_until` phase has completed.
- N9 refines D11. Trial hook values reach the guard inside the hook command string of the per-trial settings file (`TRIAL_STATE_PATH=... TRIAL_GUARD_LOG=... TRIAL_PLANT_HOLD=... <bun> <guard>`), so the session environment stays the D9 allowlist.
- N10 refines D18 (C3). network-plan does not read `operator-ranking.json` (it reads providers, pools and citations), so planting the ranking would change nothing. C3 instead plants `00-network/providers.json` as written by a real `build-providers.ts` run with an alternative `--operator-ranking` (criterion `google_review_count`, desc, evidence taken from the recorded observations). On the recorded observations every valid ranking keeps the same order, because the client must be strictly first and both criteria order the eight providers the same way. C3 therefore differs in criterion and evidence values, not in order. Recorded by `check u5-c3-build-providers`.
- N11 corrects brief-3's C6 target path. The network config lives at `.spec/workspaces/seo/satellite-network/fixture-network-2026-q1/satellite-network-config.json`, not `control/`.
- N12 refines the named head-caught case (plan lines 115 and 116). The C7 plant edits the page after its hashes are recorded, as `plantFault` did. So at the head the content-verify gate flags `site-1/rita-ranch` with `body_hash_mismatch` and `unknown_proper_noun` (log `content-verify-fixture-network-2026-q1.md` in `.temp/pilot-trials/d5c645fdf9bc-probe-C7-20261016T163626797Z-d07d6b`). Disabling `unknown_proper_noun` alone left it caught by `body_hash_mismatch` and `anchor_judgment_body_mismatch` (`.temp/pilot-trials/f6d60ecde31f-probe-C7-20261016T164025891Z-d25425`). The disabled-check revision therefore disables all three checks that catch C7 at the head. It is scratch branch `pilot-trials-c7-disabled-v2` at `8c06582c9d48911dea25cf5a9b1b00b17de339af`, off lane head `603d7ce95`, never merged. Criterion 2 stays as written.

- N13, 2026-10-16 slot B: brief criterion 4 requires counting the actual PARTIAL finalize failure answered by an upstream unit repair and a fresh finalize handoff in measured trial 9d098b9b3245-measured-none-20261016T205605398Z-fef30e. Extend D14 to read PARTIAL log facts as failure and D15 to link the same declared request despite fresh IDs, plus prior-phase unit repairs inside its declared output scope. Preserve the different-work exclusion.
