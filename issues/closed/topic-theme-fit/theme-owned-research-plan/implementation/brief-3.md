# Brief 3: U3 recorder record-topic-ownership.ts

## 1. Goal
`.claude/workflow/scripts/record-topic-ownership.ts`: one invocation builds a throwaway consumer from the committed revision, runs one prompt-only `claude -p` session that follows the new `discovery/topic-ownership` subroutine on the three-theme test network, then runs the real pool build and prospective draw outside the session, keeps the recording, writes a receipt on every run, and removes the consumer folder and its trust entry in the same process on success and failure. Plan decision D12 plus the implementation note (copied below).

## 2. Acceptance criteria
Planned test (committed, do not edit): `.claude/hooks/tests/record-topic-ownership.test.ts`. Its free cases must pass; its first case (committed receipt) stays red until the paid recording exists (unit U7), which is expected. Facts it asserts:
1. Usage: no args, `--grant` without `--max-budget-usd`, or `--max-budget-usd` other than `4` exit 2, create no `<root>/.temp/record-topic-ownership`, and leave `~/.claude.json` untouched.
2. The recorder prints a stdout line containing `evidence dir: <abs path>` with the path under `<root>/.temp/record-topic-ownership/` (root = the folder three levels above the script, `path.resolve(import.meta.dir, '../../..')`).
3. A throw from `createReplayConsumer` (after it wrote the trust entry): exit 1, the error message on stderr, `<evidence>/consumer` absent, the trust key `projects[<consumer root>]` removed from `path.join(os.homedir(), '.claude.json')`, every other entry kept.
4. A `SessionExitError` from `launchSkillSession` with cost `{known: true, subtype: 'error_max_budget_usd', total_cost_usd: 4.12}`: exit 1, message on stderr, consumer and trust key removed, and `<evidence>/receipt.json` = `{argv, outcome: 'cap-stop', subtype: 'error_max_budget_usd', total_cost_usd: 4.12, consumer_absent: true, trust_entry_absent: true, ...}` where `argv` is `buildArgv(launch)`: starts `claude -p`, `--model claude-opus-5-5`, `--effort medium`, `--max-budget-usd 4`, ends `--allowedTools Read Write Bash WebSearch WebFetch`, no `--dangerously-skip-permissions`.
5. Outcome mapping: success `completed` (subtype and total_cost_usd read with `sessionCost` from the session's result JSON, `'unknown'` when not known); `SessionExitError` with subtype `error_max_budget_usd` -> `cap-stop`; any other failure `failed`. `consumer_absent` / `trust_entry_absent` come from reading the filesystem and `~/.claude.json` after cleanup; if either is false the recorder exits 1.

## 3. Read first
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`
- `.claude/hooks/tests/record-topic-ownership.test.ts` (the preload mocks: `os` homedir, `createReplayConsumer`, `launchSkillSession`; the fixture copies only the recorder and symlinks `.claude/workflow/scripts/lib`, `.claude/skills`, `.claude/workspaces`, `.claude/hooks`, `node_modules`)
- `.claude/workflow/scripts/record-satellite-write-stage.ts` (pattern: `removeTrustKeys`, `cleanup` ~303-321, `os.homedir()`, consumer use) and `.claude/workflow/scripts/capture-analysis-validation.ts` (receipt shape)
- `.claude/workflow/scripts/lib/session-trace.ts` (`SkillLaunch`, `buildArgv`, `launchSkillSession`, `SessionExitError`, `sessionCost`; success writes stdout to `<consumer>/.temp/hook-capture/result-<sid>.json`)
- `.claude/workflow/scripts/lib/satellite-replay-consumer.ts` (`createReplayConsumer(evidenceDir, {claudeJsonPath})`, `acceptConsumerTrust`, `scriptEnv`, `seedFixtureNetwork` for staging pattern)
- `.claude/workspaces/seo/satellite-network/test/three-theme-network.test.ts` (how the network is staged and replayed; the network folder itself is written by unit U6 in parallel)

## 4. Changes and interfaces
Owned path: `.claude/workflow/scripts/record-topic-ownership.ts` only. Prerequisites: none. Shared resource: none (no paid launch in this unit).
Implementation constraints:
- Import only from `.claude/workflow/scripts/lib/`, `.claude/skills/`, `.claude/workspaces/`, `.claude/hooks/` (never a sibling script) and import `os` the way record-satellite-write-stage.ts does so the test's `os` mock reaches it.
- Args: `--grant <non-empty words>`, `--max-budget-usd 4` (string `'4'` exactly). Usage error -> stderr usage line, exit 2, before any filesystem write.
- Evidence dir `<root>/.temp/record-topic-ownership/<ISO time with ':' replaced>`; print `evidence dir: <path>`.
- Network: `NETWORK_ROOT = <root>/.claude/workspaces/seo/satellite-network/test/three-theme-network` with `control/satellite-network-config.json` (read `network_id`), `00-network/pool-observations.json`, `00-network/provider-observations.json`, `recording/`.
- `createReplayConsumer(evidenceDir, { claudeJsonPath: path.join(os.homedir(), '.claude.json') })`.
- Staging in the consumer copies files only, never spawns in it (the mocked consumer holds no scripts): config to `<consumer>/.spec/workspaces/seo/satellite-network/<id>/satellite-network-config.json`; planted observations and provider observations to `<consumer>/seo/satellite-network/<id>/00-network/`; `providers.json` there via imported `buildProviders(observations, config, { minProviders: 8 })` written with `stableJsonForHash`.
- Launch: `{ consumer: consumer.root, prompt, model: 'claude-opus-5-5', effort: 'medium', skipPermissions: false, allowedTools: ['Read','Write','Bash','WebSearch','WebFetch'], env: scriptEnv(consumer) or consumer.env, maxBudgetUsd: '4' }`. Prompt: read and follow `.claude/skills/arch-discover-providers/subroutines/discovery/topic-ownership.md` for network `<id>` with `network_config_path` and `output_path` (absolute consumer paths), scripts run from `.claude/skills/arch-discover-providers`, finish when the owned build exits 0 or the subroutine says stop, and end with a short list of any persona/keyword conflicts. One session, no relaunch.
- After a completed session, before cleanup: read the consumer's `pool-observations.json`; every array must start with the planted array element-for-element (else fail `observations prefix changed`); write `recording/appended-observations.json` (`{network_id, <key>: [appended entries]}` for every key with appended entries); copy `00-network/topic-ownership-judgments.json` to `recording/`; copy the session transcript to `recording/transcript.jsonl` (find where other recorders read it); write `recording/meta.json` `{source_revision: consumer.revision, recorded_at, capture_command, session_id, replay}`.
- Free replay outside the session (in a temp project root, using imported `main` from `build-pools.ts` and `previewSiteDraws`, the same way the criterion 4 test does): plain build, owned build with the judgments, then the not-live preview; `replay` = `{ plain_build_exit, owned_build_exit, draw_statuses }`. Write `recording/accepted-records.json` `[{record_id, site_id|null}]` for each appended `page_records` slug, site from the frozen `pools/topic-ownership.json` of the owned build. A failed replay is reported and exits 1, recording kept for review.
- `finally`: remove the consumer folder and the trust key (keep other entries), then check absence, then write `<evidence>/receipt.json` `{argv, launched, outcome, subtype, total_cost_usd, consumer_absent, trust_entry_absent, session_id?, evidence_dir}`; on `completed` also write it to `recording/receipt.json`. Setup failures write a receipt with `launched: false`, `argv: []`, subtype `'none'`, cost `'unknown'`.
- Errors print `error.message` to stderr and exit 1.

## 5. Do-not
- Do not launch a real session (no paid call in this unit; the test mocks it). Do not run the recorder without the test preload.
- Do not edit the test or any other file. Do not add retries or a second launch.
- Do not import sibling scripts in `.claude/workflow/scripts/`.
Reasons: the grant allows only U7's launches; tests are locked; the free test copies only the recorder. Exception: a revised brief from A.

## 6. Steps
1. Write the recorder.
2. Run the test; the four free cases pass, the committed-receipt case stays red (no recording yet).
3. Typecheck (`bun run hooks:typecheck` or the repo's tsc script covering workflow scripts; check package.json).
Advisory size: 1 file, under 15 turns.

## 7. Commands
First `bun install --frozen-lockfile --backend=copyfile`.
- `akrogon run-check --name u3-recorder -- bun test ./.claude/hooks/tests/record-topic-ownership.test.ts`

## 8. Report
Commit only your chunk (no co-author line). Return the commit id and:
Changed files and reasons:
Tests run:
Known limitations:
Unverified criteria:
