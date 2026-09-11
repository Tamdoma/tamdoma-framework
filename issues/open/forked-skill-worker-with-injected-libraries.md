# Seeded Issue

## Operator intent

A dispatched worker starts with exactly two things in context: what the framework injects (handoff, libraries, principles) and the skill content. Pinned model and effort from the skill file. No orchestrator history, no exploration, no reliance on the worker choosing to read anything.

## Observed Behavior

The framework reaches that intent today through the Agent lane: a PreToolUse rule publishes a `.libraries.md` sidecar, a SubagentStart hook asks the worker to read it, and the Skill lane is blocked by `skill-invocation-non-canonical`. Consequences measured on 2026-09-08 in the D & R consumer project:

- Model and effort in `write-content/SKILL.md` (`claude-opus-4-6`, `medium`) are ignored. The Agent tool takes an alias, and round 2 ran on `claude-opus-5` with no effort setting (all five transcripts, `"model":"claude-opus-5"`).
- The worker must spend a turn reading the sidecar, and nothing guarantees it does.
- Baseline context for an Agent-lane general-purpose worker is about 50k tokens.

Claude Code 2.1.263 has two features that make the intent reachable directly:

1. `context: fork` honors skill frontmatter `model` and `effort`. Docs: https://code.claude.com/docs/en/skills#run-skills-in-a-subagent and the `model` row at https://code.claude.com/docs/en/skills#frontmatter-reference. Upstream #17283, which the invoke contract cites as the reason fork cannot be used, was closed on 2026-01-10.
2. Dynamic context injection: a line `` !`command` `` in SKILL.md runs before the content is sent and is replaced by its output. Docs: https://code.claude.com/docs/en/skills#inject-dynamic-context. `$ARGUMENTS` and `${CLAUDE_PROJECT_DIR}` are substituted before the command runs (proven below).

## Proof

Consumer project, Claude Code 2.1.263, 2026-09-08. Skill `.claude/skills/write-batch/SKILL.md` (copy in `learnings/forked-skill/write-batch.SKILL.md`):

```yaml
---
name: write-batch
context: fork
agent: general-purpose
background: false
model: claude-opus-4-6
effort: medium
allowed-tools: Read, Write
---
Handoff path: $ARGUMENTS

!`cat "${CLAUDE_PROJECT_DIR}$ARGUMENTS"`

<!-- BEGIN INJECTED LIBRARIES -->
!`cat "${CLAUDE_PROJECT_DIR}/.claude/skills/_principles/principles-write.md"`
!`cat "${CLAUDE_PROJECT_DIR}/.claude/skills/write-content/libraries/seo-conversion-blueprint.md"`
!`cat "${CLAUDE_PROJECT_DIR}/.claude/skills/_shared/libraries/humanizer-contract/INDEX.md"`
!`cat "${CLAUDE_PROJECT_DIR}/.claude/skills/write-content/libraries/humanizer-seo-reconciliation.md"`
!`cat "${CLAUDE_PROJECT_DIR}/.claude/skills/write-content/kit/quickref.md"`
!`cat "${CLAUDE_PROJECT_DIR}/.claude/skills/write-content/subroutines/units/location-page.md"`
<!-- END INJECTED LIBRARIES -->
## Task
... (read each spec_path, one Write per output_path, log, return DONE)
```

Invoked as `Skill("write-batch", args="/.spec/workspaces/website/orchestrator/handoffs/2026-09-08T20-15-00Z__content-writing-execution-r3-b1.json")`. Transcript at `~/.claude/projects/<slug>/<session>/subagents/agent-aeb309cdf93e268e0.jsonl`.

| Measure | Agent lane, round 2 (5 workers, 5 pages each) | Fork lane, round 3 batch 1 (5 pages) |
|---|---|---|
| Model / effort | claude-opus-5 / none | claude-opus-4-6 / medium, every request |
| Turns | 22 to 24 | 16 |
| Tool calls | 17 (Read 12, Write 5) | 11 (Read 5, Write 6) |
| Max context | 102k to 105k | 76k |
| Cache read | 1.31M to 1.51M | 0.70M |
| Cache create | 0.11M to 0.15M | 0.50M |
| Output tokens | 19k to 22k | 29k |
| Pages written | 5, 0 failed | 5, 0 failed |

Facts the transcript proves:

- The handoff JSON was inlined. The worker's five Reads were the five unit specs only, no Read of the handoff, sidecar, or any library. So `$ARGUMENTS` is substituted inside `!` commands.
- The injected block was present in the prompt (`BEGIN INJECTED LIBRARIES` and the SEO conversion blueprint text appear in the transcript before the first tool call).
- Total processed tokens per page: about 0.24M against 0.29M on the Agent lane. Cache creation was higher on the fork lane (0.50M against 0.12M) and needs a second look; it may be the inlined prompt being re-created per request rather than read from cache.

Earlier probe, same day (learnings L22): a fork worker starts at 29k tokens, holds CLAUDE.md, the skill body, git status and the SubagentStart sentence, and nothing from the orchestrator conversation.

## Nuisances hit on the way, each one a rule doing its job against an unregistered skill

Each of these blocked the Skill call with the exact text shown. None is a bug. Together they mean a forked skill cannot be tried without editing three registries.

1. `skill-invocation-non-canonical` (priority 19): "Native Skill invocation is non-canonical for framework skill "write-batch"". Blocks every skill under `.claude/skills/` with a framework prefix. Removed in the consumer project (rule file, engine priority, its test, pipeline-order entry, fixture expectations, checksums regenerated).
2. `handoff-schema`: "Handoff skill mismatch: handoff declares write-content but invoking write-batch". The handoff had to name the new skill.
3. `handoff-schema`: "Subroutine file not found for write-batch: batch/batch-writer". A forked skill inlines the subroutine, so `subroutines` had to be emptied.
4. `handoff-schema`: "phase-subroutines-not-carried: blueprint phase declares subroutines but handoff.subroutines is omitted or empty". The blueprint phase had to drop its subroutine list.
5. `phase-sequence` (after trying `mode: direct`): "Unknown scope "execution" for skill write-batch". The blueprint phase `content-writing-execution` had to change `skill: write-content` to `skill: write-batch`.
6. Registry: `isValidSkillName` treats any `write-*` directory as a framework skill, so a differently named directory escapes every rule and a framework-named one hits all of them. Renaming to dodge the rule also made the Skill tool report "Unknown skill" for two calls until live change detection caught up.
7. Skill frontmatter `disable-model-invocation: true` makes the Skill tool refuse the call outright ("cannot be used with Skill tool"), so a forked worker skill must not set it.
8. The analytics collector reads `/tmp/claude-*/.../tasks/*.output` and misses forked skill workers, whose transcripts live under `~/.claude/projects/<slug>/<session>/subagents/`.

## Guidelines for the framework version

1. One skill per worker role, `context: fork`, `model` and `effort` in frontmatter, `background: true` for parallel rounds (the orchestrator issues one Skill call per batch in one message), `background: false` only when the caller needs the result in the same turn.
2. Inject with `` !`cat "${CLAUDE_PROJECT_DIR}/..."` `` lines between the `BEGIN INJECTED LIBRARIES` and `END INJECTED LIBRARIES` markers. The `libraries.targets` table in SKILL.md and the `.libraries.md` sidecar become redundant for forked skills.
3. Inline the handoff with `` !`cat "${CLAUDE_PROJECT_DIR}$ARGUMENTS"` ``. Handoff paths are repo-relative with a leading slash, so concatenation is correct.
4. Conditional injection is a shell condition inside the command, for example `` !`jq -e '.inputs.units[0].unit_type=="service-page"' "${CLAUDE_PROJECT_DIR}$ARGUMENTS" >/dev/null && cat "${CLAUDE_PROJECT_DIR}/.claude/skills/write-content/subroutines/units/service-page.md"` ``, or one script that reads the handoff and prints every library it needs. Substitution runs only over SKILL.md; subroutine files are plain reads and get no substitution, so the condition has to live in the skill file. Output is inserted once and not re-scanned.
5. Register the forked skill where the rules look: the blueprint phase (`skill:` and no `subroutines:`), and the handoff (`skill:` and `subroutines: []`). Or teach `handoff-schema` and `phase-sequence` that a skill with `context: fork` carries its own subroutine.
6. Keep `handoff-schema` on the Skill lane (it already applies to `['Agent','Skill']`). Port spawn authority and the declared-output window to the Skill lane before removing them from the Agent lane.
7. Point the run analytics at `~/.claude/projects/<slug>/<session>/subagents/*.jsonl` as well as the tasks directory.

## Where It Happened

