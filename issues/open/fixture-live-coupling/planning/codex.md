# Position

The lane-wide hermeticity goal is correct, but the planning brief needs one factual correction before synthesis: `test-handoff-schema-delta.ts` and `test-handoff-schema-blueprint-variant.ts` are not currently invoked by `hooks:selftest`, `hooks:verify`, or `framework:verify`. They are latent ambient-state failures, not the present verification-wired failure surface claimed by the brief. The wired suite does contain the same class of defect: `test-handoff-schema-subroutine-contracts.ts` overwrites the control-root `.spec/orchestrator/state.md`, restores it only at the end of the process, and is invoked by `hooks:selftest`. (`package.json` — `hooks:selftest`; `.claude/hooks/tests/test-handoff-schema-delta.ts` — `makeValidHandoff`; `.claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts` — `writeBlueprintState` / `restoreRootState`)

The planning decision should therefore preserve the operator-locked lane-wide scope while separating two obligations:

1. Blueprint-mode validator fixtures must supply an explicit effective-phase resolution instead of inheriting consumer state.
2. Every process in the fixture-enforced lane must be prevented from reading or writing the consumer's canonical `.spec/` tree, including through transitive production calls.

The invariant should be: runtime validation resolves the active workspace exactly as it does today, while fixture validation receives owned state or an explicit dependency. A missing fixture dependency must fail the fixture; it must never degrade to the runtime `unavailable` branch. The runtime `handoff-blueprint-mismatch` behavior remains unchanged. (`.claude/hooks/validation/validate-handoff-schema.ts` — `resolveHandoffPhaseContext`; `.claude/hooks/infrastructure/phase-actor.ts` — `EffectivePhasesResult` / `readEffectivePhases`)

# Recommended Direction

## 1. Reuse `HandoffValidationContext` as the seam

Extend the existing validation context with an effective-phase resolver whose runtime default is `readEffectivePhases`. Pass that context into `resolveHandoffPhaseContext`; fixture callers provide a resolver returning a fixture-owned `EffectivePhasesResult`. This reuses the validator's established per-validation context instead of adding a second positional mode, a global override, or an environment-dependent branch to production validation. (`.claude/hooks/validation/validate-handoff-schema.ts` — `HandoffValidationContext`, `createHandoffValidationContext`, `validateHandoffSchema`)

Build fixture results through the existing phase composition surface from a fixture workspace snapshot, then cover both identity outcomes: matching handoff and resolved blueprint passes; differing identities emit `handoff-blueprint-mismatch`. The effective-phase result is already a strict discriminated union, so the seam does not need nullable state or a test-only fallback. (`.claude/hooks/infrastructure/phase-actor.ts` — `EffectivePhasesResult`, `parseEffectivePhases`)

Use canonical blueprint identity (`website/local-business-website`) in the repaired fixtures. The current delta fixture's unqualified `local-business-website` value does not match the workspace-package identity used by live phase resolution. (`.claude/hooks/tests/test-handoff-schema-delta.ts` — `makeValidHandoff`; `.claude/hooks/infrastructure/phase-actor.ts` — `parseEffectivePhases`)

## 2. Enforce hermeticity at the selftest process boundary

Replace the raw `bun <test>` chain with one sequential selftest launcher under `.claude/hooks/tests/harness/`. The launcher must install a filesystem guard before loading each test module and reject reads, writes, renames, copies, directory mutations, and metadata probes targeting the real control-root `.spec/`. Errors should name the test, operation, and resolved target. Temporary fixture roots remain allowed. `hooks:selftest` must keep its current fail-fast sequencing while routing every registered test through this launcher. (`package.json` — `hooks:selftest`; `.claude/hooks/tests/harness/test-harness.ts`)

Add a guard contract test that proves interception for both `fs` and `node:fs` sync, promise, and callback paths used by the suite, plus a wiring assertion that no `hooks:selftest` entry bypasses the guarded launcher. A source regex alone is insufficient because the defect is transitive: `validateHandoffSchema` reaches `.spec/` through `readEffectivePhases`, `readEffectivePhaseSnapshot`, `specPath`, and `activeWorkspace` without a literal live-state path in the test. (`.claude/hooks/validation/validate-handoff-schema.ts` — `resolveHandoffPhaseContext`; `.claude/hooks/infrastructure/phase-actor.ts` — `readEffectivePhaseSnapshot`; `.claude/hooks/infrastructure/paths.ts` — `specPath` / `activeWorkspace`)

