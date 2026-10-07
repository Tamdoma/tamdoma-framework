# Launcher proof on Claude Code 2.1.292

This proof replaces the reused 2026-10-05 proof, which ran on 2.1.289. Two leaves cite this proof: schema-machine-plan, and the G3 leaves that have a model-run done-criterion.

## Command

The proof uses `launchSkillSession` from `.claude/workflow/scripts/lib/session-trace.ts` at framework HEAD 09f8b8047. It is driven by `bun scratchpad/ac4a65fc702dbf5c1/run.ts` (R1) and `run2.ts` (R2), with `skipPermissions: false`. The launcher produced this argv:

```text
claude -p --output-format json --model haiku --effort low "Invoke the Skill tool with skill \"proof-launcher-probe\" and no args. Then reply with the exact line the skill returned." --allowedTools Skill
```

- **cwd:** the trusted consumer `/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer`.
- **settings.json:** byte-identical to the framework's file (`cmp`).
- **Environment:** `TAMDOMA_CAPTURE_HOOK_STDIN=1`, set by the launcher.

## Inputs

The probe skill was a temporary file at `.claude/skills/proof-launcher-probe/SKILL.md`. Its settings were:
- `context: fork`
- `argument-kind: positional`
- `allowed-tools: [Read]`
- `effort: low`
- `model: claude-haiku-4-5-20251001` in R1, changed to `claude-sonnet-5-5` in R2

The body tells the skill to use no tool and to reply only `PROBE-FACT: launcher-proof-2026-10-06`.

## Identity

Local Claude Code login of the operator's machine. No API key and no secret were used.

## Version

- Claude Code 2.1.292, recorded as `version` on every child transcript entry.
- Bun 1.4.2.

## Date

2026-10-06, 21:50 UTC.

## Result

### R1: child model Haiku 4.5

- The session exited 0 in 6.4 s. Session id: `14815a89-025a-4252-8449-91cddd7057ac`.
- There was one dispatch:
  - skill: `proof-launcher-probe`
  - tool_use_id: `toolu_01MUWonzW82BeFHWNrTnpGuE`
  - agent id: `aaba5a3a8ced7be4d`
  - child transcript: `~/.claude/projects/-home-ivan-Work-infra-tamdoma-framework--temp-proof-34b-consumer/14815a89-025a-4252-8449-91cddd7057ac/subagents/agent-aaba5a3a8ced7be4d.jsonl`
- The child model was `claude-haiku-4-5-20251001` and it replied with the probe fact.
- `checkChildTier` returned `{pass:false, failure:"effort-missing"}`. Haiku 4.5 transcript entries carry no `effort`, so a Haiku child can never pass the tier check.

### R2: child model Sonnet 5.5

- The session exited 0 in 6.2 s. Session id: `fbbabdbb-0cc2-4c17-b561-a62d6c706bec`.
- There was one dispatch:
  - agent id: `a289d72db35e65b76`
  - child transcript: `~/.claude/projects/-home-ivan-Work-infra-tamdoma-framework--temp-proof-34b-consumer/fbbabdbb-0cc2-4c17-b561-a62d6c706bec/subagents/agent-a289d72db35e65b76.jsonl`
  - dispatched at 21:50:41.697Z, stopped at 21:50:42.996Z
- The child model was `claude-sonnet-5-5` with effort `low`, and it replied with the probe fact.
- `checkChildTier` against `{model: claude-sonnet-5-5, effort: low}` returned `{pass:true, failure:null}`.

### Cost

The launcher does not return the `claude -p` stdout, so `total_cost_usd` was not observed.

| Run | Input | Cache creation | Output |
|---|---|---|---|
| R1 child (two assistant entries) | 9 | 16,898 | 134 |
| R2 child | 2 | 23,851 | 24 |

The parent sessions ran on haiku. Both runs together are estimated at well under $0.20.

## Cleanup

- The probe skill folder and `.temp/hook-capture/` were removed. Before the run, neither existed and `.temp` held only `live-judge`.
- Absence was read back with `ls`: both paths report "No such file or directory", and `.temp` again holds only `live-judge`.
- **Left in place:** the framework hooks rewrote the pre-existing `.spec/workspaces/trace/orchestrator/.hook-state.json` and its `.bak`. These are consumer hook state from earlier proof runs. They were not restored, because the framework Bash guard blocks `.spec` edits.
- The session transcripts remain under `~/.claude/projects/`.

## Limits

- **Positional probe only.** Handoff validation, slot claim, completion gates and batch-lane paths did not run.
- **Not a real framework skill.**
- **Consumer hooks may be stale.** The consumer's hooks come from its 2026-10-04/05 `git archive` build, not from the current HEAD.
- **Print mode only.**
- **No `!` page lines exercised.** The 2026-10-05 `Bash(bun:*)` finding is not re-proven on 2.1.292.
- **Haiku cannot be a tier-checked child.** Leaves that use `checkChildTier` must choose an effort-capable child model.