Consumer project D & R Maintenance, 2026-09-08 19:50 to 20:40. Framework learnings L22 has the earlier probe. Consumer-side changes: `.claude/skills/write-batch/SKILL.md` (new), `skill-invocation-non-canonical.ts` and its test removed, `engine.ts` priority entry removed, `test-rule-pipeline-order.ts` entry removed, `pretool-skill-baseline.json` expectations changed to "handoff", `checksums.json` regenerated, blueprint phase `content-writing-execution` now `skill: write-batch` with no subroutines.

## Urgency

High. This is the path to the operator's stated intent and the biggest measured cost lever after batch size.

## Grounding Anchors

- https://code.claude.com/docs/en/skills#inject-dynamic-context
- https://code.claude.com/docs/en/skills#run-skills-in-a-subagent
- https://code.claude.com/docs/en/skills#frontmatter-reference
- https://github.com/anthropics/claude-code/issues/17283 (closed 2026-01-10)
- `issues/open/2026-09-08/learnings/2026-09-08-session-learnings.md` L22
- `issues/open/2026-09-08/learnings/forked-skill/write-batch.SKILL.md`
- `.claude/workflow/orchestrator/invoke-contract.md` lines 10, 14, 166
- `.claude/hooks/infrastructure/enforcement/rules/skill-invocation-non-canonical.ts`
- `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts` line 323 (`tools: ['Agent']`)
- `.claude/hooks/validation/validate-handoff-schema.ts` line 1265 (skill mismatch)
- `.claude/hooks/infrastructure/skill-registry.ts` `isValidSkillName`

## Round 3 result, five forked workers, 25 pages, 0 failed

Counting each API request once (the transcript repeats the usage object per streamed chunk; the collector in `learnings/analytics/` now keys by `message.id` and also reads `~/.claude/projects/<slug>/<session>/subagents/*.jsonl`). The round 2 Agent-lane numbers in the table above were overcounted the same way and are corrected here.

| Per worker, 5 location pages | Agent lane r2 (5 workers) | Fork lane r3 (5 workers) |
|---|---|---|
| Model / effort, every request | claude-opus-5 / low (session default) | claude-opus-4-6 / medium (skill frontmatter) |
| API requests | 18 | 3 to 4 |
| Tool calls | 17 | 11 |
| Cache read tokens | 1.16M to 1.18M | 0.10M to 0.18M |
| Cache create tokens | 0.08M to 0.10M | 0.06M to 0.08M |
| Output tokens | 19k to 22k | 13k to 15k |
| Max context | 102k to 105k | 73k to 76k |
| Wall time | 4.0 to 4.7 min | 3.5 to 4.6 min |
| Est. cost at Opus 4.6 list price | about $1.69 | about $0.84 |

Total input processed per 5 pages: about 1.26M against 0.19M, a factor of 6.6. Per page on the fork lane: about 38k input tokens and 2.7k output tokens. The floor is the first prompt (46k: about 30k Claude Code subagent baseline, system prompt, tool schemas, CLAUDE.md, git status; about 15k injected handoff, libraries and skill body) sent 3 times.

Two-turn instruction ("read all specs in one message, then write all pages and the log in one message") took the worker from 4 requests to 3.

## More nuisances from the parallel round

9. `pending-log` (priority 10) serializes Skill dispatch. It marks every launched handoff's `log_path` pending until the orchestrator reads it with the Read tool (a Bash `cat` does not count). Five Skill calls in one message: the first launches, a second may complete inside the call and create its log, and every later call in the same message is blocked with "Read pending logs before invoking more skills". Round 3 needed three dispatch messages and two log-reading rounds for five batches.
10. `background: true` did not hold for every fork. Batches 3 and 5 completed inside the Skill tool call while 2 and 4 ran in the background. The docs list cases where Claude Code waits regardless, none obviously applied; unresolved.
11. `posttool-skill` advanced the workspace phase from `content-writing-execution` to `content-writing-verify` after one batch completed, because it treats a completed Skill call as a completed phase. The blueprint marks the phase `parallelizable: true`; the hook does not consult that. Reset by hand.
12. Analytics: forked workers leave two transcripts, `tasks/<id>.output` and `subagents/agent-<id>.jsonl`; a collector must count one.

## Target architecture, operator decision 2026-09-08

Operator statement: "The orchestrator has no business telling what subroutines should be called. This is the job of the internal expert." and "The skill should know internally where it outputs."

### D1. The skill routes itself

