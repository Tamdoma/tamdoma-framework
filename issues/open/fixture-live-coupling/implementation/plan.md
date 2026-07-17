# Implementation Brief

Status: Approved; execution-ready (`I-ready`).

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

- **Resolved low — QA-EVIDENCE-01 — Quality metric precision.** QA found that `AQ-COMPLEXITY-01` reported a maximum of 2 parameters while the modified `resolveHandoffPhaseContext(h, errors, context)` and `validateHandoffSchema(handoff, invokedSkill, context)` signatures each have 3. The measurement is corrected to 3 below, exactly at the declared threshold; no implementation defect was present.
- **No high- or medium-severity implementation findings.** Independent review confirmed the 66-file inventory (60 tracked changes plus 6 untracked additions), found no debug/temporary artifacts or unrelated feature work, and verified that the diff preserves generic `resolveInRepo` behavior and logical `.spec/...` strings while routing filesystem access through the test-root seam. The production validator still defaults to live effective-phase resolution; mismatch, invalid-selection, and unavailable branches remain intact, and the enforcement caller is unchanged.
- **Focused QA evidence.** `bun run hooks:typecheck`; the preload-wrapped path, consumer-isolation, delta, wiring, hermeticity, registry-path, content-path, and invariant tests; and preload-wrapped `test-enforcement-parity.ts` all passed. The focused runs left the worktree `.spec/` absent. Package inspection confirmed 85 fail-fast entries, the exact 80-target baseline plus 5 sanctioned additions, one preload per entry, and preload-wrapped parity. The implementer's full-matrix evidence covers the three `hooks:verify` conditions, require-main intentional-failure smoke, and the unchanged control-root `.spec/` digest.
- **Advisory-quality audit.** The intentional AQ-DRY-01 clone was reproduced: the independent wiring guard mirrors all 80 baseline target strings from `package.json`, which is necessary for drift detection. Local/global ESLint, SonarJS, and `jscpd` analyzers are absent as recorded; the MI basis is likewise unavailable. Reference-file counts for new symbols/files reproduce the stated 2–13 range, Markdown heading/TOC checks reproduce the recorded results, and sampled complexity/nesting remains below threshold after correcting the signature-width maximum to 3.
- **Recommendation:** merge-ready; the low-severity quality-evidence number is corrected, and no code fix or additional full-matrix rerun is required.

## Regression Checklist

- [x] Production default: with the env var unset, every `paths.ts` resolution is byte-identical to today (path tests assert this explicitly).
- [x] `resolveHandoffPhaseContext` default behavior unchanged: mismatch still pushes `handoff-blueprint-mismatch`; `unavailable` still early-returns; enforcement caller (`enforcement/rules/handoff-schema.ts`) untouched.
- [x] `require.main === module` targets (`test-hook-syntax.ts`, `test-analytics-config-contracts.ts`) demonstrably execute their bodies under the preload form (prove by intentional-failure smoke during Stage 2).
- [x] Chain semantics preserved: 80+ targets, original order, `&&` fail-fast, one process per file (V4 wall-clock measured and acceptable).
- [x] No `bunfig.toml` preload exists for the sandbox module (wiring assertion).
- [x] `resetWorkspaceCache` scope unchanged; `cachedRepoRoot`/`cachedClaudeDir` undisturbed by the setter.
- [x] Repo-relative data strings unchanged (`workspaceSpecRelative`, handoff path values).
- [x] The control-root live `.spec` tree is byte-identical before and after a full `bun run hooks:verify` run.
- [x] Three-condition verdict identity (V1): green with no `.spec/`, with a matching active blueprint, and with a differing active blueprint.
- [x] `bun run hooks:typecheck`, `bun run hooks:selftest`, `bun run hooks:verify` all green.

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

