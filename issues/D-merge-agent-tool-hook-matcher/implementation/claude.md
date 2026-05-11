# Position

The approved planning brief (`planning/plan.md`) decides the design: canonicalize `'Agent'` to `'Task'` once at the top of `normalizeInvocation()`; widen the two Task-lane entry guards; add two sibling exact-match matcher stanzas to `.claude/settings.json`; land exactly five mandatory Agent test fixtures; zero rule-layer edits; tripwire test byte-clean. Implementation-pass grounding against the live worktree confirms every line reference and surfaces three execution-mechanic facts the planning brief left to discovery (`.claude/docs/reference-index.md`):

1. **`hooks:selftest` is a hand-maintained manifest, not auto-discovery** (`package.json:8`). The script is one long `&&`-chain naming every test file individually. Any new test file lands invisible to `bun run hooks:verify` unless its `bun .claude/hooks/tests/<name>.ts` invocation is added to that chain. The planning brief's Workstream 5 fixture 1 — the normalizer behavioral assertion — must update `package.json` if it lands in a new file. The conditional `reference-index.md` row becomes paired with a conditional `package.json` `hooks:selftest` registration.

2. **`test-enforcement-parity.ts` cannot host the normalizer unit assertion.** Reading it end-to-end (`.claude/hooks/tests/test-enforcement-parity.ts:81-137`) shows it is a JSON-fixture driver: it loads `harness/fixtures/*.json`, executes the named CLI hook via `runCliHook()`, and matches exit codes plus output patterns. It does not import `normalize.ts` and cannot assert on `normalizeInvocation()` return-value field parity. The planning brief's "preferred existing host" framing for fixture 1 needs to collapse to a dedicated new file. The four end-to-end Agent fixtures (Workstream 5 fixtures 2-5), by contrast, *do* fit the parity harness as JSON fixtures, which is a clean fit.

3. **The pre-edit greps the planning brief lifted into pre-edit verifications return clean today.** All `invocation.tool` references outside `.claude/hooks/infrastructure/enforcement/` are zero hits — every match is inside the enforcement folder. `toolName` references inside `.claude/hooks/posttool/` are limited to the per-hook destructuring + entry-guard sites in `posttool-task.ts`, `posttool-skill.ts`, and `posttool-read.ts`. R1 and R2 mitigations pass by static inspection; the implementer can record the grep outputs and proceed without further investigation.

One subtle observation worth surfacing: `user-phase-gate.ts:48` records `invocation.tool` in block-telemetry (`blockedTool: invocation.tool`) and `pending-log-read.ts:41` pluralizes `invocation.tool === 'Skill' ? 'skills' : 'Tasks'` in user-facing error text. After canonicalization, an Agent-origin block telemetrizes as `"Task"` and pluralizes as `"Tasks"`. This is correct: the framework's internal canonical name is `Task`, the user-facing vocabulary the rule layer emits should align with the canonical name, and `invocation.raw = toolInput` preserves the original Agent-side input shape for forensic reconstruction. No regression; consistent with `## Doc/Code Tensions` entry 1 in the planning brief.

# Recommended Direction

## Five touch points, ordered for verification-leverage

### Touch point 1 — Normalizer canonicalization (keystone)

File: `.claude/hooks/infrastructure/enforcement/normalize.ts`. Current relevant lines: 116-130 (function signature + invocation literal); 132 (switch header) (`.claude/docs/reference-index.md` Hooks section).

Exact edit:

- Before line 117 (`const invocation: NormalizedInvocation = {`), insert: `const canonicalToolName = toolName === 'Agent' ? 'Task' : toolName;`
- Line 118 (`tool: toolName,`) → `tool: canonicalToolName,`
- Line 132 (`switch (toolName) {`) → `switch (canonicalToolName) {`
- `invocation.raw = toolInput` (line 129) untouched — raw input is evidence, not policy.
- Do not add a `case 'Agent':` branch. The canonicalization makes it dead code.

Verification after this edit alone: `bun run hooks:typecheck` passes. Nothing routes yet because the entry-point guards still reject `'Agent'`. This step is intentionally inert end-to-end.

### Touch point 2 — Pretool entry guard

File: `.claude/hooks/pretool/pretool-task.ts`. Current line 21 (`.claude/docs/reference-index.md` Hooks section).

Exact edit:

- Line 21 (`if (toolName !== 'Task') {`) → `if (toolName !== 'Task' && toolName !== 'Agent') {`
- Lines 22-23 unchanged (`exitAllow();` body and closing brace).
- No other line in `pretool-task.ts` is touched. The `require('../infrastructure/enforcement')` at line 25 picks up the canonicalized `normalizeInvocation` automatically via `infrastructure/enforcement/index.ts:18` (`.claude/hooks/infrastructure/enforcement/index.ts`).

### Touch point 3 — Posttool entry guard

File: `.claude/hooks/posttool/posttool-task.ts`. Current line 259 (`.claude/docs/reference-index.md` Hooks section).

Exact edit:

- Line 259 (`if (toolName !== 'Task') {`) → `if (toolName !== 'Task' && toolName !== 'Agent') {`
- Lines 260-261 unchanged (`drainAndExitAllow();` body and closing brace).
- Lines 263-279 unchanged. `posttool-task.ts` does not call `normalizeInvocation`; it reads `toolInput.prompt`/`toolInput.description` directly (lines 267-271), which are the same key names the `Agent` tool input carries. No further widening needed inside the function body.

### Touch point 4 — Settings matchers

File: `.claude/settings.json`. Current PreToolUse matchers at lines 52-112 (Task at lines 73-82); PostToolUse matchers at lines 114-145 (Task at lines 115-124) (`.claude/docs/reference-index.md` Root Artifacts section).

Exact edit — PreToolUse array, immediately after the existing Task stanza (closing `},` on line 82):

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

Exact edit — PostToolUse array, immediately after the existing Task stanza (closing `},` on line 124):

```json
{
  "matcher": "Agent",
  "hooks": [
    {
      "type": "command",
      "command": "bun .claude/hooks/posttool/posttool-task.ts",
      "timeout": 8
    }
  ]
},
```

All other matchers (`Write`, `Edit`, `Skill`, `Read`, `Bash`) and the `permissions`, `env`, `UserPromptSubmit` blocks remain untouched. Two stanzas — not a regex matcher — because Claude Code's documented matcher semantics only guarantee exact-match strings; a `"Task|Agent"` regex matcher relies on undocumented runtime behavior that the bypass-repair must not depend on.

After this edit, an `Agent` invocation reaches `pretool-task.ts`, passes the widened guard at line 21, enters `normalizeInvocation` where `canonicalToolName === 'Task'`, exits the normalizer with `invocation.tool === 'Task'`, and runs through the existing rule layer end-to-end.

### Touch point 5 — Five mandatory test fixtures

Files under `.claude/hooks/tests/` and `.claude/hooks/tests/harness/fixtures/` (`.claude/docs/reference-index.md` Hooks section).

**Fixture 1 — Normalizer canonicalization unit assertion (mandatory new file).** Create `.claude/hooks/tests/test-normalize-agent-canonicalization.ts`. Import `normalizeInvocation` from `../infrastructure/enforcement/normalize` (or `../infrastructure/enforcement` via the barrel). Construct a fixed `toolInput` with `prompt`, `description`, `subagent_type`, and `model` keys. Run `normalizeInvocation('Task', input)` once and `normalizeInvocation('Agent', input)` once; assert field-for-field parity on `tool` (both `'Task'`), `taskPrompt`, `subagentType`, `model`, `handoffPath`, `handoff`, `skillName`, `skillPath`. Assert that the `'Agent'` case also preserves `invocation.raw === toolInput`. Follow the byte-style of `test-task-lane-scope-tripwires.ts` (no external runners, exit code 1 on failure, plain `console.log` per assertion). Register the file in `package.json` `hooks:selftest` chain (see Touch point 6).

**Fixtures 2-5 — End-to-end Agent fixtures in the parity harness (mandatory JSON fixtures).** The four end-to-end Agent fixtures fit cleanly as JSON cases under `.claude/hooks/tests/harness/fixtures/`. Each JSON case sets `input.tool_name: 'Agent'`, mirrors the matching `'Task'` case's setup/state/input shape, and inherits the same expected exit-code / stderr-pattern assertions:

- Fixture 2 (`library-injection` PreToolUse Agent): host alongside the matching `'Task'` case in whichever fixture JSON currently exercises library injection through `.claude/hooks/pretool/pretool-task.ts`. Asserts `hookSpecificOutput.updatedInput` mirrors the Task case.
- Fixture 3 (`spawn-gate` PreToolUse Agent): host alongside the matching `'Task'` case in the same JSON fixture file. Asserts the gate fires (exit code 1 with the spawn-gate stderr signature) for an unapproved spawn.
- Fixture 4 (`handoff-schema` PreToolUse Agent blocking): host alongside the matching `'Task'` malformed-handoff case. Asserts the schema block fires identically.
- Fixture 5 (`posttool` Agent log/checkpoint progression): host alongside the matching `'Task'` case in the JSON fixture that exercises `posttool-task.ts`. Sets `tool_name: 'Agent'`, provides synthetic `toolOutput` with a log path, asserts `pending_log_reads` progression mirrors the Task case.

If the parity harness fixture JSONs do not currently contain Task cases for one of these surfaces (e.g., posttool log/checkpoint may live in `test-checkpoint-gate-integration.ts` rather than a JSON fixture), host the Agent case alongside the matching Task case in that TypeScript test file. The fixture-vs-TS choice is purely "wherever the matching Task case lives today," not a design choice.

### Touch point 6 — Selftest registration and reference-index alignment

Two conditional touchpoints that follow from Touch point 5 fixture-host choices.

**Selftest manifest.** If fixture 1 lands as `test-normalize-agent-canonicalization.ts` (a new file), append `&& bun .claude/hooks/tests/test-normalize-agent-canonicalization.ts` to the `hooks:selftest` chain in `package.json:8`. Insert position: near the other lane-scope tests (alphabetically near `test-task-lane-scope-tripwires.ts`). The planning brief framed this as "selftest discovery" — implementation grounding clarifies it is hand-edited manifest registration.

