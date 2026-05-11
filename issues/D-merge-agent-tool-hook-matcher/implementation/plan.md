# Implementation Plan: agent-tool-hook-matcher

## Inherited Intent Snapshot

**Requested change:** Make the framework's hook enforcement pipeline fire on skill delegations regardless of whether Claude Code names the delegation tool `Task` (historical internal canonical) or `Agent` (current external). Today every link in the matching chain hardcodes `'Task'`, so when the runtime emits `'Agent'` the entire pipeline is silently bypassed.

**Execution outcome sought:** A single canonicalization boundary at the normalizer (`.claude/hooks/infrastructure/enforcement/normalize.ts`) maps `'Agent'` → `'Task'` before `invocation.tool` is assigned and before the `switch (toolName)` block, plus widened entry-point guards, plus sibling `settings.json` matchers, plus five mandatory Agent test fixtures. The 20+ existing enforcement rules and the active tripwire test `.claude/hooks/tests/test-task-lane-scope-tripwires.ts` continue to pass unchanged.

**Why this implementation matters now:** Planning synthesis is approved. The bypass is live in any orchestrator run that uses `Agent`. Skill workers are running with zero methodology context — no library injection, no handoff validation, no spawn-gate, no checkpoint progression. Every additional `Agent` spawn that lands before this fix is a missed enforcement opportunity.

**Constraints and exclusions:**
- Do not change enforcement-rule semantics, priorities, or fail-fast behavior.
- Do not rename rule `appliesTo.tools` arrays — the active tripwire test asserts `['Task']` for `library-injection` and `spawn-gate`; the canonical name stays `'Task'`.
- Do not open files outside the fix surface to add documentation. The Chesterton's-fence rationale lives in `planning/plan.md` `## Doc/Code Tensions` entry 3, not in any test-file comment.
- Do not bundle orchestrator runbook or `skill-shape-contract.md` deferred-note cleanup (separate follow-ups; listed in planning `## Open Items`).
- Do not introduce a tool-name alias registry or abstraction layer.
- Do not add a `default:` branch warning to `normalize.ts` (silent-bypass detection for future renames is a separate `## Open Items` follow-up).
- Do not add preemptive Agent coverage beyond the five mandatory fixtures (no rows in `test-rule-pipeline-order.ts` or `test-context-embed-top-level-subroutine.ts`).
- Preserve backwards compatibility with any environment still emitting `'Task'`.

**Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. The fix is mechanical with zero behavioral risk — same rules, same priorities, same fail-fast model. Five files touched (plus conditional `package.json` and `reference-index.md` for the new normalizer test); five mandatory test fixtures added; no rule-layer changes.

**Execution trigger:** Both implementation consultant files contain substantive independent positions plus substantive rebuttal addendums; implementation synthesis below selects one execution path; user approves this rewritten `implementation/plan.md` to advance to `I-ready`.

## Implementation Scope

Five touch points plus five mandatory test fixtures, ordered to maximize per-step verification leverage:

1. Normalizer canonicalization (keystone) — `.claude/hooks/infrastructure/enforcement/normalize.ts`.
2. Pretool entry guard — `.claude/hooks/pretool/pretool-task.ts` line 21.
3. Posttool entry guard — `.claude/hooks/posttool/posttool-task.ts` line 259.
4. Settings matchers — `.claude/settings.json` (two sibling stanzas in PreToolUse and PostToolUse arrays).
5. Five Agent test fixtures (one TypeScript unit assertion + four CLI-executed end-to-end fixtures) + conditional `package.json` `hooks:selftest` registration + conditional `.claude/docs/reference-index.md` row if a new test file is created.

## Non-Goals

Inherits from `planning/plan.md` `## Non-Goals` section verbatim. Summary: no rule-layer edits, no tripwire-test edits, no `skill-shape-contract.md` prose changes, no orchestrator runbook refresh, no abstraction layer, no `default:` branch warning, no stretch fixture coverage.

## Deliverables

- One edited `.claude/hooks/infrastructure/enforcement/normalize.ts` with the canonicalization ternary.
- One edited `.claude/hooks/pretool/pretool-task.ts` with the widened guard.
- One edited `.claude/hooks/posttool/posttool-task.ts` with the widened guard.
- One edited `.claude/settings.json` with two added matcher stanzas.
- Five new test fixtures (one TypeScript-direct normalizer unit assertion + four CLI-executed end-to-end Agent fixtures, hosts named below).
- One edit to `package.json` `hooks:selftest` chain to register the new normalizer test file.
- One row added to `.claude/docs/reference-index.md` Hooks section for the new normalizer test file.
- `bun run hooks:typecheck` green; `bun run hooks:verify` green; `test-task-lane-scope-tripwires.ts` still byte-clean and green.

