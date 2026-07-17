# Planning Brief

Imported seed: `issues/open/fixture-live-coupling.md`
Issue root: `issues/open/fixture-live-coupling/`

## User Intent Snapshot

- Requested change: Make the framework's fixture-enforced verification lane (`hooks:selftest`, chained into `hooks:verify`/`framework:verify`) hermetic with respect to consumer-owned `/.spec/` runtime state, starting with Blueprint-mode handoff validation.
- Outcome sought: `bun run hooks:verify` reaches an identical verdict in the framework repo and in every consumer, regardless of which blueprint the consumer's active workspace is walking.
- Why this matters now: An `/admin-factory-update` run in a consumer left `hooks:verify` deterministically red on framework-owned tests, with no consumer-side remedy; the red also masks later checks in the short-circuiting verify chain.
- Constraints and exclusions: No consumer-side workspace/blueprint change; do not weaken the `handoff-blueprint-mismatch` runtime check; do not pin fixtures to whatever blueprint the framework repo resolves; fix lives entirely in `/.claude/`.
- Decision trigger: Planning synthesis approved by the operator after both consultant positions and one rebuttal round.

## Observed Symptom

`.claude/hooks/tests/test-handoff-schema-delta.ts` fails deterministically in a consumer project and passes deterministically upstream, on the same commit.

- `makeValidHandoff()` (test-handoff-schema-delta.ts:31-48) hardcodes `mode: 'blueprint'`, `blueprint: 'local-business-website'`; roughly twenty tests in the file assert `result.valid === true` / `errors.length === 0`.
- `validateHandoffSchema` → `resolveHandoffPhaseContext` (validate-handoff-schema.ts:167-187) calls `readEffectivePhases()` and, when the active workspace resolves a different blueprint, pushes `handoff-blueprint-mismatch` (line 180) — failing every "should be valid" assertion in the file.
- The resolution chain is `readEffectivePhases` (phase-actor.ts:416) → `readEffectivePhaseSnapshot` (phase-actor.ts:378, reads `specPath('orchestrator', 'state.md')`) → `specPath`/`activeWorkspace` (paths.ts:172, 241) reading live root `.spec/orchestrator/state.md`. There is no parameter, stub, or override seam anywhere in that chain.
- Upstream, `.spec/` is gitignored (architecture.md:30), so resolution returns `status: 'unavailable'` and `resolveHandoffPhaseContext` early-returns (validate-handoff-schema.ts:176-178) *before* the mismatch comparison — the assertions pass vacuously.

## Expected Behavior

A test wired into the framework's verification gate asserts a property of framework software and reaches the same verdict in the framework repo and in every consumer. Either the fixture supplies its own workspace/blueprint precondition and validates hermetically, or the live-state assertion moves to an explicitly named live-repository scan, matching the precedent in validation.md (the producer-consumer binding validator is "fixture-enforced through `hooks:selftest`, plus a blocking live-repository scan (`scanLiveProducerConsumerBindings`)" — validation.md:48). What must not persist is a fixture that reads live mutable runtime state through an implicit, undeclared dependency.

## Scope

- The hermeticity contract for the fixture-enforced `hooks:selftest` lane, operator-locked as **lane-wide and enforced**: no fixture-enforced test may reach live `/.spec/` runtime state through an undeclared path, and the guard fails `hooks:verify` mechanically rather than resting on convention.
- The vacuous-pass hazard: any verification-wired check that reads a surface absent from the framework repo by design (gitignored `/.spec/`) silently no-ops upstream and goes load-bearing in consumers.
- The absent seam for supplying workspace/blueprint context to Blueprint-mode handoff validation (`resolveHandoffPhaseContext` / `readEffectivePhases`).
- Generalizing the stated `framework:verify` mutable-surface prohibition (framework-overview.md:534, currently naming only `issues/open/` surfaces) to cover `/.spec/` — mutable surfaces as a class.
- The write-side variant of the same coupling, operator-locked as **in scope**: `test-handoff-schema-subroutine-contracts.ts:34-54` (`writeBlueprintState`/`restoreRootState`) stubs state by overwriting the **live** root `.spec/orchestrator/state.md` and restoring it afterward — deterministic, but it mutates consumer-owned runtime state from inside the verification lane and leaves the stub in place if the process dies mid-run. The hermeticity contract covers fixture-lane reads and writes of live `/.spec/`; this idiom is replaced or moved onto the same seam.

## Non-Goals

- The specific blueprint names involved; they are incidental to the mechanism.
- Any consumer-side workspace, blueprint, or runtime-state change.
- Unrelated verification failures in the same suite (including the masked pre-existing violation the seed notes later in the chain).
- Weakening or removing the `handoff-blueprint-mismatch` runtime check itself; a Blueprint-mode handoff naming a different blueprint than the active workspace *should* block at runtime.

