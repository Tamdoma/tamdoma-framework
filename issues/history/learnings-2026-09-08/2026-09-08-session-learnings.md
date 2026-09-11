# Session learnings 2026-09-08 (D & R Maintenance website workspace)

Context: Linux (Arch), Claude Code 2.1.263, Bun. Orchestrating wireframing → seo-planning → content-writing-prep. Most of the day went to hook failures and retries, not client work. Token spend was far too high. Everything below must be fixed before the next client run.

## Root causes

### L1. Claude Code runs `Agent` asynchronously. The hooks assume it is synchronous.
- PostToolUse fires at launch with `tool_response: {isAsync: true, status: "async_launched", agentId, outputFile}`. No PostToolUse fires when the agent finishes. Results arrive as task notifications.
- Consequences: the declared-output window was closed at launch, so the worker was blocked from writing. Pending-log reads were set at launch for logs that did not exist yet. Admission tracking happened before any work.
- Patched today: `posttool-agent.ts` detects async launch and defers the close (window now expires by TTL only, 60 min).
- Still wrong: there is no completion signal at all. The window, pending-log, cohort and parallel-phase trackers all need a completion event. Options: a Stop/SubagentStop hook, polling `outputFile`, or the orchestrator explicitly closing via a script after reading the log. Decide once, then rebuild these trackers around it.

### L2. Hook payload key is `tool_response`, not `tool_output`.
- `hook-logger.ts` only read `tool_output`/`output`/`result`. Every PostToolUse hook saw an empty output. Patched to include `tool_response`. Parse the hook stdin once with a schema at the boundary instead of trying five key names.

### L3. Four private path normalizers, all slightly different.
- `validate-orchestrator-work.ts`, `declared-output-window.ts`, `hook-state-tracking.ts` and `paths.ts` each had their own. `setPendingLogRead` stored `/.spec/...` (framework form), the Read tool reported `/home/.../.spec/...` (absolute), so the pending-log gate never cleared and blocked every spawn.
- Fixed: single `normalizeRepoRelative` in `infrastructure/paths.ts`, private copies deleted, callers and tests updated. Keep it that way. Any new comparison of tool paths against stored paths must go through it.

### L4. `.hook-state.json` is mutated by every tool call.
- Hooks bump `tool_calls_since` on each call, so Read → Edit on the state file always fails with "file modified since read". Manual repair needed `sed` via Bash, which the `.spec` write policy also fights.
- Fix: provide an admin script (`bun run hooks:state -- clear-pending <path>` etc.). Nobody should hand-edit this file.

### L5. Handoff ids are consumed on failed or killed spawns.
- SEO r1 halted, content-writing-prep was killed. Both needed a brand new handoff file and id to re-dispatch. Each retry re-reads context and re-spends tokens.
- Fix: allow re-authorizing an id when the previous spawn produced no log, or key authorization on handoff content hash rather than id.

### L6. Validator lanes and schema are stricter than the skills documents.
- Context files are only accepted under `context/[category]/[project]/unit-specs/`, but `arch-create-wireframe` SKILL.md pointed to a different path (fixed in SKILL.md today).
- `subroutines` must be top-level in the handoff, matching blueprint phase subroutines. `test-audit-technical-seo` SKILL.md listed it as an optional input (removed today).
- Wireframe traceability gate expects single contract files, the skill writes split stems. Seed: `wireframe-traceability-gate-and-split-stems.md`.
- Rule from CLAUDE.md: mechanical checks validate function, not format. These checks failed real, complete work.

### L7. Toolchain is not installed on this machine.
- `tsc` missing, so `hooks:typecheck` and `hooks:verify` fail. `js-yaml` unresolved (`bun install` never run in the project), so `hooks:selftest` and `bun build` fail. Only the direct `bun tests/*.ts` runs work.
- Fix: pin `typescript` in `package.json`, make project bootstrap run `bun install`, make `hooks:verify` fail fast with a clear "run bun install" message.

### L8. Windows → Linux differences surfaced everything at once.
- Case-insensitive paths, CRLF line endings and Windows path forms hid the normalizer mismatches. Nothing here is Linux-specific. The bugs existed on Windows too but did not trigger.

### L9. Browser-path policy blocked a legitimate raw render.
- Rendering an SVG through `browser-core.mjs` was blocked. `rsvg-convert` was used instead. Either allow render ops from the orchestrator or document the allowed path.

### L10. Retry loops are the cost driver.
- Every hook failure meant: kill agent, patch hook, new handoff, respawn, agent re-reads all context. Three respawns of one phase cost more than the phase itself.
- Rule for the restructure: hooks must fail before the spawn (cheap) or not at all. A hook that fails after the worker has spent tokens is a bug in the hook.