## Pre-edit Verifications

The implementer runs these two greps as the **first executable step** before touching any source file. Recorded planning-grounding expectations from both consultant passes:

1. `git grep "invocation.tool" .claude/hooks/` outside `.claude/hooks/infrastructure/enforcement/`. Expected outcome: zero hits. If any production consumer is found that expects the external tool name, raise as an implementation-phase concern before proceeding.
2. `git grep "toolName" .claude/hooks/posttool/`. Expected outcome: only the destructuring sites and per-lane entry guards in `posttool-task.ts:257`/`:259`, `posttool-skill.ts`, and `posttool-read.ts`. If `toolName` appears in a branch elsewhere inside `posttool-task.ts`, the widened guard alone may not be sufficient.

Both consultants independently verified these expectations at the worktree state observed during the consult pass. The implementer re-runs them to establish their own confidence baseline; the worktree can drift between consult and implementation, and the check is cheap.

## Judge Synthesis

Both consultants converged on every substantive design decision: five-touch-point shape, normalizer-keystone ternary, widened-guard pattern, two sibling exact-match settings stanzas, dedicated TypeScript normalizer unit test, `package.json` `hooks:selftest` registration as mandatory, zero rule-layer edits, tripwire test byte-clean. The two rebuttal addendums each adopted refinements from the peer's independent position. Three real forks remained for synthesis to resolve.

### Fork 1 — Fixture hosting philosophy

**Claude's framing:** Harness-owned. Place fixtures 2-5 in the JSON parity harness primarily, falling back to a TypeScript host only when the parity runner cannot express the assertion shape.

**Codex's framing:** Behavior-owned. Host each Agent fixture beside the strongest existing Task proof for the behavior. The parity harness is the right home for PreToolUse contract cases; it is not automatically the right home for PostToolUse checkpoint progression because `test-checkpoint-gate-integration.ts` already owns stateful blueprint/checkpoint behavior.

**Resolution — Codex's framing adopted, with Claude's CLI-execution discipline as the hard rule.** The four end-to-end Agent fixtures (fixtures 2-5) must exercise the full CLI hook execution path so that the matcher → entry guard → normalizer → engine → rule chain is exercised end-to-end. JSON fixtures under `harness/fixtures/` satisfy this when the assertion shape is exit-code-and-output-pattern. TypeScript test files satisfy this when they drive the CLI hook via `runCliHook()` (or equivalent) and assert on state-machine progression. Fixture placement follows behavior ownership: the JSON parity harness owns PreToolUse contract assertions, `test-checkpoint-gate-integration.ts` owns PostToolUse stateful checkpoint progression.

### Fork 2 — Fixture 5 host (PostToolUse pending-log + checkpoint progression)

**Claude's filesystem refinement:** `posttool-task-contract-pending-log.json` exists as a JSON parity fixture and is a natural primary host. If checkpoint progression requires state-machine coupling the parity harness cannot express, host the checkpoint portion as a complementary TypeScript case.

**Codex's recommendation:** `test-checkpoint-gate-integration.ts` because it already owns stateful blueprint/checkpoint behavior; the pending-log-only JSON path proves the widened guard but not checkpoint progression.

**Resolution — Codex's recommendation adopted.** AC #5 from the planning brief requires both pending-log population AND checkpoint progression. Checkpoint progression is state-machine-shaped; `test-checkpoint-gate-integration.ts` already owns that assertion harness today for the `'Task'` case. The TypeScript integration host satisfies CLI-execution discipline (the file drives `posttool-task.ts` via CLI) and asserts on the state-machine progression the JSON parity runner cannot express cleanly. The implementer hosts fixture 5 as a new Agent case inside `test-checkpoint-gate-integration.ts`, mirroring the matching Task case alongside which it lives.

The implementer may *additionally* add an Agent case to `posttool-task-contract-pending-log.json` if the matching Task case naturally lives there — but only the `test-checkpoint-gate-integration.ts` Agent case is AC-gating.

### Fork 3 — "Total fixture count rises by exactly four cases" invariant

**Claude's framing (in ordered-execution step 6):** "the new Agent fixtures pass, total fixture count rises by exactly four cases across the affected hosts."

**Codex's pushback:** Whether the four end-to-end Agent fixtures are four JSON cases, three JSON cases plus one TypeScript case, or any other split should follow existing test ownership. The real invariant is that all five behaviors are exercised by `bun run hooks:verify`, not that the parity-harness count changes by a specific number.