## Deliverables

- A planning decision on the seam design for hermetic Blueprint-mode handoff validation in fixtures.
- A planning decision on the mechanism of the lane-wide, mechanically enforced vacuous-pass guard (breadth and posture are operator-locked; see Decision Framing).
- A planning decision on the shape of the doc contract generalization (framework-overview.md prohibition covering `/.spec/` as a mutable surface, by name or as a class).
- An execution-grade implementation checklist inherited by `implementation/plan.md`, covering the seam, the guard, the write-side idiom replacement, and the automated consumer-shaped verification run.

## Inputs Reviewed

- Imported seed report: `issues/open/fixture-live-coupling.md` (also recorded as `seed_path` in `state.yaml`).
- Live code: `validate-handoff-schema.ts`, `phase-actor.ts`, `paths.ts`, `test-handoff-schema-delta.ts`, `test-handoff-schema-subroutine-contracts.ts`, `test-handoff-schema-blueprint-variant.ts`, `package.json` scripts.
- Configured grounding: `.claude/docs/reference-index.md`, `.claude/docs/framework-overview.md`, `.claude/docs/architecture.md`, `.claude/docs/validation.md`.

## Findings

- The failing surface is `test-handoff-schema-delta.ts`, not the mismatch-assertion tests: the mismatch tests in `test-handoff-schema-subroutine-contracts.ts` run inside a `writeBlueprintState()`/`restoreRootState()` window (lines 851/1151) that pins root state to `website/local-business-website`, so they are deterministic in both repo types. The delta test file has no such stub.
- `test-handoff-schema-blueprint-variant.ts` also hardcodes blueprints without a stub, but its assertions use needles (`composition_maps_path`, `Blueprint field missing`) that a mismatch error does not disturb — it is exposed to the same class, currently asymptomatic.
- The framework already has two distinct hermeticity idioms in the lane: (a) the live-file stub-and-restore in the subroutine-contracts test, and (b) the named live scan precedent in validation.md:48. Neither is stated as law; the seed's "convention honored case-by-case" claim is confirmed.
- `hooks:verify` (package.json:78) is a short-circuiting `&&` chain, so the first red masks all later checks — confirming the seed's masking observation.
- The lifecycle module precedent for the prohibition already exists in prose: framework-overview.md:534 names `--self-test` as "fixture-only and verification-safe" and `--audit-bridge` as "an explicit live-issue audit outside `framework:verify`" — but only for `issues/open/` surfaces.

## Decision Framing

Settled by operator (grill round 1, not to be re-opened by consultants):

- **Guard breadth**: lane-wide — the whole `hooks:selftest` lane is covered, not just this validator.
- **Write-side coupling**: in scope — the contract covers fixture-lane reads and writes of live `/.spec/`.
- **Regression posture**: enforced — a mechanical guard wired into `hooks:verify`; documented convention alone is insufficient.
- **Verification bar**: a permanent automated check runs the fixture lane against a consumer-shaped state (active workspace resolving a non-fixture blueprint) and expects green.

Open forks for the consultant round:

1. **Seam design** — how does a fixture state its workspace/blueprint precondition? Option space: an injectable context parameter on `validateHandoffSchema`/`resolveHandoffPhaseContext`; a test-harness-level state stub generalized from `writeBlueprintState` (crash-safe, seam-mediated); or an environment-scoped resolution override. Consultants decide against host-codebase fit.
2. **Guard mechanism** — how the lane-wide enforced guard works: fail loudly when a verification-wired assertion resolves `unavailable`; require fixtures to declare runtime preconditions; make live resolution unreachable from the fixture lane by construction; static scan over test files vs runtime sentinel. Posture (enforced, fails verify) is locked; the mechanism is the fork.
3. **Doc generalization shape** — extend framework-overview.md:534 to `/.spec/` by name or restate as a mutable-surfaces-as-a-class rule; record whether live checks must be explicitly named scans (validation.md:48 precedent promoted from description to law).

## Detailed Checklist

### Workstream A — Hermetic fixture seam
- [ ] Decide the seam design (Decision 1) and name the exact function signatures/files it touches: `validate-handoff-schema.ts` (`resolveHandoffPhaseContext`), `phase-actor.ts` (`readEffectivePhases`), callers `posttool-core.ts`, `handoff-resolver.ts`, `checkpoint-gate.ts`.
- [ ] Rework `test-handoff-schema-delta.ts` so `makeValidHandoff()` fixtures state their own blueprint precondition through the seam.
- [ ] Add explicit coverage for both branches of the mismatch comparison: declared == resolved (passes) and declared != resolved (emits `handoff-blueprint-mismatch`) — currently only exercised via the live stub window.
- [ ] Audit the other blueprint-hardcoding selftest files (`test-handoff-schema-blueprint-variant.ts`, plus the 17-file `mode: 'blueprint'` inventory) for latent exposure to the same coupling.