- **The live path boundary was wider than the planned four helpers.** C5 and V1 exposed filesystem consumers in `handoff.ts`, `operator-invariants.ts`, `manifest-enforcement.ts`, `context-embed.ts`, `handoff-resolver.ts`, the PBN ledger/reset scripts, parity `repo_files`, and indirect handoff fixtures. These were routed through `resolveRepoPathField` or `rootSpecDir` without changing logical `.spec/...` data strings or generic `resolveInRepo` semantics.
- **Bun child environment inheritance required explicit propagation.** A preload-time `process.env` mutation is visible to the entrypoint but was not reliably inherited by child Bun processes unless the spawn supplied `env: { ...process.env }`; temp-project probes additionally needed an explicit fixture-local `TAMDOMA_TEST_SPEC_ROOT`. The harness and audited spawn sites now encode that boundary.
- **C5 reproduction identified 28 consumer-coupled registered targets before migration.** The red set was `test-effective-phases`, `test-write-lane-reachability`, `test-declared-output-window`, `test-phase-actor`, `test-phase-advancement`, `test-user-phase-gate`, `test-handoff-schema-ownership`, `test-handoff-schema-conformance`, `test-input-manifest-vocabulary`, `test-hook-runtime-overhead`, `test-handoff-schema-subroutine-contracts`, `test-validate-handoff-schema-invariants`, `test-spawn-gate-rule`, `test-spawn-authorization-controls`, `test-resume-state-contract`, `test-rule-pipeline-order`, `test-shared-promotion-automation`, `test-batch-prep-enforcement`, `test-manifest-enforcement-batch`, `test-workspace-pathing-migration`, `test-workspace-state-scoping`, `test-validate-mode-source`, `test-migrate-mode-source`, `test-mode-drift-pretool`, `test-shared-deliverables`, `test-content-path-matching`, `test-pbn-approve-trust-boundary`, and `test-browser-path-policy-hooks`.
- **`hooks:parity` was a verification-owned fixture runner outside `hooks:selftest`.** V1 proved it also needed the per-command preload, spec-aware `repo_files`, logical handoff resolution, and a deterministic protected-path baseline; the package wiring guard now covers that runner as well.

### Quality Self-Check

Assessed inventory (66 implementation files) was taken from `git diff --name-only`, `git ls-files --others --exclude-standard`, and `git diff --numstat`: `package.json`; `.claude/docs/{architecture.md,framework-overview.md,reference-index.md,validation.md}`; `.claude/hooks/infrastructure/{paths.ts,handoff.ts,handoff-resolver.ts,operator-invariants.ts}`; `.claude/hooks/infrastructure/enforcement/rules/{context-embed.ts,manifest-enforcement.ts}`; `.claude/hooks/validation/{validate-handoff-schema.ts,validate-orchestrator-work.ts}`; `.claude/skills/admin-pbn-resume/scripts/force-reset.ts`; `.claude/workspaces/seo/satellite-network/scripts/pbn-ledger.ts`; `.claude/hooks/tests/harness/{run-hook.ts,state-fixtures.ts,spec-sandbox-preload.ts}`; `.claude/hooks/tests/harness/fixtures/write-edit-baseline.json`; `.claude/hooks/tests/fixtures/spec-root-probe.ts`; and `.claude/hooks/tests/{test-batch-prep-enforcement.ts,test-blueprint-call-refs.ts,test-blueprint-pack-refs.ts,test-browser-packs-phase-field.ts,test-browser-path-policy-hooks.ts,test-checkpoint-gate.ts,test-content-path-matching.ts,test-context-embed-top-level-subroutine.ts,test-declared-output-window.ts,test-effective-phases.ts,test-fixture-consumer-state-isolation.ts,test-handoff-resolver.ts,test-handoff-schema-conformance.ts,test-handoff-schema-delta.ts,test-handoff-schema-ownership.ts,test-handoff-schema-subroutine-contracts.ts,test-hook-runtime-overhead.ts,test-hooks-selftest-hermeticity.ts,test-hooks-selftest-sandbox-wiring.ts,test-input-manifest-vocabulary.ts,test-manifest-enforcement-batch.ts,test-migrate-mode-source.ts,test-mode-drift-pretool.ts,test-normalize-agent-canonicalization.ts,test-parallel-execution-mandate.ts,test-parallel-with-phase-flow.ts,test-pbn-approve-trust-boundary.ts,test-pbn-resume-force-reset.ts,test-phase-actor.ts,test-phase-advancement.ts,test-phase-decomposition-rules.ts,test-producer-consumer-bindings.ts,test-registry-path-normalization.ts,test-resume-state-contract.ts,test-rule-pipeline-order.ts,test-satellite-network-orchestrator-wrapper.ts,test-shared-deliverables.ts,test-shared-promotion-automation.ts,test-spawn-authorization-controls.ts,test-spec-sandbox-paths.ts,test-user-phase-gate.ts,test-validate-handoff-schema-invariants.ts,test-validate-mode-source.ts,test-workspace-pathing-migration.ts,test-workspace-state-scoping.ts,test-write-lane-reachability.ts}`. TypeScript was assessed under Tier 1, the four documentation files under Agent Markdown, and JSON/package wiring had no applicable Tier-2 band.

