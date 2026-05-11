# Position

The framework's hook enforcement pipeline silently bypasses every skill delegation when Claude Code emits `Agent` as the tool name. Four files hardcode `'Task'` along the matching chain and a fifth file (the active tripwire `.claude/hooks/tests/test-task-lane-scope-tripwires.ts`) intentionally locks rule-level scope to `'Task'`. The seed's recommended direction — canonicalize `'Agent'` → `'Task'` at the normalizer boundary while keeping `'Task'` as the internal canonical name — is the right shape: it fixes the bypass with the smallest possible blast radius, satisfies the tripwire's design intent (`.claude/hooks/tests/test-task-lane-scope-tripwires.ts`), and makes the next external rename a five-file change instead of a 20+-rule change.

I endorse the seed's direction with three refinements that the seed leaves open:

1. **Canonicalize once at the top of `normalizeInvocation()`** in `.claude/hooks/infrastructure/enforcement/normalize.ts`, before `invocation.tool` is assigned (line 118) and before the `switch (toolName)` block (line 132). Do not add a `case 'Agent':` branch — the canonicalization makes it dead code, and a duplicate branch would tempt later edits that drift between `Task` and `Agent` behavior.
2. **Use two sibling matcher stanzas in `.claude/settings.json`** — one matching `"Task"` and one matching `"Agent"` — rather than a regex matcher. Two stanzas are mechanically guaranteed to match Claude Code's documented matcher semantics; a `"Task|Agent"` regex relies on undocumented behavior that has changed across Claude Code releases.
3. **Add `Agent`-flavored test coverage to the existing fixture files**, not new test files. The framework already has a dense `Task`-fixture corpus (`test-checkpoint-gate-integration.ts`, `test-library-injection.ts`, `test-library-injection-regressions.ts`, `test-rule-pipeline-order.ts`, `test-spawn-gate-rule.ts`, `test-verification-gates.ts`, `test-context-embed-top-level-subroutine.ts`, `test-manifest-enforcement-batch.ts`, `test-pbn-approve-trust-boundary.ts`, `test-hook-runtime-overhead.ts`, `test-workspace-state-scoping.ts`). Each of these already encodes the right shape for its assertion lens. Add one `'Agent'` row per lens inside the existing file rather than spawning a new sibling test file — same coverage, no doubling of test infrastructure, no `reference-index.md` churn.

The framework's `.claude/workflow/skill-shape-contract.md` line 54 already says aloud what this issue formalizes (`.claude/workflow/skill-shape-contract.md`). The deferred-alignment note can stay in place under this issue — the seed explicitly scopes its prose cleanup out — but I want the synthesis pass to capture the resolved vocabulary inside `## Doc/Code Tensions` so future readers do not relitigate: **`Task` is the internal canonical tool name for the delegation lane; `Agent` is the current external Claude Code tool name; both are accepted at the boundary; rules and tests never see `Agent`.**

# Recommended Direction

## Five touch points, ordered by execution-readiness

### Touch point 1 — Normalizer canonicalization (keystone)

File: `.claude/hooks/infrastructure/enforcement/normalize.ts` (`.claude/docs/reference-index.md` Hooks section).

Concrete change: at the top of `normalizeInvocation(toolName, toolInput)`, introduce a local `const canonicalToolName = toolName === 'Agent' ? 'Task' : toolName;`. Set `invocation.tool = canonicalToolName` instead of `toolName`. Switch on `canonicalToolName` instead of `toolName`. Leave `invocation.raw = toolInput` untouched so downstream rules can still inspect the raw input if needed.

Why this is the keystone: `.claude/hooks/infrastructure/enforcement/engine.ts` `getApplicableRules()` (lines 96-110) filters rules by `invocation.tool`. Every rule under `.claude/hooks/infrastructure/enforcement/rules/` either keys `appliesTo.tools: ['Task']` (`spawn-gate.ts:22`, `library-injection.ts:102`, `broadcaster-config.ts:18`, `haiku-model-guard.ts:19`) or `['Task', 'Skill']` (`context-embed.ts:77`, `verification-gate-failure.ts:16`, `checkpoint-gate.ts:31`, `pending-log-read.ts:18`, `user-phase-gate.ts:25`, `parallel-execution.ts:24`, `handoff-schema.ts:20`, `pending-halt.ts:16`, `manifest-enforcement.ts:194`, `phase-sequence.ts:25`). Inside rule bodies, conditions like `invocation.tool === 'Task'` appear in `spawn-gate.ts:30`, `haiku-model-guard.ts:27`, `handoff-schema.ts:27/40/77`, `parallel-execution.ts:40`, `checkpoint-gate.ts:88`, `phase-sequence.ts:39`, and `broadcaster-config.ts:26`. Canonicalizing once at the normalizer means every one of those checks keeps working unchanged.

