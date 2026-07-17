# Planning Brief

Imported seed: `issues/open/fixture-live-coupling.md`
Issue root: `issues/open/fixture-live-coupling/`
Status: Synthesized; awaiting operator approval to begin implementation planning.

## User Intent Snapshot

- Requested change: Make the framework's fixture-enforced verification lane (`hooks:selftest`, chained into `hooks:verify`/`framework:verify`) hermetic with respect to consumer-owned `/.spec/` runtime state, starting with Blueprint-mode handoff validation.
- Outcome sought: `bun run hooks:verify` reaches an identical verdict in the framework repo and in every consumer, regardless of which blueprint the consumer's active workspace is walking.
- Why this matters now: An `/admin-factory-update` run in a consumer left `hooks:verify` deterministically red on framework-owned tests, with no consumer-side remedy; the red also masks later checks in the short-circuiting verify chain.
- Constraints and exclusions: No consumer-side workspace/blueprint change; do not weaken the `handoff-blueprint-mismatch` runtime check; do not pin fixtures to whatever blueprint the framework repo resolves; fix lives entirely in `/.claude/`.
- Decision trigger: Planning synthesis approved by the operator after both consultant positions and two rebuttal rounds (round 2 operator-requested).

## Observed Symptom

The defect class is a fixture-enforced test with an undeclared dependency on live, consumer-owned `/.spec/` runtime state. Three instances are confirmed, and the consultant round corrected the seed's premise about which one is wired:

- **Wired, write-side**: `test-handoff-schema-subroutine-contracts.ts` stubs state by overwriting the **live** root `.spec/orchestrator/state.md` via `writeBlueprintState()` and restoring it at process end (`restoreRootState()`, invoked at line 1151); it also hand-rolls `.spec` paths with `resolveInRepo('.spec', ...)` (lines 31, 147-148). It is registered in `hooks:selftest`. A crash between write and restore leaves the stub in place of real operator runtime state.
- **Wired, write-side**: `test-effective-phases.ts:24-53` saves and rewrites both the live root state and the live workspace-scoped `.spec/workspaces/global/orchestrator/state.md`, constructing paths from `process.cwd()` directly and bypassing `paths.ts` entirely. Same crash-leaves-stub hazard.
- **Unwired, read-side, latent**: `test-handoff-schema-delta.ts` hardcodes an (unqualified) `blueprint: 'local-business-website'` with no state control; its verdict depends on whatever `.spec/orchestrator/state.md` the host repo carries. It appears nowhere in `package.json` — it is not part of any verify chain today, contrary to the imported seed. `test-handoff-schema-blueprint-variant.ts` shares the exposure, currently asymptomatic and also unwired.

Mechanism (unchanged from the seed, verified live): `validateHandoffSchema` → `resolveHandoffPhaseContext` (validate-handoff-schema.ts:167-187) calls `readEffectivePhases()`; when the active workspace resolves a different blueprint it pushes `handoff-blueprint-mismatch` (line 180); when `.spec/` is absent (framework repo, gitignored per architecture.md:30) it early-returns on `status: 'unavailable'` (lines 176-178) and the assertions pass vacuously.

Open reconciliation item: with the delta test unwired, the exact wired test that produced the consumer's red `hooks:verify` is no longer pinned by this brief; implementation must re-establish it by reproduction rather than assumption.

## Expected Behavior

A test wired into the framework's verification gate asserts a property of framework software and reaches the same verdict in the framework repo and in every consumer. Either the fixture supplies its own workspace/blueprint precondition through an explicit seam and validates hermetically, or the live-state assertion moves to an explicitly named live-repository scan (validation.md:48 precedent). No fixture-enforced test reads or writes live mutable `/.spec/` state through an implicit, undeclared dependency — and a fixture that fails to supply its dependency fails the fixture rather than degrading to the runtime `unavailable` branch.

## Scope

- The hermeticity contract for the fixture-enforced `hooks:selftest` lane, operator-locked as **lane-wide and enforced**: no fixture-enforced test may reach live `/.spec/` runtime state through an undeclared path (read or write), and the guard fails `hooks:verify` mechanically rather than resting on convention.
- The vacuous-pass hazard: any verification-wired check that reads a surface absent from the framework repo by design silently no-ops upstream and goes load-bearing in consumers.
- The two seams for supplying state to fixture-lane code: validator-context injection and a sandboxed spec root (see Decision).
- Repair and registration of the latent delta test, elimination of both live write-side idioms, and a lane-wide migration audit.
- Generalizing the `framework:verify` mutable-surface prohibition (framework-overview.md:534) to cover `/.spec/` — mutable surfaces as a class, stated as an ownership rule.

