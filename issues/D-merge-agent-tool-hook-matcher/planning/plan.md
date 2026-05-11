# Planning Plan: agent-tool-hook-matcher

## User Intent Snapshot

**Requested change:** Make the framework's hook enforcement pipeline fire on skill delegations regardless of whether Claude Code names the delegation tool `Task` (historical) or `Agent` (current). Today every link in the matching chain hardcodes `'Task'`, so when the runtime emits `'Agent'` the entire pipeline is silently bypassed.

**Outcome sought:** PreToolUse and PostToolUse hooks fire on `Agent` invocations exactly as they fire on `Task` invocations. Library injection, handoff validation, spawn-gate, pending-log-read, checkpoint-gate, phase-sequence, and the rest of the 20+ enforcement rules continue to apply unchanged. The fix uses a single canonicalization boundary at the normalizer instead of editing every rule.

**Why this matters now:** A multi-phase orchestrator run spawned a skill worker via `Agent` with a valid handoff. No hook fired. The subagent ran as a bare general-purpose worker with zero methodology context. The framework's `.claude/workflow/skill-shape-contract.md` line 54 already acknowledges the rename and explicitly defers alignment to a follow-up issue. This is that follow-up.

**Constraints and exclusions:**
- Do not change enforcement-rule semantics, priorities, or fail-fast behavior.
- Do not rename rule `appliesTo.tools` arrays — `.claude/hooks/tests/test-task-lane-scope-tripwires.ts` actively asserts `appliesTo.tools === ['Task']` for `library-injection` and `spawn-gate`; the canonical name stays `'Task'`.
- Do not bundle orchestrator runbook or `skill-shape-contract.md` deferred-note cleanup (separate follow-ups).
- Do not introduce a tool-name alias registry or abstraction layer.
- Do not open files outside the fix surface to add documentation comments. The Chesterton's-fence rationale for the tripwire test lives in this brief's `## Doc/Code Tensions` section, not in the test file itself.
- Preserve backwards compatibility with any environment still emitting `'Task'`.

**Decision trigger:** Synthesis is complete; both consultant files contain substantive independent positions plus substantive rebuttal addendums; an explicit user-authorized counter-rebuttal collapsed the remaining test-coverage scope question. Implementation-phase consult is next once the user approves this brief.

## Scope

- Recognize Claude Code's current `Agent` tool name at every link in the hook matching chain while keeping `Task` working.
- Canonicalize `Agent` → `Task` at the normalizer boundary so the 20+ existing enforcement rules and the active tripwire test continue to pass without per-rule edits.
- Add five `Agent`-flavored mandatory test fixtures alongside existing `Task` fixtures so the rename does not silently regress again. No stretch coverage; future renames can add it on demand.

## Non-Goals

- No changes to enforcement-rule semantics or priorities.
- No changes to `appliesTo.tools` arrays on any rule.
- No abstraction layer for future tool renames beyond the single normalizer canonicalization.
- No rewrite of `skill-shape-contract.md` deferred-note prose (separate follow-up).
- No orchestrator runbook documentation refresh (separate follow-up).
- No re-architecture of how `pretool-task.ts` / `posttool-task.ts` are wired (file names stay; they remain the canonical Task-lane entry points whose internal guard now accepts both external names).
- No `default:` branch warning line in `normalize.ts` (out-of-scope future hardening; flagged in `## Open Items` for a separate issue).
- No header comment on `test-task-lane-scope-tripwires.ts` (synthesis adopted the scope-discipline rule: do not open files outside the fix surface to add prose).
- No preemptive Agent coverage in `test-checkpoint-gate-integration.ts` beyond the one mandatory PostToolUse fixture, nor in `test-rule-pipeline-order.ts` / `test-context-embed-top-level-subroutine.ts`. Synthesis collapsed stretch fixtures to optional follow-up.

## Deliverables