Migrate every wired test caught by the guard to one of two allowed shapes:

- Pure dependency injection when the subject is validation or phase logic.
- A test-owned temporary project root established through `CLAUDE_PROJECT_DIR` before loading path-dependent modules when filesystem behavior itself is under test.

The second shape already exists in the repository and restores the environment plus deletes the temporary root in `finally`. Reuse that shape rather than generalizing the current backup-and-restore helper over the consumer tree. (`.claude/hooks/tests/test-workspace-pathing-migration.ts`; `.claude/hooks/tests/test-workspace-paths.ts`; `.claude/hooks/tests/harness/state-fixtures.ts`)

## 3. Make the consumer-shaped regression real

First repair and explicitly register `test-handoff-schema-delta.ts` in `hooks:selftest`; otherwise the brief's named regression is not part of the gate. The consumer-shaped case should run with a temporary project root whose ambient workspace resolves a different blueprint while the validator receives the fixture's explicit phase resolution. It must pass without reading that ambient state. A sibling case must inject the differing resolution and assert `handoff-blueprint-mismatch`, proving the runtime rule was not weakened. (`package.json` — `hooks:selftest`; `.claude/hooks/tests/test-handoff-schema-delta.ts`; `.claude/hooks/validation/validate-handoff-schema.ts` — `resolveHandoffPhaseContext`)

Audit every current `hooks:selftest` entry that derives `.spec/` from `process.cwd()`, `repoRoot()`, `resolveInRepo()`, `rootSpecPath()`, or `specPath()`. The subroutine-contract test is only the first known write-side case; the live package list includes multiple state-oriented tests that require classification and migration before the lane-wide guard can turn green. (`package.json` — `hooks:selftest`; `.claude/hooks/tests/test-effective-phases.ts`; `.claude/hooks/tests/test-handoff-resolver.ts`; `.claude/hooks/tests/test-validate-handoff-schema-invariants.ts`)

## 4. State the documentation rule as an ownership rule

Generalize the verification contract to: fixture-enforced verification may use framework-owned source plus test-owned temporary state, but it may neither read nor mutate consumer-owned live runtime state. Explicit live scans inside `framework:verify` may inspect framework-owned repository definitions, as the producer-consumer scan does; audits of consumer-owned `.spec/` or `issues/open/` state belong in separately named live-audit commands outside `framework:verify`. (`.claude/docs/architecture.md` — `Ownership Model`; `.claude/docs/validation.md` — `Static Contract Gates`; `.claude/docs/framework-overview.md` — `Verification`)

Correct the existing architecture sentence that permits "tracked `.spec/` fixture paths": `.spec/` is described as root-owned, mutable, and gitignored, and the repository gitignore excludes the whole tree. Fixture state should be described as temporary or stored under a framework-owned fixture directory. (`.claude/docs/architecture.md` — `Ownership Model` / `Verification`; `.gitignore`)

# Risks

- **Blocking planning defect:** the named delta test is not currently verification-wired. Synthesis must correct the brief, package wiring deliverable, and acceptance wording rather than carrying the false premise into implementation. (`package.json` — `hooks:selftest`; `.claude/hooks/tests/test-handoff-schema-delta.ts`)
- **High — migration breadth:** a process-boundary guard will expose other wired tests that currently derive live `.spec/` paths. Implementation must inventory and migrate the complete registered lane, not add an allowlist for current offenders. (`package.json` — `hooks:selftest`; `.claude/hooks/tests/test-phase-actor.ts`; `.claude/hooks/tests/test-handoff-resolver.ts`)
- **High — incomplete interception:** a guard that covers only `readFileSync`/`writeFileSync`, or only one module spelling, creates another vacuous pass. Verification must exercise all filesystem API families actually used by registered selftests and fail on an unrecognized access path. (`.claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts`; `.claude/hooks/tests/harness/state-fixtures.ts`)
- **Medium — runtime regression:** injecting an `unavailable` fixture resolution could reproduce the old vacuous behavior. Fixture helpers should expose resolved and invalid-selection constructors for Blueprint-mode tests and should not use `unavailable` for assertions intended to exercise continuity. (`.claude/hooks/infrastructure/phase-actor.ts` — `EffectivePhasesResult`; `.claude/hooks/validation/validate-handoff-schema.ts` — `resolveHandoffPhaseContext`)
- **Medium — cache ordering:** tests that choose temporary project roots must set `CLAUDE_PROJECT_DIR` before requiring path-dependent modules and restore environment/cache state in `finally`. The repository's existing isolated path tests demonstrate that ordering. (`.claude/hooks/tests/test-workspace-paths.ts`; `.claude/hooks/tests/test-workspace-pathing-migration.ts`)

