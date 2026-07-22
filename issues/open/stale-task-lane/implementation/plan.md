# Implementation Brief

## Inherited Intent Snapshot

- Requested change: Reconcile the framework's subagent-spawn surface with the current Claude Code harness — repair the dead library-injection carrier via the handoff-sibling sidecar plus the operator-settled hybrid discovery (SubagentStart instruction + spawn-prompt sentences + shape-contract rule), retire the internal `Task` vocabulary for `'Agent'` in one atomic migration, deduplicate hook matchers, and collapse the rename prose.
- Execution outcome sought: Workers provably receive their injected libraries again via the sidecar; the entire spawn path speaks exactly one internal name; harness-dependent mechanisms are covered by a repeatable version-stamped probe.
- Why this implementation matters now: Upstream #39814 is closed `not_planned` and locked — `updatedInput.prompt` mutations never reach spawned workers, so every worker currently runs without its libraries, silently. No fix is coming; the sidecar is the only repair path.
- Constraints and exclusions: Enforcement behavior (normalize → ordered rules → spawn gate → injection → declared-output window) stays functionally identical; no cleanup machinery, no correlation state, no compatibility wrappers, no per-SKILL.md edits, no transaction layer for pre-authorization staging; resume-dispatch park semantics and slash-command handoff-lane defects are separate issues.
- Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Concretely: sidecar publication lives inside the existing `library-injection` rule; the SubagentStart adapter reuses the shared typed output helper; the migration reuses `generate-checksums.ts`; no new abstraction is introduced anywhere.
- Execution trigger: Operator approval of this implementation synthesis (`I-synth` → `I-ready`).

## Implementation Scope

Three gated commits, each independently green (`bun run hooks:typecheck` + `bun run hooks:verify` before and after):

- **Commit A — sidecar carrier + hybrid discovery (Workstream 1, on current vocabulary).** Sidecar publication inside `library-injection.ts`; write-lane admission for handoff-sibling `*.libraries.md`; typed `SubagentStart` adapter emitting the constant conditional read instruction; spawn-prompt sentences and Step 0 shape-contract rule; full carrier/isolation/staging test coverage; end-to-end sentinel probe gating Commit B.
- **Commit B — atomic `Task`→`Agent` migration (Workstream 2).** Canon flip in `normalize.ts`, alias and matcher removal, adapter renames, full string-contract sweep (settings, checksums, package scripts, fixtures, diagnostics, HALT vocabulary, reference index), bounded token audit — one commit.
- **Commit C — prose collapse + native-mechanism docs (Workstream 3).** One rename-history paragraph; parentheticals stripped; #17283 and load-bearing Agent-lane documented; version-stamped probe/re-probe protocol recorded.

## Non-Goals

- No redesign of spawn authority, checkpoint gates, or injection semantics beyond the carrier addition.
- No adoption of native Skill-tool `context: fork` while upstream #17283 stands.
- No sidecar cleanup, stale-file detection, existence guards, correlation state, or second injection implementation.
- No redundant runtime guard in `library-injection.ts` for the no-handoff shape — that boundary is owned by `handoff-schema` (priority 20) and is pinned by test, not duplicated (see Findings).
- No compatibility wrappers or aliases surviving the rename; no fixing or waiting on upstream bugs.

## Deliverables

- Sidecar publication in `library-injection.ts`: unique temp sibling + `renameSync`, byte-identical block in both carriers, fail-closed `pushBlock` on publication failure carrying handoff path, sidecar path, and filesystem error; `updatedInput` emitted only after publication succeeds.
- `validate-spec-path.ts` admission of `orchestrator/handoffs/.+\.libraries\.md` (root + workspace lanes via the shared prefix builder) with positive and unrelated-markdown negative write-lane fixtures.
- `.claude/hooks/subagentstart/subagentstart-libraries.ts`: typed adapter using `writeHookSpecificOutput` after a one-line `HookEventName` union extension; matcher-less `"SubagentStart"` registration in `settings.json`; checksum row.
- Conditional read sentence in `invoke-contract.md` and `parallel.md`; normative Step 0 rule in `skill-shape-contract.md`.
- Re-grounded normalizer, rules, tests, HALT vocabulary; renamed adapters `pretool-agent.ts` / `posttool-agent.ts`; updated `settings.json`, regenerated `checksums.json`, updated `hooks:selftest` script line, fixtures, reference-index and vocabulary-doc rows.
- One rename-history paragraph; cleaned runbook prose; #17283 documentation; version-stamped sentinel probe protocol covering sidecar and SubagentStart delivery, with re-probe-on-upgrade rule.