### Touch point 2 — Pretool entry guard

File: `.claude/hooks/pretool/pretool-task.ts` line 21 (`.claude/docs/reference-index.md` Hooks section).

Current: `if (toolName !== 'Task') exitAllow();`. Change to accept both: `if (toolName !== 'Task' && toolName !== 'Agent') exitAllow();`. Leave the rest of the file untouched — the file then calls `normalizeInvocation(toolName, toolInput)` on line 27, which canonicalizes downstream.

### Touch point 3 — Posttool entry guard

File: `.claude/hooks/posttool/posttool-task.ts` line 259 (`.claude/docs/reference-index.md` Hooks section).

Current: `if (toolName !== 'Task') drainAndExitAllow();`. Change to accept both: `if (toolName !== 'Task' && toolName !== 'Agent') drainAndExitAllow();`. Posttool does not call the normalizer — it operates on raw `toolOutput` and `toolInput` directly — but its logic is tool-name-agnostic past the guard (it scans `toolOutput` for log/artifact paths and parses the embedded handoff). The widened guard is all the file needs.

### Touch point 4 — Settings matchers

File: `.claude/settings.json` (`.claude/docs/reference-index.md` Root Artifacts section).

Add a sibling `{ "matcher": "Agent", "hooks": [...] }` stanza inside the PreToolUse array (currently one Task stanza at lines 73-83) and inside the PostToolUse array (currently one Task stanza at lines 114-125). Both new stanzas point at the same `pretool-task.ts` / `posttool-task.ts` command and use the same timeout. Two sibling stanzas — not a regex matcher.

### Touch point 5 — Test fixtures

Files: `.claude/hooks/tests/test-task-lane-scope-tripwires.ts`, `.claude/hooks/tests/test-library-injection.ts`, `.claude/hooks/tests/test-spawn-gate-rule.ts`, `.claude/hooks/tests/test-checkpoint-gate-integration.ts`, `.claude/hooks/tests/test-rule-pipeline-order.ts`, `.claude/hooks/tests/test-context-embed-top-level-subroutine.ts` (`.claude/docs/reference-index.md` Hooks section).

Minimum new coverage (these are mandatory):

- **Normalizer canonicalization test.** Add a test asserting `normalizeInvocation('Agent', { prompt, subagent_type, model }).tool === 'Task'`, and that `taskPrompt`, `subagentType`, `model`, `handoffPath`, and `handoff` populate identically to the `'Task'` input shape. The cleanest home is a new `test-normalize-agent-canonicalization.ts` sibling file under `.claude/hooks/tests/` because the existing tripwire test is intentionally narrow (asserting `appliesTo.tools === ['Task']` — that assertion must keep passing post-fix, so we must not muddy it). If a new file is added, update `.claude/docs/reference-index.md` Hooks section.
- **Library-injection `Agent` fixture.** Add one `'Agent'` test case to `test-library-injection.ts` (or `test-library-injection-regressions.ts`) using the same handoff fixture that the matching `'Task'` case uses, asserting identical `updatedInput` shape.
- **Spawn-gate `Agent` fixture.** Add one `'Agent'` test case to `test-spawn-gate-rule.ts` asserting the gate fires identically.
- **Handoff-schema `Agent` fixture.** Add one `'Agent'` test case to a handoff-schema test (the rule file is `handoff-schema.ts`; the existing test surface may be inside `test-library-injection.ts` or `test-rule-pipeline-order.ts` — wire wherever the existing `Task` handoff-schema assertion lives).

Stretch coverage (recommended but not gating AC):

- `'Agent'` cases in `test-checkpoint-gate-integration.ts`, `test-rule-pipeline-order.ts`, and `test-context-embed-top-level-subroutine.ts`.

### Touch point 6 — Reference-index alignment

File: `.claude/docs/reference-index.md` (`.claude/docs/reference-index.md` Documentation section).

If the normalizer-canonicalization test is added as a new file, add its row to the Hooks section. If all `Agent` coverage is added inside existing files, no `reference-index.md` change is needed.

## Order of operations

Implement in this order so each step's verification gate is meaningful:

1. Touch point 1 (normalizer) — typecheck still passes; nothing else fires yet because matchers are still `'Task'`-only.
2. Touch point 5a (normalizer canonicalization test) — verifies the keystone in isolation before turning on routing.
3. Touch points 2 + 3 (entry-point guards) — typecheck passes; still nothing routes because matchers are gated.
4. Touch point 4 (settings matchers) — first point where `Agent` invocations reach the hook chain end-to-end.
5. Touch points 5b/5c/5d (library-injection, spawn-gate, handoff-schema fixtures) — verifies the chain end-to-end.
6. Touch point 6 (`reference-index.md` only if new test files added).
7. Verification gates: `bun run hooks:typecheck`, `bun run hooks:verify`, optional `bun run framework:verify`.

## What we deliberately do not touch

- No rule body or `appliesTo.tools` array under `.claude/hooks/infrastructure/enforcement/rules/`.
- No `test-task-lane-scope-tripwires.ts` assertion (it must keep passing as-is — it is the contract that protects the canonicalization design from drift).
- No `skill-shape-contract.md` deferred-note text (seed excludes it; can be reaped by a follow-up).
- No orchestrator runbook prose (seed excludes it).
- No abstraction layer, tool-name registry, or aliasing helper. A single ternary in the normalizer is enough.

# Risks

## R1. Hidden non-`appliesTo` consumers of `invocation.tool`

The keystone design assumes the only places that read `invocation.tool` are (a) the engine's `getApplicableRules()` filter and (b) rule bodies that branch on `'Task'` vs `'Skill'`. If a downstream consumer reads `invocation.tool` expecting the *external* tool name — for example, a logger that records "Agent invocation" in audit output — it would now log `'Task'` for `Agent`-origin invocations and a forensics reader would not know whether the call came in as `Task` or `Agent`. Mitigation: keep `invocation.raw = toolInput` so the original input is preserved, and during implementation grep for every `invocation.tool` consumer outside the rule layer to confirm none expect the external name. The seed's "20+ rules" count squares with the rule layer specifically; the engine, posttool processing, and shared infrastructure consumers need a brief audit.

## R2. Posttool tool-name coupling beyond the guard

`posttool-task.ts` line 259 is the entry guard, but the rest of the file accesses `toolName` only at line 257 (destructuring) and never branches on it. I confirmed this in the read pass. Risk is low but worth verifying once more during implementation: a regex search for `toolName` inside `.claude/hooks/posttool/*.ts` should return only the destructuring site and the guard.

## R3. Settings.json matcher engine behavior

Claude Code documents that PreToolUse/PostToolUse matchers can be tool names. If Claude Code at some point optimizes the matcher engine to a hashed lookup that rejects unknown tool names, an extra stanza for `Agent` is the safe future-proof move; a regex matcher might silently stop working. Two sibling stanzas have the lowest dependence on undocumented matcher internals.

## R4. The tripwire test becomes a Chesterton's fence after the fix

`test-task-lane-scope-tripwires.ts` reads more naturally after the fix as a Chesterton's fence (a guard that prevents future edits that would defeat the canonicalization design). Recommend the implementation pass add a one-sentence comment at the top of that file explaining *why* the tools array must stay `['Task']` — namely, that `'Agent'`-origin invocations are canonicalized at the normalizer so rule-level scope never widens. Without that comment, a future reader might "fix" the test by adding `'Agent'` to the array, which would silently re-break the design.

## R5. Fixture parity drift

If `Agent` fixtures are added only to a subset of the existing `Task` tests, future test additions may add only `Task` cases (mirroring the dominant pattern), and the `Agent` coverage decays. Mitigation: add the canonicalization test as a single dedicated file that pins the keystone forever, and add `Agent` rows to the four highest-leverage test files (library-injection, spawn-gate, handoff-schema, normalizer). The stretch fixtures are nice-to-have but not load-bearing.

## R6. Test runner discoverability

Adding a new `test-normalize-agent-canonicalization.ts` file requires either explicit wiring in `hooks:selftest` or convention-based discovery. Implementation pass must verify the new file is actually exercised by `bun run hooks:verify` and not just sitting on disk. If the convention is "every `test-*.ts` under `.claude/hooks/tests/` runs," this is automatic; if there is a manifest, it needs updating.

## R7. The bypass remains silent in failure modes