### Workstream B — Lane-wide vacuous-pass guard (breadth locked: lane-wide, enforced)
- [ ] Decide the guard mechanism (Open fork 2).
- [ ] Ensure an `unavailable` resolution inside the verification lane cannot silently satisfy an assertion that exists to cover the resolved branch.
- [ ] Wire the mechanical regression guard into `hooks:verify` so a future fixture-enforced test reading live workspace runtime state through an undeclared path fails the gate.

### Workstream C — Contract generalization and write-side coupling (write-side locked: in scope)
- [ ] Decide doc shape (Open fork 3) and update framework-overview.md:534 accordingly.
- [ ] Record whether validation.md's fixture-vs-named-live-scan separation is promoted from description to binding contract.
- [ ] Replace or move the `writeBlueprintState`/`restoreRootState` live-file idiom onto the hermetic seam so fixture-lane writes to live `/.spec/` are eliminated (including the crash-leaves-stub hazard).

### Verification and regression
- [ ] `bun run hooks:verify` green in the framework repo after the change.
- [ ] Permanent automated consumer-shaped check: the fixture lane runs against a state where an active workspace resolves a non-fixture blueprint, and expects green; wired so it keeps running in `hooks:verify`.
- [ ] `handoff-blueprint-mismatch` still blocks at runtime for real mismatched handoffs (posttool path untouched or covered).
- [ ] No fixture pins to the framework repo's incidentally-resolved blueprint.

## Acceptance Criteria

- [ ] The framework's verification gate reaches an identical verdict in the framework repo and in a consumer with an active workspace on any blueprint.
- [ ] Blueprint-mode handoff validation exposes a seam for supplying workspace/blueprint context; the fixture supplies its own precondition rather than inheriting live state.
- [ ] The fixture actually exercises the `handoff-blueprint-mismatch` branch — both the match and mismatch paths — rather than passing via an early `unavailable` return.
- [ ] A verification-wired assertion that silently resolves to a no-op in the framework repo is either impossible by construction or fails loudly.
- [ ] The `framework:verify` mutable-surface prohibition names `/.spec/` alongside `issues/open/`, or states the rule for mutable surfaces as a class.
- [ ] A regression check wired into `hooks:verify` mechanically fails if a future fixture-enforced test reads live workspace runtime state through an undeclared path (documented convention alone does not satisfy this).
- [ ] An automated consumer-shaped check (active workspace resolving a non-fixture blueprint) runs the fixture lane and passes, and remains wired into the verification gate.
- [ ] No fixture-lane test writes to live `/.spec/` state; the `writeBlueprintState` idiom is replaced or seam-mediated.
- [ ] No consumer-side runtime state, workspace, or blueprint change is required to satisfy any of the above.

## Constraints And Exclusions

- Do not resolve this by pinning fixtures to whatever blueprint the framework repo happens to resolve; that re-creates the same coupling with a different constant.
- Do not resolve this by having the consumer align its active workspace to the fixture.
- Do not weaken or remove the `handoff-blueprint-mismatch` check itself; the defect is that a fixture reaches that runtime-state-dependent path, not that the path exists.
- Preserve the `/.claude/` vs `/.spec/` ownership boundary; the fix belongs entirely in framework software.
- Operator-locked (grill round 1): guard breadth is lane-wide; write-side coupling is in scope; the regression guard is mechanically enforced in `hooks:verify`; verification includes a permanent automated consumer-shaped run. Consultants argue mechanisms, not these postures.

## Done Means

`bun run hooks:verify` is green on the same commit in the framework repo and in a consumer walking any blueprint, the mismatch branch is genuinely exercised by fixtures, and the mutable-surface prohibition plus a regression guard prevent the class from recurring.

## Grounding Anchors

