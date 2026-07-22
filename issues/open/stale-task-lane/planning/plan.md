# Planning Brief

Seed: `issues/open/stale-task-lane.md`

## User Intent Snapshot

- Requested change: Reconcile the framework's subagent-spawn surface with the current Claude Code harness — retire the legacy internal `Task` vocabulary, deduplicate hook matcher registration, collapse the per-mention rename prose, and repair the library-injection carrier that the live probe proved dead.
- Outcome sought: One spawn-lane name defined in one place; workers provably receive their injected libraries again via the ratified handoff-sibling sidecar carrier; harness-dependent mechanisms fail loudly instead of silently.
- Why this matters now: A controlled probe (2026-07-21, Claude Code 2.1.212) confirmed `hookSpecificOutput.updatedInput.prompt` mutations never reach spawned workers (upstream #39814) — every worker currently runs without its injected libraries and principles, silently. The rename debt compounds this by obscuring which spawn surfaces are load-bearing.
- Constraints and exclusions: Enforcement behavior (normalize → ordered rules → spawn gate → injection → declared-output window) stays functionally identical; no redesign of spawn authority or checkpoint gates; upstream bugs are environment facts, not scope; resume-dispatch park semantics and slash-command handoff-lane defects are separate issues.
- Decision trigger: Operator approval of the planning synthesis after the naming/compat/documentation forks below are settled.

## Scope

- **Sidecar injection carrier (P0)**: the `library-injection` rule additionally writes its assembled injection block to `<handoff-path-with-.json→.libraries.md>` (`.spec/workspaces/<ws>/orchestrator/handoffs/` or `.spec/orchestrator/handoffs/`); Step 0 contract amendment so workers read the sidecar; fail-closed on sidecar write failure; keep emitting `updatedInput` in parallel; `.spec` path-lane guard admits `handoffs/*.libraries.md`; handoff `*.json` globbing tooling pinned unaffected by test.
- **Internal canon re-grounding**: the internal canonical spawn-lane name becomes `'Agent'` (operator-settled); `normalize.ts` drops the `Agent`→`'Task'` translation and the legacy `Task` alias entirely, enforcement rules, tests (`test-normalize-agent-canonicalization.ts`), logs, and HALT vocabulary move to `'Agent'`, and the adapters are renamed `pretool-agent.ts` / `posttool-agent.ts` with `settings.json` command paths and reference-index rows updated.
- **Matcher registration**: remove the legacy `"Task"` matcher blocks from `.claude/settings.json` entirely (lines 80/90 PreToolUse, 152/162 PostToolUse), leaving only `"Agent"` matchers (operator-settled: drop both matcher and normalizer alias now; pre-v2.1.63 harnesses are out of support for this install).
- **Prose collapse**: state the rename history once in `invoke-contract.md` (operator-settled); strip per-mention parentheticals from `orchestrator.md`, the runbook set, and skill-shape contract prose.
- **Native-mechanism documentation**: record that the Skill tool ignores `context: fork` (upstream #17283) and that the framework's Agent-lane routing is therefore load-bearing.

## Non-Goals

- No redesign of spawn authority, checkpoint gates, or injection semantics beyond the carrier swap.
- No adoption of the native Skill-tool `context: fork` path as a replacement lane while upstream #17283 stands.
- No fixing or waiting on upstream Claude Code bugs.
- No changes to resume-dispatch park semantics or the slash-command handoff lane (separate issues).

## Deliverables

- Sidecar writer in `library-injection.ts` + fail-closed block path + Step 0 read amendment + path-lane guard admission + glob-isolation test.
- Re-grounded normalizer, rules, tests, HALT vocabulary, renamed adapters, updated `settings.json`, updated reference-index rows.
- One rename-history reference paragraph; cleaned runbook prose.
- Native-mechanism findings documented in the framework reference set.
- Version-stamped probe protocol note (re-probe on harness upgrade until #39814 is fixed).

## Inputs Reviewed

- Seed report `issues/open/stale-task-lane.md` (includes recorded probe results 2026-07-21 and operator-ratified sidecar design).
- Live surfaces: `.claude/settings.json`, `.claude/hooks/infrastructure/enforcement/normalize.ts`, `.claude/workflow/orchestrator/invoke-contract.md`, `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts` (existence), `.claude/docs/reference-index.md` (Hooks/Workflow rows).

## Findings

- `settings.json` registers duplicate `Task`/`Agent` matchers for the same adapters at lines 80/90 (PreToolUse) and 152/162 (PostToolUse) — confirmed live.
- `normalize.ts:110-116` canonicalizes `Agent` → internal `'Task'`, locked by `test-normalize-agent-canonicalization.ts` — confirmed live.
- `invoke-contract.md:102` and `:134` assert library injection via `hookSpecificOutput.updatedInput.prompt` — diverged from live harness behavior per the recorded probe (worker receives unmutated prompt).
- The reference index itself carries the legacy direction ("`Agent`→`Task` canonicalization", "Task/Agent adapter" rows) and will need row updates — index drift is part of this issue's surface.
- Operator-ratified carrier design (2026-07-21): handoff-sibling sidecar `<handoff-id>.libraries.md`, convention-derived path (never handoff mutation — digest integrity), same lifecycle/ownership as handoffs, fail-closed, `updatedInput` kept in parallel.

## Decision Framing

All four planning forks were settled by the operator during the 2026-07-22 grill round; consultants treat them as locked inputs, not open questions:

- Internal canonical name: `'Agent'` — internal vocabulary equals the harness's emitted name; no translation layer survives.
- Legacy `Task` compatibility surface: drop both the `"Task"` matcher blocks and the normalizer's `Task` alias now; no compatibility listener remains and no removal-condition documentation is needed.
- Step 0 sidecar-read amendment placement: `skill-shape-contract.md` only; the sentinel re-probe must still prove worker consumption end-to-end.
- Rename-history reference location: `invoke-contract.md`, beside the spawn-lane contract it explains.

Remaining consultant latitude: execution ordering within workstreams, test structure, and how the mechanical rename is verified as behavior-preserving.

## Detailed Checklist

### Workstream 1 — Sidecar injection carrier (P0)

- [ ] Extend `library-injection.ts` to derive the sidecar path from the handoff path by suffix convention (`.json` → `.libraries.md`) and write the assembled injection block to disk.
- [ ] Fail-closed: sidecar write failure → `pushBlock`, spawn refused (posture of `library-injection-missing`).
- [ ] Keep emitting `updatedInput` in parallel; idempotence marker covers double delivery if upstream fixes #39814.
- [ ] Amend `skill-shape-contract.md` Step 0 with the one-line obligation: if `<handoff-id>.libraries.md` exists beside the handoff, read it in full before dispatching (no per-SKILL.md edits).
- [ ] Admit `handoffs/*.libraries.md` in the `.spec` path-lane guard's recognized `orchestrator/` filename set.
- [ ] Pin by test: handoff tooling globbing `handoffs/*.json` (resolver, duplicate-id admission) unaffected by `.md` siblings.
- [ ] Sidecar cleanup rides the existing handoff cleanup lifecycle.
- [ ] End-to-end sentinel re-probe through the sidecar path recorded in the issue.

### Workstream 2 — Internal canon re-grounding

- [ ] Make `'Agent'` the internal canonical name in `normalize.ts`; remove the `Agent`→`'Task'` translation and the legacy `Task` alias entirely (no compatibility listener remains).
- [ ] Update `test-normalize-agent-canonicalization.ts` to lock `'Agent'` as canonical and assert `Task` inputs are no longer specially handled.
- [ ] Mechanically update enforcement rules, logs, and HALT vocabulary (`SPAWN_LANE_UNAVAILABLE` guidance, "canonical Task enforcement lane" → Agent lane).
- [ ] Rename `pretool-task.ts` / `posttool-task.ts` to `pretool-agent.ts` / `posttool-agent.ts`; update `settings.json` hook command paths.
- [ ] Remove the `"Task"` matcher blocks from `settings.json` (both hook events), leaving only `"Agent"`.
- [ ] Update reference-index rows for every renamed/redirected surface.
- [ ] `bun run hooks:typecheck` and `bun run hooks:verify` pass.

### Workstream 3 — Prose collapse and documentation

- [ ] State the rename history once in `invoke-contract.md`; strip per-mention parentheticals from runbooks, `orchestrator.md`, and skill-shape contract prose.
- [ ] Document the `context: fork` / Skill-tool limitation (#17283) and the load-bearing Agent-lane routing in the framework reference set.
- [ ] Record the re-probe-on-upgrade protocol for #39814.

### Verification and preservation

- [ ] Spawn-gate, checkpoint, parallel, and injection behavior verified unchanged (behavior-preserving pass).
- [ ] Handoff digest verification byte-for-byte unaffected by sidecar presence.
- [ ] Legacy `Task` name appears in at most one reference location in runbook prose.

## Acceptance Criteria

- Recorded, version-stamped probe result (first: 2026-07-21 on 2.1.212 — injection dead); injection failure surfaced as its own blocking finding.
- Sidecar carrier works end-to-end: `<handoff-id>.libraries.md` written beside its handoff, worker provably consumes it (sentinel re-probe), write failure blocks the spawn, handoff digests unaffected.
- Exactly one internal canonical spawn-lane name across normalizer, rules, adapters, tests, logs, HALT messages; canonicalization regression test locks the new direction.
- No hook matcher and no normalizer alias for a tool name the pinned harness never emits: the `"Task"` matcher blocks and the normalizer's `Task` handling are fully removed (operator-settled).
- Runbook prose mentions the `Task` legacy name in at most one reference location; `hooks:typecheck` and `hooks:verify` pass; spawn-gate/checkpoint/parallel/injection behavior verified unchanged.
- The `context: fork` limitation and load-bearing Agent-lane reliance documented in the framework reference set.

## Done Means

Workers spawned through the canonical lane provably receive their injected libraries via the sidecar, and the entire spawn path speaks exactly one current name with the legacy name confined to one documented reference.

## Grounding Anchors

- `.claude/docs/reference-index.md` - configured grounding index; Hooks/Workflow rows consulted for spawn-lane surfaces (partial read: skill rows outside spawn scope omitted).
- `.claude/settings.json` - duplicate `Task`/`Agent` matcher registration confirmed at lines 80/90 and 152/162.
- `.claude/hooks/infrastructure/enforcement/normalize.ts` - `Agent`→`'Task'` canonicalization confirmed at lines 110-116.
- `.claude/workflow/orchestrator/invoke-contract.md` - `updatedInput` injection contract at lines 102 and 134.
- `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts` - existing rule that assembles the injection block; sidecar writer lands here.
- `issues/.scripts/lifecycle.ts` - lifecycle state creation and phase authority.

## Doc/Code Tensions

- `reference-index.md` and `orchestrator.md`/`invoke-contract.md` declare the framework `Task` enforcement lane canonical with `Agent` normalized onto it; the harness contract is the inverse (`Agent` canonical, `Task` compatibility alias) — confirmed against `normalize.ts:110-116` (diverged).
- `invoke-contract.md:102,134` assert PreToolUse injects libraries into the spawned worker via `hookSpecificOutput.updatedInput.prompt`; the recorded live probe (2026-07-21, harness 2.1.212) shows the worker receives the unmutated prompt — upstream #39814 (diverged, live-confirmed per seed).
- Skill frontmatter across the catalog declares `context: fork` as worker runtime; the native Skill tool ignores that key (upstream #17283) — the declared runtime is honored only via the framework's Agent-lane spawning (diverged).
- The locked shape-contract-only Step 0 amendment is not runtime-visible to existing workers: current skills read their own `SKILL.md` startup procedure, and the canonical spawn prompt tells them to execute that local procedure without loading `skill-shape-contract.md`. A sidecar read instruction needs an actual worker-visible carrier in addition to the normative shape contract (diverged).
- `library-injection.ts` checks the idempotence marker only on the incoming prompt before it creates both outputs. If upstream starts honoring `updatedInput`, that check does not prevent the worker from also reading the sidecar; single-consumption behavior must be defined at the worker read step (diverged).
- The seed and checklist say sidecar cleanup rides an existing handoff cleanup lifecycle, but the bounded live handoff/runtime scan found no production cleanup primitive; relevant production code detects `.json` handoffs, while discovered deletion code is test-fixture cleanup. The plan must identify a real owner or stop promising cleanup (diverged).
- The brief describes spawn gate before injection, while the live enforcement order runs `library-injection` at priority 22 and `spawn-gate` at priority 40. A rule-owned sidecar can therefore be staged before a later authorization refusal; implementation must preserve and test that ordering or explicitly change the contract (diverged).

## Addendum Log

- 2026-07-22: Issue imported from portable seed `issues/open/stale-task-lane.md`; single-issue path (sidecar carrier and rename share adapter/rule/runbook surfaces — series claims fail).
- 2026-07-22: Planning grill round 1 — operator settled all four forks: internal name `'Agent'`, drop `Task` matcher and normalizer alias now, Step 0 amendment in shape contract only, rename history in `invoke-contract.md`.