- AQ-COMPLEXITY-01 — low — Complexity, nesting, function size, and signature width — manual decision-point and physical-line counts over every new function plus modified branching functions found a maximum cyclomatic count of 8 in the child-rebind audit callback, maximum nesting 3, maximum changed/new function body 28 lines, and maximum 3 parameters, against thresholds 10, 4, 50, and 3 (McCabe/NIST, ESLint/Clean Code); no remedy is indicated.
- AQ-COGNITIVE-01 — low — Readability — Sonar cognitive complexity was not measured because neither ESLint nor `eslint-plugin-sonarjs` is installed; the smallest optional analyzer is ESLint with `eslint-plugin-sonarjs` and its threshold is 15.
- AQ-DRY-01 — low — DRY — duplicate-line density was not measured because `jscpd` is not installed; manual clone review found one qualifying intentional family: the 80-target baseline strings mirrored from `package.json` into the exact-order wiring guard (more than 100 tokens and 10 lines). This duplication is required by the approved independent drift assertion; the smallest optional analyzer is `jscpd`, and a promoted remedy would replace both representations with one generated, reviewable target manifest.
- AQ-MAINTAINABILITY-01 — low — Maintainability — Visual Studio rebased MI was not measured because Halstead Volume inputs and a compatible analyzer are absent; the smallest optional analyzer is a local TypeScript complexity/Plato-style report capable of emitting Halstead Volume, cyclomatic complexity, and LOC, with red below 10 and yellow below 20.
- AQ-DEADCODE-01 — low — Dead code — `rg -l --fixed-strings` reference counts plus package/reference-index registration found zero unused new exports or files: new symbol/file reference counts ranged from 2 to 13, and every new executable test/preload/probe is reached by package wiring or a registered test; threshold zero unused exports is met.
- AQ-ELEGANCE-01 — low — Churn and elegance — `git diff --numstat` plus qualitative Beck/Ousterhout review found one canonical environment-backed seam, no new dependency, no single-call-site abstraction without a named consumer, and no information-free comments; the change extends existing path, validator-context, and harness abstractions rather than adding a parallel launcher.
- AQ-SPEED-01 — low — Execution speed — no numeric budget was declared; measured `bun run hooks:selftest` at 64.685 seconds for 85 targets and final `bun run hooks:verify` conditions at 83.329 seconds (no `.spec`), 79.544 seconds (matching), and 84.316 seconds (differing). The recursive source and bunfig scans execute once per guard with no unbounded nested recomputation; the smallest remedy is to declare a CI timing budget if one is desired.
- AQ-MARKDOWN-01 — low — Agent Markdown — `Get-Content | Measure-Object -Line` and heading scans found one H1 in every changed documentation file, no skipped heading introduced, and a table of contents in the 603-line reference index. `framework-overview.md` remains a pre-existing long reference without a contents section; this diff adds only the required two-line ownership rule and does not newly create or duplicate that debt. A promoted remedy would add a short contents section in a documentation-only issue.
- AQ-SURFACE-01 — low — Surface-specific bands — CSS, HTML/accessibility, web performance, and Python dimensions are not applicable to this TypeScript, JSON, and Agent Markdown diff.

## Addendum Log

- 2026-07-17: Implementation and quality pass recorded; C5 red-set evidence, widened path/child boundaries, three-condition verification, byte-identical control-root `.spec`, and AQ measurements are ready for independent QA.
- 2026-07-17: Independent QA found no code defect; corrected AQ-COMPLEXITY-01 signature width from 2 to 3 parameters and marked QA-EVIDENCE-01 resolved.

- 2026-07-17: Scaffold created at issue import; awaiting planning synthesis.
- 2026-07-17: Implementation synthesis — both positions plus rebuttals merged: Codex's Bun preload delivery adopted (registered `require.main` gates vacuate under dynamic import) with Claude's per-command-flag/no-bunfig constraint; env-var transport (independently derived by both) canonical with Codex's required typed setter/reset; `resolveRepoPathField` `.spec` branch and recursive `harness/` coverage added to the seam and migration boundary; Claude's C5-first sequencing retained with Codex's hermetic-reproduction qualification; Codex's byte-identical `.spec` verification and data-vs-construction scan distinction adopted; Claude's `.temp/` sandbox fallback dropped as inert. All forks closed; awaiting operator approval.