# Simpler Alternative

The smallest symptom patch is to inject an effective-phase result only into the delta and subroutine-contract tests, then register the delta test in `hooks:selftest`. That would remove the immediate validator coupling and live root-state overwrite, but it would not satisfy the operator-locked lane-wide enforcement requirement because other fixture processes could still reach consumer `.spec/` transitively. Treat it only as the first implementation slice, not the final plan.

# Checklist

- [ ] Correct `planning/plan.md` to distinguish the unwired latent delta failure from the wired write-side coupling.
- [ ] Add the `HandoffValidationContext` effective-phase resolver seam with the live resolver as the runtime default.
- [ ] Replace Blueprint-mode validator fixtures with explicit resolved contexts using canonical workspace-package blueprint identity.
- [ ] Add match and mismatch assertions that prove `handoff-blueprint-mismatch` remains active.
- [ ] Introduce a sequential guarded selftest launcher and route every `hooks:selftest` entry through it.
- [ ] Prove the guard blocks live control-root `.spec/` reads and writes across the filesystem APIs used by the suite.
- [ ] Inventory all registered selftests that touch `.spec/`; migrate logic tests to injection and filesystem tests to temporary project roots.
- [ ] Remove `writeBlueprintState` / `restoreRootState` and any equivalent live consumer-state mutation from the fixture lane.
- [ ] Register the repaired delta regression in `hooks:selftest` and add the permanent consumer-shaped mismatch-ambient-state case.
- [ ] Update framework overview, architecture, validation documentation, and reference-index rows to state the ownership-based fixture/live-audit split.
- [ ] Run the guarded `hooks:selftest`, `hooks:verify`, and `framework:verify` with no `.spec/`, with a matching active blueprint, and with a differing active blueprint; require identical framework-verification verdicts.
- [ ] Verify the real enforcement rule still blocks a mismatched runtime handoff through its default live resolution path.

## Rebuttal Addendum

Claude's diagnosis of the ownership failure is sound, and I accept three parts of the recommendation: migrate `test-effective-phases.ts` and the subroutine-contract fixtures onto test-owned state, state the documentation rule as a mutable-surface class rule while naming `issues/open/` and `.spec/`, and keep explicitly named live scans separate from fixture assertions. (`.claude/hooks/tests/test-effective-phases.ts`; `.claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts`; `.claude/docs/architecture.md` — `Ownership Model`; `.claude/docs/validation.md` — `Static Contract Gates`)

I do not accept a `paths.ts` spec-root override plus a source scan as the lane-wide enforcement boundary. The premise that the shared harness covers every selftest process is false in the live registration: `hooks:selftest` launches 80 test processes, while 15 registered files do not import `harness/test-harness`, including `test-hook-syntax.ts` and `test-workflow-forbidden-phrases.ts`. An import-time harness side effect therefore does not protect the lane "for free," and a future test could omit the harness while reaching `.spec/` transitively through production code without containing a scan-visible `.spec` literal. (`package.json` — `hooks:selftest`; `.claude/hooks/tests/harness/test-harness.ts`; `.claude/hooks/tests/test-hook-syntax.ts`; `.claude/hooks/tests/test-workflow-forbidden-phrases.ts`)