## Non-Goals

- The specific blueprint names involved; they are incidental to the mechanism.
- Any consumer-side workspace, blueprint, or runtime-state change.
- Unrelated verification failures in the same suite.
- Weakening or removing the `handoff-blueprint-mismatch` runtime check; a Blueprint-mode handoff naming a different blueprint than the active workspace *should* block at runtime.
- Filesystem API monkey-patching / interception in the verification lane (considered and rejected this round; see Judge Synthesis and Risks).

## Deliverables

- The synthesized seam, guard, migration, regression, and documentation decisions below.
- An execution-grade implementation checklist inherited by `implementation/plan.md`.

## Inputs Reviewed

- Imported seed report: `issues/open/fixture-live-coupling.md` (also recorded as `seed_path` in `state.yaml`).
- Both consultant files (`planning/claude.md`, `planning/codex.md`): independent positions plus rebuttal rounds 1 and 2.
- Live code: `validate-handoff-schema.ts`, `phase-actor.ts`, `paths.ts`, `blueprint-resolution.ts`, `test-handoff-schema-delta.ts`, `test-handoff-schema-subroutine-contracts.ts`, `test-effective-phases.ts`, `test-hook-syntax.ts`, `test-workflow-forbidden-phrases.ts`, `test-workspace-paths.ts`, `package.json` scripts.
- Configured grounding: `.claude/docs/reference-index.md`, `.claude/docs/framework-overview.md`, `.claude/docs/architecture.md`, `.claude/docs/validation.md`.

## Findings

- `hooks:selftest` (package.json:8) launches 80 independent `bun <test>.ts` processes joined by `&&`; **15 of the 80 registered files do not import `harness/test-harness`** (re-derived mechanically at synthesis; the list includes `test-hook-syntax.ts` and `test-workflow-forbidden-phrases.ts`). An optional harness import therefore cannot establish any lane-wide precondition.
- `paths.ts` has no single `.spec` base today: `rootSpecDir()`/`businessDir()` route through generic `resolveInRepo` (lines 149-151, 164-166) while `workspaceSpecDir()` joins `repoRoot() + '.spec'` directly (lines 283-289). Tests additionally hand-roll `resolveInRepo('.spec', ...)` and `process.cwd()`-based `.spec` paths.
- Blueprint definitions resolve under the real `.claude/` tree: `resolveBlueprint` enumerates workspace packages below `claudeDir()` (blueprint-resolution.ts:324-338). A bare `CLAUDE_PROJECT_DIR` temporary project root relocates `.claude/` too, so every blueprint-resolving scenario under that shape collapses to `unavailable`. Spec-only redirection keeps framework-owned `.claude/` real while sandboxing mutable `.spec/` — the exact ownership boundary architecture.md draws.
- `validateHandoffSchema` already carries an optional `HandoffValidationContext` (validate-handoff-schema.ts:1344-1348), and the pure computation is already separated from the live read (`parseEffectivePhases`/`composeEffectivePhases` take data; only `readEffectivePhaseSnapshot` touches disk, phase-actor.ts:378). Both seams extend existing primitives.
- Canonical blueprint identity is workspace-package-qualified (`website/local-business-website`); the unwired delta fixture's bare `local-business-website` would mismatch even against correctly stubbed state.
- Static classification cannot observe a destination assembled without a literal surface in the caller — the framework's own Write-Lane Enforcement doc states this limit (validation.md:68). A static scan is therefore a diagnostic layer, never the sole guarantee.
- `hooks:verify` (package.json:78) is a short-circuiting `&&` chain, so the first red masks all later checks.
- architecture.md:163 permits verification fixtures under "tracked `.spec/` fixture paths" while architecture.md:30 declares `.spec/` root-owned, mutable, and gitignored — an internal doc contradiction to correct alongside the ownership rule.

## Judge Synthesis