- `.claude/settings.json` PreToolUse and PostToolUse arrays each gain one sibling `{ "matcher": "Agent", ... }` stanza next to the existing `Task` stanza.
- `.claude/hooks/pretool/pretool-task.ts` entry guard widened to accept both `'Task'` and `'Agent'`.
- `.claude/hooks/posttool/posttool-task.ts` entry guard widened to accept both `'Task'` and `'Agent'`.
- `.claude/hooks/infrastructure/enforcement/normalize.ts` canonicalizes `toolName === 'Agent'` to canonical `'Task'` at the top of `normalizeInvocation()` — this is the keystone change.
- Five mandatory test fixtures (see Workstream 5).
- `.claude/docs/reference-index.md` Hooks-section row added only if the normalizer-canonicalization assertion lands in a new file.
- `bun run hooks:typecheck` and `bun run hooks:verify` pass; `test-task-lane-scope-tripwires.ts` still passes byte-clean.

## Inputs Reviewed

- `issues/P-draft-agent-tool-hook-matcher.md` (imported portable seed; recorded under Addendum Log).
- `.claude/settings.json` (PreToolUse / PostToolUse matchers at lines 73-83 and 114-125).
- `.claude/hooks/pretool/pretool-task.ts` (line 21 guard).
- `.claude/hooks/posttool/posttool-task.ts` (line 259 guard).
- `.claude/hooks/infrastructure/enforcement/normalize.ts` (switch at line 132, `invocation.tool` assignment at line 118).
- `.claude/hooks/infrastructure/enforcement/engine.ts` (`getApplicableRules()` at lines 96-110, filtering by `invocation.tool`).
- `.claude/hooks/infrastructure/enforcement/rules/*.ts` (15 rule files; every rule keys `appliesTo.tools` on `'Task'` / `'Skill'` and many rule bodies branch on `invocation.tool === 'Task'`).
- `.claude/hooks/tests/test-task-lane-scope-tripwires.ts` (lines 30-36 assert `appliesTo.tools === ['Task']` for `library-injection` and `spawn-gate`).
- `.claude/hooks/tests/test-enforcement-parity.ts`, `test-library-injection.ts`, `test-spawn-gate-rule.ts`, `test-checkpoint-gate-integration.ts`, `test-rule-pipeline-order.ts`, `test-context-embed-top-level-subroutine.ts` (existing `'Task'` fixture corpus).
- `.claude/workflow/skill-shape-contract.md` (line 54 deferred-alignment note; lines 42-54 leaf-executor rule referencing `Task`/`Agent` interchangeably).
- `.claude/workflow/orchestrator/invoke-contract.md` (skill execution envelope contract).
- `.claude/docs/validation.md` (layered enforcement, hook areas, gate types, post-skill verification).
- `.claude/docs/llm-context.md` (framework hierarchy: `Workspace > Blueprint > Phase > Skill > Subroutine`).
- `.claude/docs/framework-overview.md`, `.claude/docs/reference-index.md` (Hooks, Workflow, Documentation, Root Artifacts sections).

## Findings

### F1. Four hardcoded `Task` sites confirmed; switch fall-through is the silent-bypass mechanism

The seed's four-row table verifies against live source. When Claude Code emits `Agent`, the normalizer's `switch (toolName)` falls through to `default:`, leaving `invocation.tool = 'Agent'`, `taskPrompt = null`, and `handoff = null`. The enforcement engine then filters rules by `invocation.tool`; no rule's `appliesTo.tools` includes `'Agent'`; every rule is skipped.

| Layer | File | Current value | Effect on `Agent` |
|---|---|---|---|
| Hook matcher | `.claude/settings.json` line 74 (PreToolUse) | `"matcher": "Task"` | Hook process never spawns. |
| Hook matcher | `.claude/settings.json` line 116 (PostToolUse) | `"matcher": "Task"` | Hook process never spawns. |
| Pretool guard | `.claude/hooks/pretool/pretool-task.ts` line 21 | `if (toolName !== 'Task') exitAllow();` | Exits immediately even if the hook process spawns. |
| Posttool guard | `.claude/hooks/posttool/posttool-task.ts` line 259 | `if (toolName !== 'Task') drainAndExitAllow();` | Same. |
| Normalizer switch | `.claude/hooks/infrastructure/enforcement/normalize.ts` line 132 | `switch (toolName) { case 'Task': … default: }` | Default branch leaves `invocation.tool = 'Agent'`, so the engine's `appliesTo.tools.includes('Agent')` is always false; 20+ rules skipped silently. |

