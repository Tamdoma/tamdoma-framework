# Planning Brief

Seed: `issues/open/stale-task-lane.md`

## User Intent Snapshot

- Requested change: Reconcile the framework's subagent-spawn surface with the current Claude Code harness — retire the legacy internal `Task` vocabulary, deduplicate hook matcher registration, collapse the per-mention rename prose, and repair the library-injection carrier that the live probe proved dead.
- Outcome sought: One spawn-lane name defined in one place; workers provably receive their injected libraries again via the ratified handoff-sibling sidecar carrier; harness-dependent mechanisms fail loudly instead of silently.
- Why this matters now: A controlled probe (2026-07-21, Claude Code 2.1.212) confirmed `hookSpecificOutput.updatedInput.prompt` mutations never reach spawned workers (upstream #39814) — every worker currently runs without its injected libraries and principles, silently. The rename debt compounds this by obscuring which spawn surfaces are load-bearing.
- Constraints and exclusions: Enforcement behavior (normalize → ordered rules → spawn gate → injection → declared-output window) stays functionally identical; no redesign of spawn authority or checkpoint gates; upstream bugs are environment facts, not scope; resume-dispatch park semantics and slash-command handoff-lane defects are separate issues.
- Decision trigger: Operator approval of this planning synthesis.

## Scope

- **Sidecar injection carrier (P0)**: the `library-injection` rule additionally publishes its assembled injection block to `<handoff-path-with-.json→.libraries.md>` (`.spec/workspaces/<ws>/orchestrator/handoffs/` or `.spec/orchestrator/handoffs/`) via atomic temp-sibling-plus-rename; fail-closed on publication failure; keep emitting `updatedInput` in parallel. Worker discovery is delivered on three surfaces (operator-settled hybrid, 2026-07-22): (1) a new `SubagentStart` hook registered in `settings.json` mechanically injects the constant conditional read instruction as `additionalContext` into every spawned subagent — probe-verified delivery on harness 2.1.211; (2) the same conditional sentence is added to both canonical spawn prompt patterns (`invoke-contract.md`, `parallel.md`); (3) the normative Step 0 rule lands in `skill-shape-contract.md`. The condition skips the sidecar when the received context already contains the injection marker (single-consumption guard). The SubagentStart hook needs no correlation state — the instruction is constant and the worker knows its own handoff path from `$ARGUMENTS`. The `.spec` path-lane guard admits `handoffs/*.libraries.md`; handoff `*.json` tooling pinned unaffected by test. Sidecars persist exactly as handoffs do; no cleanup machinery is added and no cleanup promise is made unless a real production owner is identified during implementation grounding.
- **Internal canon re-grounding**: the internal canonical spawn-lane name becomes `'Agent'` (operator-settled); `normalize.ts` drops the `Agent`→`'Task'` translation and the legacy `Task` alias entirely; enforcement rules, validators, tests (`test-normalize-agent-canonicalization.ts`), logs, and HALT vocabulary move to `'Agent'`; adapters renamed `pretool-agent.ts` / `posttool-agent.ts` with `settings.json` command paths, checksums, package scripts, fixtures, and reference-index rows updated together as one migration.
- **Matcher registration**: remove the legacy `"Task"` matcher blocks from `.claude/settings.json` entirely (lines 80/90 PreToolUse, 152/162 PostToolUse), leaving only `"Agent"` matchers (operator-settled: drop both matcher and normalizer alias now; pre-v2.1.63 harnesses are out of support for this install).
- **Prose collapse**: state the rename history once in `invoke-contract.md` (operator-settled); strip per-mention parentheticals from `orchestrator.md`, the runbook set, and skill-shape contract prose.
- **Native-mechanism documentation**: record that the Skill tool ignores `context: fork` (upstream #17283) and that the framework's Agent-lane routing is therefore load-bearing.

## Non-Goals

- No redesign of spawn authority, checkpoint gates, or injection semantics beyond the carrier swap.
- No adoption of the native Skill-tool `context: fork` path as a replacement lane while upstream #17283 stands.
- No fixing or waiting on upstream Claude Code bugs.
- No changes to resume-dispatch park semantics or the slash-command handoff lane (separate issues).
- No per-SKILL.md edits for sidecar discovery (operator-locked); no new cleanup infrastructure; no post-enforcement transaction layer for pre-authorization sidecar staging.

## Deliverables

- Sidecar writer in `library-injection.ts` (atomic publication) + fail-closed block path + `SubagentStart` instruction hook + spawn-prompt-pattern read sentences + Step 0 shape-contract amendment + path-lane guard admission + glob-isolation and staging tests.
- Re-grounded normalizer, rules, tests, HALT vocabulary, renamed adapters, updated `settings.json`, checksums, package scripts, fixtures, reference-index rows.
- One rename-history reference paragraph; cleaned runbook prose.
- Native-mechanism findings documented in the framework reference set.
- Version-stamped, repeatable sentinel probe protocol covering both the sidecar path and SubagentStart delivery (re-probe on every harness upgrade — #39814 is closed-unfixed upstream, so any behavior change will land silently and the probe is the only detector).

## Inputs Reviewed

- Seed report `issues/open/stale-task-lane.md` (includes recorded probe results 2026-07-21 and operator-ratified sidecar design).
- Both planning consultant files (`planning/claude.md`, `planning/codex.md`): independent positions plus one rebuttal round each.
- Live surfaces: `.claude/settings.json`, `.claude/hooks/infrastructure/enforcement/normalize.ts`, `.claude/hooks/infrastructure/enforcement/engine.ts`, `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts`, `.claude/hooks/infrastructure/enforcement/rules/spawn-gate.ts`, `.claude/hooks/infrastructure/hook-state-core.ts`, `.claude/hooks/validation/validate-spec-path.ts`, `.claude/workflow/orchestrator/invoke-contract.md`, `.claude/workflow/orchestrator/parallel.md`, `.claude/skills/_template/SKILL.md`, `.claude/docs/reference-index.md` (Hooks/Workflow rows).

## Findings

- `settings.json` registers duplicate `Task`/`Agent` matchers for the same adapters at lines 80/90 (PreToolUse) and 152/162 (PostToolUse) — confirmed live.
- `normalize.ts:110-116` canonicalizes `Agent` → internal `'Task'`, locked by `test-normalize-agent-canonicalization.ts` — confirmed live.
- `invoke-contract.md:102` and `:134` assert library injection via `hookSpecificOutput.updatedInput.prompt` — diverged from live harness behavior per the recorded probe (worker receives unmutated prompt).
- The canonical spawn prompt tells workers only to "Execute Step 0 … defined by this skill" (`invoke-contract.md:142`, duplicated in `parallel.md:290`); Step 0 is skill-local text and no runtime path loads `skill-shape-contract.md` into a worker — a shape-contract-only amendment is not runtime-visible to existing workers.
- `library-injection` runs at enforcement priority 22 and `spawn-gate` (which genuinely blocks via `pushBlock`) at 40, so a sidecar can be staged for a spawn that is later refused; blocked-then-retried spawns must deterministically overwrite.
- `loadLibraryByPath` reads library bytes from disk per invocation, so sidecar content is not guaranteed byte-identical across retries when framework files change — publication must be atomic (temp sibling + rename per the `writeHookState` pattern).
- The bounded production scan found no handoff cleanup owner — reconciliation only detects `.json` handoffs; discovered deletion code is test-fixture cleanup.
- The reference index itself carries the legacy direction ("`Agent`→`Task` canonicalization", "Task/Agent adapter" rows) — index drift is part of this issue's surface.
- Operator-ratified carrier design (2026-07-21): handoff-sibling sidecar `<handoff-id>.libraries.md`, convention-derived path (never handoff mutation — digest integrity), fail-closed, `updatedInput` kept in parallel.
- Upstream #39814 ("PreToolUse hook `updatedInput` silently ignored for Agent tool") verified 2026-07-22: closed `not_planned` by the stale-bot on 2026-05-21 with no maintainer engagement, then locked. No fix is coming and none will be announced — the framework's re-probe protocol is the only detection mechanism if the behavior ever changes silently.
- Controlled probe 2026-07-22 (harness 2.1.211): a `SubagentStart` hook returning `hookSpecificOutput.additionalContext` IS mechanically delivered into the spawned subagent's context (sentinel echoed verbatim; hook firing logged). The hook's input carries `session_id`/`agent_id`/`agent_type`/`prompt_id` but NOT the Agent tool input — no handoff path, no prompt — so content delivery via this event would need PreToolUse→SubagentStart correlation state (racy under parallel spawns), while constant-instruction delivery needs none.

## Judge Synthesis

Both consultants endorsed the operator-settled forks and converged after one rebuttal round; every disagreement resolved on evidence, none required an operator call.

- **Sequencing and ownership (Claude's position, Codex conceded)**: sidecar first on current vocabulary, rename second as one atomic mechanical commit, prose collapse last. The carrier lives inside the existing `library-injection` rule — no new rule, priority slot, or engine change.
- **Runtime-visible discovery (Codex's position, Claude conceded)**: the shape-contract-only Step 0 amendment is normative but not executable — workers never load that file. The conditional read sentence goes into both canonical spawn prompt patterns, which already duplicate the Step 0 sentence verbatim, so this follows existing convention. This completes the operator-locked fork for executability without touching any SKILL.md file (the surface the lock excluded).
- **Single consumption (Codex's position, Claude conceded)**: the rule's idempotence check inspects only the incoming prompt before emitting both carriers; the worker-side condition — read the sidecar only when the received prompt lacks `<!-- BEGIN INJECTED LIBRARIES -->` — is the guard against double delivery if upstream ever honors `updatedInput`.
- **Atomic publication (Codex's position, Claude accepted)**: temp sibling + rename per the existing `writeHookState` durability pattern; no existence guard; overwrite is safe because publication is whole-block.
- **Cleanup honesty (Codex's stronger form adopted)**: the "cleanup rides the handoff lifecycle" promise is removed; sidecars persist exactly as handoffs do unless implementation grounding names a real production owner.
- **Pre-authorization staging (Codex's finding, both accept)**: document and test the bounded staging behavior (sidecar may exist for a refused spawn; retries overwrite) rather than build a transaction layer.
- **Rename sweep breadth (Codex's enumeration folded in)**: checksums, package scripts, fixtures, direct adapter test invocations, and validation diagnostics join the sweep list; a bounded token audit classifies every surviving `Task` occurrence.

## Decision

Adopt the merged plan: sidecar carrier first (inside `library-injection.ts`, atomic publication, fail-closed, no cleanup promise), with worker discovery via the operator-settled hybrid — a `SubagentStart` hook mechanically injecting the constant conditional read instruction into every subagent (probe-verified), reinforced by the same sentence in both spawn prompt patterns and the normative shape-contract rule — then the `Task`→`Agent` migration as one atomic repository-wide commit, then prose collapse and native-mechanism documentation. Acceptance rests on the repeatable sentinel probe, not on hook-side unit tests alone. The hybrid resolves the plan's largest residual risk: the read instruction can no longer be forgotten, because it is delivered by the harness, not by prose. Awaiting operator approval; the runtime-visibility completion of the locked Step 0 fork and the hybrid carrier were both operator-settled on 2026-07-22.

## Detailed Checklist

### Workstream 1 — Sidecar injection carrier (P0)

- [ ] Extend `library-injection.ts` to derive the sidecar path from the parsed handoff's resolved full path by suffix convention (`.json` → `.libraries.md`; require the `.json` suffix) and publish the assembled injection block atomically (temp sibling + rename, per the `writeHookState` pattern).
- [ ] One byte-identical injection block feeds both carriers (`updatedInput.prompt` and the sidecar); pin by test.
- [ ] Fail-closed: publication failure → `pushBlock` with handoff path, sidecar path, and filesystem error; spawn refused.
- [ ] Keep emitting `updatedInput` in parallel; no existence guard — deterministic whole-block overwrite.
- [ ] New `SubagentStart` hook (script following the existing hook adapter layout, registered in `settings.json`): emits constant `hookSpecificOutput.additionalContext` carrying the conditional read instruction — read your handoff's `.libraries.md` sibling in full before dispatch only when your received context does not already contain `<!-- BEGIN INJECTED LIBRARIES -->`. No correlation state; no per-spawn logic.
- [ ] Add the same conditional sidecar-read sentence to both canonical spawn prompt patterns (`invoke-contract.md` minimum pattern, `parallel.md` bounded-parallel pattern) as reinforcement.
- [ ] Amend `skill-shape-contract.md` Step 0 with the normative one-line read obligation (no per-SKILL.md edits).
- [ ] Test: SubagentStart hook script emits well-formed JSON; registration present in `settings.json`; hook fires for framework spawns (extend the sentinel probe to assert the instruction arrived).
- [ ] Admit `handoffs/*.libraries.md` in `validate-spec-path.ts` for root and workspace lanes; allow/block fixtures in `test-write-lane-reachability.ts`.
- [ ] Pin by test: handoff tooling globbing `handoffs/*.json` (resolver, duplicate-id admission, parked-handoff digest checks) unaffected by `.md` siblings.
- [ ] Test pre-authorization staging: sidecar may exist for a spawn later refused by `spawn-gate`; a retried spawn overwrites it; document the bounded behavior.
- [ ] Extend library-injection tests: root/workspace sidecar paths, block parity, write failure, atomic replacement, no-library behavior, deterministic overwrite on blocked retry.
- [ ] Repeatable sentinel probe procedure documented (probe skill spawn + marker-string check in the worker's received context); run once end-to-end and record the result version-stamped.

### Workstream 2 — Internal canon re-grounding (one atomic commit)

- [ ] Make `'Agent'` the internal canonical name in `normalize.ts`; remove the `Agent`→`'Task'` translation and the legacy `Task` alias entirely (no compatibility listener remains).
- [ ] Update `test-normalize-agent-canonicalization.ts` to lock `'Agent'` as canonical and assert `Task` inputs are no longer specially handled (negative regression).
- [ ] Mechanically update enforcement rules, validators, logs, and HALT vocabulary (`SPAWN_LANE_UNAVAILABLE` guidance, "canonical Task enforcement lane" → Agent lane).
- [ ] Rename `pretool-task.ts` / `posttool-task.ts` to `pretool-agent.ts` / `posttool-agent.ts`; update `settings.json` hook command paths, `checksums.json`, package scripts, fixtures, and direct adapter test invocations.
- [ ] Remove the `"Task"` matcher blocks from `settings.json` (both hook events) in the same commit as the normalizer alias removal; prove only one PreToolUse and one PostToolUse Agent registration remain.
- [ ] Rename test files whose names speak the old canon (e.g. `test-task-lane-scope-tripwires.ts`).
- [ ] Update reference-index rows for every renamed/redirected surface.
- [ ] Bounded token audit: classify every remaining `Task` occurrence as the single historical paragraph, intentional negative-regression data, or a defect.
- [ ] `bun run hooks:typecheck` and `bun run hooks:verify` pass before and after the commit, so any delta is attributable to the rename alone.

### Workstream 3 — Prose collapse and documentation

- [ ] State the rename history once in `invoke-contract.md`; strip per-mention parentheticals from runbooks, `orchestrator.md`, and skill-shape contract prose.
- [ ] Document the `context: fork` / Skill-tool limitation (#17283) and the load-bearing Agent-lane routing in the framework reference set.
- [ ] Record the re-probe-on-upgrade protocol for #39814.
- [ ] Re-run `hooks:verify` after the prose collapse (prose-coupled tests pin normative documentation strings).

### Verification and preservation

- [ ] Spawn-gate, checkpoint, parallel, and injection behavior verified unchanged (behavior-preserving pass).
- [ ] Handoff digest verification byte-for-byte unaffected by sidecar presence.
- [ ] Legacy `Task` name appears in at most one reference location in runbook prose.
- [ ] Focused runs: carrier, normalization, write-lane, handoff extraction, resume digest, spawn-gate, checkpoint, parallel, and adapter tests.

## Acceptance Criteria

- Recorded, version-stamped probe result (first: 2026-07-21 on 2.1.212 — injection dead); injection failure surfaced as its own blocking finding.
- Sidecar carrier works end-to-end: `<handoff-id>.libraries.md` published atomically beside its handoff, worker provably consumes it (sentinel re-probe inspecting the worker's received context), publication failure blocks the spawn, handoff digests unaffected.
- Single-consumption guard in place: the read instruction (SubagentStart-delivered and spawn-prompt) is conditional on the injection marker's absence from the received context.
- SubagentStart instruction delivery verified by the sentinel probe on the pinned harness and covered by the re-probe-on-upgrade protocol.
- Exactly one internal canonical spawn-lane name across normalizer, rules, adapters, tests, logs, HALT messages; canonicalization regression test locks the new direction and proves `Task` is no longer specially handled.
- No hook matcher and no normalizer alias for a tool name the pinned harness never emits: the `"Task"` matcher blocks and the normalizer's `Task` handling are fully removed in one commit (operator-settled).
- No unsupported cleanup promise: either a named production cleanup owner covers sidecars, or the plan states sidecars persist exactly as handoffs do.
- Runbook prose mentions the `Task` legacy name in at most one reference location; `hooks:typecheck` and `hooks:verify` pass; spawn-gate/checkpoint/parallel/injection behavior verified unchanged.
- The `context: fork` limitation and load-bearing Agent-lane reliance documented in the framework reference set.

## Done Means

Workers spawned through the canonical lane provably receive their injected libraries via the sidecar, and the entire spawn path speaks exactly one current name with the legacy name confined to one documented reference.

## Grounding Anchors

- `.claude/docs/reference-index.md` - configured grounding index; Hooks/Workflow rows consulted for spawn-lane surfaces (partial read: skill rows outside spawn scope omitted).
- `.claude/settings.json` - duplicate `Task`/`Agent` matcher registration confirmed at lines 80/90 and 152/162.
- `.claude/hooks/infrastructure/enforcement/normalize.ts` - `Agent`→`'Task'` canonicalization confirmed at lines 110-116.
- `.claude/hooks/infrastructure/enforcement/engine.ts` - `RULE_PRIORITIES`: library-injection 22, spawn-gate 40.
- `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts` - injection-block assembly, fail-closed posture, live per-invocation library reads; sidecar writer lands here.
- `.claude/hooks/infrastructure/enforcement/rules/spawn-gate.ts` - blocking behavior via `pushBlock` confirmed.
- `.claude/hooks/infrastructure/hook-state-core.ts` - temp-file-plus-rename atomic publication pattern (`writeHookState`).
- `.claude/hooks/validation/validate-spec-path.ts` - handoffs pattern admits only `.json`; sidecar admission required.
- `.claude/workflow/orchestrator/invoke-contract.md` - `updatedInput` injection contract at lines 102/134; canonical spawn prompt pattern at line 142.
- `.claude/workflow/orchestrator/parallel.md` - parallel spawn prompt pattern duplicating the Step 0 sentence.
- `.claude/skills/_template/SKILL.md` - skill-local Step 0 handoff-load procedure.
- `issues/.scripts/lifecycle.ts` - lifecycle state creation and phase authority.

## Doc/Code Tensions

- `reference-index.md` and `orchestrator.md`/`invoke-contract.md` declare the framework `Task` enforcement lane canonical with `Agent` normalized onto it; the harness contract is the inverse — confirmed against `normalize.ts:110-116` (diverged; resolved by Workstream 2).
- `invoke-contract.md:102,134` assert PreToolUse injects libraries via `hookSpecificOutput.updatedInput.prompt`; the recorded live probe (2026-07-21, harness 2.1.212) shows the worker receives the unmutated prompt — upstream #39814 (diverged; resolved by the sidecar carrier plus documentation update).
- Skill frontmatter declares `context: fork` as worker runtime; the native Skill tool ignores that key (upstream #17283) (diverged; resolved by Workstream 3 documentation).
- The shape-contract-only Step 0 amendment is not runtime-visible to existing workers — the canonical spawn prompts instruct only skill-local Step 0 execution (diverged; resolved by adding the conditional read sentence to both spawn prompt patterns).
- `library-injection.ts` checks the idempotence marker only on the incoming prompt before emitting both carriers (diverged; resolved by the worker-side single-consumption condition).
- No production handoff cleanup owner exists; the seed's "cleanup rides the handoff lifecycle" claim is unsupported (diverged; resolved by removing the promise — sidecars persist as handoffs do).
- `library-injection` (22) runs before `spawn-gate` (40), so sidecars can be staged for refused spawns (diverged from the brief's earlier ordering description; resolved by documenting and testing the bounded staging behavior).

## Addendum Log

- 2026-07-22: Issue imported from portable seed `issues/open/stale-task-lane.md`; single-issue path (sidecar carrier and rename share adapter/rule/runbook surfaces — series claims fail).
- 2026-07-22: Planning grill round 1 — operator settled all four forks: internal name `'Agent'`, drop `Task` matcher and normalizer alias now, Step 0 amendment in shape contract only, rename history in `invoke-contract.md`.
- 2026-07-22: Planning synthesis — merged both consultant positions and rebuttals; all forks resolved on evidence (sidecar-first sequencing, runtime-visible discovery, single-consumption guard, atomic publication, cleanup promise removed, staging documented); awaiting operator approval.
- 2026-07-22: Post-synthesis addendum — upstream #39814 verified closed `not_planned`/locked; controlled SubagentStart probe on harness 2.1.211 proved `additionalContext` delivery into subagents; operator settled the hybrid carrier (sidecar content + SubagentStart-delivered constant read instruction).
