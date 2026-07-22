# Position

The brief is directionally right on both priorities: restore library delivery first, then make `Agent` the only live and internal spawn-lane name. The current hook really does normalize `Agent` to `Task`, the rules key on `Task`, and settings register both matcher names against the same adapters, so the naming work is a coordinated contract migration rather than a prose-only cleanup. (`.claude/hooks/infrastructure/enforcement/normalize.ts:normalizeInvocation`; `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts:rule`; `.claude/settings.json:PreToolUse and PostToolUse Agent/Task matchers`)

I do not recommend approving the current brief unchanged. Its sidecar design has a bootstrap gap: current skills load the handoff from their own `SKILL.md` startup instructions, and the canonical launch prompt only tells them to execute those skill-local steps; no runtime path loads `skill-shape-contract.md` into every worker. Editing only that contract therefore cannot make existing workers discover or read `<handoff-id>.libraries.md`. (`.claude/skills/write-content/SKILL.md:Step 0`; `.claude/skills/_template/SKILL.md:Step 0`; `.claude/workflow/orchestrator/invoke-contract.md:Step 6`)

The brief also overstates two supporting claims. First, the rule's current idempotence check only detects an injection marker already present in the incoming prompt; it does not stop a worker from consuming both a newly honored `updatedInput` block and the sidecar after an upstream fix. (`.claude/hooks/infrastructure/enforcement/rules/library-injection.ts:INJECTION_START_MARKER check and updatedInput emission`) Second, the relevant runtime surfaces expose no production handoff-cleanup primitive for a sidecar to "ride"; the production reconciliation code merely detects `.json` handoffs, while handoff deletion found in the bounded scan is fixture cleanup. (`.claude/skills/admin-apply-framework-update/scripts/run-reconcile.ts:hasPendingHandoffs`; `.claude/hooks/tests/test-normalize-agent-canonicalization.ts:cleanupHandoff`)

These are repairable planning defects, not reasons to abandon the sidecar. The plan should make worker discovery explicit at a runtime-visible surface, define one-carrier consumption when both carriers arrive, and remove or concretely own the unsupported cleanup promise.

# Recommended Direction

Proceed with the operator-settled `Agent` canon and sibling-sidecar design, with four corrections before implementation planning:

1. **Make sidecar discovery runtime-visible.** Keep the normative Step 0 rule in `skill-shape-contract.md`, but also put the exact conditional read instruction in every canonical spawn prompt pattern, including the ordinary pattern in `invoke-contract.md` and the bounded-parallel pattern in `parallel.md`. That is the smallest existing surface every new worker actually receives; changing only the shape contract is not executable. (`.claude/workflow/orchestrator/invoke-contract.md:Minimum canonical spawn-lane prompt pattern`; `.claude/workflow/orchestrator/parallel.md:spawn prompt pattern`)
2. **Define single-consumption semantics.** The launch instruction should read the sibling sidecar only when the received prompt does not already contain `<!-- BEGIN INJECTED LIBRARIES -->`. Keep emitting `updatedInput`, but make the worker-side condition—not the rule's pre-injection idempotence check—the protection against double delivery. (`.claude/hooks/infrastructure/enforcement/rules/library-injection.ts:INJECTION_START_MARKER check and updatedInput emission`)
3. **Write the sidecar as a validated handoff sibling.** Derive it from the already-resolved handoff full path, require the `.json` suffix, write complete UTF-8 content through a temp sibling plus rename, and convert a write failure into a specific blocking result with the handoff and sidecar paths. The hook runtime already uses temp-file replacement for atomic state publication, so this follows an existing durability pattern rather than inventing a second content protocol. (`.claude/hooks/infrastructure/handoff.ts:parseHandoffFile`; `.claude/hooks/infrastructure/hook-state-core.ts:writeHookState`)
4. **Treat the rename as a repository-wide internal-token migration.** Change normalization, every rule applicability/switch, adapter guards and diagnostics, settings commands, direct adapter test invocations, fixtures, checksums, reference-index rows, and operator-facing HALT text together. Preserve `Task` only in the one approved historical prose paragraph and in a focused negative regression proving it is no longer specially handled. (`.claude/hooks/infrastructure/enforcement/engine.ts:RULE_PRIORITIES and getApplicableRules`; `.claude/hooks/pretool/pretool-task.ts:main`; `.claude/hooks/posttool/posttool-task.ts:main`; `.claude/hooks/checksums.json`)