**Resolution — Codex's framing adopted.** The "exactly four cases" invariant is dropped from the ordered-execution structure. Replaced with: "all five Agent-flavored behaviors (normalizer canonicalization unit assertion, library-injection, spawn-gate, handoff-schema blocking, PostToolUse pending-log + checkpoint progression) are exercised by `bun run hooks:verify`." The execution-time fixture-count delta is whatever falls out of behavior-owned hosting, not a pre-committed integer.

### Convergences (no fork)

- Five touch points unchanged in shape.
- Normalizer change exact shape: `const canonicalToolName = toolName === 'Agent' ? 'Task' : toolName;` at the top of `normalizeInvocation()`; `invocation.tool = canonicalToolName`; switch on `canonicalToolName`; no `case 'Agent':` branch; `invocation.raw = toolInput` preserved.
- Two sibling exact-match matcher stanzas in PreToolUse and PostToolUse arrays. No regex matcher.
- Both entry guards widen identically: `if (toolName !== 'Task' && toolName !== 'Agent')`.
- Zero edits to any rule body, `appliesTo.tools` array, rule priority, or `test-task-lane-scope-tripwires.ts`.
- Fixture 1 is a new TypeScript file `test-normalize-agent-canonicalization.ts`; `test-enforcement-parity.ts` is disqualified as its host because it is a JSON-fixture CLI runner.
- The new normalizer test file requires both `package.json` `hooks:selftest` registration AND a `reference-index.md` row.
- Pre-edit greps re-run by the implementer at the start of the implementation pass.
- Claude's line-level edit specificity preserved (Codex did not contest).
- Claude's between-step `bun run hooks:typecheck` verification gates preserved (Codex did not contest).
- Codex's specific JSON fixture filenames adopted: fixture 2 → `pretool-task-contract-canonical.json`; fixture 4 → `pretool-task-contract-block-no-emit.json`; fixture 3 → implementer locates the existing Task spawn-gate-blocking case in the pretool fixture corpus.

## Decision

Execute the five touch points exactly as specified below. Land five mandatory Agent test fixtures with behavior-owned host placement and CLI-execution discipline. Add `package.json` `hooks:selftest` registration and `reference-index.md` row for the new normalizer test. Re-run pre-edit greps as the first executable step. No real forks remain; the implementer can proceed once the user approves this brief.

## Complexity Posture

Default carried from planning: prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

- **R1.** Hidden non-`appliesTo` consumers of `invocation.tool` outside the enforcement rule layer. **Mitigation:** Pre-edit grep 1. Expected result at consult time: zero hits. Implementer re-runs.
- **R2.** Posttool tool-name coupling beyond the line-259 guard. **Mitigation:** Pre-edit grep 2. Expected result at consult time: only destructuring + guard sites. Implementer re-runs.
- **R3.** `settings.json` matcher engine behavior under undocumented patterns. **Mitigation:** Two sibling exact-match stanzas; no regex matcher.
- **R4.** Future-rename parity drift. **Mitigation:** Five mandatory tests pin canonicalization + end-to-end chain. The five-touch-point pattern documented here becomes the migration path for the next external rename.
- **R5.** Selftest manifest discovery. `hooks:selftest` is a hand-edited `&&`-chain manifest in `package.json:8`, not auto-discovery. **Mitigation:** The new normalizer test file is registered explicitly; the implementer runs `bun run hooks:selftest` after the `package.json` edit and confirms the new test's banner prints.
- **R6.** Rule-layer side effects of canonicalization. `user-phase-gate.ts:48` (block-telemetry field `blockedTool: invocation.tool`) and `pending-log-read.ts:41` (error-string pluralization) will emit `"Task"` for Agent-origin invocations after canonicalization. **Resolution:** Correct framework-canonical vocabulary; `invocation.raw = toolInput` preserves the original input shape for forensic reconstruction. Not a regression; consistent with `## Doc/Code Tensions` entry 1 in the planning brief.
- **R7.** Fixture 5 state-machine coupling. The PostToolUse checkpoint progression assertion lives in `test-checkpoint-gate-integration.ts` rather than the JSON parity harness because the parity runner asserts on exit codes and output patterns, not on multi-step state-machine progression. **Mitigation:** Host fixture 5 in the TypeScript integration test alongside the matching Task case (Fork 2 resolution above).
- **R8.** Out-of-scope follow-ups remain out of scope. Silent-bypass detection (`default:` branch warning), stretch Agent fixture coverage beyond the five mandatory tests, `skill-shape-contract.md` line 54 prose cleanup, and orchestrator runbook documentation refresh remain explicitly out of scope (`planning/plan.md` `## Open Items`). The implementation pass must not absorb them.

