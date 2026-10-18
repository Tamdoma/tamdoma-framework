# Brief 4: U4 trial orchestration

## 1. Goal
Plan decisions D1, D3, D5 (restore and read-back), D7 to D13, D16, D17, D18 (probe flow), D19 and notes N1, N5 to N9 of pilot-trials (plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/agent-latitude/pilot-trials/plan.md`, read Decisions, Interfaces and Implementation notes). Build the trial mode of the live replay runner: one `claude -p` orchestrator session runs the satellite-network-v2 segment network-plan to content-verify from a restored snapshot, a runner-owned guard closes the segment, and the runner writes a run ledger and a trial receipt into the trial's own evidence directory. Criteria 5, 6, 7 and the unit part of 8 are proven by the planned test. Criteria 1, 2, 3 and 8 are proven later by A's live runs, so the code must actually run end to end against a real consumer.

## 2. Numbered acceptance criteria
1. Planned test `.claude/hooks/tests/satellite-trial.test.ts` (written by A, do not edit) passes, all 11 cases. Its cases pin `ENV_ALLOWLIST`, `trialEnv`, `orchestratorArgv`, `restoreSnapshot`, `checkLogin`, `launchOrchestrator`, the guard at `.claude/workflow/scripts/trial-segment-guard.ts`, `forkCostCoverage` and `checkTrialReceipt`.
2. The three tests already landed stay green: `satellite-replay-consumer.test.ts`, `satellite-trial-ledger.test.ts`, `satellite-trial-cases.test.ts`. Also `satellite-live-replay-batch-phase.test.ts` and `record-satellite-write-stage.test.ts` stay green (the full replay keeps working).
3. `bun .claude/workflow/scripts/run-satellite-live-replay.ts --help` prints the `trial` usage lines. `trial --kind measured --revision HEAD --limit-minutes 91` is refused (limit above 90, N1). An existing `--evidence-dir` is refused. Without `trial`, behavior is unchanged.
4. `trial --record-snapshot` runs the existing replay prefix (createReplayConsumer at HEAD, seedFixtureNetwork, bootstrapWorkspaceState, enterBlueprint, foundation-init plus advance, the network-research session, `releaseLease`, `clearPendingLogReads`), checks the workspace is at network-plan, then writes `.claude/workflow/scripts/fixtures/pilot-trials/snapshot/{manifest.json,files/<rel>}` with the D5 file set and a manifest `{source_revision, recorded_at, research_session_id, files: [{path, sha256}]}`. Share the prefix with `runReplay` by extracting it into one function both call; do not copy it. A runs this later (U5); you only build it and run nothing live.
5. `trial --kind measured|probe` runs, in order: unique evidence dir (D3); consumer at the revision (`createReplayConsumer(evidenceDir, {revision})`); delete trial machinery from the consumer (D7 list); `restoreSnapshot`; read state back with R's own readers (D5: `readWorkspacePhase` plus R's `hook-state.ts` current phase in a consumer-cwd subprocess, network-plan current, no session lease held), any mismatch a `TrialSetupStop`; write the per-trial settings file (N9) from `fixtures/pilot-trials/trial-settings.template.json`; `checkLogin`; for a probe with trigger network-plan apply the plant before launch, else write the plant spec for the guard (N6); `launchOrchestrator` with the limit (from `--limit-minutes` or `fixtures/pilot-trials/limits.json`, value 90), grace 180 s, poll 5 s, and `endWhen` for defect probes (N8); `collectAttempts` with session ids from the consumer captures (N7); `buildLedger` with the stop when `end` is `time-limit` or `no-result`; write `run-ledger.jsonl` and `trial-receipt.json` (D16 shape); for a probe, `judgeProbe` into `receipt.probe`; exit 1 when `checkTrialReceipt` returns any missing field. A `TrialSetupStop` writes one `setupStopLine` to `run-ledger.jsonl` plus `setup-stop.json` naming the input and code, and exits 3. No gate is bypassed and no `releaseLease` runs (D19).
6. The guard `trial-segment-guard.ts` is a PreToolUse hook: reads the stdin JSON payload, env `TRIAL_STATE_PATH`, `TRIAL_GUARD_LOG`, optional `TRIAL_PLANT_HOLD`. For `tool_name: 'Skill'` it reads `phase:` from the state file, appends `{tool_use_id, session_id, skill, phase, decision}` to the guard log before deciding, and exits 0 when the phase is one of network-plan, content-prep, content-writing, content-finalize, content-review, content-verify, else prints a refusal with code `TRIAL_SEGMENT_CLOSED` on stderr and exits 2. When `TRIAL_PLANT_HOLD` names a spec and the phase equals its trigger and `plant.json` does not exist yet, it applies the plant with `applyPlant` (root chosen by `planRoot`), writes the record to `plant.json`, then decides. Non-Skill tools exit 0 with no line.
7. `fixtures/pilot-trials/orchestrator-prompt.md` follows D10: goal, frozen start, segment, stop rule, evidence to keep, and "follow `.claude/workflow/orchestrator.md`". No handoff text, no failure hint, no mention of planting or probes. Its sha256 goes in the receipt.
8. Cost (D17): `cost.total_cost_usd` from the `result` line, `complete` false when no result. `covers_fork_children` from `forkCostCoverage` using the parent result's `modelUsage`, the parent's own per-model token sums from `session.jsonl` assistant messages, and fork-child per-model token sums from their transcripts. Locate child transcripts from the consumer's `subagentstop-*.json` captures (field naming the transcript path) and verify the field name in `.claude/hooks/posttool/dispatch-costs.ts` or the SubagentStop capture writer. When no child transcript is found, record `covers_fork_children: "unknown"`. Never add child costs to the parent total.
9. `receipt.log_read_calls` counts the session's Read, Grep or Bash tool uses whose input names `logs/`, `.temp/hook-capture` or a transcript path (D15), outside rounds.
10. `.claude/workflow/AREA.md` gets one line for trial mode (stays at most 40 lines, keeps exactly the sections Commands, Key files, Non-obvious patterns, See also). The runner's header comment and `USAGE` get the `trial` lines.
11. `bun run hooks:typecheck` passes.

## 3. Read-first list
- Plan above (Decisions, Interfaces, Implementation notes) and `/home/ivan/Work/infra/tamdoma/framework/issues/open/agent-latitude/pilot-trials/design.md` (Leaf architecture).
- `.claude/hooks/tests/satellite-trial.test.ts` (whole, it pins shapes).
- `.claude/workflow/scripts/run-satellite-live-replay.ts`: `main`, `USAGE`, `runReplay` up to network-plan (lines ~1056 to 1160), `consumerPaths`, `bootstrapWorkspaceState`, `readWorkspacePhase`, `advanceOrdinary`, `releaseLease`, `clearPendingLogReads`.
- `.claude/workflow/scripts/lib/satellite-replay-consumer.ts` (now takes `revision`), `lib/session-trace.ts` (`buildArgv`, `runSession` as a spawn pattern, `SESSION_TIMEOUT_MS`).
- `lib/satellite-trial-ledger.ts` and `lib/satellite-trial-cases.ts` (landed in wave 1; use their exports, change them only by returning a mismatch).
- `.claude/hooks/posttool/dispatch-costs.ts` (capture files), `.claude/hooks/infrastructure/session-lease.ts` (lease file location), `.claude/hooks/infrastructure/hook-state.ts` (current phase read), `.claude/settings.json` (hook entry shape).
- `.claude/workflow/orchestrator.md` and `orchestrator/invoke-contract.md` (for the prompt).
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces
Owns:
- `.claude/workflow/scripts/lib/satellite-trial.ts` (new)
- `.claude/workflow/scripts/trial-segment-guard.ts` (new)
- `.claude/workflow/scripts/fixtures/pilot-trials/{orchestrator-prompt.md,trial-settings.template.json,limits.json}` (new)
- the `trial` routing, usage text and the shared-prefix extraction in `run-satellite-live-replay.ts`
- the one `.claude/workflow/AREA.md` line
Exported from `lib/satellite-trial.ts` (the test pins these):
```ts
export const ENV_ALLOWLIST: readonly string[] // PATH, HOME, USER, LOGNAME, SHELL, LANG, LC_ALL, TERM, TMPDIR, XDG_RUNTIME_DIR
export function trialEnv(base: Record<string, string | undefined>, o: { consumerRoot: string; trapLogPath: string }): Record<string, string>
// adds TAMDOMA_CAPTURE_HOOK_STDIN=1, TAMDOMA_CAPTURE_DIR=<consumerRoot>/.temp, SATELLITE_REPLAY_TRAP_LOG=<trapLogPath>; nothing else
export function orchestratorArgv(o: { sessionId: string; settingsPath: string; prompt: string }): string[] // exact D8 list, test line 94
export class TrialSetupStop extends Error { input: string; code: string }
export function restoreSnapshot(consumerRoot: string, snapshotDir: string): void // checks every sha before copying anything
export function checkLogin(consumerRoot: string, env: Record<string, string>): void // claude -p --model claude-haiku-5-5 --effort low --output-format json "Reply ok."; non-success -> TrialSetupStop input 'claude-login'
export interface TrialEnd { end: 'returned' | 'grace-kill' | 'time-limit' | 'no-result'; result: Record<string, unknown> | null; wall_seconds: number; cost: { total_cost_usd: number | null; complete: boolean } }
export function launchOrchestrator(o: { consumerRoot: string; evidenceDir: string; env: Record<string, string>; argv: string[]; statePath: string; limitMs: number; graceMs: number; pollMs: number; endWhen?: () => boolean }): Promise<TrialEnd>
export function forkCostCoverage(o: { parentModelUsage: Record<string, { inputTokens: number; outputTokens: number; costUSD?: number }>; parentOwnUsage: Record<string, { inputTokens: number; outputTokens: number }>; childUsage: Record<string, { inputTokens: number; outputTokens: number }> }): { covers_fork_children: boolean; fork_children_usd: number | null }
export function checkTrialReceipt(receipt: Record<string, unknown>): string[]
```
`launchOrchestrator`: resolve `argv[0]` on `env.PATH`, spawn with `env` as the complete environment (no `process.env` merge), cwd `consumerRoot`, stdin `/dev/null`, its own process group (`detached: true`), stdout streamed line by line to `<evidenceDir>/session.jsonl`. Poll `statePath` every `pollMs`. Segment end = phase `network-photo-gate` or later in blueprint order, or `endWhen()` true. After segment end, wait `graceMs` for exit with a `result` line (`end: 'returned'`), else SIGTERM the group, SIGKILL after 10 s, `end: 'grace-kill'`. Before segment end: wall `limitMs` reached means kill and `end: 'time-limit'`; exit with no `result` line means `end: 'no-result'`; exit with a result means `returned`. Cost complete only with a result line and `end: 'returned'`.
Use `Bun.spawn` or `child_process.spawn`. Use `parseBlueprintPhases` from `.claude/hooks/infrastructure/phase-actor` for blueprint order if it fits, else a fixed list of the six segment phases plus "anything else not in the segment and not before network-plan counts as past".
Prereqs landed: U1, U2, U3. Shared test resource: none (the test uses stub `claude` scripts). Do not start any real `claude` session.

## 5. Do-not, reasons and exceptions
- Do not edit any test file. A planned test that is wrong or stays red is a mismatch you return with the failing output. Exception: none.
- Do not change `satellite-trial-ledger.ts`, `satellite-trial-cases.ts` or `satellite-replay-consumer.ts` exports. Return a mismatch. Exception: a revised brief from A.
- Do not run a real `claude` session, `trial --record-snapshot` or a live trial. A runs those in wave 3 on the operator's login. Exception: none.
- Do not touch `check-satellite-live-replay.ts` or the full-replay behavior beyond the prefix extraction. Exception: none.
- No broad try/catch, no fallback, no silently ignored error. Parse JSON files once with explicit checks. No `.env` reads.
- Do not stop processes by pattern (`pkill -f`, `killall`). Kill only the child process group you spawned.
- Do not run `akrogon verify` or full suites.
Reasons restated: tests are locked after planning; wave-1 interfaces are shared contracts; live runs use the operator's login and are A's; the full replay is an existing consumer; pattern kills hit other leaves.

## 6. Ordered steps
1. Install deps: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.
2. `lib/satellite-trial.ts` pure parts: allowlist, env, argv, setup stop, restore, login, cost coverage, receipt check (criteria 1, 8).
3. `launchOrchestrator` (criterion 1, stub cases).
4. `trial-segment-guard.ts` (criterion 6).
5. Fixtures (criterion 7, limits.json `{ "measured_first_limit_minutes": 90, "cap_minutes": 90, "later_rule": "ceil10(2 * wall_minutes), capped at 90; none when the first trial reaches its limit" }`).
6. Runner routing, prefix extraction, `trial` flow, record-snapshot (criteria 3, 4, 5, 9).
7. AREA.md and usage (criterion 10).
8. Run all commands below. Commit once.
Advisory size: about 7 files, under 40 turns.

## 7. Commands
- `akrogon run-check --name u4-trial -- bun test ./.claude/hooks/tests/satellite-trial.test.ts`
- `akrogon run-check --name u4-wave1 -- bun test ./.claude/hooks/tests/satellite-replay-consumer.test.ts ./.claude/hooks/tests/satellite-trial-ledger.test.ts ./.claude/hooks/tests/satellite-trial-cases.test.ts`
- `akrogon run-check --name u4-replay -- bun test ./.claude/hooks/tests/satellite-live-replay-batch-phase.test.ts ./.claude/hooks/tests/record-satellite-write-stage.test.ts` (locate the exact paths with `fd` if these differ)
- `akrogon run-check --name u4-help -- bun .claude/workflow/scripts/run-satellite-live-replay.ts --help`
- `akrogon run-check --name u4-typecheck -- bun run hooks:typecheck`

## 8. Done-when, evidence and report
All commands exit 0, and the `--limit-minutes 91` refusal is shown by one run-check whose log shows the refusal (exit nonzero is expected there). One commit, message `feat(pilot-trials): orchestrator trial mode for the satellite segment`, no co-author line. Return the commit sha and cite every `check` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