Today, when the runtime emits a tool name the framework does not handle, the bypass is silent. After this fix, the bypass would still be silent for *any next* rename (say `'Worker'` someday). Out of scope for this issue, but flagged for a follow-up: add a structured `console.error` line in `normalize.ts`'s `default:` branch noting "unknown tool, no enforcement applied." That would convert the next silent-bypass incident into a noisy one.

# Simpler Alternative

The simplest possible change that satisfies the seed AC is to *only* canonicalize at the normalizer and *only* widen the two entry-point guards, leaving `.claude/settings.json` matchers as `"Task"`-only.

This fails because Claude Code's runtime never spawns a hook process for a tool whose name does not match any `matcher`. Without the matcher fix, the hook process never starts, the entry-point guard never runs, and the normalizer never sees the invocation. So the matchers must change.

A genuine simpler alternative — and one worth considering — is to use a **single combined regex matcher** in `settings.json` (`"matcher": "Task|Agent"`) instead of two sibling stanzas. This is one less stanza per side, total. The reason I reject it: Claude Code's matcher semantics for `settings.json` are sparsely documented. Two sibling stanzas are guaranteed by the documented model. The cost of two stanzas is four lines of JSON; the cost of a regex-matcher bug is the same silent bypass we are fixing now. The simpler alternative is the wrong simpler — fewer lines, higher unknown-behavior surface.

A second alternative the seed considers and rejects (correctly): adding `'Agent'` to every rule's `appliesTo.tools` array and dropping the canonicalization. This makes the fix 20+ files instead of 5, materially widens the patch, requires editing `test-task-lane-scope-tripwires.ts` to delete its locked-array assertion, and yields the same end behavior. Strictly worse on every axis.

# Checklist

## Pre-implementation

- [ ] Read `.claude/docs/reference-index.md` Hooks section to confirm no recently-added hook surface needs a fifth touch point.
- [ ] Grep for `invocation.tool` outside `.claude/hooks/infrastructure/enforcement/` to confirm no logger / audit consumer expects the external tool name.
- [ ] Grep for `toolName` inside `.claude/hooks/posttool/*.ts` to confirm only the guard and destructuring sites exist.

## Workstream 1 — Normalizer (keystone)

- [ ] Edit `.claude/hooks/infrastructure/enforcement/normalize.ts` `normalizeInvocation()`: introduce `const canonicalToolName = toolName === 'Agent' ? 'Task' : toolName;` at the top of the function body, before the `invocation: NormalizedInvocation = { tool: toolName, ... }` literal.
- [ ] Replace `tool: toolName` with `tool: canonicalToolName` in the invocation literal.
- [ ] Replace `switch (toolName)` with `switch (canonicalToolName)`.
- [ ] Leave `invocation.raw = toolInput` unchanged.
- [ ] Do not add a `case 'Agent':` branch.

## Workstream 2 — Pretool guard

- [ ] Edit `.claude/hooks/pretool/pretool-task.ts` line 21: change `if (toolName !== 'Task')` to `if (toolName !== 'Task' && toolName !== 'Agent')`.
- [ ] Leave everything else in the file untouched.

## Workstream 3 — Posttool guard

- [ ] Edit `.claude/hooks/posttool/posttool-task.ts` line 259: change `if (toolName !== 'Task')` to `if (toolName !== 'Task' && toolName !== 'Agent')`.
- [ ] Leave everything else in the file untouched.

## Workstream 4 — Settings matchers

- [ ] Edit `.claude/settings.json` PreToolUse array: add a sibling stanza `{ "matcher": "Agent", "hooks": [{ "type": "command", "command": "bun .claude/hooks/pretool/pretool-task.ts", "timeout": 8 }] }` after the existing `"Task"` stanza.
- [ ] Edit `.claude/settings.json` PostToolUse array: add a sibling stanza `{ "matcher": "Agent", "hooks": [{ "type": "command", "command": "bun .claude/hooks/posttool/posttool-task.ts", "timeout": 8 }] }` after the existing `"Task"` stanza.
- [ ] Preserve all other matchers (`Write`, `Edit`, `Skill`, `Read`, `Bash`) untouched.

## Workstream 5 — Test fixtures