## Ordered Execution Structure

Execute in this order; each step has a meaningful verification gate.

1. **Pre-edit greps.** Run `grep "invocation.tool" .claude/hooks/` outside `.claude/hooks/infrastructure/enforcement/` and `grep "toolName" .claude/hooks/posttool/`. Confirm expected outcomes. If either grep returns unexpected hits, raise as an implementation-phase concern before proceeding.

2. **Workstream 1 — Normalizer keystone.** Edit `.claude/hooks/infrastructure/enforcement/normalize.ts`:
   - Insert `const canonicalToolName = toolName === 'Agent' ? 'Task' : toolName;` immediately before the `const invocation: NormalizedInvocation = {` literal at line 117.
   - Change line 118 from `tool: toolName,` to `tool: canonicalToolName,`.
   - Change line 132 from `switch (toolName) {` to `switch (canonicalToolName) {`.
   - Verify `invocation.raw = toolInput` (line 129) is unchanged.
   - Verify no `case 'Agent':` branch was added.
   - Run `bun run hooks:typecheck`. Expected: green.

3. **Workstream 5 Fixture 1 — Normalizer canonicalization unit assertion (new file).** Create `.claude/hooks/tests/test-normalize-agent-canonicalization.ts`. Import `normalizeInvocation` from `../infrastructure/enforcement/normalize` (or `../infrastructure/enforcement`). Construct a fixed `toolInput` with `prompt`, `description`, `subagent_type`, and `model` keys. Run `normalizeInvocation('Task', input)` and `normalizeInvocation('Agent', input)`; assert both return `tool: 'Task'`, field-for-field parity on `taskPrompt`/`subagentType`/`model`/`handoffPath`/`handoff`/`skillName`/`skillPath`, and `result.raw === input` (object identity) for the Agent call. Follow the byte-style of `test-task-lane-scope-tripwires.ts`: plain `console.log` per assertion, exit code 1 on failure. Run `bun .claude/hooks/tests/test-normalize-agent-canonicalization.ts` directly. Expected: pass.

4. **Workstream 6a — Selftest registration.** Append `&& bun .claude/hooks/tests/test-normalize-agent-canonicalization.ts` to the `hooks:selftest` chain in `package.json:8`. Insert position: near the existing `test-task-lane-scope-tripwires.ts` clause. Run `bun run hooks:selftest`. Expected: the new test prints its banner and the rest of the chain still passes.

5. **Workstream 2 — Pretool guard.** Change `.claude/hooks/pretool/pretool-task.ts` line 21 from `if (toolName !== 'Task') {` to `if (toolName !== 'Task' && toolName !== 'Agent') {`. Verify lines 22-23 unchanged. Run `bun run hooks:typecheck`. Expected: green.

6. **Workstream 3 — Posttool guard.** Change `.claude/hooks/posttool/posttool-task.ts` line 259 from `if (toolName !== 'Task') {` to `if (toolName !== 'Task' && toolName !== 'Agent') {`. Verify lines 260-261 unchanged. Run `bun run hooks:typecheck`. Expected: green.

7. **Workstream 4 — Settings matchers.** Edit `.claude/settings.json`:
   - PreToolUse array, immediately after the existing Task stanza (closing `},` on line 82), insert:
     ```json
     {
       "matcher": "Agent",
       "hooks": [
         {
           "type": "command",
           "command": "bun .claude/hooks/pretool/pretool-task.ts",
           "timeout": 8
         }
       ]
     },
     ```
   - PostToolUse array, immediately after the existing Task stanza (closing `},` on line 124), insert the matching `Agent` stanza pointing at `bun .claude/hooks/posttool/posttool-task.ts`.
   - Verify `Write`, `Edit`, `Skill`, `Read`, `Bash` matchers and `permissions`, `env`, `UserPromptSubmit` blocks are unchanged.
   - Validate JSON: `bun -e "JSON.parse(require('fs').readFileSync('.claude/settings.json','utf8'))"`.
   - Run `bun run hooks:verify`. Expected: green; existing Task fixtures and tripwires pass unchanged.