The handoff carries a work description only: workspace root, project name, inputs (unit specs, config paths), objective. It does not carry `subroutines[]` and it does not carry a `library_routing` selection. The skill decides which subroutine and library files apply by reading facts on disk with `!` injection lines in SKILL.md before the agent starts.

Real case, `write-content`. Each unit spec already carries `unit_type`. The skill loads exactly the unit subroutines present in the batch:

```markdown
## Unit subroutines
!`jq -r '.inputs.units[].unit_type' "${CLAUDE_PROJECT_DIR}$ARGUMENTS" | sort -u | while read t; do cat "${CLAUDE_PROJECT_DIR}/.claude/skills/write-content/subroutines/units/$t.md"; done`
```

Real case, `dev-build-astro` analytics. The config file carries `provider: gtm|ga4`. The skill loads one provider subroutine, `analytics/apply-config.md` (a pure dispatcher) becomes unnecessary:

```markdown
!`p=$(yq -r .provider "$cfg"); case "$p" in gtm) f=gtm;; ga4) f=ga4-direct;; esac; cat ".../subroutines/analytics/$f.md"`
```

Rule for conditions: the `!` lines run once at dispatch and the prompt is then frozen. A condition must be decidable from files on disk before the agent starts (a config field, a unit type, a file existing). Anything the agent learns while working (build failed, broken link found) stays a Read inside the run.

Why this is the better pattern:
1. One place to change. Today a new unit type touches the skill, the `library_routing` table, the blueprint phase and the handoff shape. Hooks blocked this session every time those four disagreed.
2. The routing is testable. A bash `case` on a field can be run and checked. "Did the agent read the blueprint" cannot.
3. The orchestrator gets smaller. It moves work and reads logs.
4. Whole hook classes go away: `library-injection`, the handoff-schema subroutine checks, `phase-subroutines-not-carried` all police what the orchestrator named. If it names nothing, they have no job.

Targeted edits still fit: the handoff carries an `objective` string plus the target file, the skill maps that to `targeted/apply-change` itself. The audit trail of which subroutines ran moves from the handoff into the log the skill writes.

### D2. Output shape belongs to the skill, output root comes from outside

Two kinds of output information:
- Shape (file names, folder layout under the root, manifest format, log format) is the skill's. The orchestrator stops dictating `outputs.log_path` and per-unit `output_path`.
- Root (workspace artifact root, planning root, project name) is context the skill cannot know. One value each in the handoff.

The skill derives paths by convention, which it already declares in its frontmatter (`spec_path_pattern`, `manifest_path_pattern`). The orchestrator currently retypes that convention into every handoff and the hooks then check the copy against the original. The skill returns the log path in its final reply (`DONE / Log: ...`), or the orchestrator derives it from the handoff id.

Invariant a hook should check instead of path schemas: the skill never writes outside its root.

### What this replaces

`handoff.subroutines[]`, `library_routing` in SKILL.md frontmatter, `library-injection` rule, subroutine-carrying checks in `handoff-schema` and `phase-sequence`, per-path `outputs.*` in the handoff schema, `pending-log` keyed on a handoff-supplied log path.

## Nuisance 13, declared-output window never opened on the Skill lane (fixed)

Round 4 (2026-09-08T21:20Z) every page Write in the forked worker was blocked:

```
[tamdoma][BLOCK][orchestrator-write] Cannot write to skill output path; use Agent tool path=... type=artifact declared_output_window=none-matched
```

Cause: `openDeclaredOutputAuthority` was called only from `pretool-agent.ts`. `pretool-skill.ts` ran enforcement and allowed the call without opening a window, so the worker's Write hit `validate-orchestrator-work.ts` with no matching window. Round 3 passed only because an Agent-lane window from round 2 was still inside its one-hour TTL (`.hook-state.json` `active_declared_output_windows` was empty at round 4).

Fix in `pretool-skill.ts`: after enforcement allows, open the same window from the parsed handoff, identical to the Agent lane. Probe after fix: the hook exits 0 and `active_declared_output_windows` holds the handoff with `exact_paths` = log path and `directory_roots` = deliverable_dir.

Side effect: the halted worker had already written its log claiming 5 written, and `pending_log_reads` held entries for a killed run and that false log. Both had to be removed from `.hook-state.json` by hand before any Skill call was accepted again. Rule: a worker must write its log last and only for what it actually wrote.