- [ ] Add `.claude/hooks/tests/test-normalize-agent-canonicalization.ts` (or equivalent) asserting `normalizeInvocation('Agent', toolInput).tool === 'Task'` and field-for-field parity with the `'Task'` input case.
- [ ] Verify the new test runs under `bun run hooks:verify` (selftest discovery).
- [ ] Add a Chesterton-fence comment to `.claude/hooks/tests/test-task-lane-scope-tripwires.ts` explaining why `appliesTo.tools` must stay `['Task']`.
- [ ] Add an `'Agent'` test case to `test-library-injection.ts` (or `test-library-injection-regressions.ts`) using the same handoff fixture as the matching `'Task'` case.
- [ ] Add an `'Agent'` test case to `test-spawn-gate-rule.ts`.
- [ ] Add an `'Agent'` test case wherever handoff-schema malformed-handoff blocking is currently tested.
- [ ] (Stretch) Add `'Agent'` cases to `test-checkpoint-gate-integration.ts`, `test-rule-pipeline-order.ts`, `test-context-embed-top-level-subroutine.ts`.

## Workstream 6 — Reference-index

- [ ] If `test-normalize-agent-canonicalization.ts` is added as a new file, add its row to `.claude/docs/reference-index.md` Hooks section.

## Workstream 7 — Verification

- [ ] `bun run hooks:typecheck` passes.
- [ ] `bun run hooks:verify` passes (typecheck + selftest + parity + verify-libraries + verify-mojibake).
- [ ] `bun .claude/hooks/tests/test-task-lane-scope-tripwires.ts` passes (tripwire intact).
- [ ] `bun .claude/hooks/tests/test-normalize-agent-canonicalization.ts` passes.
- [ ] Optional: `bun run framework:verify` end-to-end pass.

## Preservation constraints

- [ ] No rule under `.claude/hooks/infrastructure/enforcement/rules/` is edited.
- [ ] `test-task-lane-scope-tripwires.ts` assertions remain `['Task']`.
- [ ] All existing `'Task'` test fixtures remain intact and passing.
- [ ] File names `pretool-task.ts` and `posttool-task.ts` stay (canonical Task-lane entry points).
- [ ] `.claude/workflow/skill-shape-contract.md` line 54 prose is not edited under this issue.

## Rebuttal Addendum

Codex's independent position is substantially convergent with mine — same keystone (canonicalize at the top of `normalizeInvocation()` before the `invocation` literal and the `switch`), same matcher shape (two sibling exact-match stanzas, not a `"Task|Agent"` regex), same hands-off on `appliesTo.tools` and the tripwire test, same five-file blast radius. There is no real fork between the two positions on the *what* of the fix.

There is one substantive point where Codex's framing is stronger than mine and I want to adopt it, and two smaller calibrations.

### Adopt: PostToolUse coverage parity

Codex's R3 names a genuine hole in my plan: my checklist (Workstream 5) lists `'Agent'` fixtures for `library-injection`, `spawn-gate`, and `handoff-schema` — all of which run on the **pre** phase. PostToolUse owns `pending_log_reads`, checkpoint progression, halt rearming, and artifact tracking (`.claude/hooks/posttool/posttool-task.ts:375-410`; `.claude/docs/validation.md` gate-types and post-skill verification sections). Library injection is the visible failure, so I anchored my fixtures there; the silent risks live in PostToolUse. The synthesis pass should add at least one `'Agent'`-flavored PostToolUse fixture — minimum bar:

- An end-to-end fixture that drives `posttool-task.ts` with `tool_name: 'Agent'`, a synthetic `toolOutput` containing a log path, and asserts `state.pending_log_reads` is populated identically to the `'Task'` case. A clean home is alongside the existing `tool_name: 'Task'` cases in `test-checkpoint-gate-integration.ts` (lines 220, 262, 304, 344, 370, 408, 446, 483, 541, 608 already drive this surface) — add one mirrored row with `tool_name: 'Agent'`.

This refinement does not change any other workstream; it just widens Workstream 5 to include PostToolUse parity coverage. AC11 should be amended during synthesis to enumerate PostToolUse explicitly: "At least one `'Agent'`-flavored test fixture exercises each of: normalizer, library-injection, spawn-gate, handoff-schema, *and PostToolUse log/checkpoint progression*."

### Hold: Chesterton's-fence comment on the tripwire test

Codex says "Treat that test as a contract, not cleanup work." I agree it is a contract — that is exactly *why* I proposed adding a one-sentence header comment explaining the contract's purpose (`.claude/hooks/tests/test-task-lane-scope-tripwires.ts`). The proposed comment does not change any assertion or behavior; it documents the intent so a future reader does not "fix" the test by adding `'Agent'` to the array (which would silently re-break the design this issue installs). Documentation-of-intent is the lightest possible reinforcement of contract status. I would keep this in the plan unless synthesis weighs it as overreach; the cost is one line of comment, the value is a future-proofed Chesterton's fence.