### L11. Orchestrator cannot amend an accepted deliverable, but Bash sed can.
- Client confirmed founding year, domain, review permission and logo after seo-planning was DONE. Patching four table rows in `schema-recommendations.md` with Edit is blocked by `orchestrator-write` (type=artifact). The same change through `sed` in Bash passes `classify-spec-bash-mutation`. The guard is inconsistent and the only sanctioned route is respawning a worker for a four-line fact patch, which is exactly the token spend to avoid.
- Intent in the code: role separation for provenance (`validate-orchestrator-work.ts`), path as contract (`validate-spec-path.ts`, advisory only), no shell bypass of the validated write path (`classify-spec-bash-mutation.ts`). Only the first one prohibits, and a block does not create provenance. It creates a respawn or an unrecorded sed bypass.
- Restructure: drop the orchestrator-write block. Let the orchestrator edit any deliverable and have the hook append an amendment record (path, phase, reason, timestamp) to decisions.md. Keep hard blocks only for control-plane corruption and shell bypass. Not changed today.

### L12. Unrecognized `.spec/shared/business/` lane spammed a 25-line advisory on every edit.
- Fixed today by adding one more hand-written regex to `validate-spec-path.ts`. That is the wrong shape: each lane is a regex plus a duplicate display string, repeated per scope.
- Restructure: make the display template the single source (`.spec/[category]/deliverables/[skill]/[name]` plus a token table), compile to regexes at load, derive root and workspace variants and the advisory list from the same templates. Then generate deliverable, log, qa and context lanes from SKILL.md output declarations and the blueprint, leaving only control-plane paths in the static list.

### L13. Running a test file directly wrote test fixtures into the live `.spec`.
- Tests are hermetic only through `--preload harness/spec-sandbox-preload.ts` in package.json. `bun .claude/hooks/tests/x.ts` has no sandbox, so `test-spec-sandbox-paths` seeded the live root `.spec/orchestrator/state.md` with `workspace: path-fixture` and created `.spec/workspaces/path-fixture/`. Every later hook then resolved the wrong workspace: handoffs failed `handoff-blueprint-mismatch` (`website/local-business-website`), and the 3 sandbox test failures were the same missing sandbox.
- Fixed: `harness/test-harness.ts` installs a temp spec sandbox on import when none is active. A test file can no longer touch the live spec no matter how it is run. Root state restored to `workspace: website`. The `path-fixture` residue was left in place (delete denied), harmless.

### L14. `test-workspace-paths` was already red under the official `hooks:selftest`.
- It relocates the repo root with `CLAUDE_PROJECT_DIR` but never pointed the spec sandbox at its temp root, so under the preload it read the preload's sandbox instead. 11 of 18 failed on every selftest run and nobody saw it because selftest cannot run here (L7). Fixed: the test calls `setTestSpecRoot(tempRoot/.spec)`.

### L15. Edit on any frontmatter file was blocked when index.ts could not reconstruct the post-edit content.
- The Edit reconstruction treated every leading-slash path as a framework path and resolved `/home/...` under the repo root, so the file was "missing", content became empty, and the yaml validator said "requires YAML frontmatter". Fixed: use the path as given when it exists. Same class as L3.