### F2. The normalizer canonicalization is the keystone

`getApplicableRules(invocation.tool, ctx.phase)` (`.claude/hooks/infrastructure/enforcement/engine.ts:96-110`) is the single chokepoint. Every rule sets `appliesTo.tools: ['Task']` or `['Task', 'Skill']`. Internal `invocation.tool === 'Task'` checks appear in `spawn-gate.ts:30`, `haiku-model-guard.ts:27`, `handoff-schema.ts:27/40/77`, `parallel-execution.ts:40`, `checkpoint-gate.ts:88`, `phase-sequence.ts:39`, and `broadcaster-config.ts:26`. Setting `invocation.tool = 'Task'` for `toolName === 'Agent'` inputs keeps every one of those checks working unchanged.

### F3. The active tripwire test is a contract, not cleanup

`.claude/hooks/tests/test-task-lane-scope-tripwires.ts:30-36` asserts `library-injection.appliesTo.tools === ['Task']` and `spawn-gate.appliesTo.tools === ['Task']`. The canonicalization design respects it; any alternative that widens those arrays to `['Task', 'Agent']` would have to delete these assertions, materially widening blast radius. Synthesis treats this file as byte-clean: no comments, no nearby edits, nothing.

### F4. The `Agent` tool's input shape is compatible with the existing normalizer's `Task` branch

The current Claude Code `Agent` tool exposes `prompt`, `description`, `subagent_type`, and `model` — exactly the keys the normalizer's `case 'Task':` already reads at `normalize.ts:134-137`. After canonicalization the existing handoff-path extraction and skill-name detection continue to work verbatim. No parsing changes are needed.

### F5. Two backwards-compatibility approaches exist; only Approach A is consistent with the tripwire

**Approach A — canonicalize at normalizer entry (selected).** Rewrite `toolName` once at the top of `normalizeInvocation()` so `invocation.tool` is always `'Task'` for both `'Task'` and `'Agent'` inputs. Single point of change. Settings matchers and entry-point guards still need to accept both names because they run before the normalizer.

**Approach B — add `case 'Agent':` branch that duplicates the Task body (rejected).** Equivalent behavior, but `invocation.tool` then carries the raw external name, which mismatches every `invocation.tool === 'Task'` check in rule bodies. Requires follow-on edits in every rule body or in `getApplicableRules()`. Strictly worse on every axis; rejected.

**Approach C — widen `appliesTo.tools` to `['Task', 'Agent']` on every rule (rejected).** 20+ rule files edited, tripwire assertions deleted, larger blast radius, no functional advantage. Rejected unanimously by both consultants.

### F6. The bypass is silent today; the fix preserves silence on the *next* rename

Today, when the runtime emits a tool name the framework does not handle, no log/warning/telemetry fires. After this fix the same silence would persist for any *next* external rename (`Worker`, etc.). Adding a structured `console.error` line in `normalize.ts`'s `default:` branch noting "unknown tool, no enforcement applied" would convert a future silent-bypass incident into a noisy one. Synthesis flagged this as **out of scope** for this issue and lifts it to `## Open Items` as a separate follow-up.

### F7. Agent test-coverage scope collapses to five mandatory fixtures

After the counter-rebuttal, both consultants agreed that once the normalizer behavioral assertion plus one end-to-end fixture per high-leverage rule is in place, additional Agent rows across the broader test corpus are testing the same canonicalization plumbing rather than new rule behavior. Stretch coverage moves out of scope; the mandatory bar is exactly five tests (Workstream 5).

## Judge Synthesis

Both consultants converged on the entire substantive shape of the fix. There was no genuine fork at any stage. The two rebuttal rounds (the second user-authorized) refined scope discipline rather than the design.

**What both sides agreed on, with no daylight:**