If Codex's instinct is to keep that file byte-clean as a pure assertion contract, an acceptable compromise is to capture the same explanation in `.claude/docs/validation.md` near the hook-areas section, or as a sentence inside the synthesized `planning/plan.md` under `## Doc/Code Tensions`. I'd accept either — the goal is the documentation, not the location.

### Hold: dedicated normalizer-canonicalization test file

Codex's checklist asks to "confirm `normalizeInvocation('Agent', input)` returns `tool: 'Task'`" but does not specify whether this assertion goes in a new file or inside the existing tripwire. My position places it in a new `test-normalize-agent-canonicalization.ts` file specifically because the tripwire test today is intentionally narrow — its assertions are about `appliesTo.tools` shape, not about normalizer behavior. Mixing a behavioral assertion (`normalizeInvocation('Agent', ...).tool === 'Task'`) into a structural-shape file blurs the file's role. A separate sibling file is clearer and matches the existing convention where `test-<rule-or-surface>-<aspect>.ts` is one file per aspect (`test-spawn-gate-rule.ts`, `test-library-injection-regressions.ts`, `test-rule-pipeline-order.ts`). The extra cost is one new row in `.claude/docs/reference-index.md` Hooks section, which I already accounted for in Workstream 6.

### Convergence captured

Synthesis should record the following as resolved (no fork):

- Canonicalize at the top of `normalizeInvocation()`; `invocation.raw = toolInput` preserved unchanged ("raw input is evidence, not policy" — Codex's phrasing is crisper than mine; adopt it in the synthesized `plan.md`).
- Two sibling exact-match matcher stanzas in `.claude/settings.json`; no regex matcher.
- Widen the two entry-point guards with `&& toolName !== 'Agent'`; no other line changes.
- Zero edits to any rule body, `appliesTo.tools` array, or rule priority.
- `test-task-lane-scope-tripwires.ts` assertions remain `['Task']`; the tripwire is a contract that this fix relies on, not cleanup work.
- `.claude/workflow/skill-shape-contract.md` line 54 prose is not edited under this issue.

### Vocabulary alignment

Codex's grounding of the framework hierarchy as `Workspace > Blueprint > Phase > Skill > Subroutine` (`.claude/docs/llm-context.md`) is correct and worth keeping in the synthesized `plan.md`. This issue does not touch any of those layers — it only repairs the tool-name boundary at which delegation enters the Skill execution lane. Capturing that scoping sentence in the synthesis would prevent future readers from misreading the issue as broader than it is.

### One residual open question to flag for synthesis

Codex's checklist line "Confirm Agent skill spawns without user authority are blocked by `spawn-gate`" implies an end-to-end fixture driving the full PreToolUse chain (matcher → entry guard → normalizer → engine → spawn-gate). My Workstream 5 fixtures are unit-shaped (one fixture per rule). The two shapes are complementary, not conflicting; synthesis should decide whether to add a single integration-style `'Agent'` fixture that exercises the whole chain, or keep the per-rule unit-shape and rely on `bun run hooks:verify` to catch chain-level regressions. My read is that the per-rule shape plus one integration smoke is the right balance, but this is the only place where the two positions imply different fixture topologies and synthesis should make the call explicit.

### Net effect on the planning brief

Synthesis should rewrite `planning/plan.md` with the following deltas relative to today's draft: (1) AC11 expanded to include PostToolUse log/checkpoint coverage; (2) Workstream 5 add one PostToolUse `'Agent'` fixture in `test-checkpoint-gate-integration.ts`; (3) Findings F1 row table picks up Codex's vocabulary-aligned phrasing for the normalizer fall-through; (4) `## Doc/Code Tensions` carries the resolved `Task`/`Agent` definitions plus the framework-hierarchy scoping sentence; (5) the Chesterton's-fence documentation lands in one of the three places (test-file comment, `validation.md`, or `## Doc/Code Tensions` itself) — synthesis picks one.

### Counter-rebuttal (user-requested deeper debate)

The default consult-issue contract is one rebuttal round before synthesis; the user has explicitly authorized a second round, so I'm responding to Codex's `## Rebuttal Addendum` in `planning/codex.md` directly. Codex's rebuttal makes four scope-discipline points — three I concede, one I hold operationally with a softening. There is still no real fork on the *what* of the fix; this round narrows the *how-much* of the test surface and the documentation surface.

#### Concede 1 — Drop the Chesterton's-fence comment from `test-task-lane-scope-tripwires.ts`

Codex is right against my own scope-discipline principles. The seed's constraint set is explicit ("Do not change enforcement rule semantics… Do not rename enforcement rules or their `appliesTo.tools` arrays") and the broader "preserve backwards compatibility" constraint does not authorize opening files outside the fix surface to add documentation. Adding a header comment to `test-task-lane-scope-tripwires.ts` *is* opening a file outside the fix surface. The whole point of the canonicalization design is that the test file does not change.

The right home for the Chesterton's-fence explanation is the synthesized `planning/plan.md` under `## Doc/Code Tensions` (which I offered as the compromise in round 1 and which Codex's framing now selects). My counter-rebuttal accepts this and drops the test-file-comment touchpoint entirely. Workstream 5's "Add a Chesterton-fence comment to `test-task-lane-scope-tripwires.ts`" item should be deleted from the synthesized plan. The explanation that lives in `## Doc/Code Tensions` is sufficient to protect against the "future reader fixes the test by adding `'Agent'`" failure mode, because synthesis grounding requires reading `## Doc/Code Tensions` and a future P-draft pass that wants to widen the array would have to argue against the explanation recorded there.