The override is also narrower than the known write surface. `paths.ts` does not currently have one `.spec` base: `businessDir()` and `rootSpecDir()` use generic `resolveInRepo`, while `workspaceSpecDir()` constructs the path directly. The wired subroutine-contract test likewise calls `resolveInRepo('.spec', ...)` for its root state, scratch directory, and shared-business directory, and `test-effective-phases.ts` constructs three paths from `process.cwd()`. Redirecting only `rootSpecDir()`/`specPath()` would miss these; making generic `resolveInRepo()` reinterpret `.spec` would widen the change into a production path-semantic special case. (`.claude/hooks/infrastructure/paths.ts` — `resolveInRepo`, `businessDir`, `rootSpecDir`, `workspaceSpecDir`; `.claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts` — `ROOT_STATE_PATH`, `TEST_DIR`, `SHARED_BUSINESS_DIR`; `.claude/hooks/tests/test-effective-phases.ts` — `ROOT_STATE_PATH`, `WORKSPACE_STATE_PATH`, `HOOK_STATE_PATH`)

Claude correctly notes that a static scan can catch the current hand-written form, but it cannot be the mechanical guarantee: the repository's own validation documentation says static classification cannot observe a destination assembled without the literal surface in the caller. Applying that documented limitation here is an inference, but it is exactly the transitive case that caused the delta fixture to escape detection. The scan is useful defense in depth; it is not equivalent to observing filesystem operations at the test-process boundary. (`.claude/docs/validation.md` — `Write-Lane Enforcement`; `.claude/hooks/validation/validate-handoff-schema.ts` — `resolveHandoffPhaseContext`; `.claude/hooks/infrastructure/phase-actor.ts` — `readEffectivePhaseSnapshot`)

The synthesis should therefore combine the strongest parts of both positions:

1. Extend the existing `HandoffValidationContext` with an effective-phase resolver, defaulted to `readEffectivePhases`, so validator logic fixtures explicitly inject resolved match and mismatch cases and cannot pass through `unavailable`. This is not proposed as the lane-wide guard; it is the smallest existing seam for the validator obligation. (`.claude/hooks/validation/validate-handoff-schema.ts` — `HandoffValidationContext`, `createHandoffValidationContext`, `validateHandoffSchema`; `.claude/hooks/infrastructure/phase-actor.ts` — `EffectivePhasesResult`)
2. Route every `hooks:selftest` entry through one launcher/preload boundary that installs the live-control-root `.spec/` read/write guard before importing the test module. Add a wiring assertion so no registered entry can bypass that boundary. This is the primary lane-wide enforcement.
3. Use a test-owned spec sandbox or temporary project root as an explicit migration helper for tests that genuinely exercise filesystem resolution. Claude's proposed seeded-state helper fits here, but it should not be treated as the guard itself or installed only through an optional harness import. (`.claude/hooks/tests/harness/state-fixtures.ts`; `.claude/hooks/tests/test-workspace-pathing-migration.ts`; `.claude/hooks/tests/test-workspace-paths.ts`)
4. Keep the static hermeticity scan as a secondary diagnostic for obvious hand-rolled paths, and retain Claude's class-plus-named-instances documentation wording.

The consumer-shaped regression should also repair and register `test-handoff-schema-delta.ts`; it is absent from the current `hooks:selftest` chain. Its positive and negative Blueprint-mode cases should use explicit resolved context, while a separate guarded ambient-state case proves that a consumer's different active blueprint cannot influence fixture verdicts and that the runtime default still emits `handoff-blueprint-mismatch` for a real mismatch. (`package.json` — `hooks:selftest`; `.claude/hooks/tests/test-handoff-schema-delta.ts` — `makeValidHandoff`; `.claude/hooks/infrastructure/enforcement/rules/handoff-schema.ts`)

## Addendum Log

- 2026-07-17: Scaffold created at issue import.
- 2026-07-17: Codex independent planning position added from configured docs, live validator/path/test surfaces, and current package wiring.
- 2026-07-17: Codex planning rebuttal round 1 accepted the sandbox migration and documentation pieces, rejected harness-plus-static-scan as the primary boundary, and recommended resolver injection plus a mandatory guarded selftest launcher.
