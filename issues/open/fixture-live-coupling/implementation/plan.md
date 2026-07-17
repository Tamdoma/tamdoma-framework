# Implementation Brief

Status: Synthesized; awaiting operator approval to become execution-ready.

## Inherited Intent Snapshot

- Requested change: Make the fixture-enforced verification lane (`hooks:selftest`, chained into `hooks:verify`/`framework:verify`) hermetic with respect to consumer-owned mutable `/.spec/` runtime state, per the approved planning decisions (dual seams, mandatory launcher boundary, construction+assertion+scan guard, instance migration, consumer-shaped regression, ownership docs).
- Execution outcome sought: `bun run hooks:verify` reaches an identical verdict in the framework repo and in every consumer, regardless of the consumer's active workspace or blueprint; the guard fails mechanically on any new live-`.spec` coupling.
- Why this implementation matters now: A consumer's `/admin-factory-update` run left `hooks:verify` deterministically red on framework-owned tests with no consumer-side remedy; the wired write-side fixtures also carry a crash-leaves-stub corruption hazard against live operator state.
- Constraints and exclusions: No consumer-side change; do not weaken `handoff-blueprint-mismatch`; no fixture pinned to the framework-resolved blueprint; fix lives entirely in `/.claude/`; `resolveInRepo` learns no `.spec` semantics; no filesystem API monkey-patching (tripwire deferred per planning).
- Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Concretely: reuse Bun's built-in `--preload` and environment inheritance instead of a custom launcher runtime; extend the existing `HandoffValidationContext` and `resetWorkspaceCache` seams instead of new conventions.
- Execution trigger: Implementation synthesis approved (`I-ready`).

## Implementation Scope

- `paths.ts`: one canonical `.spec` base resolver with an environment-variable-backed, lazily consulted test override; `rootSpecDir`, `businessDir`, `workspaceSpecDir`, and the `.spec` marker branch of `resolveRepoPathField` derive from it (paths.ts:127-143, 149-151, 164-166, 283-289). A required typed setter/reset pair in the `resetWorkspaceCache` convention owns normalization, env mutation, and workspace-cache invalidation.
- `validate-handoff-schema.ts`: `resolveEffectivePhases: () => EffectivePhasesResult` on `HandoffValidationContext` (line 56), defaulted to `readEffectivePhases` in `createHandoffValidationContext` (line 80), with the in-scope `context` threaded into `resolveHandoffPhaseContext` at the line 1358 call site. Enforcement callers untouched.
- `.claude/hooks/tests/harness/`: a sandbox preload module (env install + temp spec root + cache reset) delivered per-command via `bun --preload <module> <test>.ts`; a `seedWorkspaceState(...)` seeding primitive; typed fixture constructors for resolved / invalid-selection `EffectivePhasesResult` values (never `unavailable`).
- `package.json` `hooks:selftest`: mechanical rewrite of all 80 entries onto the preload flag form, order and `&&` fail-fast preserved.
- Migration boundary: every registered test target plus `harness/` recursively (`run-hook.ts:64` is a module-scope live `.spec` path) plus a spawn-site audit for explicit `env` rebinds.
- Guards: package-wiring assertion selftest and static hermeticity scan selftest, both registered.
- Regression: permanent consumer-shaped selftest plus runtime-rule preservation case.
- Docs: framework-overview.md:534 ownership class rule, validation.md contract promotion, architecture.md:163 correction, reference-index updates including new dedicated rows for the preload/guard files and the directly relied-on `paths.ts`/`run-hook.ts` surfaces.

## Non-Goals

- No consumer-side workspace, blueprint, or runtime-state change.
- No weakening or removal of `handoff-blueprint-mismatch`; the production resolution union (including `unavailable`) is unchanged.
- No `bunfig.toml` preload of the sandbox module — the sandbox must never install into non-test `bun` processes (production hooks, `framework:verify` scripts, the lifecycle CLI).
- No fs monkey-patching or interception in the verification lane; the single-prefix tripwire remains deferred hardening contingent on evidenced scan bypass.
- No relocation of `.claude/`: blueprint definitions stay real; only `.spec` is sandboxed.
- No change to `resolveInRepo` generic semantics or to repo-relative data strings (`workspaceSpecRelative` and handoff path values keep their `.spec/...` string forms).

## Deliverables