8. **Workstream 5 Fixtures 2-5 — End-to-end Agent fixtures (CLI-execution discipline).**
   - **Fixture 2 (library-injection):** add a new Agent case inside `.claude/hooks/tests/harness/fixtures/pretool-task-contract-canonical.json` alongside the existing Task case. `input.tool_name: 'Agent'`; identical setup, state, and expected `hookSpecificOutput.updatedInput` shape as the Task case.
   - **Fixture 3 (spawn-gate blocking):** add a new Agent case alongside the matching Task spawn-gate-blocking case in whichever pretool-task fixture JSON currently exercises spawn-gate (likely `pretool-task-contract-subagent-bypass.json` based on filename; implementer confirms by reading the file's existing cases). If no existing pretool fixture covers unapproved-spawn blocking through `pretool-task.ts`, create a sibling fixture file matching the existing naming pattern. Assert the gate fires (exit code 1 with the spawn-gate stderr signature) identically to the Task case.
   - **Fixture 4 (handoff-schema malformed blocking):** add a new Agent case inside `.claude/hooks/tests/harness/fixtures/pretool-task-contract-block-no-emit.json` alongside the existing Task malformed-handoff case. Assert the schema block fires identically and no `hookSpecificOutput` is emitted.
   - **Fixture 5 (PostToolUse pending-log + checkpoint progression):** add a new Agent case inside `.claude/hooks/tests/test-checkpoint-gate-integration.ts` alongside the matching Task case. `input.tool_name: 'Agent'`; synthetic `toolOutput` with a log path; the matching prompt/handoff fixture. Assert `state.pending_log_reads` populates identically AND checkpoint progression mirrors the Task case end-to-end. Optionally add a complementary Agent case to `posttool-task-contract-pending-log.json` if the matching Task case naturally lives there, but only the `test-checkpoint-gate-integration.ts` Agent case is AC-gating.
   - Run `bun run hooks:verify` after each fixture lands. Expected: each new fixture passes and all existing Task fixtures still pass.

9. **Workstream 6b — Reference-index alignment.** Add one row to `.claude/docs/reference-index.md` Hooks section for `test-normalize-agent-canonicalization.ts`, matching the existing column shape (filename, purpose, related docs).

10. **Workstream 7 — Final verification gates.** Run `bun run hooks:verify` end-to-end. Then optionally `bun run framework:verify` for cross-suite confirmation. Confirm `bun .claude/hooks/tests/test-task-lane-scope-tripwires.ts` still passes byte-clean.

## Review Addendum

- Last review date: 2026-05-11
- Checked by agent: Claude (independent external review pass)
- Checker LLM: Claude Opus 4.7 (1M context)
- Addendum authored by: Claude
- Issue state: D-merge-agent-tool-hook-matcher
- Summary: Independent contract review found no blocking findings. Code-level edits at all five planned touch points match the plan byte-for-byte. All twelve acceptance criteria are satisfied. `bun run hooks:typecheck` is green, `bun run hooks:verify` is green (typecheck + selftest + parity 32/32 + verify-libraries + verify-mojibake), the new `test-normalize-agent-canonicalization.ts` passes 4/4, and `test-task-lane-scope-tripwires.ts` still passes byte-clean (2/2). Two minor implementer-discretion observations recorded below; neither blocks merge.

### Fix Checklist
- [x] No required fixes from the 2026-05-11 Claude independent contract review.

### Verified Surfaces (Claude pass)
- [x] `normalize.ts:117` canonicalization ternary present; `tool: canonicalToolName` at line 119; `switch (canonicalToolName)` at line 133; `raw: toolInput` preserved at line 130; no `case 'Agent':` branch added.
- [x] `pretool-task.ts:21` widened guard `if (toolName !== 'Task' && toolName !== 'Agent')`; original `toolName` still passed to `normalizeInvocation` at line 27 (canonicalization happens inside).
- [x] `posttool-task.ts:259` widened guard identical shape; lines 260-271 unchanged.
- [x] `settings.json` PreToolUse Agent stanza at lines 83-92 (exact-match matcher routing to `pretool-task.ts`); PostToolUse Agent stanza at lines 135-144 (routing to `posttool-task.ts`); all other matchers and the `permissions`/`env`/`UserPromptSubmit` blocks unchanged.
- [x] `test-normalize-agent-canonicalization.ts` created; registered in `package.json:8` immediately after `test-task-lane-scope-tripwires.ts`; new row at `reference-index.md:204`.
- [x] JSON fixture additions verified: `pretool-task-contract-canonical.json` (3 cases now, including `agent_handoff_emits_injected_prompt` for library-injection AC#2 and `agent_handoff_requires_spawn_confirmation` for spawn-gate AC#4); `pretool-task-contract-block-no-emit.json` (2 cases now, including `agent_invalid_handoff_blocks_without_updated_input` for handoff-schema AC#3).
- [x] `test-checkpoint-gate-integration.ts:236-268` Agent case asserts `state.checkpoint_gate.phase === 'wireframing'`, `state.pending_log_reads[logPath]` populated for AC#5.
- [x] Rule layer untouched: no edits under `.claude/hooks/infrastructure/enforcement/rules/`; `engine.ts` unchanged; tripwire file `test-task-lane-scope-tripwires.ts` byte-clean.
- [x] Doc/Code Tensions entry #4 (`hooks:selftest` is hand-maintained manifest) captured in `## Doc/Code Tensions`.

### Implementer-discretion observations (informational, not blocking)
- Fixture 3 (Agent spawn-gate blocking) is hosted in `pretool-task-contract-canonical.json` as `agent_handoff_requires_spawn_confirmation`, alongside the Agent library-injection case but without a matching Task spawn-gate case in the same file. The plan's "alongside the matching Task spawn-gate-blocking case" instruction allowed implementer discretion; inspection confirms no existing pretool JSON fixture exercised spawn-gate (the existing `pretool-task-contract-subagent-bypass.json` covers `subagent-skill-bypass`, a different rule). The Agent case alone proves the end-to-end CLI chain for spawn-gate and is exercised by `hooks:parity` (32/32). Defensible.
- Fixture 5 (Agent PostToolUse) asserts more state (`checkpoint_gate.phase`, `pending_log_reads[logPath].path`, `tool_calls_since`) than its sibling Task case at lines 206-234 (which only asserts `state.checkpoint_gate` is truthy). Net positive: Agent coverage is more thorough than the matching Task coverage. Not a finding.

## Acceptance Criteria

1. PreToolUse hook fires when Claude Code calls `Agent` with a skill handoff (end-to-end matcher → guard → normalizer → engine → rule chain).
2. Library injection produces `updatedInput` with all required methodology libraries when the tool is `Agent`.
3. Handoff validation blocks malformed handoffs when the tool is `Agent`.
4. Spawn-gate blocks unapproved spawns when the tool is `Agent`.
5. PostToolUse hook fires and tracks skill output (sets `pending_log_reads`, progresses checkpoint gates) when the tool is `Agent`.
6. `normalizeInvocation('Agent', input).tool === 'Task'` and the rest of the returned `NormalizedInvocation` matches the `'Task'` input case field-for-field (`taskPrompt`, `subagentType`, `model`, `handoffPath`, `handoff`, `skillName`, `skillPath`). `result.raw === input` (object identity) is preserved.
7. `normalizeInvocation('Task', input)` continues to behave identically to today.
8. No enforcement-rule source file, `appliesTo.tools` array, or rule priority is modified.
9. `test-task-lane-scope-tripwires.ts` still asserts `appliesTo.tools === ['Task']` for `library-injection` and `spawn-gate` and still passes byte-clean (no comments added, no nearby edits).
10. `bun run hooks:typecheck` and `bun run hooks:verify` pass.
11. All five Agent-flavored behaviors (normalizer canonicalization unit assertion, library-injection, spawn-gate blocking, handoff-schema blocking, PostToolUse pending-log + checkpoint progression) are exercised by `bun run hooks:verify`. The fixture-count delta is whatever falls out of behavior-owned hosting; the invariant is end-to-end behavior coverage, not a specific count.
12. `.claude/docs/reference-index.md` Hooks section has one new row for `test-normalize-agent-canonicalization.ts`. `package.json` `hooks:selftest` chain has one new clause for the same file.

## Regression Checklist

- `bun run hooks:typecheck` passes.
- `bun run hooks:verify` passes (typecheck + selftest + parity + verify-libraries + verify-mojibake).
- `bun .claude/hooks/tests/test-task-lane-scope-tripwires.ts` passes byte-clean.
- All five new Agent fixtures pass.
- All existing `'Task'` fixtures continue to pass without modification.
- `bun .claude/hooks/tests/test-normalize-agent-canonicalization.ts` passes when invoked directly and when invoked through `bun run hooks:selftest`.
- Optional `bun run framework:verify` passes end-to-end.

## Preservation Constraints

- `appliesTo.tools` arrays in every rule file under `.claude/hooks/infrastructure/enforcement/rules/` are unchanged.
- No rule-body `invocation.tool === 'Task'` check is widened to include `'Agent'`.
- No rule priority is reordered.
- `test-task-lane-scope-tripwires.ts` is byte-clean: no comments added, no nearby edits.
- All existing `'Task'`-flavored test cases continue to pass without modification.
- `invocation.raw = toolInput` (line 129 in `normalize.ts`) is unchanged.
- File names `pretool-task.ts` and `posttool-task.ts` are unchanged.
- `.claude/workflow/skill-shape-contract.md` line 54 prose is unchanged.
- `.claude/hooks/posttool/posttool-skill.ts`, `posttool-read.ts`, and other unrelated hook entries are unchanged.
- The `default:` branch in `normalize.ts` is unchanged.

## Rollout Notes

The change has zero runtime behavioral risk for `'Task'`-origin invocations (the canonicalization ternary is a no-op when `toolName === 'Task'`). The only new runtime path is the canonicalization branch for `'Agent'`-origin invocations, which is covered by the five mandatory fixtures. Rollout is a single PR/branch; no feature flag is needed; no migration script; no schema change. Backwards compatibility with environments still emitting `'Task'` is preserved by the ternary's else-branch.

## Done Means

The next time the orchestrator spawns a skill worker via `Agent` with a valid handoff JSON, the PreToolUse hook fires, injects libraries, validates the handoff, consults the spawn-gate, and either allows or blocks identically to today's `'Task'` behavior. The PostToolUse hook fires, parses outputs, sets `pending_log_reads`, and progresses checkpoint-gates identically. No enforcement-rule source file is modified. `bun run hooks:verify` is green. A future rename from `Agent` to a new external name would touch only the normalizer's one-line canonicalization plus the two entry-point guards plus the two `settings.json` matchers — same five touch points, no propagation through the rule layer.

## Framework Anchors

### Skills

- `.claude/skills/_template/SKILL.md` (skill-shape ground truth for the delegation lane).

### Documentation

- `.claude/docs/reference-index.md` — Hooks section (where the new normalizer test row lands), Workflow section, Root Artifacts section.
- `.claude/docs/validation.md` — layered enforcement model, hook surfaces, gate types, post-skill verification.
- `.claude/docs/framework-overview.md` — framework intent grounding.
- `.claude/docs/llm-context.md` — framework hierarchy `Workspace > Blueprint > Phase > Skill > Subroutine`; tool-name vocabulary.

### Workflow

- `.claude/workflow/skill-shape-contract.md` — line 54 deferred-alignment note this issue resolves; lines 42-54 leaf-executor rule referencing `Task`/`Agent` interchangeably.
- `.claude/workflow/orchestrator.md` — hook-fire expectations.
- `.claude/workflow/orchestrator/invoke-contract.md` — skill execution envelope semantics.

### Principles

- None directly governing this mechanical fix.

### Root Artifacts

- `.claude/settings.json` — hook matcher source of truth.
- `tsconfig.hooks.json` — typecheck target.
- `package.json` — `hooks:selftest`, `hooks:typecheck`, `hooks:verify`, `framework:verify` scripts; the new normalizer test registration lands here.

## Doc/Code Tensions

Inherits the three resolved-vocabulary entries from `planning/plan.md` `## Doc/Code Tensions` (Task/Agent vocabulary; framework-hierarchy scoping; tripwire-test Chesterton's-fence rationale). One implementation-grounding addition:

4. **`hooks:selftest` is a hand-maintained manifest, not auto-discovery.** `package.json:8` is one long `&&`-chain naming every test file individually. The planning brief framed registration as "selftest discovery"; implementation grounding clarifies it is hand-edited registration. The new normalizer test file must be explicitly appended to the chain. This is the only doc-vs-code mechanic that surfaced during implementation grounding; rule layer, normalizer module structure, and matcher semantics all matched the planning brief's contract.

## Addendum Log

- Implementation plan staged at user approval of `planning/plan.md`. Issue root advanced from `P-synth-agent-tool-hook-matcher/` to `I-draft-agent-tool-hook-matcher/`.
- Claude's independent implementation position written from `implementation/plan.md` + sibling `planning/plan.md` + live worktree grounding. Three live-source findings pinned: `hooks:selftest` is a hand-edited manifest at `package.json:8`; `test-enforcement-parity.ts` is JSON-fixture-driven and cannot host the normalizer unit assertion; pre-edit greps return clean by static inspection.
- Codex's independent implementation position written from the same sources. Convergent with Claude's on every substantive design decision; named specific JSON fixture filenames (`pretool-task-contract-canonical.json`, `pretool-task-contract-block-no-emit.json`); proposed CLI-execution discipline for end-to-end fixtures.
- Claude's rebuttal addendum adopted three Codex refinements (specific JSON fixture filenames; CLI-execution discipline as a hard rule; pre-edit greps as the implementer's first executable step), held two Claude refinements (line-level edit specificity; between-step `hooks:typecheck` verification gates), surfaced one filesystem-grounded refinement (`posttool-task-contract-pending-log.json` as a potential fixture-5 JSON host).
- Codex's rebuttal addendum adopted two Claude refinements (`test-enforcement-parity.ts` disqualification; `package.json` registration as mandatory), pushed back on harness-owned fixture-hosting philosophy in favor of behavior-owned, recommended `test-checkpoint-gate-integration.ts` as the AC-gating host for fixture 5, and disputed Claude's "total fixture count rises by exactly four cases" invariant.
- Synthesis pass resolved three forks. Fork 1 (fixture hosting philosophy): Codex's behavior-owned framing adopted with Claude's CLI-execution discipline preserved as the hard rule. Fork 2 (fixture 5 host): Codex's `test-checkpoint-gate-integration.ts` recommendation adopted as AC-gating; optional complementary `posttool-task-contract-pending-log.json` Agent case left as implementer's discretion. Fork 3 (count invariant): Codex's "behavior coverage, not specific count" framing adopted; AC #11 reworded. All other consultant points were convergent or non-contested.
- Implementation synthesis approved by user. Issue root advanced from `I-synth-agent-tool-hook-matcher/` to `I-ready-agent-tool-hook-matcher/` in the active worktree. Main checkout retains only the original `P-draft-agent-tool-hook-matcher.md` portable seed report; no folder propagation needed there (matches the precedent set by the prior `framework-bound-issue-skills` issue). Plan is now execution-ready for `tamdoma-implement-issue`.
- 2026-05-11 Codex QA review addendum authored by Codex using Codex (GPT-5, per session context). No blocking findings. Verified pre-edit grep expectations, exact Agent settings siblings, normalizer-only canonicalization, unchanged rule files and tripwire file, all five Agent behavior fixtures, `package.json` selftest registration, reference-index row, and green direct/parity/checkpoint/selftest/hooks:verify gates.
- Implementation completed after clean QA pass. Issue root advanced from `I-ready-agent-tool-hook-matcher/` to `C-ready-agent-tool-hook-matcher/` in the active worktree; the primary checkout still contains only the original portable seed report for this slug.
- 2026-05-11 Codex contract review addendum authored by Codex using Codex (GPT-5, per developer/session context). No blocking findings. Verified framework anchors, Doc/Code Tensions, normalizer-only Agent canonicalization, widened task-lane hook entries, exact Agent settings siblings, preserved rule files/tripwire, all five Agent behavior fixtures, and green `bun run hooks:verify`. Issue root advanced from `C-ready-agent-tool-hook-matcher/` to `D-merge-agent-tool-hook-matcher/` in the active worktree; the primary checkout still contains only the original portable seed report for this slug.
- 2026-05-11 Claude independent contract review pass authored by Claude (Opus 4.7, 1M context). No blocking findings. Independent verification of all twelve acceptance criteria via direct file reads (`normalize.ts:117-133`, `pretool-task.ts:21`, `posttool-task.ts:259`, `settings.json:83-92`/`135-144`, `package.json:8`, `reference-index.md:204`) and direct execution (`test-normalize-agent-canonicalization.ts` 4/4 PASS; `test-task-lane-scope-tripwires.ts` 2/2 PASS; `bun run hooks:typecheck` green; `bun run hooks:verify` green with parity 32/32). Two informational implementer-discretion observations recorded in the Review Addendum (fixture 3 hosting in `pretool-task-contract-canonical.json`; fixture 5 asserting more state than its sibling Task case). Issue root remains at `D-merge-agent-tool-hook-matcher/` in the active worktree; main checkout retains only the seed report.
- 2026-05-11 Merge attempt blocked by unrelated pre-existing unresolved merge state on the main checkout. `tamdoma-merge-issue` ran on the worktree successfully through the auto-commit step (worktree HEAD `793191d feat(agent-tool-hook-matcher): finalize implementation`, 16 files, 1699 insertions). Merge into `main` halted before invocation: main has six paths in `DU` (deleted-by-us / updated-by-them) state for a different in-flight issue at `issues/P-synth-improve-context-loading/{planning,implementation}/{claude,codex,plan}.md` with stages 1 and 3 populated in the index, plus a `.git/AUTO_MERGE` marker, while `MERGE_HEAD` is absent. The blocking state belongs to a sibling issue (`improve-context-loading`) and must not be touched from this skill. Per the skill's `## Failure Rule`, the worktree, branch, and `D-merge-` issue root are preserved unchanged; no push, no docs-pass, no broadcast, no cleanup performed. Resumption requires the operator to resolve or abort the `improve-context-loading` merge state on main, then re-invoke `/tamdoma-merge-issue agent-tool-hook-matcher`.