**Reference-index alignment.** If fixture 1 lands as a new file, add one row to `.claude/docs/reference-index.md` Hooks section near the existing `test-task-lane-scope-tripwires.ts` row. Format: match the existing table column shape (filename, purpose, related docs).

Fixtures 2-5, when they land as JSON inside existing fixture files, require no `package.json` edit and no `reference-index.md` edit — the parity harness already discovers `harness/fixtures/*.json` and the parity test is already in the selftest manifest.

## Order of operations

Execute in the order below; each step has a meaningful verification gate.

1. **Touch point 1** (normalizer keystone). Run `bun run hooks:typecheck`. Expected: green. No routing change yet because matchers still gate.
2. **Touch point 5 fixture 1** (normalizer canonicalization unit assertion as new file). Run the new test directly: `bun .claude/hooks/tests/test-normalize-agent-canonicalization.ts`. Expected: pass. This isolates keystone correctness before any routing changes go live.
3. **Touch point 6 first half** (`package.json` selftest registration). Run `bun run hooks:selftest`. Expected: the new test executes inline and the rest of the chain still passes.
4. **Touch points 2 + 3** (pretool + posttool guards widened). Run `bun run hooks:typecheck`. Expected: green. Still no routing change because settings matchers still gate.
5. **Touch point 4** (settings matchers). At this point Agent invocations route end-to-end. Run `bun run hooks:verify`. Expected: green; existing Task fixtures and tripwires pass unchanged.
6. **Touch point 5 fixtures 2-5** (end-to-end Agent JSON fixtures or TS cases). Run `bun run hooks:verify` again. Expected: the new Agent fixtures pass, total fixture count rises by exactly four cases across the affected hosts.
7. **Touch point 6 second half** (`reference-index.md` row) if fixture 1 lives in a new file.
8. **Final gate.** Run `bun run hooks:verify` one more time end-to-end. Then optionally `bun run framework:verify` for cross-suite confirmation.

## What stays byte-clean