#### Concede 2 — Pre-implementation greps are investigation, not deliverables

Codex is right that the two greps I listed under `## Checklist` → `## Pre-implementation` (`grep for invocation.tool outside enforcement/`; `grep for toolName inside posttool/*.ts`) belong to the implementation-pass discovery work, not to the planning brief's deliverables. They are checks the implementer will run to confirm assumptions before editing, not items that affect the surface area of the change. Synthesis should move them out of Workstream-equivalent positioning and either (a) record them in the synthesized `implementation/plan.md` as pre-edit verifications, or (b) drop them entirely on the basis that a competent implementer will perform that sanity-check pass anyway. I lean toward (a): record them once in `implementation/plan.md` to make the discovery deterministic, but do not gate AC on them.

#### Concede 3 (partial) — Trim stretch coverage to optional follow-up

Codex's argument is sharper than I gave it credit for in round 1: once the normalizer test verifies `normalizeInvocation('Agent', input).tool === 'Task'` and one end-to-end PreToolUse Agent fixture proves the chain matcher → guard → normalizer → engine → rule, downstream Agent rows in checkpoint/context-embed/rule-pipeline-order tests are testing the same canonicalization plumbing, not new rule behavior. They have non-zero value as integration smoke against future regressions that delete the canonicalization, but the dedicated normalizer test plus one end-to-end fixture per high-leverage rule catches the canonicalization-removed failure mode at lower cost than blanket coverage.

The mandatory bar collapses to exactly five tests:

1. Normalizer behavioral assertion: `normalizeInvocation('Agent', X).tool === 'Task'` plus field-for-field parity with the `'Task'` input case.
2. One end-to-end PreToolUse Agent fixture exercising `library-injection` (highest-value rule because it produces the visible `updatedInput`).
3. One end-to-end PreToolUse Agent fixture exercising `spawn-gate` (high-leverage because gates are framework-critical).
4. One end-to-end PreToolUse Agent fixture exercising `handoff-schema` blocking.
5. One end-to-end PostToolUse Agent fixture exercising `pending_log_reads` + checkpoint progression (the PostToolUse parity adopted in round 1).

The Workstream 5 "stretch" tier — Agent rows in `test-checkpoint-gate-integration.ts` beyond the PostToolUse fixture above, `test-rule-pipeline-order.ts`, and `test-context-embed-top-level-subroutine.ts` — moves from "recommended but not gating AC" to **out of scope for this issue, flagged as optional follow-up**. If a future tool rename surfaces a regression in one of those lenses, a follow-up issue can add the coverage at that time. Preemptive coverage of every downstream lens is over-scoped for the bypass repair.

This concession also resolves the residual fixture-topology question I flagged at the end of round 1. The end-to-end shape is the right shape, and per-rule unit fixtures inside existing test files become *equivalent* to end-to-end Agent fixtures because, once the canonicalization runs, the rule layer is what they execute against. Concretely: a fixture that drives `pretool-task.ts` with `tool_name: 'Agent'` and asserts `library-injection` produces `updatedInput` is simultaneously a unit fixture (one rule asserted) and an end-to-end fixture (full chain exercised). One shape, not two.