- The keystone is canonicalization at the top of `normalizeInvocation()` in `.claude/hooks/infrastructure/enforcement/normalize.ts`. Specifically: `const canonicalToolName = toolName === 'Agent' ? 'Task' : toolName;` before `invocation.tool` is assigned and before the `switch (toolName)` block. Assign `invocation.tool = canonicalToolName`. Switch on `canonicalToolName`. Do not add `case 'Agent':`. Leave `invocation.raw = toolInput` untouched — "raw input is evidence, not policy" (Codex's framing).
- The settings matcher shape is two sibling exact-match stanzas — one matching `"Task"` and one matching `"Agent"` — in both PreToolUse and PostToolUse arrays. Not a `"Task|Agent"` regex. Local settings file and `.claude/hooks/README.md` demonstrate only exact matcher strings, and the bypass-repair must not depend on undocumented matcher semantics.
- The two Task-lane entry guards widen identically: `if (toolName !== 'Task' && toolName !== 'Agent')`. No other changes inside `pretool-task.ts` or `posttool-task.ts`.
- Zero edits to any rule body, `appliesTo.tools` array, or rule priority. Zero edits to `test-task-lane-scope-tripwires.ts`.
- `.claude/workflow/skill-shape-contract.md` line 54 prose stays unchanged under this issue.

**Three rebuttal-driven refinements adopted into this brief:**

1. **Add a fifth mandatory test — PostToolUse parity.** Claude's round-1 plan listed `Agent` fixtures only for PreToolUse rules (library-injection, spawn-gate, handoff-schema). Codex's R3 argued the silent-bypass blast radius is widest on the post side, which owns `pending_log_reads`, checkpoint progression, halt rearming, and artifact tracking. Synthesis added the PostToolUse Agent fixture as the fifth mandatory test; AC11 lists all five.
2. **Drop the Chesterton's-fence comment from the tripwire test.** Both consultants ultimately concluded the same thing in counter-rebuttal: the seed forbids opening files outside the fix surface to add documentation. The rationale lands in this brief's `## Doc/Code Tensions` section instead, which is sufficient because synthesis grounding requires reading `## Doc/Code Tensions`.
3. **Collapse stretch fixture coverage to optional follow-up.** Once the normalizer behavioral assertion and four end-to-end Agent fixtures exist, additional Agent rows in `test-checkpoint-gate-integration.ts` beyond the mandatory PostToolUse one, plus `test-rule-pipeline-order.ts` and `test-context-embed-top-level-subroutine.ts`, exercise canonicalization plumbing rather than new rule behavior. The marginal value is low relative to scope creep. Stretch coverage is now an optional follow-up if a future tool rename surfaces a regression.

**One synthesis-time delegation:**

The dedicated normalizer-canonicalization behavioral assertion stays mandatory, but the file selection delegates to the implementer. Preference order: try to host it in `test-enforcement-parity.ts` if that file's assertion shape accepts a normalizer-canonicalization case cleanly. Only if no existing file can host it without muddying its purpose, create `test-normalize-agent-canonicalization.ts` as a new sibling file. The conditional reference-index update lives downstream of that choice.

**Two pre-implementation greps move from planning to implementation:**

- Grep `invocation.tool` outside `.claude/hooks/infrastructure/enforcement/` to confirm no logger/audit consumer expects the external tool name.
- Grep `toolName` inside `.claude/hooks/posttool/*.ts` to confirm only the guard and destructuring sites exist.

These are pre-edit sanity checks, not deliverables. They are recorded here for handoff and should be carried into `implementation/plan.md` as pre-edit verifications. They do not gate AC.

## Decision

Approach A (canonicalize at normalizer entry) at five touch points, with five mandatory Agent test fixtures, with the rationale-and-scope clarifications recorded in `## Doc/Code Tensions`. No real fork remains; the implementation-phase consult can start as soon as the user approves this brief.

## Detailed Checklist

### Workstream 1 — Normalizer (keystone)

1. Edit `.claude/hooks/infrastructure/enforcement/normalize.ts` `normalizeInvocation()`: introduce a local `const canonicalToolName = toolName === 'Agent' ? 'Task' : toolName;` at the top of the function body, before the `invocation: NormalizedInvocation = { tool: toolName, ... }` literal.
2. Replace `tool: toolName` with `tool: canonicalToolName` in the invocation literal.
3. Replace `switch (toolName)` with `switch (canonicalToolName)`.
4. Leave `invocation.raw = toolInput` unchanged.
5. Do not add a `case 'Agent':` branch.

### Workstream 2 — Pretool guard

1. Edit `.claude/hooks/pretool/pretool-task.ts` line 21: change `if (toolName !== 'Task') exitAllow();` to `if (toolName !== 'Task' && toolName !== 'Agent') exitAllow();`.
2. Leave every other line of the file untouched.

### Workstream 3 — Posttool guard

1. Edit `.claude/hooks/posttool/posttool-task.ts` line 259: change `if (toolName !== 'Task') drainAndExitAllow();` to `if (toolName !== 'Task' && toolName !== 'Agent') drainAndExitAllow();`.
2. Leave every other line of the file untouched.

### Workstream 4 — Settings matchers

1. Edit `.claude/settings.json` PreToolUse array: add a sibling stanza `{ "matcher": "Agent", "hooks": [{ "type": "command", "command": "bun .claude/hooks/pretool/pretool-task.ts", "timeout": 8 }] }` after the existing `"Task"` stanza.
2. Edit `.claude/settings.json` PostToolUse array: add a sibling stanza `{ "matcher": "Agent", "hooks": [{ "type": "command", "command": "bun .claude/hooks/posttool/posttool-task.ts", "timeout": 8 }] }` after the existing `"Task"` stanza.
3. Preserve all other matchers (`Write`, `Edit`, `Skill`, `Read`, `Bash`) untouched.

### Workstream 5 — Test fixtures (five mandatory)

1. **Normalizer behavioral assertion.** Add an assertion that `normalizeInvocation('Agent', toolInput).tool === 'Task'` and that `taskPrompt`, `subagentType`, `model`, `handoffPath`, and `handoff` populate identically to the `'Task'` input case. **File choice:** try `test-enforcement-parity.ts` first; only if that file's assertion shape would be muddied, create `test-normalize-agent-canonicalization.ts` as a new sibling.
2. **End-to-end PreToolUse Agent fixture — library-injection.** Drive `pretool-task.ts` with `tool_name: 'Agent'` and the same handoff fixture used by a matching `'Task'` case; assert `updatedInput` with the required methodology libraries. Host in `test-library-injection.ts` or `test-library-injection-regressions.ts` (wherever the matching `'Task'` case lives).
3. **End-to-end PreToolUse Agent fixture — spawn-gate.** Drive `pretool-task.ts` with `tool_name: 'Agent'` and assert the gate fires identically to the `'Task'` case. Host in `test-spawn-gate-rule.ts`.
4. **End-to-end PreToolUse Agent fixture — handoff-schema blocking.** Drive `pretool-task.ts` with `tool_name: 'Agent'` and a malformed handoff; assert the block fires identically. Host wherever the matching `'Task'` malformed-handoff assertion currently lives.
5. **End-to-end PostToolUse Agent fixture — pending log reads + checkpoint progression.** Drive `posttool-task.ts` with `tool_name: 'Agent'`, a synthetic `toolOutput` containing a log path, and assert `state.pending_log_reads` populates identically to a mirrored `'Task'` case. Host alongside existing `tool_name: 'Task'` cases in `test-checkpoint-gate-integration.ts`.

Stretch tier (out of scope for this issue; flagged in `## Open Items`): `Agent` rows in `test-rule-pipeline-order.ts`, `test-context-embed-top-level-subroutine.ts`, and additional rows in `test-checkpoint-gate-integration.ts` beyond fixture 5 above.

### Workstream 6 — Reference-index alignment

1. **Conditional.** If Workstream 5 fixture 1 lands in a new file (`test-normalize-agent-canonicalization.ts`), add its row to `.claude/docs/reference-index.md` Hooks section. If all five fixtures live inside existing test files, no `reference-index.md` change is required.

### Workstream 7 — Verification

1. `bun run hooks:typecheck` passes.
2. `bun run hooks:verify` passes (typecheck + selftest + parity + verify-libraries + verify-mojibake).
3. `bun .claude/hooks/tests/test-task-lane-scope-tripwires.ts` passes unchanged (tripwire intact; `appliesTo.tools` arrays unchanged).
4. Each of the five new Agent fixtures is exercised by `bun run hooks:verify` (selftest discovery) or a directly-invoked test runner.
5. Optional integration smoke: stage a synthetic `Agent` invocation with a valid handoff and confirm `pretool-task.ts` produces `updatedInput`.

### Preservation constraints

- `appliesTo.tools` arrays remain `['Task']` / `['Task', 'Skill']` exactly as today.
- All rule-body `invocation.tool === 'Task'` checks remain untouched.
- All existing `'Task'` test fixtures remain intact and passing.
- `invocation.raw` continues to carry the as-received `toolInput`.
- File names `pretool-task.ts` and `posttool-task.ts` remain (they are the canonical Task-lane entry points; renaming them is over-scope).
- `.claude/workflow/skill-shape-contract.md` line 54 prose is not edited under this issue.
- `.claude/hooks/tests/test-task-lane-scope-tripwires.ts` is byte-clean: no comments, no nearby edits.

## Acceptance Criteria

1. PreToolUse hook fires when Claude Code calls `Agent` with a skill handoff.
2. Library injection produces `updatedInput` with all required methodology libraries when the tool is `Agent`.
3. Handoff validation blocks malformed handoffs when the tool is `Agent`.
4. Spawn-gate blocks unapproved spawns when the tool is `Agent`.
5. PostToolUse hook fires and tracks skill output (sets `pending_log_reads`, progresses checkpoint gates) when the tool is `Agent`.
6. `normalizeInvocation('Agent', toolInput).tool === 'Task'` and the rest of the returned `NormalizedInvocation` matches the `'Task'` input case field-for-field (`taskPrompt`, `subagentType`, `model`, `handoffPath`, `handoff`, `skillName`, `skillPath`).
7. `normalizeInvocation('Task', toolInput)` continues to behave identically to today.
8. No enforcement-rule source file, `appliesTo.tools` array, or rule priority is modified.
9. `test-task-lane-scope-tripwires.ts` still asserts `appliesTo.tools === ['Task']` for `library-injection` and `spawn-gate` and still passes byte-clean (no comments added).
10. `bun run hooks:typecheck` and `bun run hooks:verify` pass.
11. Exactly five `'Agent'`-flavored test fixtures land — one normalizer behavioral assertion (unit-shape) plus four end-to-end fixtures exercising library-injection, spawn-gate, handoff-schema blocking, and PostToolUse log/checkpoint progression.
12. `.claude/docs/reference-index.md` updated only if a new test file was created.

## Done Means

The next time the orchestrator spawns a skill worker via `Agent` with a valid handoff JSON, the PreToolUse hook fires, injects libraries, validates the handoff, consults the spawn-gate, and either allows or blocks identically to today's `'Task'` behavior. The PostToolUse hook fires, parses outputs, sets `pending_log_reads`, and progresses checkpoint-gates identically. No enforcement-rule source file is modified. `hooks:verify` is green. A future rename from `Agent` to a new external name would touch only the normalizer's one-line canonicalization plus the two entry-point guards plus the two `settings.json` matchers — same five touch points, no propagation through the rule layer.

## Open Items (out of scope for this issue, flagged for follow-up)

- **Silent-bypass detection.** Add a structured `console.error` line to `normalize.ts`'s `default:` branch so the next external tool-name change produces a noisy log rather than a silent bypass. Issue-level scope; not part of this fix.
- **Stretch Agent fixture coverage.** Add `'Agent'` rows to `test-rule-pipeline-order.ts`, `test-context-embed-top-level-subroutine.ts`, and additional cases in `test-checkpoint-gate-integration.ts` beyond the mandatory PostToolUse fixture. Only valuable if a future regression surfaces.
- **`skill-shape-contract.md` line 54 deferred-note cleanup.** Now that the canonicalization is in place, the deferred-alignment prose can be revised. Separate follow-up issue per the original seed constraints.
- **Orchestrator runbook documentation refresh.** Cross-reference the canonicalization boundary from the orchestrator runbook if any user-facing instruction still references `Task` as the external tool name. Separate follow-up.

## Framework Anchors

### Skills

- `.claude/skills/_template/SKILL.md` (skill-shape ground truth for the delegation lane).

### Documentation

- `.claude/docs/reference-index.md` — Hooks section (lines 195-205); Workflow section (lines 141-155); Root Artifacts section (lines 207-217).
- `.claude/docs/validation.md` — layered enforcement model, hook surfaces, gate types, post-skill verification.
- `.claude/docs/framework-overview.md` — framework intent grounding.
- `.claude/docs/llm-context.md` — framework hierarchy `Workspace > Blueprint > Phase > Skill > Subroutine`; tool-name vocabulary.

### Workflow

- `.claude/workflow/skill-shape-contract.md` — line 54 deferred-alignment note that this issue resolves; lines 42-54 leaf-executor rule referencing `Task`/`Agent` interchangeably.
- `.claude/workflow/orchestrator.md` — hook-fire expectations.
- `.claude/workflow/orchestrator/invoke-contract.md` — skill execution envelope semantics for handoff validation, spawn authority, library injection.

### Principles

- None directly governing tool-name canonicalization; the change is mechanical.

### Root Artifacts

- `.claude/settings.json` — hook matcher source of truth.
- `tsconfig.hooks.json` — typecheck target for verification.
- `package.json` — `hooks:typecheck`, `hooks:verify`, `framework:verify` scripts.

## Doc/Code Tensions

1. **Resolved `Task`/`Agent` vocabulary.** `.claude/workflow/skill-shape-contract.md` line 54 says "`Agent` is the current Claude Code tool name. `Task` is the historical framework runbook name… deeper naming alignment is a follow-up issue if needed." After this issue lands, the resolved usage is: **`Task` is the framework's internal canonical name for the delegation-lane invocation envelope; `Agent` is the current external Claude Code tool name; the framework accepts both at the boundary; rules and tests never observe `Agent` because the normalizer canonicalizes it to `Task` before `invocation.tool` is assigned.** The deferred-note prose cleanup is itself out of scope here per the seed constraints; this tensions entry captures the resolved term so future consultants do not relitigate.

2. **Issue-to-framework-hierarchy scoping.** The framework hierarchy is `Workspace > Blueprint > Phase > Skill > Subroutine` (`.claude/docs/llm-context.md`; `.claude/docs/framework-overview.md`). This issue does not touch any of those layers. It only repairs the tool-name boundary at which delegation enters the Skill execution lane. A future reader who comes to this brief looking for changes to phase routing, blueprint structure, subroutine dispatch, or workspace state will find none — by design.

3. **`test-task-lane-scope-tripwires.ts` Chesterton's-fence rationale.** The tripwire test asserts `library-injection.appliesTo.tools === ['Task']` and `spawn-gate.appliesTo.tools === ['Task']` (lines 30-36). A future reader, faced with a new tool name, might be tempted to "fix" the regression by adding `'Agent'` (or any new name) to the array. That would defeat the canonicalization design. **The correct response to a future external tool rename is to extend the normalizer's canonicalization ternary, not to widen the rule arrays.** The tripwire stays byte-clean; this Doc/Code Tensions entry is where future readers should look first when they see the assertion. No header comment is added to the test file itself, per the seed's scope-discipline constraint.

## Addendum Log

- Seeded from `issues/P-draft-agent-tool-hook-matcher.md` portable framework-issue report.
- Initial independent planning positions written separately by Claude and Codex against the seeded brief and live framework evidence. Both converged on Approach A + two sibling matchers + zero rule-layer edits.
- Round 1 rebuttal addendums written by Claude (against Codex's independent position) and Codex (against Claude's independent position). Claude adopted Codex's PostToolUse coverage refinement; Codex pushed back on scope (stretch coverage; test-file comment; pre-implementation greps as deliverables).
- Round 2 counter-rebuttal written by Claude at the user's explicit request authorizing a second rebuttal round (the consult-issue default is one round, then synthesis). Three Codex points conceded (drop Chesterton's-fence test-file comment; pre-implementation greps move to `implementation/plan.md`; stretch Agent fixture coverage moved out of scope); one operational hold softened (the dedicated normalizer-canonicalization assertion stays mandatory but file selection delegates to the implementer with `test-enforcement-parity.ts` as the preferred existing host).
- Synthesis rewrote `planning/plan.md` into this fork-free decision brief. Five touch points + five mandatory tests + three Doc/Code Tensions + four out-of-scope follow-up Open Items. No `User choice required` remaining.