- `.claude/docs/reference-index.md` - first lookup surface; rows for hooks tests, workflow handoff docs, and package.json (read, partial: skills/docs/workflow/hooks rows relevant to handoff validation; PBN/design/dev-build rows omitted as unrelated).
- `.claude/docs/framework-overview.md` - vocabulary and the stated `framework:verify` mutable-surface prohibition (line 534).
- `.claude/docs/architecture.md` - `/.claude/` framework software vs `/.spec/` mutable root-owned gitignored state (lines 28-30).
- `.claude/docs/validation.md` - fixture-enforced plus named live-repository scan precedent (line 48).
- `.claude/hooks/validation/validate-handoff-schema.ts` - `resolveHandoffPhaseContext`, the `unavailable` early return, and the `handoff-blueprint-mismatch` emission (lines 167-187).
- `.claude/hooks/infrastructure/phase-actor.ts` - `readEffectivePhases`/`readEffectivePhaseSnapshot` live-state resolution (lines 378-418).
- `.claude/hooks/infrastructure/paths.ts` - `specPath`/`activeWorkspace` root-state resolution chain (lines 172-266).
- `.claude/hooks/tests/test-handoff-schema-delta.ts` - the failing fixture surface; hardcoded blueprint with no state stub.
- `.claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts` - the `writeBlueprintState`/`restoreRootState` live-file stub precedent (lines 31-54, 851, 1151).
- `.claude/hooks/tests/test-handoff-schema-blueprint-variant.ts` - sibling exposure, currently asymptomatic.
- `package.json` - `hooks:verify` short-circuiting chain wiring `hooks:selftest` (line 78).
- `issues/.scripts/lifecycle.ts` - `createIssueState` used for this issue's state materialization.

## Doc/Code Tensions

- **Prohibition under-generalized (confirmed live).** framework-overview.md:534 forbids `framework:verify`-wired scripts from sourcing live mutable data but names only `issues/open/` surfaces; architecture.md:30 identifies `/.spec/` as the other mutable root-owned surface. The live fixture lane reads `/.spec/` runtime state with no stated rule either way. Whether the rule is class-based or `/.spec/` is deliberately exempt is Decision 4.
- **Fixture/live-lane separation is documented as fact, not law.** validation.md:48 describes the producer-consumer binding validator as fixture-enforced plus a named blocking live scan — a description of one implementation, not a contract binding new tests. The failing test violates the pattern without violating any stated rule.
- **Write-side coupling discovered during this grounding pass.** `test-handoff-schema-subroutine-contracts.ts:34-54` stubs state by overwriting the live root `.spec/orchestrator/state.md` and restoring it at line 1151. In a consumer this temporarily replaces real operator runtime state from inside the verification lane, and a crash between write and restore leaves the stub in place. No doc states whether fixture-lane writes to `/.spec/` are permitted; the seed only framed the read side.
- **Third coupling instance discovered during the initial Claude position pass.** `test-effective-phases.ts:24-53` saves and rewrites both the live root `.spec/orchestrator/state.md` and the live workspace-scoped `.spec/workspaces/global/orchestrator/state.md`, constructing paths from `process.cwd()` directly — bypassing `paths.ts` helpers entirely. It carries the same crash-leaves-stub hazard as `writeBlueprintState` and proves fixture-lane code can hand-roll `.spec` paths, which any guard mechanism must account for.
- **Brief premise diverged from live wiring (found in rebuttal round 1, verified live).** `test-handoff-schema-delta.ts` and `test-handoff-schema-blueprint-variant.ts` appear nowhere in `package.json` — they are not part of `hooks:selftest` or any verify chain. The delta file is a latent ambient-state failure, not the currently wired failing surface; the wired instance of the class is `test-handoff-schema-subroutine-contracts.ts` (write-side) plus `test-effective-phases.ts` (write-side, first entry in the chain). The Observed Symptom and acceptance wording must be corrected at synthesis, and the wired test that actually produced the consumer's red `hooks:verify` should be re-established rather than assumed.
- **Fixture blueprint identity is unqualified (found in rebuttal round 1).** The live stub and the wired subroutine-contract fixtures use the workspace-package-qualified `website/local-business-website`; the unwired delta fixture declares bare `local-business-website`, which would mismatch even against the stubbed state. Repaired fixtures must use canonical qualified identity.
- **Terminology resolution (carried from seed).** The consumer-side framing "environment-dependent test" resolves to **fixture-enforced lane with an undeclared live-repository dependency** in the framework's vocabulary; a named live scan reading the same state would be legitimate — the defect is the undeclared coupling.

## Addendum Log

- 2026-07-17: Issue imported from portable seed `issues/open/fixture-live-coupling.md`; planning brief seeded and grounded against live hook surfaces.
- 2026-07-17: Planning grill round 1 — operator locked lane-wide guard breadth, write-side coupling in scope, enforced regression posture, and an automated consumer-shaped verification bar.
- 2026-07-17: Claude independent position pass — third coupling instance recorded (`test-effective-phases.ts` live root+workspace state writes); Doc/Code Tensions updated.
- 2026-07-17: Claude rebuttal round 1 — verified the delta test is not verification-wired and the fixture identity is unqualified; both recorded in Doc/Code Tensions for correction at synthesis.