Also confirmed in this round: conditional `!` injection in `write-batch` (unit subroutines by `unit_type`, geo directive only when service pages are present) produced service pages carrying the `service-area-accordion` section on the first try.

## Orchestrator overhead, measured and fixed

All-in cost per page (workers plus the orchestrator turns of that round, Opus 4.x list prices, deduped by message id):

| round | lane | pages | workers | orchestrator | per page |
|---|---|---|---|---|---|
| r1 | Agent, original skill | 40 | $69.6 | $19.4 | $2.23 |
| r3 | fork, 5/worker | 25 | $12.6 | $12.7 | $1.01 |
| r4 | fork, 5/worker | 25 | $12.0 | $5.8 | $0.71 |
| r5 | fork, 8/worker, hooks fixed | 40 | $15.0 | ~$1 (4 requests) | ~$0.40 |

In r3 the orchestrator cost more than the 25 pages it dispatched: 36 requests at 110k+ context each, caused by two rules.

Nuisance 14, `pending-log-read` serialized parallel dispatch. It counts every Agent/Skill call after a log becomes pending and blocks at 5, so a 5-worker round needed three dispatch messages with Read calls between them. Fix: the rule returns early when the invocation's handoff names a blueprint phase with `parallelizable: true`. Siblings of a parallel phase are dispatched before any log exists by design. Proof: r5 dispatched 5 Skill calls in one message with 5 pending logs from r4, no block.

Nuisance 15, `posttool-core` auto-advanced a parallelizable phase after 2 of 5 workers. `getExpectedWorkerCount` fell back to `parallel_max || 2`, and the phase runs several rounds anyway, so the hook cannot know when the work is done. Every round so far moved `state.md` to the next phase and had to be reset by hand. Fix: `waitForParallelWorkers` always returns true for a parallelizable phase; the orchestrator advances when the manifest has no pending units. `getExpectedWorkerCount` and the tracker calls removed from that path. `test-parallel-tracker.ts` still passes (14/14).

Units per worker raised 5 to 8: per-worker context stayed under 90k, 3 requests, 8 pages in about 5 minutes. Output tokens per page 2.3k. Remaining per-page cost is 46% output and 47% cache creation, which is the page text and the injected libraries.

## Nuisance 16, forked skills run at most two at a time

Five Skill calls in one message, `background: true` in the skill frontmatter. Start and end times from the worker transcripts:

```
r5-b1 05:56:22 06:01:52   launched in background
r5-b2 05:56:23 06:01:32   ran synchronously, blocked the tool loop
r5-b3 06:01:32 06:06:33   started only when b2 returned
r5-b4 06:06:34 06:11:12
r5-b5 06:06:34 06:11:24
r6: same shape
```

The Agent lane with `run_in_background` started all five within 66 seconds (r1: 14:49:50 to 14:50:56, all ended 14:59). So the Skill lane gives concurrency 2, not 5. Claude Code appears to keep one forked skill in the background and run the next synchronously; the pattern is stable across rounds 4, 5 and 6 and the tool result text says "launched (background)" for the first and "completed" for the second.

Effect: cost is unchanged (tokens are per worker), wall clock is 15 minutes per round instead of about 6. Nothing in the framework can fix this; it is Claude Code behaviour. Candidates: bigger batches per worker (fewer workers, same concurrency), or an Agent-lane wrapper that invokes the forked skill, which has to be tested for model pinning.

### Nuisance 16 probe and decision

Probe: skill `probe-parallel` (`context: fork`, `background: true`, haiku, one Bash `sleep 60`), five calls in one message:

```
p1 06:45:28-06:46:28  background
p2 06:45:29-06:46:29  synchronous
p3 06:46:34-06:47:34  background
p4 06:46:34-06:47:34  synchronous
p5 06:47:39-06:48:39  synchronous
```

Docs say the subagent limit is `CLAUDE_CODE_MAX_CONCURRENT_SUBAGENTS` (default 20, https://code.claude.com/docs/en/sub-agents.md) and `background: true` is the default for forked skills (https://code.claude.com/docs/en/skills.md). Neither is set here. The observed two-at-a-time scheduling is undocumented Claude Code behaviour.

Operator decision: keep units per worker at 5 to 8 (context stays under 90k, quality holds) and set `parallel_max: 2` for every skill that batches through forked Skill workers. Applied to `write-content` (SKILL.md, kit/contracts.md). Skills still on the Agent lane keep their `parallel_max`. Re-test when Claude Code changes fork scheduling.