Sequence the implementation as P0 carrier and sentinel proof first, internal rename second, documentation collapse third. Do not let the broad rename obscure whether worker library delivery has actually been restored.

# Risks

- **Bootstrap false positive — critical:** a unit test can prove the sidecar was written while no worker ever reads it. Acceptance must inspect a spawned worker's received context for a unique sentinel, not infer success from hook output. (`.claude/hooks/tests/test-library-injection.ts:default_load injection test`; `.claude/workflow/orchestrator/invoke-contract.md:Step 6`)
- **Double context after upstream repair — high:** without the worker-side marker condition, both carriers can load the same large libraries and principles. The current hook-side marker check does not cover that path. (`.claude/hooks/infrastructure/enforcement/rules/library-injection.ts:run`)
- **Pre-authorization artifact writes — medium:** `library-injection` currently runs at priority 22 and `spawn-gate` at 40, so a sidecar written inside the rule can exist even when the later authorization gate refuses the spawn. Prefer accepting and testing this bounded staging behavior over adding a new post-enforcement transaction layer, but state it explicitly and ensure blocked retries deterministically overwrite identical content. (`.claude/hooks/infrastructure/enforcement/engine.ts:RULE_PRIORITIES`)
- **Rename blast radius — high:** adapter filenames and the internal `Task` token are referenced by hook tests, fixtures, checksums, validation diagnostics, and package scripts beyond the four headline files. A narrow rename will break `hooks:verify` or leave a split canon. (`package.json:hooks:selftest`; `.claude/hooks/tests/test-hook-syntax.ts`; `.claude/hooks/validation/validate-orchestrator-work.ts:formatBlockMessage`)
- **Unsupported cleanup claim — medium:** no live production cleanup owner was found in the bounded handoff/runtime scan. Do not add a speculative cleanup system; either identify the real owner during implementation grounding or state that sidecars persist exactly as handoffs do. (`.claude/skills/admin-apply-framework-update/scripts/run-reconcile.ts:hasPendingHandoffs`; `.claude/hooks/infrastructure/handoff.ts`)

# Simpler Alternative

Land the work as two behaviorally isolated commits inside this issue: first the sidecar carrier, runtime-visible read instruction, path admission, and sentinel proof; then the `Task`→`Agent` migration and prose cleanup. This does not reduce scope, but it gives the P0 repair a clean verification boundary and makes rename regressions bisectable without introducing a compatibility abstraction.

# Checklist

### Carrier contract

- [ ] Update `library-injection.ts` to build one byte-identical injection block for both carriers and derive `<handoff>.libraries.md` from the parsed handoff's resolved full path.
- [ ] Publish the sidecar atomically and block with a specific error containing handoff path, sidecar path, and filesystem error when publication fails.
- [ ] Preserve `updatedInput.prompt` emission.
- [ ] Add the worker-side marker condition to the canonical ordinary and parallel spawn prompt patterns; retain the normative rule in `skill-shape-contract.md`.
- [ ] Admit `orchestrator/handoffs/*.libraries.md` in `validate-spec-path.ts` for root and workspace lanes, with allow/block fixtures in `test-write-lane-reachability.ts`.
- [ ] Extend library-injection tests for root/workspace sidecar paths, exact block parity, write failure, atomic replacement, no-library behavior, and deterministic overwrite on a later blocked spawn attempt.
- [ ] Prove `.json` handoff extraction, duplicate-ID admission, resolver behavior, and parked-handoff digest checks ignore the `.md` sibling.
- [ ] Run a real sentinel spawn proving the worker consumes sidecar content when `updatedInput` is dropped, and record the harness version and evidence.

### Agent canon migration

- [ ] Make `normalizeInvocation('Agent', ...)` return internal tool `Agent`; remove special handling for incoming `Task`.
- [ ] Replace internal `Task` applicability checks and branches across enforcement rules and validators with `Agent`.
- [ ] Rename `pretool-task.ts` / `posttool-task.ts`, update their diagnostics, and update every direct path reference in settings, tests, fixtures, checksums, and documentation.
- [ ] Remove both `Task` matcher blocks from `.claude/settings.json` and prove only one PreToolUse and one PostToolUse Agent adapter registration remain.
- [ ] Rewrite the canonicalization regression to prove Agent remains Agent and Task is not treated as a framework spawn alias.
- [ ] Use a bounded token audit to classify remaining `Task` occurrences as the single historical paragraph, intentional negative regression data, or defects.

### Documentation and verification

- [ ] Put the one rename-history paragraph in `invoke-contract.md`; make all active runbooks speak only of the Agent lane.
- [ ] Document the native Skill `context: fork` limitation and the Agent lane's load-bearing role in the configured framework vocabulary docs.
- [ ] Remove the unsupported cleanup promise unless a production owner is identified; do not create cleanup infrastructure solely for the sidecar.
- [ ] Run focused carrier, normalization, write-lane, handoff extraction, resume digest, spawn-gate, checkpoint, parallel, and adapter tests.
- [ ] Run `bun run hooks:typecheck` and `bun run hooks:verify`.

## Rebuttal Addendum

Claude is right about the implementation sequence and rule ownership. The carrier should land before the rename, and it belongs inside the existing `library-injection` rule without a new rule, priority, or engine path. The live rule already owns injection-block assembly, missing-library failure, and `updatedInput` emission, while the engine fixes its priority at 22. (`.claude/hooks/infrastructure/enforcement/rules/library-injection.ts:rule`; `.claude/hooks/infrastructure/enforcement/engine.ts:RULE_PRIORITIES`)

I disagree with Claude's acceptance of a `skill-shape-contract.md`-only worker-read amendment. That file defines durable skill shape, but it also says `SKILL.md` is the local entrypoint that owns startup and handoff-reading rules. The ordinary and parallel launch prompts merely tell the worker to execute startup steps defined by the skill, and representative current `SKILL.md` Step 0 procedures read only the JSON handoff. A sidecar can therefore be written successfully and remain undiscoverable to the worker; a sentinel probe can expose that failure, but cannot supply the missing runtime instruction. (`.claude/workflow/skill-shape-contract.md:SKILL.md Ownership`; `.claude/workflow/orchestrator/invoke-contract.md:Minimum canonical spawn-lane prompt pattern`; `.claude/workflow/orchestrator/parallel.md:spawn prompt pattern`; `.claude/skills/_template/SKILL.md:Step 0`; `.claude/skills/write-content/SKILL.md:Step 0`)

The smallest executable correction is still to retain the normative shape-contract amendment while adding the conditional sidecar-read sentence to both canonical launch-prompt patterns. The condition must skip the sidecar when the received prompt already contains `<!-- BEGIN INJECTED LIBRARIES -->`, because the rule's existing idempotence check examines the incoming prompt before it emits both carriers and therefore cannot prevent worker-side double consumption after `updatedInput` starts working upstream. (`.claude/workflow/orchestrator/invoke-contract.md:Minimum canonical spawn-lane prompt pattern`; `.claude/workflow/orchestrator/parallel.md:spawn prompt pattern`; `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts:INJECTION_START_MARKER check and updatedInput emission`)

I also recommend tightening Claude's proposed direct write. `loadLibraryByPath` reads live library bytes on each invocation, so “deterministic per handoff” does not guarantee byte identity across retries when framework files change. A temp sibling plus rename publishes one complete current block and follows an existing crash-safe repository pattern; no existence guard is needed. (`.claude/hooks/infrastructure/enforcement/rules/library-injection.ts:loadLibraryByPath`; `.claude/hooks/infrastructure/hook-state-core.ts:writeHookState`)

Finally, implementation-time verification is not enough to preserve the brief's cleanup promise. The bounded production scan found no handoff deletion owner, and reconciliation only checks for `.json` handoffs. Synthesis should remove “sidecar cleanup rides the existing lifecycle” unless an actual production owner is identified; it should not add cleanup machinery merely to rescue an unsupported assumption. (`.claude/skills/admin-apply-framework-update/scripts/run-reconcile.ts:hasPendingHandoffs`; `.claude/hooks/infrastructure/handoff.ts`)

Net: adopt Claude's sidecar-first sequencing, path-lane addition, atomic rename commit for the vocabulary migration, and full verification after prose changes. Reject only the shape-contract-only bootstrap, unqualified plain-write/deterministic-by-handoff claim, and deferred cleanup assumption.

## Addendum Log

- 2026-07-22: Scaffold created at import.
- 2026-07-22: Added Codex's independent planning position from configured grounding and live spawn-lane surfaces; peer position was not read.
- 2026-07-22: Added planning rebuttal round 1 against Claude's independent position; accepted sidecar-first sequencing and challenged the runtime-discovery, dual-carrier, publication, and cleanup assumptions.