Both consultants converged, across two rebuttal rounds, on nearly the entire design; each conceded a load-bearing error the other caught. Claude's harness-delivery premise ("every test imports the harness") was false — Codex's 15-file coverage gap is exact — so delivery moves to a mandatory launcher. Codex's temporary-project-root shape was broken for every blueprint-resolving scenario — Claude's blueprint-definition hole stands — so the sandbox redirects only `.spec/`. Codex's round 2 withdrew filesystem API interception outright; Claude's round 2 kept only a narrow single-prefix fs "tripwire" as defense-in-depth. That tripwire was the sole residual fork, and this synthesis resolves it against inclusion:

- The codebase has no fs-monkey-patch precedent anywhere; static-scan tests are the established enforcement idiom.
- The suite runs under Bun, whose native file APIs (`Bun.file`/`Bun.write`) escape `fs`-module patching entirely — a tripwire that claims runtime enforcement while missing an API family reproduces the exact vacuous-guarantee class this issue exists to kill (the risk Codex itself rated High in round 1).
- With redirection installed by the mandatory launcher, every transitive production reach lands in the sandbox by construction; the only escape is a test that deliberately assembles a control-root `.spec` path without a scannable construction — an adversarial hypothetical, not an observed class. All three known instances are statically visible.
- The complexity posture prefers the lowest net complexity change; the tripwire adds runtime patching to the verification gate itself for marginal residual coverage.

The tripwire is recorded as deferred hardening: if a bypass of the static scan is ever evidenced, add a single-prefix deny guard then, with a guard-contract test enumerating the API families actually used by the suite.

## Decision

1. **Dual seams, disjoint obligations.**
   - *Validator-logic fixtures*: extend the existing `HandoffValidationContext` with an effective-phase resolver, runtime-defaulted to `readEffectivePhases`, threaded into `resolveHandoffPhaseContext`. Blueprint-mode validator fixtures **must** supply a resolver returning a fixture-owned `EffectivePhasesResult` (resolved or invalid-selection constructors; never `unavailable` for continuity assertions), so a missing fixture dependency fails the fixture instead of degrading to the vacuous `unavailable` branch. Production callers and enforcement rules are untouched.
   - *State/integration fixtures*: a per-process temporary **spec-root sandbox**. `paths.ts` centralizes every `.spec` base construction (`rootSpecDir`, `businessDir`, `workspaceSpecDir`) behind one internal resolver with a lazily consulted test override, exported in the `resetWorkspaceCache` naming convention. `resolveInRepo` itself learns no `.spec` semantics; hand-rolled call sites migrate to the helpers. A harness `seedWorkspaceState(...)` primitive writes fixture state into the sandbox only — no restore step, eliminating the crash-leaves-stub hazard.