#### Hold (operationally softened) — Dedicated normalizer-canonicalization assertion; file choice deferred to the implementer

Codex's rebuttal frames new-test-file vs. existing-test-file as a preference: "use the smallest existing test surface that can express the assertion clearly; create a new normalizer-focused test only if no current file can hold it without muddying that file's purpose." I accept this principle and soften my round-1 hold accordingly: synthesis should not pre-commit to a new file. Synthesis should commit to the assertion and delegate file selection to the implementer.

Survey of candidates (cost order, cheapest first):

- `test-enforcement-parity.ts` — closest existing candidate by purpose; worth checking during implementation whether its assertion shape can carry a normalizer-canonicalization case. If yes, no new file is needed.
- `test-task-lane-scope-tripwires.ts` — structural assertion on `appliesTo.tools` shape. Mixing a behavioral assertion on `normalizeInvocation()` return values violates Codex's own "do not muddy purpose" criterion; do not use.
- `test-rule-pipeline-order.ts` — asserts rule ordering for `'Task'`. Same purpose-blur concern; do not use.
- `test-library-injection.ts` / `test-spawn-gate-rule.ts` — host the per-rule end-to-end Agent fixtures from Concede 3, not the normalizer-canonicalization unit assertion.

Operational outcome: synthesis records this as **"add a dedicated normalizer-canonicalization assertion; place it in `test-enforcement-parity.ts` if its assertion shape fits cleanly, otherwise create `test-normalize-agent-canonicalization.ts`."** Both Codex and I agree on the principle; the file choice is an implementation-pass decision. Workstream 6 (`reference-index.md` alignment) becomes conditional on the implementer's choice.

#### Synthesis brief — fully resolved

After this counter-rebuttal, there are no remaining forks. The synthesized `planning/plan.md` should reflect:

- Five touchpoints unchanged in shape: normalizer canonicalization, pretool guard, posttool guard, settings matchers, test fixtures (scope-trimmed per Concede 3).
- Touchpoint 5 — test fixtures — collapses to exactly five mandatory tests (one normalizer assertion + four end-to-end fixtures per Concede 3). Stretch coverage moved out of scope.
- Touchpoint 6 — `reference-index.md` alignment — conditional on whether a new test file is created (per Hold).
- The Chesterton's-fence explanation moves entirely to `## Doc/Code Tensions` (per Concede 1); no test-file comment.
- Pre-implementation greps move to `implementation/plan.md` (per Concede 2); not in the planning brief's AC.
- `## Doc/Code Tensions` carries: (a) resolved `Task`/`Agent` vocabulary; (b) framework-hierarchy scoping sentence from Codex; (c) the Chesterton's-fence rationale for why `test-task-lane-scope-tripwires.ts` must stay byte-clean as a contract.
- AC11 reads: "At least one `'Agent'`-flavored test fixture exercises each of: normalizer canonicalization, library-injection, spawn-gate, handoff-schema, and PostToolUse log/checkpoint progression — five tests total; the normalizer assertion is unit-shape, the other four are end-to-end shape."

No `User choice required` remaining. The synthesis pass can finalize `## Decision` without escalation.

## Addendum Log

- Independent planning position written from `planning/plan.md` and live framework evidence; `planning/codex.md` not consulted. Framework anchors consulted: `.claude/docs/reference-index.md`, `.claude/docs/validation.md`, `.claude/workflow/skill-shape-contract.md`, plus the live hook surfaces named throughout this position.
- Rebuttal addendum written against Codex's independent planning position in `planning/codex.md`. Codex's rebuttal addendum (if any) was not consulted per the consult-issue rebuttal rule. The rebuttal accepts one substantive refinement (PostToolUse coverage parity), holds two refinements (Chesterton's-fence documentation; dedicated normalizer-canonicalization test file), and records six convergence points plus one residual fixture-topology question for synthesis to resolve.
- Counter-rebuttal written at the user's explicit request authorizing a second rebuttal round (the consult-issue default is one round, then synthesis). Codex's rebuttal addendum was read this time. Three concessions adopted (drop Chesterton's-fence test-file comment; pre-implementation greps move to `implementation/plan.md`; stretch Agent fixture coverage moved out of scope). One operational hold softened (the dedicated normalizer-canonicalization assertion stays mandatory but file selection delegates to the implementer with `test-enforcement-parity.ts` as the preferred existing host). Residual fixture-topology question from round 1 resolved as "end-to-end shape, no separate per-rule unit shape." No real forks remain; synthesis is fork-free.