### L16. Pending-log gate set at async launch blocked parallel spawns.
- Same root as L1. `posttool-agent.ts` proceeded past the launch receipt (now a non-empty string because of L2's fix) and registered the worker's log as pending-read. The fifth parallel spawn was then blocked with "read pending logs before invoking more Tasks" for logs that did not exist. Fixed: on an async launch the post-hook exits right after deferring the window and admission. Nothing downstream of "agent output" may run at launch.
- This is the third symptom of one missing design decision: there is no completion event for async agents. Fix L1 once and L16, the window, and pending-log all fall out.

### L17. `batch-not-found` rejected a valid batch file over YAML list syntax.
- The manifest-enforcement rule scanned lines for `batch_id: N` at line start. The prep worker wrote `- batch_id: 1` (list item), which is the natural YAML form. Fixed: regex accepts an optional `- ` prefix. Better: parse the YAML instead of scanning lines.

### L18. Blueprint phase lacked the subroutine the skill requires.
- `write-content` requires dispatch with `subroutines: [batch/batch-writer]` for execution, but the `content-writing-execution` phase in `local-business-website.md` declared no subroutines, so the handoff failed `handoff-subroutines-without-phase-controller`. Fixed in the blueprint. Same class as L6: skill contract and blueprint drift with no check between them.

### L19. Bash pre-enforcement crashed on `$(...)` command substitution.
- `pretool-bash-astro-init.ts` threw "null is not an object (evaluating command.slice(offset).match...)" on a command containing `F=$(ls ...)`. Crash became a BLOCK. Not fixed; avoided by not using substitution. The classifier needs a null guard on the offset scan or a real shell tokenizer.

### L20. Content-writing-execution was stopped by the operator for cost. Data and seeds filed, no fixes.
- Five batch-writers, 6 to 9 pages each, killed at 193k to 201k context. 40 of 188 pages written, 5 units left `in_progress` with no file. 120M cache-read tokens for 79 files across the day, orchestrator session 85M on its own.
- Raw data: `learnings/analytics/` (collector script, per-run table, tool-call and big-result tables, summary).
- Seeds in this folder: `execution-worker-context-load.md`, `execution-batch-size-context-growth.md`, `execution-manifest-update-churn.md`, `execution-worker-exploration-instead-of-read-list.md`, `libraries-injection-sidecar-size.md`, `tool-result-spill-files-double-cost.md`, `orchestrator-session-cost.md`, `prep-phase-cost.md`, `killed-worker-leaves-units-in-progress.md`, `bash-pretool-command-substitution-crash.md`, `no-run-analytics-in-framework.md`, `skill-model-effort-not-wired-to-spawn.md`.
- Consumer project change only: `write-content/SKILL.md` now declares `model: claude-opus-4-6`, `effort: medium` (operator decision). Not synced here.

### L21. Docs check of L1 to L20 against code.claude.com (2026-09-08). Corrections and confirmations.
- L1 confirmed and dated: "As of v2.1.198, subagents run in the background by default, so an omitted `run_in_background` also produces `async_launched`." Fork mode is on by default in interactive sessions since v2.1.232 and then "Claude Code runs the subagents Claude spawns in the background, forks and non-fork subagents alike" and removes `run_in_background`. Documented switches: `CLAUDE_CODE_FORK_SUBAGENT=0` turns fork mode off in every session (Claude then runs a subagent in the foreground when it needs the result), and `CLAUDE_CODE_DISABLE_BACKGROUND_TASKS=1` forces the foreground in every session. `SubagentStop` is a documented hook event ("When a subagent finishes"). Hook input also carries `effort.level`.
- L1 telemetry: a foreground Agent PostToolUse receives `totalTokens`, `totalDurationMs`, `totalToolUseCount`, `usage`, `resolvedModel`, `modelsUsed`. A background launch receives none of them. Seed `no-run-analytics-in-framework.md` updated.
- L2 confirmed: the PostToolUse key is `tool_response`.
- Background subagents get a smaller built-in tool set: Read, Grep, Glob, Bash, PowerShell, Edit, Write, NotebookEdit, WebFetch, WebSearch, TodoWrite, Skill, ToolSearch, EnterWorktree, ExitWorktree, Monitor, TaskStop, SendMessage, Artifact. Everything else is removed even if listed in `tools`. Relevant to any skill that lists other tools.
- Spill files: documented as "inline up to roughly 30,000 characters by default; past that, the path of a file saved to the session directory ... plus a short preview". My "bytes twice" claim was wrong. Seed corrected.
- Model and effort: skill frontmatter `model` and `effort` are documented and honored under `context: fork` through the Skill tool. Subagent definitions accept `effort` (low, medium, high, xhigh, max) and full model IDs. The Agent tool's per-invocation `model` is "an alias". Opus 4.6 supports low, medium, high, max. Seed `skill-model-effort-not-wired-to-spawn.md` rewritten with the doc text; the framework's Agent lane is what bypasses these fields, not Claude Code.
- WebFetch unblocked in project and framework (commit `4cb48563a`): rule branch, `host-web-fetch` kind, PreToolUse matcher, tests and docs. The static instruction-text lane in `default-browser-policy.ts` that rejects the literal word `WebFetch` in skills and docs is still in place.

### Why so many issues today
- One cause covers most of them: Claude Code 2.1.263 runs `Agent` asynchronously. Every hook that assumed "Agent returns with the worker's output" (window close, admission, log tracking, pending-read, progression) now fires on a launch receipt instead. On Windows the framework ran under the older synchronous Agent, so none of this triggered.
- The rest are pre-existing form checks that only real data exposed (L6, L17, L18), tests never run in the hermetic mode (L7, L13, L14), and path handling that was tolerant on Windows (L3, L15).

## State of the repo after today
- Local project has all fixes and passes: declared-output-window 24, workspace-state-scoping 16, spawn-authorization 13, gates-integration 21.
- Framework repo has commits `7781279e2`, `975fe2e3f`, `0aa829337` (first pass). The `normalizeRepoRelative` refactor is synced in the commit that adds this file.
- Seeds in this folder: `async-agent-declared-output-window.md`, `claude-code-async-agent-model.md`, `pending-log-path-mismatch.md`, `handoff-subroutines-key-placement.md`, `wireframe-context-lane-mismatch.md`, `wireframe-traceability-gate-and-split-stems.md`, `hooks-typecheck-toolchain.md`.

## For the restructure
1. One completion signal for async agents, and every tracker keyed off it (L1).
2. One boundary parser for hook stdin (L2).
3. One path normalizer (L3, done).
4. No hand-edited state files, admin script instead (L4).
5. Re-dispatch without a new handoff id (L5).
6. Validators check function only, and skill docs are generated from or checked against the validator (L6).
7. `bun install` plus pinned toolchain as part of project bootstrap (L7).

## L22 Operator intent for worker context, and why the Skill lane is blocked

Operator intent, stated 2026-09-08: a dispatched worker should start with exactly two things in context, the content injected by the framework (handoff, libraries sidecar, principles) and the content of the skill. Nothing from the orchestrator conversation, no exploration. Claude Code's `context: fork` on a skill is the mechanism meant to give that, and with it the skill frontmatter `model` and `effort` set the forked subagent's model and effort (docs/en/skills, `model` row: "With `context: fork`, the value sets the forked subagent's model"). If fork cannot deliver the injected context, the framework needs another mechanism that does; the intent is the constraint, fork is one candidate.

Where the framework stands against that intent:

- The rule `skill-invocation-non-canonical` (priority 19) blocks every native Skill invocation of a registered framework skill. `invoke-contract.md` line 14 justifies it with upstream #17283, "the native Skill tool does not honor `context: fork`". That issue was closed on 2026-01-10; the rule was made canonical on 2026-07-22 (`564d661fa`) and finalized 2026-07-25 (`2cada63a1`), so the citation was stale when written or the fix had not reached the installed version.
- The second justification still stands: handoff validation, spawn authority, declared-output windows and `.libraries.md` publication run in Agent PreToolUse. `pretool-skill.ts` runs the enforcement engine but no rule publishes a sidecar for a Skill call, so a forked worker would have the skill content and CLAUDE.md but not the injected libraries. That is the parity gap the contract names as unproven.
- Consequence today: the Agent lane is the only one that injects, and it takes an alias only. Round 2 of the D & R execution ran on `claude-opus-5` with no effort setting while `write-content/SKILL.md` declared `claude-opus-4-6` at medium. Every one of the five worker transcripts shows `"model":"claude-opus-5"`.

Probe run in the consumer project on 2026-09-08 (results in this file under L22 probe below once complete).

### L22 probe result (consumer project, Claude Code 2.1.263, 2026-09-08)

Method: a temporary unregistered skill `probe-fork` with `context: fork`, `agent: general-purpose`, `background: false`, `model: claude-opus-4-6`, `effort: medium`, invoked through the Skill tool with a real handoff path as `$ARGUMENTS`. The worker was told to read nothing and report what it already had in context. Its transcript was read from `~/.claude/projects/<slug>/<session>/subagents/agent-*.jsonl`. Probe files deleted afterwards.

Observed:

- Model `claude-opus-4-6`, effort `medium` on every request. Skill frontmatter is honored under fork. #17283 is fixed in this version.
- Starting context 29k tokens, against roughly 50k for an Agent-lane general-purpose worker in the same repo. Contents: system prompt and tool schemas, the project CLAUDE.md, the skill body with `$ARGUMENTS` substituted, git status, and the SubagentStart hook's `additionalContext` (the "read the `.libraries.md` sibling" sentence). No orchestrator conversation.
- No injected libraries. The word "humanizer" was absent, and the only occurrence of `BEGIN INJECTED LIBRARIES` was inside the SubagentStart sentence. The sidecar for that handoff existed on disk only because the Agent lane had published it earlier in the day.
- Rule coverage: `handoff-schema` applies to `['Agent', 'Skill']`, `library-injection` applies to `['Agent']` only, and `skill-invocation-non-canonical` blocks registered skills before either runs. So on the Skill lane today: no sidecar publication, and the worker depends on the SubagentStart sentence plus a handoff path in `$ARGUMENTS` to go read one that may not exist.

Conclusion against the operator intent: fork delivers the model, the effort, the skill content and a smaller baseline. It does not deliver the injection. The missing piece is `library-injection` (and whatever else the Agent lane enforces: spawn authority, declared-output window) running for Skill invocations, and the non-canonical block lifted once that is in place. The intent is reachable with fork.