- Every file under `.claude/hooks/infrastructure/enforcement/rules/`.
- `.claude/hooks/infrastructure/enforcement/engine.ts`.
- `.claude/hooks/tests/test-task-lane-scope-tripwires.ts` (the active tripwire is a contract; the Chesterton's-fence rationale lives in `planning/plan.md` `## Doc/Code Tensions` entry 3, not in any comment or header).
- `.claude/workflow/skill-shape-contract.md` line 54 (deferred-alignment prose cleanup is a separate follow-up).
- `.claude/hooks/posttool/posttool-skill.ts`, `.claude/hooks/posttool/posttool-read.ts`, and every other hook entry-point file. The Agent matcher routes to `pretool-task.ts` / `posttool-task.ts` only; other hook entry points are untouched.

# Risks

## R1. `invocation.tool` audit confirms zero non-rule consumers

Pre-edit verification 1 from `planning/plan.md` returns the following grep result for `invocation.tool` outside `.claude/hooks/infrastructure/enforcement/`: zero hits. Every match in the worktree is inside the enforcement folder — `engine.ts` (the `getApplicableRules()` filter at line 126), `rules/*.ts` (15 rule files), and `normalize.ts` itself. R1 is closed by inspection. No logger, audit, or telemetry consumer outside the rule layer reads `invocation.tool` expecting the external tool name.

The two rule-layer consumers that emit `invocation.tool` to *user-visible* surfaces are `user-phase-gate.ts:48` (block-telemetry field `blockedTool: invocation.tool`) and `pending-log-read.ts:41` (pluralization in error string). After canonicalization, both emit `"Task"` for Agent-origin invocations. This is correct framework-canonical vocabulary; the `invocation.raw` preservation gives forensic readers the original input shape. Not a regression (`.claude/docs/llm-context.md` framework hierarchy vocabulary).

## R2. `toolName` posttool audit confirms only guard sites

Pre-edit verification 2 from `planning/plan.md` returns the following grep result for `toolName` inside `.claude/hooks/posttool/`: only the destructuring site at `posttool-task.ts:257`, the guard at `posttool-task.ts:259`, and equivalent sites in `posttool-skill.ts` and `posttool-read.ts` for their own lane guards. R2 is closed by inspection. The widened guard at `posttool-task.ts:259` is sufficient; no other line in `posttool-task.ts` references `toolName`.

## R3. Settings.json matcher engine behavior

Adopted from `planning/plan.md` R3 unchanged: two sibling exact-match stanzas in PreToolUse and PostToolUse arrays depend only on documented matcher semantics. No regex matcher; no reliance on undocumented Claude Code runtime behavior.

## R4. Future-rename parity drift

If `Agent` is renamed again (to `Worker`, etc.) in a future Claude Code release, the five-touch-point pattern documented here is the migration path: normalizer ternary expands, two entry-point guards widen, two matchers added. The five mandatory Agent fixtures land alongside future-Worker fixtures the same way. Tripwire test stays byte-clean. The Doc/Code Tensions entry 3 in the planning brief captures the canonical migration shape for the next reader.

## R5. Selftest manifest discovery

Adopted from `planning/plan.md` R5 with a concrete refinement: `hooks:selftest` is a manifest (`package.json:8`), not auto-discovery. The new test file at `.claude/hooks/tests/test-normalize-agent-canonicalization.ts` must be added to that chain explicitly. Verification: after editing `package.json`, run `bun run hooks:selftest` and confirm the new test prints its banner in the output. The risk is a typo in the appended `&&` clause; mitigated by running the chain locally before declaring done.

## R6. Pre-existing fixture-host topology

The four end-to-end Agent JSON fixtures (Workstream 5 fixtures 2-5) land in `harness/fixtures/*.json` files alongside their matching `'Task'` cases. If some of those surfaces — particularly the posttool log/checkpoint progression — are currently tested only via TypeScript-direct assertions (`test-checkpoint-gate-integration.ts`) and not via JSON fixtures, the implementer hosts the Agent case in the matching TypeScript file. This is not a fork; it is a discovery during edit time. Verification: after fixtures 2-5 land, total fixture count visible under `bun run hooks:parity` rises by however many JSON cases were added, and the affected TypeScript tests print one additional Agent case banner each.

## R7. Out-of-scope follow-ups remain out of scope

Three items remain explicitly off the implementation surface for this issue (`planning/plan.md` `## Open Items`): silent-bypass detection (`default:` branch warning in `normalize.ts`), stretch Agent fixture coverage beyond the five mandatory tests, `skill-shape-contract.md` line 54 prose cleanup, and orchestrator runbook documentation refresh. The implementation pass must not absorb them. If a future regression motivates one, it gets its own issue.

# Simpler Alternative

The simplest correct alternative within the bounds of the approved planning brief is to delete Touch point 6's `package.json` selftest registration entirely and rely on `bun run hooks:parity` (which auto-discovers all JSON fixtures under `harness/fixtures/`) to exercise both the normalizer keystone (indirectly through the four end-to-end Agent fixtures) and the rule chain. Under this alternative, fixture 1 is not a TypeScript unit assertion at all; it is a fifth JSON fixture that simply exercises `pretool-task.ts` with `tool_name: 'Agent'` and an absent handoff, asserting `exit code 0 and no enforcement decisions logged` — which proves canonicalization indirectly because the default behavior is reached only when normalizer succeeds.

I reject this alternative for one reason: indirect proof of a unit invariant is fragile. The keystone — `normalizeInvocation('Agent', input).tool === 'Task'` and field-for-field parity with the Task input case — is the single line of code the entire fix relies on. A future regression that breaks the canonicalization (e.g., a refactor that moves the ternary into a helper that gets quietly disabled) would not be caught by end-to-end fixtures alone because the fixtures could plausibly still exit code 0 for unrelated reasons (matcher gating, fail-open paths). A dedicated unit assertion that reads `normalizeInvocation`'s return value directly catches the regression at the smallest possible surface. The cost is one new file plus one line in `package.json:8`; the value is invariant-pinning of the keystone. Worth it.

A second simpler alternative — also rejected — would be to skip the `bun run hooks:typecheck` gate between Touch points 1 and 2 and just run the full `bun run hooks:verify` once at the end. I reject this because the planning brief's ordered-execution discipline (verify after each TypeScript edit before adding the next) is explicitly designed to catch a typecheck regression at the smallest possible cause-effect distance. The cost of `bun run hooks:typecheck` is sub-second; the cost of debugging a five-edit composite typecheck failure is meaningfully higher.

The planning brief's already-rejected alternatives (widen `appliesTo.tools` on every rule; use a regex matcher; add `case 'Agent':` branch in the normalizer) remain rejected in the implementation pass for the same reasons. No new alternatives surfaced during live-source grounding.

# Checklist

## Pre-edit verifications

- [x] `git grep "invocation.tool" .claude/hooks/` outside `.claude/hooks/infrastructure/enforcement/`. Result captured: zero hits. R1 closed by inspection.
- [x] `git grep "toolName" .claude/hooks/posttool/`. Result captured: only destructuring sites and per-lane entry guards in `posttool-task.ts`, `posttool-skill.ts`, `posttool-read.ts`. R2 closed by inspection.
- [ ] Confirm `infrastructure/enforcement/index.ts:18` re-exports `normalizeInvocation` from `./normalize`. (Confirmed by live read at planning grounding; recorded here for the implementer's own pass.)
- [ ] Confirm `test-task-lane-scope-tripwires.ts` is exactly 40 lines and contains only the two `appliesTo.tools === ['Task']` assertions. (Confirmed at planning grounding.)

## Workstream 1 — Normalizer keystone

- [ ] Open `.claude/hooks/infrastructure/enforcement/normalize.ts`.
- [ ] Insert `const canonicalToolName = toolName === 'Agent' ? 'Task' : toolName;` immediately before the `const invocation: NormalizedInvocation = {` literal at line 117.
- [ ] In the invocation literal, change `tool: toolName,` (line 118) to `tool: canonicalToolName,`.
- [ ] Change `switch (toolName) {` (line 132) to `switch (canonicalToolName) {`.
- [ ] Verify `invocation.raw = toolInput` (line 129) is unchanged.
- [ ] Verify no `case 'Agent':` branch was added.
- [ ] Run `bun run hooks:typecheck`. Expected: green.

## Workstream 2 — Pretool guard

- [ ] Open `.claude/hooks/pretool/pretool-task.ts`.
- [ ] Change line 21 from `if (toolName !== 'Task') {` to `if (toolName !== 'Task' && toolName !== 'Agent') {`.
- [ ] Verify lines 22-23 (`exitAllow();` body and closing brace) are unchanged.
- [ ] Verify no other line in `pretool-task.ts` is touched.
- [ ] Run `bun run hooks:typecheck`. Expected: green.

## Workstream 3 — Posttool guard

- [ ] Open `.claude/hooks/posttool/posttool-task.ts`.
- [ ] Change line 259 from `if (toolName !== 'Task') {` to `if (toolName !== 'Task' && toolName !== 'Agent') {`.
- [ ] Verify lines 260-261 (`drainAndExitAllow();` body and closing brace) are unchanged.
- [ ] Verify no other line in `posttool-task.ts` is touched.
- [ ] Run `bun run hooks:typecheck`. Expected: green.

## Workstream 4 — Settings matchers

- [ ] Open `.claude/settings.json`.
- [ ] In the PreToolUse array, immediately after the existing Task stanza (closing `},` on line 82), insert the Agent stanza shown in Touch point 4 above.
- [ ] In the PostToolUse array, immediately after the existing Task stanza (closing `},` on line 124), insert the Agent stanza shown in Touch point 4 above.
- [ ] Verify the Write, Edit, Skill, Read, and Bash matchers in PreToolUse and the Skill and Read matchers in PostToolUse are unchanged.
- [ ] Verify the `permissions`, `env`, and `UserPromptSubmit` blocks are unchanged.
- [ ] Validate the JSON: run any local JSON validator or `bun -e "JSON.parse(require('fs').readFileSync('.claude/settings.json','utf8'))"`.

## Workstream 5 — Test fixtures

### Fixture 1 — Normalizer canonicalization unit assertion

- [ ] Create `.claude/hooks/tests/test-normalize-agent-canonicalization.ts`.
- [ ] Import `normalizeInvocation` from `../infrastructure/enforcement/normalize` (or `../infrastructure/enforcement`).
- [ ] Construct a fixed `toolInput` with `prompt`, `description`, `subagent_type`, and `model` keys representative of the live Agent tool shape.
- [ ] Run `normalizeInvocation('Task', input)` once and `normalizeInvocation('Agent', input)` once.
- [ ] Assert `result.tool === 'Task'` for both calls.
- [ ] Assert field-for-field parity on `taskPrompt`, `subagentType`, `model`, `handoffPath`, `handoff`, `skillName`, `skillPath` between the two return values.
- [ ] Assert `result.raw === input` (object identity) for the Agent call.
- [ ] Follow the byte-style of `test-task-lane-scope-tripwires.ts`: plain `console.log` per assertion, exit code 1 on first failure.
- [ ] Run `bun .claude/hooks/tests/test-normalize-agent-canonicalization.ts` directly. Expected: green.

### Fixture 2 — End-to-end PreToolUse Agent library-injection

- [ ] Locate the JSON fixture file under `.claude/hooks/tests/harness/fixtures/` that contains the matching `'Task'` case for library injection through `pretool-task.ts`. If no JSON fixture hosts this case today, locate the matching case in `test-library-injection.ts` or `test-library-injection-regressions.ts`.
- [ ] Add an Agent case alongside the Task case: identical setup, identical state, `input.tool_name: 'Agent'`, identical expected `hookSpecificOutput.updatedInput` shape.
- [ ] Run `bun run hooks:parity` (or the host TypeScript test directly). Expected: new case passes, all existing Task cases still pass.

### Fixture 3 — End-to-end PreToolUse Agent spawn-gate

- [ ] Locate the JSON fixture file or TypeScript host with the matching `'Task'` case for spawn-gate blocking through `pretool-task.ts` (likely `test-spawn-gate-rule.ts`).
- [ ] Add an Agent case alongside the Task case with `input.tool_name: 'Agent'` and an unapproved spawn payload.
- [ ] Assert the gate fires (exit code 1 with the spawn-gate stderr signature) identically to the Task case.
- [ ] Run the host directly. Expected: pass.

### Fixture 4 — End-to-end PreToolUse Agent handoff-schema blocking

- [ ] Locate the JSON fixture file or TypeScript host with the matching `'Task'` malformed-handoff case for `handoff-schema` blocking through `pretool-task.ts`.
- [ ] Add an Agent case alongside the Task case with `input.tool_name: 'Agent'` and a malformed handoff payload.
- [ ] Assert the schema block fires identically to the Task case.
- [ ] Run the host directly. Expected: pass.

### Fixture 5 — End-to-end PostToolUse Agent log/checkpoint progression

- [ ] Locate the JSON fixture or TypeScript host (likely `test-checkpoint-gate-integration.ts`) with the matching `'Task'` case for pending-log-read population and checkpoint progression through `posttool-task.ts`.
- [ ] Add an Agent case alongside the Task case with `input.tool_name: 'Agent'`, synthetic `toolOutput` containing a log path, and the matching prompt/handoff fixture.
- [ ] Assert `state.pending_log_reads` populates identically and checkpoint progression mirrors the Task case.
- [ ] Run the host directly. Expected: pass.

## Workstream 6 — Selftest registration and reference-index alignment

- [ ] If Fixture 1 landed as a new file (`test-normalize-agent-canonicalization.ts`), edit `package.json:8` `hooks:selftest` chain to append `&& bun .claude/hooks/tests/test-normalize-agent-canonicalization.ts` near the `test-task-lane-scope-tripwires.ts` clause.
- [ ] If Fixture 1 landed as a new file, add one row to `.claude/docs/reference-index.md` Hooks section in the existing table column shape.
- [ ] If Fixtures 2-5 landed entirely in existing fixture JSONs and existing TypeScript test files, no `package.json` edit and no `reference-index.md` edit is required for them.

## Workstream 7 — Verification gates

- [ ] `bun run hooks:typecheck` passes.
- [ ] `bun run hooks:selftest` passes (now includes the new normalizer canonicalization test).
- [ ] `bun run hooks:parity` passes (now includes the new Agent JSON fixtures, if any landed there).
- [ ] `bun .claude/hooks/tests/test-task-lane-scope-tripwires.ts` passes byte-clean (file unchanged from today; assertion `appliesTo.tools === ['Task']` still passes because canonicalization keeps the rule layer in its current shape).
- [ ] `bun run hooks:verify` end-to-end passes (typecheck + selftest + parity + verify-libraries + verify-mojibake).
- [ ] Optional: `bun run framework:verify` end-to-end passes.

## Preservation constraints

- [ ] `appliesTo.tools` arrays in every rule file under `.claude/hooks/infrastructure/enforcement/rules/` are unchanged.
- [ ] No rule-body `invocation.tool === 'Task'` check is widened to include `'Agent'`.
- [ ] No rule priority is reordered.
- [ ] `test-task-lane-scope-tripwires.ts` is byte-clean: no comments added, no nearby edits, exit code still 0 with current assertions.
- [ ] All existing `'Task'`-flavored test cases continue to pass without modification.
- [ ] `invocation.raw = toolInput` (line 129 in `normalize.ts`) is unchanged — raw input is evidence, not policy.
- [ ] File names `pretool-task.ts` and `posttool-task.ts` are unchanged; they remain the canonical Task-lane entry points.
- [ ] `.claude/workflow/skill-shape-contract.md` line 54 prose is unchanged (deferred-alignment cleanup is a separate follow-up issue).
- [ ] `.claude/hooks/posttool/posttool-skill.ts`, `posttool-read.ts`, and other unrelated hook entries are unchanged.
- [ ] The `default:` branch in `normalize.ts` is unchanged (silent-bypass detection is a separate follow-up issue).

## Done means

- [ ] The next `Agent`-tool invocation with a valid handoff JSON drives `pretool-task.ts` end-to-end: matcher fires, entry guard passes, normalizer canonicalizes, engine runs all applicable rules, library injection emits `updatedInput`, handoff-schema validates, spawn-gate consults state.
- [ ] The matching PostToolUse hook fires, parses outputs, sets `pending_log_reads`, and progresses checkpoint-gates identically to the Task-tool path.
- [ ] No enforcement-rule source file under `.claude/hooks/infrastructure/enforcement/rules/` is modified.
- [ ] `bun run hooks:verify` is green.

## Rebuttal Addendum

Codex's independent implementation position is substantially convergent with mine on every substantive design decision: same five-touch-point shape, same normalizer-keystone ternary, same widened-guard pattern, same two sibling exact-match settings stanzas, same dedicated normalizer unit test file with `package.json` `hooks:selftest` registration, same disqualification of `test-enforcement-parity.ts` as the host for the normalizer unit assertion. There is no real fork between the two positions on the *what* of execution. The rebuttal narrows three areas where Codex's position is sharper than mine and I adopt the refinements, holds two areas where my position is sharper than Codex's, and surfaces one filesystem-grounded refinement that goes beyond both positions.

### Adopt 1 — Codex's specific JSON fixture filenames (filesystem-verified)

Codex names two specific JSON fixture targets that my position left as "wherever the matching Task case lives today":

- `pretool-task-contract-canonical.json` — Codex names this for Agent library-injection coverage.
- `pretool-task-contract-block-no-emit.json` — Codex names this for Agent malformed-handoff blocking with no `hookSpecificOutput`.

I verified both files exist verbatim in `.claude/hooks/tests/harness/fixtures/`. Codex's specificity is more actionable for the implementer than my "locate the matching Task case wherever it lives today" hedge. Synthesis should adopt:

- Fixture 2 (library-injection Agent) → host as a new case inside `pretool-task-contract-canonical.json`.
- Fixture 4 (handoff-schema malformed-block Agent) → host as a new case inside `pretool-task-contract-block-no-emit.json`.

This implies fixture 3 (spawn-gate Agent blocking) also has a natural home. Filesystem inspection shows `pretool-task-contract-subagent-bypass.json` exists, which likely covers a spawn-gate-adjacent flow. The implementer should inspect that file's existing Task case shape during the Workstream 5 pass; if it does not cover unapproved-spawn blocking, the implementer creates `pretool-task-contract-spawn-gate-agent.json` as a sibling, or hosts the case in the most semantically-matched existing pretool fixture. Synthesis should record this as: "host fixture 3 alongside the existing Task spawn-gate-blocking case in whichever pretool-task fixture currently exercises spawn-gate; create a sibling fixture only if no existing host fits."

### Adopt 2 — CLI-execution discipline for the four end-to-end Agent fixtures

Codex's R2 is the sharpest contribution of the position: *"False confidence from rule-only tests. Adding Agent cases directly to `test-library-injection.ts` or `test-spawn-gate-rule.ts` would not prove the entry guard, settings matcher, or normalizer path. Agent coverage must include CLI hook execution for the end-to-end fixtures."*

My position said the implementer should host the Agent case "wherever the matching Task case lives today" — including possibly inside `test-library-injection.ts` or `test-spawn-gate-rule.ts` if those TypeScript tests host the matching Task cases. Codex is correct that this would be insufficient. If `test-library-injection.ts` constructs an invocation directly and passes it to a rule body, an `'Agent'` `invocation.tool` value would either (a) fail the rule's `appliesTo.tools` filter (because rules only accept `'Task'`), proving nothing, or (b) require a manual canonicalization in the test setup, which would *exercise the rule layer without exercising the canonicalization chain*.

The correct test-shape rule, which synthesis should adopt: **the four end-to-end Agent fixtures must exercise the full CLI hook execution path — `bun .claude/hooks/pretool/pretool-task.ts` or `bun .claude/hooks/posttool/posttool-task.ts` invoked through `runCliHook()` — so that the matcher → entry guard → normalizer → engine → rule chain is exercised end-to-end.** That makes JSON fixtures under `harness/fixtures/` the right primary home, since the parity runner already drives the CLI execution path. TypeScript test files are an acceptable secondary home *only* when they also drive the CLI execution path (`test-checkpoint-gate-integration.ts` does drive `posttool-task.ts` via CLI execution per its existing pattern).

This adoption tightens my position's ambiguity into a hard rule. The five mandatory tests now decompose cleanly:

- Fixture 1 — TypeScript unit assertion, direct `normalizeInvocation()` import, no CLI execution (it is testing the normalizer in isolation, which is the *point* of being a unit test).
- Fixtures 2-5 — CLI hook execution mandatory, either via parity-harness JSON fixture or via a TypeScript test that uses `runCliHook()` or equivalent.

### Adopt 3 — Pre-edit greps as the implementer's first executable step

Codex frames the two pre-edit greps as *"worth keeping as the first executable step"* the implementer runs. My position framed them as already resolved by my own planning-grounding pass: "R1 closed by inspection."

Both framings are correct but the implementer-facing instruction is sharper as Codex states it. The greps should be re-run by the implementer at the start of the implementation pass, not trusted from the planning-grounding pass alone, because (a) the worktree could drift between planning grounding and implementation, (b) the implementer running the greps establishes their own confidence baseline, and (c) the cost of re-running two `Grep` invocations is sub-second.

Synthesis should record the pre-edit greps as the first executable step in Workstream 1 ordering: "Run the two pre-edit greps from `## Pre-edit Verifications`; record their output in the implementation log; if either grep returns unexpected hits, raise as an implementation-phase concern before proceeding with Workstream 1."

My recorded result from planning-grounding ("zero hits / clean by inspection") should stay in the brief as *expected* output, not as a substitute for the implementer's pass. The implementer can confirm-and-proceed in one step if their own grep matches my recorded expectation.

### Hold 1 — Line-level edit specificity

My position specifies exact-line edits per touch point: "Line 118 (`tool: toolName,`) → `tool: canonicalToolName,`. Line 132 (`switch (toolName) {`) → `switch (canonicalToolName) {`." Codex specifies surface-level edits: "Add `const canonicalToolName = toolName === 'Agent' ? 'Task' : toolName;` at the top of `normalizeInvocation()`, assign `invocation.tool` from that value, and switch on that value."

Both descriptions are correct. The line-level specificity is more execution-grade for an implementer who has not freshly read `normalize.ts` themselves. Synthesis should keep the line-level specificity; Codex's surface-level direction is preserved by the line-level edits, not contradicted by them.

### Hold 2 — Verification gates between each TypeScript edit

My position enumerates `bun run hooks:typecheck` as a verification gate after each TypeScript edit (Workstreams 1, 2, 3 each end with a typecheck). Codex's checklist enumerates `bun run hooks:typecheck` once at the end, not between steps.

The cost of `bun run hooks:typecheck` is sub-second; the benefit of running it between each TypeScript edit is that a typecheck regression is localized to the most recent edit rather than requiring debug across a composite of three edits. This is a discipline point, not a correctness point — Codex's order would still produce correct code if all three edits are clean — but the discipline is worth preserving for cause-effect locality. Synthesis should keep my between-step verification gates.

### One filesystem-grounded refinement beyond both positions

Codex's checklist names `test-checkpoint-gate-integration.ts` as the host for fixture 5 (Agent PostToolUse pending-log/checkpoint). My position aligned with that. *However,* filesystem inspection shows `.claude/hooks/tests/harness/fixtures/posttool-task-contract-pending-log.json` exists as a JSON parity fixture. This file is the natural primary home for fixture 5 because (a) it already exercises the PostToolUse CLI hook execution path through the parity runner, (b) JSON fixtures are lower-overhead than adding cases to a TypeScript integration test, (c) Codex's adopted CLI-execution discipline (Adopt 2 above) is satisfied by JSON-fixture hosting, and (d) the matching Task case for pending-log progression should already live in that file.

Synthesis should refine fixture 5's host as: "host the Agent case alongside the matching Task case inside `posttool-task-contract-pending-log.json`. If checkpoint progression assertions require state-machine coupling that the parity harness cannot express, host the checkpoint-progression portion in `test-checkpoint-gate-integration.ts` as a complementary case (TypeScript-direct CLI execution) and the pending-log portion in the JSON fixture. The two portions together satisfy fixture 5's AC."

Neither Codex nor I named this file in our independent positions; the refinement emerges from filesystem inspection at rebuttal time. The PostToolUse pending-log fixture exists alongside `posttool-task-contract-halt-rearm.json` and `posttool-task-baseline.json`, suggesting the harness already covers the right PostTool surfaces for an Agent variant to slot in directly.

### Convergence captured

Synthesis should record the following as resolved with no fork (these are the convergence points between Codex's independent position and mine):

- Five touch points: normalizer canonicalization, pretool guard, posttool guard, settings matchers, test fixtures + selftest/reference-index registration.
- Normalizer change shape: `const canonicalToolName = toolName === 'Agent' ? 'Task' : toolName;` ternary at the top of `normalizeInvocation()`; `invocation.tool = canonicalToolName`; switch on `canonicalToolName`; no `case 'Agent':` branch; `invocation.raw = toolInput` preserved.
- Two sibling exact-match matcher stanzas in `.claude/settings.json` PreToolUse and PostToolUse arrays. Not a regex.
- Both entry guards widen identically: `if (toolName !== 'Task' && toolName !== 'Agent')`.
- Zero edits to any rule body, `appliesTo.tools` array, rule priority, or `test-task-lane-scope-tripwires.ts`.
- The five mandatory test fixtures: one TypeScript unit assertion (normalizer canonicalization, dedicated new file) plus four CLI-executed end-to-end fixtures (library-injection, spawn-gate, handoff-schema, PostToolUse pending-log + checkpoint).
- New normalizer test file requires `package.json` `hooks:selftest` registration AND a `reference-index.md` row.
- Pre-edit greps from `planning/plan.md` re-run at the start of implementation as the first executable step.

No real forks remain. Synthesis can finalize `## Decision` without escalation. The synthesized brief should integrate the three adoptions (specific fixture filenames; CLI-execution discipline; implementer-rerun greps) plus the filesystem-grounded fixture-5 refinement, alongside the line-level edit specificity and between-step verification gates from my position.

## Addendum Log

- Independent implementation position written from `implementation/plan.md` and sibling `planning/plan.md` (inherited decision context) plus live worktree grounding against `.claude/hooks/infrastructure/enforcement/normalize.ts`, `pretool-task.ts`, `posttool-task.ts`, `.claude/settings.json`, `package.json`, `test-enforcement-parity.ts`, `test-task-lane-scope-tripwires.ts`, `infrastructure/enforcement/index.ts`, and grep audits for `invocation.tool` and `toolName` across the hook tree. Framework anchors consulted: `.claude/docs/reference-index.md` (Hooks, Root Artifacts), `.claude/docs/llm-context.md` (vocabulary alignment). `implementation/codex.md` not consulted per the consult-issue independent-pass rule.
- Three live-source findings the planning brief deferred to discovery are pinned in this position: (1) `hooks:selftest` is a hand-edited manifest at `package.json:8`, not auto-discovery; (2) `test-enforcement-parity.ts` is JSON-fixture-driven and cannot host the normalizer unit assertion, so fixture 1 must land as a new dedicated TypeScript file; (3) pre-edit greps return clean, so R1 and R2 close by static inspection.
- Rebuttal addendum written against Codex's independent implementation position in `implementation/codex.md`. Codex's rebuttal addendum (still pending at the time of this pass) was not consulted, per the consult-issue rebuttal rule. The rebuttal adopts three Codex refinements (specific JSON fixture filenames `pretool-task-contract-canonical.json` and `pretool-task-contract-block-no-emit.json`; CLI-execution discipline as the hard rule for fixtures 2-5; pre-edit greps as the implementer's first executable step rather than a planning-grounded result), holds two Claude refinements (line-level edit specificity; between-step `bun run hooks:typecheck` verification gates), and surfaces one filesystem-grounded refinement beyond both positions (`posttool-task-contract-pending-log.json` as the primary host for fixture 5). Eight convergence points recorded; no real forks remain for synthesis to escalate.