2. **Delivery: a mandatory per-test launcher.** Every registered `hooks:selftest` entry routes through one small launcher under `.claude/hooks/tests/harness/` that installs the spec-root override (and resets the workspace cache) *before* importing the test module, preserving the current one-process-per-file fail-fast `&&` sequencing. A package-wiring assertion (itself a selftest) fails `hooks:verify` if any registered entry bypasses the launcher. No filesystem API patching.
3. **Per-test filesystem shape rule.** Spec-only sandbox whenever the scenario resolves a blueprint (including the consumer-shaped regression); `CLAUDE_PROJECT_DIR` temporary project roots only for tests exercising raw path resolution with no blueprint dependency (the existing 21-file idiom's actual domain).
4. **Mechanical guard = construction + assertion + scan.** Redirection-by-construction (launcher-installed override) is the primary guarantee for transitive production reaches; the wiring assertion guards launcher adoption; a focused static hermeticity scan (forbidden-phrases idiom) over `.claude/hooks/tests/*.ts` **and `paths.ts` itself** fails on direct repo-root/`process.cwd()`/`resolveInRepo` `.spec` filesystem constructions outside the sanctioned helpers. The scan targets filesystem-reaching constructions, not raw string presence, to avoid an exemption list for tests that assert on `.spec` strings as data.
5. **Instances repaired.** Delta test: repaired with canonical `website/local-business-website` identity, injected resolver covering both branches (declared==resolved valid; declared!=resolved emits `handoff-blueprint-mismatch`), and **registered** in `hooks:selftest`. Subroutine-contracts: `writeBlueprintState`/`restoreRootState` and the hand-rolled `.spec` paths migrate onto the sandbox primitive. `test-effective-phases.ts`: live root+workspace writes migrate onto the sandbox. Lane-wide audit migrates every remaining direct or transitive live `.spec` read/write.
6. **Consumer-shaped regression, permanent and wired.** A dedicated selftest seeds the sandbox with an active workspace resolving a *different real* blueprint (definitions from the real `.claude/workspaces/**`), runs representative fixture assertions, and expects upstream-identical verdicts. A sibling case exercises the runtime default resolution against mismatched sandbox state and asserts `handoff-blueprint-mismatch`, proving the runtime rule is not weakened.
7. **Documentation as an ownership rule.** Fixture-enforced verification may use framework-owned source plus test-owned temporary state; it may neither read nor mutate consumer-owned live runtime state. Stated as the class rule with `issues/open/` and `/.spec/` named as instances (framework-overview.md:534 rewrite). validation.md's fixture-vs-named-live-scan separation is promoted from description to binding contract, citing the static scan as its enforcement. architecture.md:163's "tracked `.spec/` fixture paths" clause is corrected — fixture state is temporary or lives under a framework-owned fixture directory.

## Detailed Checklist

### Workstream A — Seams
- [ ] A1: Centralize every `.spec` base construction in `paths.ts` (`rootSpecDir`, `businessDir`, `workspaceSpecDir`) behind one internal resolver; add the lazily consulted override plus an exported test setter in the `resetWorkspaceCache` naming convention. `resolveInRepo` remains generic.
- [ ] A2: Extend `HandoffValidationContext` with an effective-phase resolver defaulted to `readEffectivePhases`; thread through `resolveHandoffPhaseContext`; add fixture constructors for resolved and invalid-selection `EffectivePhasesResult` values (validate-handoff-schema.ts:1344-1348; phase-actor.ts).
- [ ] A3: Add the harness sandbox primitive: per-process temp spec root, override install + workspace-cache reset, `seedWorkspaceState(...)` seeding helper (`.claude/hooks/tests/harness/`).

### Workstream B — Launcher boundary and guard
- [ ] B1: Build the per-test launcher under `.claude/hooks/tests/harness/`; rewrite the `hooks:selftest` chain so every entry routes through it, preserving one-process-per-file fail-fast ordering (package.json:8).
- [ ] B2: Add the package-wiring assertion selftest: every registered `hooks:selftest` entry uses the launcher; fails `hooks:verify` on any bypass.
- [ ] B3: Add the static hermeticity scan selftest (forbidden-phrases idiom) over `.claude/hooks/tests/*.ts` and `paths.ts`, targeting filesystem-reaching `.spec` constructions outside the sanctioned helpers; wire into the chain.

### Workstream C — Instance migration
- [ ] C1: Repair `test-handoff-schema-delta.ts`: canonical `website/local-business-website`, injected resolver, explicit match and mismatch branch tests; register it in `hooks:selftest`.
- [ ] C2: Migrate `test-handoff-schema-subroutine-contracts.ts` off `writeBlueprintState`/`restoreRootState` and its `resolveInRepo('.spec', ...)` paths onto the sandbox primitive; delete the save/restore machinery.
- [ ] C3: Migrate `test-effective-phases.ts:24-62` off live root+workspace state writes onto the sandbox primitive.
- [ ] C4: Lane-wide audit of the remaining registered selftests for direct or transitive live `.spec` reads/writes (grep for `.spec`, `specPath`, `rootSpecPath`, `resolveInRepo('.spec'`, `process.cwd()` joins, plus classification of state-oriented tests such as `test-handoff-resolver.ts`, `test-phase-actor.ts`); migrate every hit per the shape rule (Decision 3). Audit `test-handoff-schema-blueprint-variant.ts` and the `mode: 'blueprint'` inventory for latent exposure.
- [ ] C5: Re-establish by reproduction which wired test produced the consumer's red `hooks:verify`; confirm it is covered by the migration set.

### Workstream D — Regression and docs
- [ ] D1: Consumer-shaped regression selftest: sandbox seeded with an active workspace resolving a different real blueprint (definitions from real `.claude/workspaces/**`); representative fixture assertions expect upstream-identical verdicts; wire permanently into the chain.
- [ ] D2: Runtime-rule preservation case: default live resolution against mismatched sandbox state emits `handoff-blueprint-mismatch`; enforcement callers (`enforcement/rules/handoff-schema.ts`) untouched.
- [ ] D3: Rewrite framework-overview.md:534 as the ownership-based class rule naming `issues/open/` and `/.spec/`; promote validation.md's fixture-vs-named-live-scan separation to contract citing the B3 scan; correct architecture.md:163's "tracked `.spec/` fixture paths" clause; update touched reference-index rows.

### Verification and preservation
- [ ] V1: `bun run hooks:verify` green in the framework repo; green with no `.spec/`, with a matching active blueprint, and with a differing active blueprint — identical verdicts.
- [ ] V2: No fixture-lane test reads or writes live `/.spec/`; no fixture pins to the framework-resolved blueprint; canonical qualified identity everywhere.
- [ ] V3: `handoff-blueprint-mismatch` still blocks at runtime for real mismatched handoffs; the resolution contract (`unavailable` semantics) is unchanged in production.
- [ ] V4: The launcher preserves fail-fast sequencing and per-file process isolation; suite wall-clock impact is measured and acceptable.

## Acceptance Criteria

- [ ] The framework's verification gate reaches an identical verdict in the framework repo and in a consumer with an active workspace on any blueprint.
- [ ] Blueprint-mode validator fixtures supply their precondition through the injected resolver; state fixtures seed the sandbox; no fixture inherits live state.
- [ ] Both `handoff-blueprint-mismatch` branches (match and mismatch) are genuinely exercised by wired fixtures; a fixture missing its dependency fails the fixture, never passes via `unavailable`.
- [ ] Every registered `hooks:selftest` entry runs inside the launcher boundary; the wiring assertion and static scan fail `hooks:verify` mechanically on bypass or hand-rolled `.spec` construction.
- [ ] The repaired delta test is registered; `writeBlueprintState`/`restoreRootState` and the `test-effective-phases.ts` live writes are eliminated; no fixture-lane write to live `/.spec/` remains.
- [ ] The consumer-shaped regression (different real blueprint resolved from real `.claude/workspaces/**`) runs permanently in the gate and passes.
- [ ] The mutable-surface prohibition is stated as the ownership-based class rule naming `issues/open/` and `/.spec/`; the named-live-scan pattern is binding contract; architecture.md's tracked-fixture-paths contradiction is corrected.
- [ ] No consumer-side runtime state, workspace, or blueprint change is required.

## Constraints And Exclusions

- Do not resolve this by pinning fixtures to whatever blueprint the framework repo happens to resolve.
- Do not resolve this by having the consumer align its active workspace to the fixture.
- Do not weaken or remove the `handoff-blueprint-mismatch` check; the defect is that a fixture reaches that runtime-state-dependent path, not that the path exists.
- Preserve the `/.claude/` vs `/.spec/` ownership boundary; the fix belongs entirely in framework software.
- `resolveInRepo` must not learn `.spec` semantics; no production path-resolution special case.
- No filesystem API monkey-patching in the verification lane; the single-prefix tripwire is deferred hardening only, contingent on evidenced bypass of the static scan.
- Operator-locked (grill round 1): guard breadth is lane-wide; write-side coupling is in scope; the regression guard is mechanically enforced in `hooks:verify`; verification includes a permanent automated consumer-shaped run.

## Done Means

`bun run hooks:verify` is green on the same commit in the framework repo and in a consumer walking any blueprint, both mismatch branches are genuinely exercised by wired fixtures, no fixture-lane test touches live `/.spec/`, and the launcher boundary, wiring assertion, static scan, ownership rule, and consumer-shaped regression prevent the class from recurring.

## Grounding Anchors

- `.claude/docs/reference-index.md` — `Hooks, Validation, And Enforcement` rows for the path seam, context-embed rule, sandbox harness, construction guards, migrated fixtures, and package-script consumers (read, partial: unrelated index areas omitted).
- `.claude/docs/framework-overview.md` (`Verification`) and `.claude/docs/architecture.md` (`Verification`) — verification may use temporary fixture state but must not source or mutate consumer live `.spec`.
- `.claude/docs/validation.md` (`Static Contract Gates`) — the binding fixture sandbox wiring and hermeticity contracts; `Write-Lane Enforcement` retains the static-classification limit.
- `.claude/hooks/validation/validate-handoff-schema.ts` — `HandoffValidationContext.resolveEffectivePhases`, `createHandoffValidationContext`, `resolveHandoffPhaseContext`, and `validateHandoffSchema` carry the injected fixture seam and production default.
- `.claude/hooks/infrastructure/phase-actor.ts` — `readEffectivePhases`, `readEffectivePhaseSnapshot`, and pure parse/compose helpers carry live effective-phase resolution.
- `.claude/hooks/infrastructure/paths.ts` — `specBaseDir`, `resolveRepoPathField`, the spec directory helpers, and the typed test-root setter/reset carry the canonical redirection seam without changing `resolveInRepo`.
- `.claude/hooks/infrastructure/enforcement/rules/context-embed.ts` — `readUnitSpec` routes only `.spec` unit paths through the sandbox-aware resolver and preserves rooted non-marker repository semantics.
- `.claude/hooks/tests/harness/spec-sandbox-preload.ts`, `state-fixtures.ts`, and `run-hook.ts` — per-process sandbox installation, typed state seeding, and child propagation; harness state derives from `rootSpecDir`.
- `.claude/hooks/tests/test-spec-sandbox-paths.ts`, `test-hooks-selftest-sandbox-wiring.ts`, and `test-hooks-selftest-hermeticity.ts` — construction, wiring, failure-isolation, adversarial scan, logical-data, and child-env proofs.
- `.claude/hooks/tests/test-handoff-schema-delta.ts`, `test-handoff-schema-subroutine-contracts.ts`, `test-effective-phases.ts`, and `test-fixture-consumer-state-isolation.ts` — current registered injected/sandboxed cases replacing the pre-implementation live-state instances.
- `.claude/hooks/tests/test-context-embed-top-level-subroutine.ts` and `test-lock-ownership.ts` — sandboxed rooted-path and recursive-audit regressions discovered or extended during review repair.
- `package.json` — the 85-process `hooks:selftest` preload chain and `hooks:verify` fail-fast composition.

## Doc/Code Tensions

- **Ownership and fixture contract resolved.** The `Verification` and `Static Contract Gates` sections now name consumer live `.spec` as prohibited verification input and make the per-command sandbox plus source guard binding.
- **Architecture contradiction resolved.** Static fixtures live under `.claude`; mutable hook-test state is seeded into a fresh temporary `.spec` root, matching the root-owned, mutable, gitignored ownership model.
- **Seed/wiring and identity drift resolved.** The delta test is registered, uses canonical `website/local-business-website`, and injects its effective-phase fixture; the previously wired write-side tests use the sandbox state helpers.
- **Review re-grounding resolved.** The validator uses `context.resolveEffectivePhases`, `run-hook.ts` derives state from `rootSpecDir`, migrated tests no longer construct live state, and the reference index contains the dedicated relied-on rows.
- **Context-embed path convention resolved.** Only `.spec` unit paths use `resolveRepoPathField`; rooted non-marker values retain the rule's `/ = repo root` convention and have a focused regression.
- **Recursive scan scope sharpened.** The broader classifier exposed `test-lock-ownership.ts` outside the registered chain; it now uses the sandbox seam, documents the required preload invocation, and reuses its tracked child fixture. Dynamic destinations without a recognized literal remain outside static classification, so construction-time redirection remains primary.
- **Terminology resolution retained.** "Environment-dependent test" means **fixture-enforced lane with an undeclared live-repository dependency**; explicitly named live scans remain legitimate only outside fixture verdicts.

## Addendum Log

- 2026-07-17: Review-repair re-grounding refreshed stale anchors and tensions against the shipped validator, sandbox harness, guards, context-embed rule, lock fixture, docs, and reference index.
- 2026-07-17: Issue imported from portable seed `issues/open/fixture-live-coupling.md`; planning brief seeded and grounded against live hook surfaces.
- 2026-07-17: Planning grill round 1 — operator locked lane-wide guard breadth, write-side coupling in scope, enforced regression posture, and an automated consumer-shaped verification bar.
- 2026-07-17: Claude independent position pass — third coupling instance recorded (`test-effective-phases.ts` live root+workspace state writes); Doc/Code Tensions updated.
- 2026-07-17: Claude rebuttal round 1 — verified the delta test is not verification-wired and the fixture identity is unqualified; both recorded in Doc/Code Tensions for correction at synthesis.
- 2026-07-17: Claude rebuttal round 2 (operator-requested deeper debate) — conceded harness-import coverage is not lane-wide (verified live); positions converged on a mandatory launcher boundary plus dual seams, leaving guard semantics as the single residual fork.
- 2026-07-17: Planning synthesis — brief rewritten as the merged decision; harness gap re-derived mechanically (80 registered, 15 harness-less); architecture.md:163 contradiction confirmed; residual guard-semantics fork resolved against fs interception (tripwire deferred); all forks closed, awaiting operator approval.
