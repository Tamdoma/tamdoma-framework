# Map C: effort-guard-false-blocks

Code read from origin/main d0e9191a4. Line numbers are from that commit.

## 1. Root causes

### #67 / #71: host-version-unknown on every dispatch

Root cause: the guard requires the transcript entry for the call it is gating, and the host writes that entry after the call finishes.

- `pretool-skill.ts:240` calls `findRunningVersion(transcriptPath, sessionId, toolUseId)`.
- `transcript-host.ts:58-60` accepts only an `assistant` entry whose content holds this `tool_use_id`. `transcript-host.ts:71-78` polls 3 s and returns `unknown`.
- `effort-guard.ts:129-130` turns `unknown` into the `host-version-unknown` block. The block fires after the env, cap and pin checks, so it hits every otherwise valid dispatch.
- The fix line "restart the Claude Code session" (`pretool-skill.ts:74`) cannot help. A restart does not change write ordering.

Verified (2026-09-27, host 2.1.280, this session's transcript `~/.claude/projects/-home-ivan-Work-infra-akrogon/0de76d06-….jsonl`):
- A Bash tool call grepped its own transcript for a nonce in its own command while it ran. Count was 0. The file mtime was 14:50:01Z, earlier than the assistant message's own `timestamp` 14:50:47Z.
- After the tool returned, the count was 2: the assistant entry (`timestamp` 14:50:47Z, `version` 2.1.280, `stop_reason` tool_use) and the tool_result entry (14:51:01Z).
- So the assistant entry that holds a tool_use is not on disk while the tool runs, which is after PreToolUse. The entry's `timestamp` is the message time, not the write time. That explains the 3 s gap the reporters saw: entry timestamp, then block time equal to the poll budget.
- Docs (hooks page, read 2026-09-27): "The transcript file is written asynchronously and may lag the in-memory conversation, so it may not yet include the current turn's most recent messages when a hook fires." The docs do not promise the current tool_use entry is ever present during PreToolUse.

Not verified: the reporters' own sessions and whether compaction or `--continue` changes the `sessionId` filter. In my transcript all 111 entries carry the payload session id, so the filter is not the cause here.

Same class, one dispatch later: `pretool-skill.ts:110-116` waits 3 s for the inline interval to close at "this call's tool_use". That entry is also not on disk, so every inline completion reconciles one Skill call late and every framework Skill PreToolUse with a pending inline entry burns 3 s first.

### #85 hook item 1: sync fork flagged `unverified` / `incomplete-transcript`, source `early-stop`

Root cause: fork completeness is read from the child transcript at hook time, and that file lags too.

- A fork that completes inside the Skill call fires SubagentStop before PostToolUse. `subagentstop-skill.ts:57-67` finds no bound dispatch and holds the stop.
- `posttool-skill.ts:157-184` drains it, waits up to 5 s (`waitForForkComplete`, `effort-evidence.ts:392-409`), then builds fork evidence.
- `effort-evidence.ts:278-281`: last assistant entry not `end_turn` → `incomplete-transcript` → `unverified` (`effort-guard.ts:154`).
- `unverified` writes an `effort_failures` entry (design, skill-completion path), and `verification-gate-failure.ts:49-66` blocks every later Skill spawn that is not a re-run of that exact dispatch.

Verified: 39 of 40 recent local subagent transcripts end with `stop_reason: end_turn` once finished, so the check is sound on a settled file. Not verified: the child's final entry landing after the 5 s window in the reporter's runs. Given the main-transcript result above, that is the expected ordering, not a fluke.

### #85 hook item 2: reconcile re-flags a finished dispatch

Root cause: the reconcile CLI targets evidence records, not outstanding failures.

- `effort-evidence-reconcile.ts:212-214` adds every dispatch whose latest evidence record is `unverified`, whether or not its failure was cleared or its dispatch finished.
- `effort-evidence-reconcile.ts:230-241`: rebuilds from the persisted transcript. A truncated transcript stays `unverified`, and `writeFailure` (`:133-142`) re-creates the `effort_failures` entry. Manual clearing is undone on the next run, forever.

### #85 hook item 3: `logs/dev/` rejected

Root cause: the logs lane pattern names a category, and `dev` is a skill prefix, not a category.

- `validate-spec-path.ts:288` matches `.spec/<category>/logs/<skill>/<date>-<task>.md` and extracts `<category>`.
- `validate-spec-path.ts:616-622` blocks when the category is not a known one. Known categories are `development`, `design`, etc. (`:82-86`). `PREFIX_TO_CATEGORY` (`:11-20`) maps `dev → development` only to build that list.
- Nothing on origin/main tells anyone to write `logs/dev/`. `git grep logs/dev/` over skills and workflow docs finds no hit; skills use `logs/development/`. The block is doing its job on a handoff authoring mistake.

## 2. What the host-version check protects, and whether it is still needed

The check exists for one reason (design Y2-A): Opus 5.5 needs host 2.1.280 (model-config docs, read 2026-09-27: "Opus 5.5 requires Claude Code v2.1.280 or later"). An old session that stays open after `claude update` would run skills pinned to `claude-opus-5-5` on a host that does not know the id.

What actually happens below the floor is only partly documented. Docs say an unrecognized model string is rejected for `/model`; for skill frontmatter they say an excluded model is ignored and the skill runs on the session model. Either way the run does not produce `claude-opus-5-5` in its transcript, so the post-run evidence check already catches it as `mismatch` (`effort-guard.ts:157-165` compares model and version on every assistant entry). The pre-dispatch version check only saves the cost of that one wasted run in a stale session.

The check is not needed at PreToolUse. The information it wants is also available without the transcript: the hook inherits the parent environment, and on 2.1.280 that includes `CLAUDE_CODE_EXECPATH` (the running binary, `<path> --version` printed 2.1.280), `CLAUDE_PID` (`/proc/<pid>/exe` resolves to the same binary) and `AI_AGENT=claude-code_2-1-280_agent`. None of these three are in the env-vars doc; only `CLAUDECODE` is documented. They are real but unpromised.

## 3. Material forks

### F1. Where does the guard get the running host version at PreToolUse?

- O1 (recommended): nowhere. Drop `host-version-unknown` and `host-version-below-floor` from `evaluateDispatch`, delete `transcript-host.ts`, and keep the version floor only in `classifyEvidence`, which reads finished transcripts. Preflight keeps `installed_version` from `claude --version`. This removes the problem class: no hook reads the transcript for the call it is gating. Cost: a stale session wastes one run before the evidence mismatch stops it. Pitfall: this reverses design Y2-A; the operator has to retake it. `HOST_VERSION_FLOOR` stays for evidence.
- O2: read the version from the hook environment (`CLAUDE_CODE_EXECPATH --version`, or `/proc/$CLAUDE_PID/exe`). Keeps the pre-run block. Pitfalls: undocumented variables, Linux-only for `/proc`, a 5 s spawn inside an 8 s hook, and an in-place `claude update` (non-mise install) can make the path report the new version for an old running process.
- O3: keep the transcript read but accept the latest version-bearing entry of this session. Pitfall: the resumed-session case the original brief built the filter for; it guards a symptom and keeps the 3 s poll.

Whatever is chosen, fix the inline reconcile poll at `pretool-skill.ts:109-116` too. Waiting for this call's own entry never succeeds; either drop the wait or close the interval on the previous Skill call's entry.

### F2. What does an `unverified` evidence record do?

This fork covers #85 items 1 and 2 together, because reconcile re-flagging is the same rule applied twice.

- O1 (recommended): `unverified` is pending, not a failure. Only `mismatch` writes an `effort_failures` entry, in `skill-completion.ts`, `pretool-skill.ts:149-156` and `effort-evidence-reconcile.ts:133-142`. `unverified` still records evidence and defers progression; the next Skill PreToolUse and the CLI upgrade it once the file settles. Reconcile then has nothing to re-flag. Pitfall: N3-A says missing evidence "is never a pass". It still is not a pass for progression, but it no longer blocks unrelated dispatches; the operator has to confirm that reading.
- O2: keep `unverified` blocking but make reconcile target only outstanding `effort_failures` plus pending inline entries, and lengthen the fork wait. Pitfall: lengthening waits chases the lag instead of removing it, and hook timeouts are 8 s.
- O3: read fork completeness from `last_assistant_message` in the SubagentStop payload instead of the file (the docs' own advice for current-turn text). Pitfall: it proves the run ended, not the model or effort; those still need the file, so evidence would still be `unverified` at hook time.

### F3. Accept `logs/dev/` or leave the block?

- O1 (recommended): leave the rule. Fix the handoff. Confirm the block message names `development` as the correction (`suggestAgentCorrection`, `validate-spec-path.ts:498-505`, not read in full). No hook change.
- O2: accept skill prefixes as category aliases in the logs lane. Pitfall: two spellings for one lane forever, and every path consumer would need the same alias.

## 4. Sources

- https://code.claude.com/docs/en/hooks, read 2026-09-27. Transcript lag sentence quoted above. Common fields: `session_id`, `transcript_path`, `effort.level`, `tool_use_id`. No version field. Hooks inherit the parent environment.
- https://code.claude.com/docs/en/model-config, read 2026-09-27. Opus 5.5 floor 2.1.280; unrecognized model id rejected; excluded skill model falls back to the session model.
- https://code.claude.com/docs/en/env-vars, read 2026-09-27. Only `CLAUDECODE` is documented as set on subprocesses.
- https://code.claude.com/docs/en/skills, read 2026-09-27. Forked skills run in the background by default; `background: false`, `-p`, and a same-skill overlap make the call wait. Nothing on SubagentStop ordering.
- Local: this session's transcript experiment (section 1) and 40 recent subagent transcripts under `~/.claude/projects/*/*/subagents/`.
- GitHub #67, #71, #85: no comments beyond the bodies. I did not search the anthropics/claude-code issue tracker for transcript write ordering.

## 5. Off route

- #85 anonymizer items 1-5 (`dev-anonymize-dom`). Separate chart.
- Skill pins and slot pools (`opus-effort-pins`), and the satellite generator.
- The local checkout's 41-commit drift and uncommitted operator changes.
- Session-lease and phase-advance code that landed after the guard; nothing here touches them.