## Findings

Established live during implementation consultation (both consultants + synthesis verification):

- `library-injection.ts` assembles one `injectionBlock` string and emits it solely via `result.updatedInput`; it consumes `invocation.handoff` but never touches `invocation.handoffPath`. It returns early when `skillName` is null, before any block is assembled (`rule.run`).
- In the Task lane, `normalizeInvocation` populates `skillName` only from a parsed handoff; text-only detection lands in `skillNameFromText` (`normalize.ts`). `handoff-schema` (priority 20) blocks `handoff-required` for a text-detected framework skill with no handoff path, and `mergeRuleResult` stops the pipeline on that block before `library-injection` (22) runs (`engine.ts`). **Therefore the "non-empty block + no handoff path" state is unreachable at runtime**; the implementation trusts and test-pins that boundary instead of duplicating it. A synthetic direct-rule fixture with `skillName` set but no handoff path would encode a state the normalizer cannot produce — carrier tests must use real sandboxed handoff paths.
- `writeHookSpecificOutput` is generic over `HookEventName` and already carries `additionalContext` in its payload type; only the union lacks `'SubagentStart'` (`hook-logger.ts`, `types/index.ts`). `UserPromptSubmit` already uses these primitives for `additionalContext`.
- The hook-state temp-file pattern (`${getStatePath()}.tmp`) is safe only under `writeHookState`'s lock; sidecar publication has no lock and `library-injection` (22) precedes duplicate-handoff refusal, so the sidecar helper must use a unique temp sibling (`hook-state-core.ts`).
- `.claude/hooks/scripts/generate-checksums.ts` is the checksum regeneration entry point; never hand-edit hashes.
- `package.json`'s `hooks:selftest` enumerates every test file by explicit path: renamed tests need that line edited, and a new test file silently never runs unless added there.
- SubagentStart fires for every subagent (probe-verified on harness 2.1.211): its input carries `session_id`/`agent_id`/`agent_type`/`prompt_id` but no tool input, so constant-instruction delivery needs no correlation state — and the instruction wording must be a safe no-op for non-framework agents that have no handoff.
- `settings.json` hook registration is snapshotted at session start: the SubagentStart registration and renamed adapter paths take effect only in fresh sessions.

## Judge Synthesis

Both consultants converged after one rebuttal round on the three-commit structure, sidecar ownership inside `library-injection.ts`, atomic publication, fail-closed posture, no cleanup, no compatibility wrappers, and probe-gated migration. Four resolutions:

- **No-handoff runtime branch (Codex, verified by synthesis)**: Claude proposed an explicit fail-closed `pushBlock` when a non-empty block has no `.json` handoff path. Codex showed the state is unreachable — `skillName` implies a parsed handoff in the Task lane, and `handoff-schema` blocks the text-detected shape at priority 20 before injection runs. Synthesis verified all three cited contracts live (`normalize.ts`, `handoff-schema.ts`, `engine.ts` pipeline stop). Merged: no redundant guard; pin the `handoff-required` boundary with a regression test proving the blocked shape never reaches library injection.
- **Typed SubagentStart adapter (Codex, Claude conceded with self-correction)**: extend `HookEventName` with `'SubagentStart'` and reuse `writeHookSpecificOutput`; Claude's "PreToolUse-shaped" objection was factually wrong. Claude's surviving boundary adopted: the adapter imports only adapter-layer primitives (`hook-logger`, types) — never the enforcement engine, rules, or state machinery — so its failure mode stays "reinforcement absent," never "spawn blocked."
- **Byte-parity assertion (Codex's sharpening)**: tests compare sidecar bytes to the marked `injectionBlock` extracted from `updatedInput.prompt`, not to the entire updated prompt.
- **Claude's held items adopted**: unique temp sibling (Codex raised, Claude conceded), session-snapshot rollout note, all-subagents instruction-wording review, explicit `hooks:selftest` path coupling, full isolation matrix retained (handoff extraction, duplicate-ID admission, parked-handoff digest with sibling present — a direct pin on the existing resume-contract coverage, not speculative expansion).

No fork required an operator call; all resolved on verified evidence.

## Risks

- **Parallel temp-file collision**: fixed temp names collide without a lock; mitigated by unique temp sibling + rename onto the deterministic final path.
- **Fixture bypass**: carrier tests constructed without real handoff paths would weaken production behavior to fit synthetic states; all carrier tests use sandboxed real handoff paths resolved the same way the parser resolves them (`parseHandoffFile` / `resolveRepoPathField`).
- **Partially migrated string contracts**: matchers, fixture paths, the `hooks:selftest` line, checksums, diagnostics, and docs can pass locally while retaining `Task`; contained by the atomic commit, checksum regeneration via the generator, and the bounded token audit inside the same commit.
- **All-subagents instruction reach**: SubagentStart fires for consult/explore/ad-hoc agents with no handoff; the constant instruction's conditional wording must be reviewed against exactly that audience so it cannot send them hunting for a nonexistent sidecar.
- **Session-snapshot rollout gap**: between landing Commit A and session restart, running orchestrators spawn without SubagentStart reinforcement (sidecar + prompt sentence still function). Accepted; probe runs and live verification require a fresh session.
- **Expected bounded staging**: library-injection (22) precedes spawn-gate (40), so a refused spawn can leave a sidecar; acceptance tests and documents overwrite-on-retry rather than promising cleanup.
- **Prose-coupled tests**: prose-pinning tests exist in the selftest chain, so `hooks:verify` re-runs after Commit C, not only after code changes.

## Ordered Execution Structure

### Commit A — sidecar carrier + hybrid discovery (current vocabulary)

1. [ ] `library-injection.ts`: local atomic-write helper — unique temp sibling, `writeFileSync`, `renameSync` onto the final path. Derive the sidecar path from the resolved handoff path by `.json` → `.libraries.md` suffix swap, resolving through the same path resolution the handoff parser uses (`parseHandoffFile` / `resolveRepoPathField`); publish `injectionBlock` byte-identically to what enters `updatedInput.prompt`; `pushBlock` on publication failure with handoff path, sidecar path, and underlying error; emit `updatedInput` only after publication succeeds; no existence guard, no cleanup, no redundant no-handoff branch.
2. [ ] `validate-spec-path.ts`: add `orchestrator/handoffs/.+\.libraries\.md` beside the existing handoff pattern so root and workspace lanes inherit it via the shared prefix builder.
3. [ ] Extend `HookEventName` with `'SubagentStart'` (`types/index.ts`); new `.claude/hooks/subagentstart/subagentstart-libraries.ts` emitting the constant conditional read instruction via `writeHookSpecificOutput` `additionalContext` — imports limited to adapter-layer primitives (`hook-logger`, types); no enforcement-engine, rule, or state imports. Register matcher-less under `"SubagentStart"` in `settings.json`; add checksum row via `generate-checksums.ts`; add the new test file to the `hooks:selftest` line.
4. [ ] Instruction wording (single source, reviewed for non-framework agents): read the handoff's `.libraries.md` sibling in full before dispatch, only when the received context lacks `<!-- BEGIN INJECTED LIBRARIES -->` and the agent has a handoff path; identical sentence in `invoke-contract.md` and `parallel.md`; normative Step 0 rule in `skill-shape-contract.md`; exact-string parity pinned by test.
5. [ ] Tests: extend `test-library-injection.ts` / `test-library-injection-regressions.ts` with sandboxed real handoff paths — root and workspace sidecar publication, byte-parity of sidecar vs the marked block extracted from `updatedInput.prompt`, publication failure blocks, deterministic overwrite on retry, no-library/no-marker behavior, staging-then-refusal persistence.
6. [ ] Boundary pin: regression test that a text-detected framework skill with no handoff path is blocked `handoff-required` by `handoff-schema` and never reaches library injection.
7. [ ] Isolation matrix: handoff resolver and duplicate-ID admission blind to `.md` siblings (`test-handoff-extraction.ts`, `test-spawn-gate-rule.ts`); parked-handoff digest verification unaffected by a present sibling (`test-resume-state-contract.ts`, beside the existing digest-mismatch case). Write-lane: positive `*.libraries.md` fixture plus unrelated-markdown negative in `test-write-lane-reachability.ts`.
8. [ ] SubagentStart adapter test: exact `additionalContext` payload and one-line hook JSON output; registration present in `settings.json`.
9. [ ] Fresh-session end-to-end sentinel probe against the framework's own settings (not scratch probe settings): sidecar published, worker context carries the SubagentStart instruction, marker check in the worker's received context; record the version-stamped result. **Gate: Commit B does not start until this probe passes.**

### Commit B — atomic `Task`→`Agent` migration

10. [ ] `normalize.ts`: `'Agent'` becomes the internal canonical name; remove the `Agent`→`'Task'` translation and the legacy `Task` alias entirely; update `NormalizedInvocation` consumers.
11. [ ] Sweep in the same commit: every rule `appliesTo.tools` declaration, adapter tool-name guards, HALT vocabulary (`SPAWN_LANE_UNAVAILABLE` guidance, "canonical Task enforcement lane" → Agent lane), validation diagnostics.
12. [ ] Rename `pretool-task.ts` / `posttool-task.ts` → `pretool-agent.ts` / `posttool-agent.ts`; update `settings.json` command paths; delete both `"Task"` matcher blocks; prove exactly one PreToolUse and one PostToolUse Agent registration remain.
13. [ ] Rename tests speaking the old canon (e.g. `test-task-lane-scope-tripwires.ts`); edit the `hooks:selftest` package-script line for every renamed file; re-lock `test-normalize-agent-canonicalization.ts` on `'Agent'` with the negative regression that `Task` inputs are no longer specially handled.
14. [ ] Regenerate `checksums.json` via `generate-checksums.ts`; update reference-index rows and vocabulary docs (`llm-context.md`, `framework-overview.md`) in the same commit.
15. [ ] Bounded token audit, inside the commit: classify every surviving `Task` occurrence as the single historical paragraph, intentional negative-regression data, or a defect.

### Commit C — prose collapse + native-mechanism docs

16. [ ] Rename history stated once in `invoke-contract.md`; per-mention parentheticals stripped from `orchestrator.md`, the runbook set, and shape-contract prose.
17. [ ] Document the `context: fork` / Skill-tool limitation (#17283) and the load-bearing Agent-lane routing in the framework reference set; correct `invoke-contract.md`'s `updatedInput` injection claims to describe the sidecar carrier.
18. [ ] Record the version-stamped probe/re-probe-on-upgrade protocol (#39814 is closed-unfixed; the probe is the sole detector of silent behavior change).
19. [ ] Re-run `hooks:verify` (prose-pinning tests).

## Review Addendum

None yet.

## Regression Checklist

- [ ] `bun run hooks:typecheck` and `bun run hooks:verify` green before and after each commit, so any delta is attributable to that commit alone.
- [ ] Spawn-gate, checkpoint, parallel, and injection behavior verified unchanged (behavior-preserving pass).
- [ ] Handoff digest verification byte-for-byte unaffected by sidecar presence; parked-handoff digest coverage extended with the sibling-present case.
- [ ] Handoff extraction, duplicate-ID admission, and resolver globbing blind to `.md` siblings.
- [ ] `handoff-required` boundary pinned: no-handoff framework spawn blocked at priority 20, never reaching library injection.
- [ ] Focused runs after each slice: carrier, normalization, adapter, write-lane, handoff extraction, resume digest, spawn-gate, checkpoint, parallel tests.
- [ ] Legacy `Task` name in at most one runbook reference location; bounded audit classifies all survivors.

## Rollout Notes

- `settings.json` hook registration is snapshotted at session start: the SubagentStart hook and renamed adapter paths take effect only in sessions started after each commit lands. The Commit A probe and all live verification must run in a fresh session.
- Between Commit A landing and session restart, running orchestrators spawn without SubagentStart reinforcement; the sidecar and spawn-prompt sentence still function. Accepted gap, no mitigation needed.
- Re-probe on every harness upgrade per the recorded protocol; #39814 will never announce a fix.

## Done Means

Workers spawned through the canonical lane provably receive their injected libraries via the sidecar (fresh-session probe recorded, version-stamped), and the entire spawn path speaks exactly one internal name with the legacy name confined to one documented reference.

## Grounding Anchors

- `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts` - `rule.run`: single `injectionBlock`, `updatedInput`-only emission, early return on null `skillName`; sidecar writer lands here.
- `.claude/hooks/infrastructure/enforcement/normalize.ts` - `normalizeInvocation`: Task-lane `skillName` only from parsed handoff; text detection in `skillNameFromText`.
- `.claude/hooks/infrastructure/enforcement/rules/handoff-schema.ts` - `rule.run`: `handoff-required` block for text-detected framework skill with no handoff path (priority 20).
- `.claude/hooks/infrastructure/enforcement/engine.ts` - `RULE_PRIORITIES` (handoff-schema 20, library-injection 22, spawn-gate 40); `mergeRuleResult` stops the pipeline on block.
- `.claude/hooks/infrastructure/hook-logger.ts` - `writeHookSpecificOutput` generic over `HookEventName` with `additionalContext` payload.
- `.claude/hooks/types/index.ts` - `HookEventName` union lacking `'SubagentStart'`; one-line extension point.
- `.claude/hooks/infrastructure/hook-state-core.ts` - fixed temp name safe only under `writeHookState` lock; motivates the unique temp sibling.
- `.claude/hooks/infrastructure/handoff.ts` / `.claude/hooks/infrastructure/paths.ts` - `parseHandoffFile` / `resolveRepoPathField`: the path resolution the sidecar derivation reuses.
- `.claude/hooks/validation/validate-spec-path.ts` - `buildRuntimePatterns`: handoff lane admits `.json` only; sidecar admission point.
- `.claude/hooks/scripts/generate-checksums.ts` - checksum regeneration entry point for both commits.
- `.claude/settings.json` - duplicate `Task`/`Agent` matchers; no `SubagentStart` registration today.
- `package.json` - `hooks:selftest` explicit per-file test enumeration; `hooks:typecheck` / `hooks:verify` gates.
- `.claude/hooks/tests/test-library-injection.ts`, `test-library-injection-regressions.ts`, `test-write-lane-reachability.ts`, `test-handoff-extraction.ts`, `test-spawn-gate-rule.ts`, `test-resume-state-contract.ts`, `test-normalize-agent-canonicalization.ts` - regression surfaces named in the checklist.
- `.claude/workflow/orchestrator/invoke-contract.md`, `.claude/workflow/orchestrator/parallel.md`, `.claude/workflow/skill-shape-contract.md` - hybrid discovery prose surfaces.
- `.claude/docs/reference-index.md`, `.claude/docs/llm-context.md`, `.claude/docs/framework-overview.md` - vocabulary rows migrating with Commit B.
- `issues/.scripts/lifecycle.ts` - phase authority.

## Doc/Code Tensions

- Claude's independent implementation position asserted `skillName` "can arrive from prompt text without any handoff path"; live `normalize.ts` contradicts this — text detection populates `skillNameFromText`, never `skillName` (resolved: no redundant guard; boundary pinned by test).
- Claude's independent position asserted `writeHookSpecificOutput` is "PreToolUse-shaped"; live `hook-logger.ts` shows it generic over `HookEventName` (resolved: typed adapter route adopted; self-corrected in Claude's rebuttal).
- `invoke-contract.md:102,134` still assert `updatedInput.prompt` injection; live harness behavior diverges (upstream #39814) — resolved by the sidecar carrier and the Commit C documentation correction.
- Planning-phase tensions (canonical-name inversion, `context: fork`, Step 0 runtime visibility, idempotence marker, cleanup owner, staging order) carry forward unchanged from `planning/plan.md` and are resolved by the workstreams above.

## Addendum Log

- 2026-07-22: Scaffold created at import.
- 2026-07-22: Implementation synthesis — merged both consultant positions and rebuttals into the three-commit execution brief; the no-handoff-branch fork resolved for Codex on synthesis-verified evidence (`normalize.ts` / `handoff-schema.ts` / `engine.ts`); typed SubagentStart adapter, unique temp sibling, byte-parity narrowing, full isolation matrix, session-snapshot rollout, and `hooks:selftest` coupling all folded in. Awaiting operator approval.