- Canonical spec-root seam in `paths.ts` with env transport and typed setter/reset.
- Validator resolver seam with fixture constructors.
- Sandbox preload module and `seedWorkspaceState(...)` harness primitive.
- Rewritten `hooks:selftest` chain (80 entries, `--preload` flag form).
- Repaired and registered `test-handoff-schema-delta.ts`; migrated `test-handoff-schema-subroutine-contracts.ts` and `test-effective-phases.ts`; lane-wide migration of every audit hit including `run-hook.ts`.
- Wiring-assertion selftest and static hermeticity scan selftest, both registered.
- Consumer-shaped regression and runtime-rule preservation selftests, both registered.
- Documentation updates per planning D3 plus the reference-index drift repair.

## Risks

- **High — child-process escape.** A spawn site can pass an explicit `env` that omits or rebinds the sandbox variable; `test-declared-output-window.ts` already rebinds `CLAUDE_PROJECT_DIR` deliberately at its spawn sites (206-227). Mitigation: Stage 3 spawn-site audit makes every rebind explicit (inherit the launcher sandbox, or bind the child to the fixture project's own `.spec`), plus a child-propagation contract test through `run-hook.ts`.
- **High — incomplete path centralization.** Redirecting only the three directory helpers leaves `resolveRepoPathField`'s `.spec` marker branch resolving handoff-carried `/.spec/...` values to the live repo before `existsSync()`/`dirname()` operations (paths.ts:135-142). Mitigation: that branch routes through the canonical spec base in Stage 1; production default remains byte-identical.
- **Medium — vacuous preload wiring.** Two of the 80 registered targets (`test-hook-syntax.ts:273`, `test-analytics-config-contracts.ts:239`) execute only under `require.main === module`; five more unregistered test files carry the same gate and could be registered later. Any future drift to an import-style wrapper silently no-ops them. Mitigation: preload flag form keeps the test file as Bun's entrypoint; the wiring assertion enforces exactly one `--preload` per entry, original order and count, and no `bunfig.toml` preload of the sandbox module.
- **Medium — scan false confidence.** Static classification cannot see destinations assembled without a literal `.spec` construction (validation.md:68). Mitigation: redirection-by-construction is the primary guarantee; the scan is the secondary layer and must distinguish filesystem-reaching constructions from `.spec/...` strings used as handoff data.
- **Medium — repo-relative string forms vs sandbox absolute paths.** `workspaceSpecRelative()` returns literal `.spec/...` strings (paths.ts:294-299); sandbox absolute paths never reduce to that form. This is inert by design — data strings stay repo-relative while the `resolveRepoPathField` conversion point honors the sandbox — and V1 after each migration batch is the backstop. Relocating the sandbox under repo `.temp/` would not change this and is not adopted.
- **Low — cleanup assumptions.** The mini-harness exits via `process.exit()` (test-harness.ts:47-50); hermeticity must not depend on async cleanup. A leftover OS temp directory is acceptable; cleanup is synchronous best-effort only.
- **Low — cache scope drift.** `resetWorkspaceCache` intentionally resets only `cachedWorkspace` (paths.ts:410-412); the spec override and its setter must not disturb `cachedRepoRoot`/`cachedClaudeDir`.

## Ordered Execution Structure

**Stage 1 — Seams (planning A1-A3).**
1. `paths.ts`: internal `specBaseDir()` resolver, lazily consulting a dedicated test-only env var on each call (no memoization of the base); absent the var, semantics are byte-identical to today. Route `rootSpecDir`, `businessDir`, `workspaceSpecDir`, and the `.spec` marker case of `resolveRepoPathField` through it; `resolveInRepo` untouched. Export a required typed setter/reset pair (in the `resetWorkspaceCache` naming convention) that normalizes the root, writes the env var, and resets the workspace cache in one call; children consume the env var lazily without the setter.
2. `validate-handoff-schema.ts`: extend `HandoffValidationContext`, default the resolver in `createHandoffValidationContext`, thread `context` into `resolveHandoffPhaseContext` (three sites: 56, 80, 1358). Path tests cover production-default resolution, override resolution, reset, and child-process propagation.
3. Harness: sandbox primitive (`mkdtemp` temp spec root under the OS temp dir, setter install) plus `seedWorkspaceState(...)` writing the root and workspace-scoped `state.md` frontmatter shapes (contract from test-effective-phases.ts:37-53); no restore machinery by design. Typed fixture constructors for resolved / invalid-selection `EffectivePhasesResult` (phase-actor.ts:397-418).

**Stage 2 — Preload boundary (planning B1).**
Add the sandbox preload module under `.claude/hooks/tests/harness/`; it installs the env-backed sandbox before Bun loads the test file, which remains the real entrypoint (`require.main`, `process.argv`, per-file isolation unchanged). Rewrite every `hooks:selftest` entry to `bun --preload <module> <test>.ts`, preserving all 80 targets, their order, and `&&` fail-fast. Add the child-propagation contract test: a hook launched through `run-hook.ts` resolves the same temp spec root as the parent.

**Stage 3 — Instance migration (planning C1-C5; C5 first).**
1. C5 reproduction before any migration erases the evidence: seed a mismatching workspace state hermetically — into the sandbox or a disposable consumer-shaped fixture, never by overwriting the control root's live `.spec` — and record which wired tests go red; any newly implicated test joins this stage.
2. Migrate `test-effective-phases.ts` (drop the 24-62 save/restore machinery onto `seedWorkspaceState`) and `test-handoff-schema-subroutine-contracts.ts` (delete `writeBlueprintState`/`restoreRootState` and the `resolveInRepo('.spec', ...)` constructions at 31, 147-148).
3. Repair and register `test-handoff-schema-delta.ts`: canonical `website/local-business-website`, injected resolver, explicit match and mismatch branches; audit `test-handoff-schema-blueprint-variant.ts` alongside.
4. C4 lane-wide audit as a dry run of the Stage 4 scan pattern set, covering registered targets plus `harness/` recursively — including `run-hook.ts`'s `STATE_PATH` (line 64) — and the spawn-site audit: every Bun/Node spawn that can reach `.spec` either inherits the sandbox env or deliberately rebinds it at the spawn site (the `test-declared-output-window.ts` class). Migrate every hit per the planning shape rule: spec-only sandbox for blueprint-resolving scenarios; `CLAUDE_PROJECT_DIR` temp roots only for raw path-resolution tests.

**Stage 4 — Guards, regression, docs (planning B2-B3, D1-D3).**
1. Wiring-assertion selftest: parses the live `hooks:selftest` string; fails on any entry missing exactly one `--preload` of the sandbox module, on order/count drift from the pre-rewrite 80-target baseline plus sanctioned additions, and on any repo `bunfig.toml` preloading the sandbox module. Registered in the chain itself.
2. Static hermeticity scan selftest (forbidden-phrases idiom, test-workflow-forbidden-phrases.ts:34-60) over `.claude/hooks/tests/**/*.ts` (recursive, harness included) plus `paths.ts`: fails on filesystem-reaching `.spec` constructions outside the sanctioned helpers; permits `.spec/...` strings used as data.
3. Consumer-shaped regression: sandbox seeded with an active workspace resolving a different real blueprint (definitions from real `.claude/workspaces/**`); representative fixture assertions expect upstream-identical verdicts. Sibling runtime-rule case: default resolution against mismatched sandbox state emits `handoff-blueprint-mismatch`; enforcement callers untouched.
4. Docs per planning D3, plus reference-index rows for the new preload/guard files and dedicated rows for `paths.ts` and `run-hook.ts` (existing index drift; see Doc/Code Tensions).

## Review Addendum

None yet.

## Regression Checklist

- [ ] Production default: with the env var unset, every `paths.ts` resolution is byte-identical to today (path tests assert this explicitly).
- [ ] `resolveHandoffPhaseContext` default behavior unchanged: mismatch still pushes `handoff-blueprint-mismatch`; `unavailable` still early-returns; enforcement caller (`enforcement/rules/handoff-schema.ts`) untouched.
- [ ] `require.main === module` targets (`test-hook-syntax.ts`, `test-analytics-config-contracts.ts`) demonstrably execute their bodies under the preload form (prove by intentional-failure smoke during Stage 2).
- [ ] Chain semantics preserved: 80+ targets, original order, `&&` fail-fast, one process per file (V4 wall-clock measured and acceptable).
- [ ] No `bunfig.toml` preload exists for the sandbox module (wiring assertion).
- [ ] `resetWorkspaceCache` scope unchanged; `cachedRepoRoot`/`cachedClaudeDir` undisturbed by the setter.
- [ ] Repo-relative data strings unchanged (`workspaceSpecRelative`, handoff path values).
- [ ] The control-root live `.spec` tree is byte-identical before and after a full `bun run hooks:verify` run.
- [ ] Three-condition verdict identity (V1): green with no `.spec/`, with a matching active blueprint, and with a differing active blueprint.
- [ ] `bun run hooks:typecheck`, `bun run hooks:selftest`, `bun run hooks:verify` all green.

## Rollout Notes

- Land stages in order; guards land last so the chain never passes through a knowingly-red intermediate state.
- Stage 3 step 1 (C5) must precede migration in the same stage — the reproduction evidence is destroyed by migration.
- The package.json chain rewrite is one mechanical commit distinct from test-content migrations, so bisection separates delivery-mechanism regressions from fixture regressions.
- If V1 surfaces a repo-relative-string collision after a migration batch, resolve it at the asserting test (assert absolute sandbox paths from the same helpers), not by relocating the sandbox.

## Done Means

Every registered `hooks:selftest` process runs inside the preload-installed spec sandbox; no fixture-lane test reads or writes live `/.spec/` (verified byte-identical before/after); both `handoff-blueprint-mismatch` branches are genuinely exercised by wired fixtures; the wiring assertion, static scan, consumer-shaped regression, and ownership docs prevent recurrence; `bun run hooks:verify` reaches identical verdicts in the framework repo and any consumer.

## Grounding Anchors

- `.claude/hooks/infrastructure/paths.ts` - the seam module: `resolveInRepo` (118-120), `REPO_ROOT_MARKERS`/`resolveRepoPathField` (122-143), `businessDir` (149-151), `rootSpecDir` (164-166), `workspaceSpecDir` (283-289), `workspaceSpecRelative` (294-299), `resetWorkspaceCache` (410-412).
- `.claude/hooks/validation/validate-handoff-schema.ts` - `HandoffValidationContext` (56), `createHandoffValidationContext` (80), `resolveHandoffPhaseContext` with direct `readEffectivePhases()` call (167-171), `validateHandoffSchema` context parameter and call site (1347-1358).
- `.claude/hooks/infrastructure/phase-actor.ts` - `readEffectivePhaseSnapshot` IO boundary and pure parse/compose helpers (378-418).
- `.claude/hooks/tests/harness/run-hook.ts` - child-process hook execution; module-scope live `STATE_PATH` (64); own `require.main` gate (328).
- `.claude/hooks/tests/harness/test-harness.ts` - per-file exit-code contract the preload must preserve (47-50).
- `.claude/hooks/tests/test-effective-phases.ts` - live root+workspace write idiom and the frontmatter shapes `seedWorkspaceState` must honor (24-62).
- `.claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts` - wired write-side instance to migrate (31, 147-148).
- `.claude/hooks/tests/test-hook-syntax.ts` (273), `.claude/hooks/tests/test-analytics-config-contracts.ts` (239) - registered `require.main === module` gates that mandate the preload delivery form.
- `.claude/hooks/tests/test-declared-output-window.ts` - deliberate spawn-site `CLAUDE_PROJECT_DIR` rebind class (206-227).
- `.claude/hooks/tests/test-workflow-forbidden-phrases.ts` - scan idiom to mirror (34-60).
- `package.json` - `hooks:selftest` 80-target chain (line 8); `hooks:verify` short-circuit (line 78).
- `bun --help` - `--preload` flag confirmed in the installed runtime (aliases `--require`/`--import`).
- `.claude/docs/framework-overview.md`, `.claude/docs/architecture.md`, `.claude/docs/validation.md`, `.claude/docs/reference-index.md` - the D3 documentation targets.

## Doc/Code Tensions

- **Reference-index drift (carried from the implementation round).** The index has suite and mini-harness rows but no dedicated row for `paths.ts` or `run-hook.ts`, both directly relied on by this plan; Stage 4 adds those rows alongside the new preload/guard entries.
- **`require.main` gating is wider than the registered lane.** Seven test files gate on `require.main === module`; only two are registered today (verified against the live chain this pass). The wiring assertion protects the delivery form so later registration of the other five cannot reintroduce the vacuation hazard.
- Planning-phase tensions (ownership-rule under-generalization, validation.md descriptive-not-binding separation, architecture.md:163 contradiction, static-classification limit) are inherited unchanged and resolved by Stage 4.

## Addendum Log

- 2026-07-17: Scaffold created at issue import; awaiting planning synthesis.
- 2026-07-17: Implementation synthesis — both positions plus rebuttals merged: Codex's Bun preload delivery adopted (registered `require.main` gates vacuate under dynamic import) with Claude's per-command-flag/no-bunfig constraint; env-var transport (independently derived by both) canonical with Codex's required typed setter/reset; `resolveRepoPathField` `.spec` branch and recursive `harness/` coverage added to the seam and migration boundary; Claude's C5-first sequencing retained with Codex's hermetic-reproduction qualification; Codex's byte-identical `.spec` verification and data-vs-construction scan distinction adopted; Claude's `.temp/` sandbox fallback dropped as inert. All forks closed; awaiting operator approval.
