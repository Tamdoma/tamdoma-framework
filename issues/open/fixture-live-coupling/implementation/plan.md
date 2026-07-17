# Implementation Brief

Status: Implemented and independently QA-verified; ready for check.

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
- Migration boundary: every registered test target plus `harness/` recursively (including `run-hook.ts`'s module-scope `STATE_PATH`, now derived from `rootSpecDir`) plus a spawn-site audit for explicit `env` rebinds.
- Guards: package-wiring assertion selftest and static hermeticity scan selftest, both registered.
- Regression: permanent consumer-shaped selftest plus runtime-rule preservation case.
- Docs: the `Verification` ownership class rule in framework-overview.md and architecture.md, validation.md's `Static Contract Gates` promotion, and reference-index rows for the preload, guards, path seam, runner, rule, and repaired fixtures.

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
- **Medium — scan false confidence.** Static classification cannot see destinations assembled without a literal `.spec` construction (`validation.md` → `Write-Lane Enforcement`). Mitigation: redirection-by-construction is the primary guarantee; the scan is the secondary layer and must distinguish filesystem-reaching constructions from `.spec/...` strings used as handoff data.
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

### Review - Claude

- Last review date: 2026-07-17
- Checked by agent: Claude
- Checker LLM: Claude Fable 5 (claude-fable-5)
- Addendum authored by: Claude
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Re-check cycle 2 verified every required fix on the live surfaces: bookkeeping is synced (Status, Regression Checklist, Addendum Log with the honest C5 non-capture note and V4 timings), and the Codex repairs hold in code (child-isolated production-default probe with failure containment, expanded hermeticity classifier with adversarial red fixtures, context-embed rooted non-marker convention with regression, refreshed anchors/tensions, sandboxed `test-lock-ownership.ts`). This cycle also closed the last open V1 condition: matching-active-blueprint selftest run green with the live `.spec` byte-identical.

#### Fix Checklist
- [x] Sync this plan's execution bookkeeping with the shipped implementation: update the Status line past "Synthesized; awaiting operator approval", check the Regression Checklist items that were actually verified, and append an implementation entry to `## Addendum Log`.
  - [x] Record the Stage 3.1 (C5) reproduction outcome — which wired tests went red under mismatching consumer state before migration — or an honest note that the record was not captured before the migration destroyed the evidence.
  - [x] Record the V4 wall-clock result for the preloaded chain (or note that no timing budget is declared).

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

- AQ-SPEED-01 — low — Execution speed — V4 wall-clock is now recorded in the Addendum Log (85-target `hooks:selftest` 77.018 s, `hooks:verify` 87.802 s), but no advisory timing budget is declared for the chain. Smallest remedy: declare an advisory budget in this plan if timing drift should be detectable.
- No Tier-1 threshold is exceeded on the changed surface: every new/changed function measured under cyclomatic 10 by manual decision-point count (`resolveRepoPathField` ≈7, `bunfigFiles` ≈5, `seedWorkspaceState` ≈4, hermeticity-scan loops ≈9), nesting ≤4, no function body over 50 lines excluding data literals, no new unused exports. The `BASELINE_TARGETS` duplication of the package.json list is the deliberate frozen baseline that gives the wiring guard its drift-detection power, not a clone defect. Cognitive complexity and Maintainability Index: not measured (no compatible analyzer run; ESLint sonarjs not installed in this repo). `hooks:analytics-contracts` (package.json) still invokes `test-analytics-config-contracts.ts` without the preload — a standalone convenience script outside the `hooks:verify` chain and outside the plan's registered-lane scope; noted as residual, not a defect.

### Review - Codex

- Last review date: 2026-07-17
- Checked by agent: Codex
- Checker LLM: GPT-5
- Addendum authored by: Codex
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: No blocking findings remain. The four prior finding groups are repaired on the live surfaces, all present reviewer checklists are closed, and the 85-target lane produced the same green verdict with no `.spec`, a matching active blueprint, and a differing active blueprint; typecheck, parity, context loading, mojibake, and image-prop wiring are also green.

#### Fix Checklist

- [x] Make the production-default assertion in `.claude/hooks/tests/test-spec-sandbox-paths.ts` failure-safe so the parent test process never continues with `TAMDOMA_TEST_SPEC_ROOT` unset.
  - [x] Exercise the unset production default in an isolated child, or otherwise guarantee synchronous reinstallation before the mini-harness catches an assertion failure.
  - [x] Add a regression proving an intentional production-default assertion failure cannot make the following state-seeding test touch the checkout's live `.spec/`.
- [x] Strengthen `.claude/hooks/tests/test-hooks-selftest-hermeticity.ts` to enforce the Stage 4 contract for filesystem-reaching `.spec` constructions, not only the four currently enumerated spellings.
  - [x] Reject at least direct filesystem literals such as `fs.readFileSync('.spec/...')`, `path.resolve('.spec/...')`, and `path.join(repoRoot(), '.spec', ...)` outside sanctioned helpers while continuing to permit logical handoff data strings.
  - [x] Add adversarial red fixtures for each supported construction family so the guard itself cannot pass vacuously.
- [x] Preserve `context-embed`'s established rooted-repo path convention while routing only `.spec` unit-spec paths through the sandbox-aware seam.
  - [x] Restore `/non-marker/path` resolution under `repoRoot()` instead of the current drive/filesystem root.
  - [x] Add a `context-embed` regression for a rooted non-marker repo-relative `unit_spec_path` alongside the sandboxed `.spec` cases.
- [x] Refresh `## Grounding Anchors` and `## Doc/Code Tensions` in both `planning/plan.md` and `implementation/plan.md` against the shipped live symbols.
  - [x] Remove stale claims that `resolveHandoffPhaseContext` directly calls `readEffectivePhases`, `run-hook.ts` owns a live `.spec` `STATE_PATH`, migrated tests still construct live state, and reference-index rows remain missing.
  - [x] Prefer stable symbol or leaf-heading locators over obsolete line numbers and record the resolved index/doc state.

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

- AQ-ELEGANCE-01 — low — Elegance — `.claude/hooks/tests/harness/state-fixtures.ts` still says all helpers are pure and take explicit paths, but the newly added `seedWorkspaceState` performs filesystem writes and resolves `rootSpecDir()` internally; remove or correct that stale module-header claim.
- AQ-SPEED-01 — low — Execution speed — no timing budget is declared; this review measured three green 85-target `hooks:selftest` runs at approximately 65–69 seconds across absent, matching, and differing live-state conditions, and the prior full `hooks:verify` record is 87.802 seconds. No unbounded nested-loop recomputation was observed; declare a CI budget only if timing drift should be detected.
- AQ-COGNITIVE-01 — low — Readability — Sonar cognitive complexity was not measured because neither ESLint nor `eslint-plugin-sonarjs` is installed; the smallest optional analyzer is local ESLint with `eslint-plugin-sonarjs` at threshold 15.
- AQ-DRY-01 — low — DRY — duplicate-line density was not measured because `jscpd` is not installed; manual review confirmed the qualifying 80-target `package.json`/`BASELINE_TARGETS` clone is intentional independent drift evidence, so no remedy is indicated unless the operator changes that guard contract.
- AQ-MAINTAINABILITY-01 — low — Maintainability — Visual Studio rebased MI was not measured because Halstead Volume inputs and a compatible analyzer are absent; the smallest optional analyzer is a local TypeScript report emitting Halstead Volume, cyclomatic complexity, and LOC.
- AQ-COMPLEXITY-01 — low — Complexity, nesting, function size, and signature width — manual counts put the changed-function maximum at cyclomatic 9 for `readUnitSpec` (base 1, one catch, three conditional expressions, two `if` statements, and two short-circuit disjunctions), maximum nesting 3, maximum changed/new function body 28 physical lines, and maximum 3 parameters, within thresholds 10, 4, 50, and 3; no remedy is indicated.
- AQ-DEADCODE-01 — low — Dead code and churn — reference checks found every new helper and file consumed, both restored `context-embed.ts` path imports used, no new dependency, and no unused changed export or representable state; no remedy is indicated.
- AQ-MARKDOWN-01 — low — Agent Markdown — changed docs retain one H1, introduce no heading skip, preserve machine-parsed lifecycle text, and the long reference index has a contents section. The pre-existing long overview/architecture/validation references without contents sections were not created by this diff; no diff-scoped remedy is indicated.
- AQ-SURFACE-01 — low — Surface-specific bands — CSS, HTML/accessibility, web-performance, and Python measures are not applicable to this TypeScript, JSON, and Agent Markdown diff.

### Quality Self-Check

Assessed changed-file inventory: `.claude/hooks/infrastructure/enforcement/rules/context-embed.ts`, `.claude/hooks/tests/fixtures/spec-root-probe.ts`, `.claude/hooks/tests/test-context-embed-top-level-subroutine.ts`, `.claude/hooks/tests/test-hooks-selftest-hermeticity.ts`, `.claude/hooks/tests/test-lock-ownership.ts`, `.claude/hooks/tests/test-spec-sandbox-paths.ts`, `.claude/docs/reference-index.md`, and both phase `plan.md` files. TypeScript files use Tier 1 because the sidecar defines no TypeScript-specific Tier-2 band; the index and plans use Agent Markdown. The change adds no dependency; the probe remains consumed by `test-spec-sandbox-paths`, the context-embed regression exercises the rule-local path contract, and the hermeticity scanner consumes the test tree plus its explicit construction-proof allowlist. Measurement used `git diff --numstat`, `rg` reference searches, manual decision-point/line/nesting counts, `bun run hooks:typecheck`, focused preloaded tests, timed `hooks:selftest`, timed `hooks:verify`, and before/after SHA-256 tree digests.

- AQ-COMPLEXITY-01 — low — Complexity, nesting, function size, and signature width — manual changed-function counts put `readUnitSpec` at cyclomatic 9 (base 1; catch; three conditional expressions; two `if` statements; two short-circuit disjunctions), with every other changed function lower; maximum lexical nesting is 2, maximum changed function body is 28 physical lines, and maximum declared parameters is 3, within thresholds 10, 4, 50, and 3 (McCabe/NIST and sidecar rules). No remedy is indicated.
- AQ-COGNITIVE-01 — low — Readability — Sonar cognitive complexity was not measured because neither ESLint nor `eslint-plugin-sonarjs` is installed; the smallest optional analyzer is local ESLint with `eslint-plugin-sonarjs` at threshold 15.
- AQ-DRY-01 — low — DRY — duplicate-line density was not measured because `jscpd` is absent; manual clone inspection found no new family meeting both 100 tokens and 10 lines after the context-embed invocation fixture was consolidated. The pre-existing package/baseline target clone remains intentional guard evidence. No required remedy is indicated.
- AQ-MAINTAINABILITY-01 — low — Maintainability — Visual Studio rebased MI was not measured because no installed analyzer emitted Halstead Volume; the smallest optional analyzer is a local TypeScript metrics report emitting Halstead Volume, cyclomatic complexity, and LOC.
- AQ-DEADCODE-01 — low — Dead code and churn — `rg` reference checks found every new helper consumed, `context-embed.ts` now uses both restored path imports, and no export, dependency, or representable state was added. The tracked concurrent-writer fixture is reused rather than rewritten/deleted. No remedy is indicated.
- AQ-SPEED-01 — low — Execution speed — no timing budget is declared; the final repaired 85-target `hooks:selftest` chain completed green in 77.018 seconds and the final full `hooks:verify` in 87.802 seconds on this Windows host. Manual hot-loop review found no unbounded nested-loop recomputation; declare a CI budget only if the operator wants timing drift to gate later work.
- AQ-MARKDOWN-01 — low — Agent Markdown — the changed index and plans retain one H1, do not skip heading levels, and preserve machine-parsed paths and lifecycle vocabulary; the long reference index already has a contents section. No new prose contradiction remains after anchor refresh.
- AQ-SURFACE-01 — low — Surface-specific bands — CSS, HTML/accessibility, web-performance, and Python measures are not applicable to this TypeScript and Agent Markdown repair diff.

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

- `.claude/hooks/infrastructure/paths.ts` — `specBaseDir`, `resolveSpecRelative`, `resolveRepoPathField`, `businessDir`, `rootSpecDir`, `workspaceSpecDir`, `workspaceSpecRelative`, `resetWorkspaceCache`, `setTestSpecRoot`, and `resetTestSpecRoot` carry the canonical production-default and test-root seam.
- `.claude/hooks/validation/validate-handoff-schema.ts` — `HandoffValidationContext.resolveEffectivePhases`, `createHandoffValidationContext`, `resolveHandoffPhaseContext`, and `validateHandoffSchema` carry the injected fixture boundary while production defaults to `readEffectivePhases`.
- `.claude/hooks/infrastructure/phase-actor.ts` — `readEffectivePhases`, `readEffectivePhaseSnapshot`, and the pure parse/compose helpers carry effective-phase resolution.
- `.claude/hooks/infrastructure/enforcement/rules/context-embed.ts` — `readUnitSpec` preserves the rule-local rooted-repository convention and delegates only `.spec` paths to `resolveRepoPathField`.
- `.claude/hooks/tests/harness/spec-sandbox-preload.ts`, `state-fixtures.ts`, and `run-hook.ts` — per-command sandbox installation, typed fixture seeding, and child-process propagation; `STATE_PATH` derives from `rootSpecDir`.
- `.claude/hooks/tests/test-spec-sandbox-paths.ts` and `fixtures/spec-root-probe.ts` — isolated production-default assertion, intentional-failure containment, setter/reset restoration, and child propagation.
- `.claude/hooks/tests/test-hooks-selftest-hermeticity.ts` — recursive filesystem-construction classifier, explicit construction-proof allowlist, adversarial red fixtures, logical-data allowance, and child-env audit.
- `.claude/hooks/tests/test-handoff-schema-delta.ts`, `test-handoff-schema-subroutine-contracts.ts`, `test-effective-phases.ts`, and `test-fixture-consumer-state-isolation.ts` — registered injected/sandboxed state cases with canonical blueprint identity and runtime mismatch preservation.
- `.claude/hooks/tests/test-context-embed-top-level-subroutine.ts` and `test-lock-ownership.ts` — sandboxed rule and lock regressions, including rooted non-marker unit-spec resolution and an explicit preload requirement for the unregistered lock test.
- `package.json` — the 85-target `hooks:selftest` preload chain and fail-fast `hooks:verify` composition.
- `.claude/docs/framework-overview.md` (`Verification`), `.claude/docs/architecture.md` (`Verification`), `.claude/docs/validation.md` (`Static Contract Gates`), and `.claude/docs/reference-index.md` (`Hooks, Validation, And Enforcement`) — the current ownership and guard contract.

## Doc/Code Tensions

- **Review re-grounding resolved.** Live code now matches the refreshed anchors: `resolveHandoffPhaseContext` uses the injected context, `run-hook.ts` and the migrated state tests use the sandbox seam, and the reference index contains dedicated rows for every repair surface relied on here.
- **Context-embed path convention resolved.** `readUnitSpec` preserves the established `/ = repo root` convention for non-`.spec` unit paths while delegating only `.spec` paths to the sandbox-aware resolver; the rooted non-marker regression proves the distinction.
- **Recursive audit found an unregistered live-state construction.** `test-lock-ownership.ts` was outside the package chain but inside the recursive guard scope; it now derives state from `rootSpecDir`, creates the sandbox directory, documents the required preload invocation, reuses its tracked child fixture, and is indexed.
- **Static-classification limit remains explicit.** The source guard recognizes the supported filesystem-reaching construction families and proves each with adversarial red text, while logical handoff strings remain allowed; redirection-by-construction remains the primary guarantee for dynamically assembled destinations.
- **Wider `require.main` inventory remains intentional.** The package wiring assertion preserves direct-entry preload execution for every registered target, including the two currently registered gated files, without claiming the five unregistered files execute in the lane.

## Addendum Log

- 2026-07-17: Review cycle 2 (agent Codex, LLM GPT-5): no blocking findings remain; all four prior finding groups and the three-condition V1 matrix were re-verified. Nine advisory disclosures recorded, including one actionable low stale-comment observation; cognitive complexity, duplicate density, and Maintainability Index were not measured. Composed issue state holds at C-ready, merge-ready awaiting operator approval.
- 2026-07-17: Review-repair implementation completed the Codex high/medium fixes and Claude bookkeeping amendment; the original Stage 3.1 C5 red-test inventory was not captured before migration removed the pre-fix behavior, so no retrospective result is claimed. Final repaired V4 evidence: 85-target `hooks:selftest` green in 77.018 seconds, full `hooks:verify` green in 87.802 seconds, no declared timing budget, and control-root `.spec` digest `E2A9EF70882B4583312F709A77FB697BC85C3F5615CA7967BB15F4FB2EF0B024` unchanged before and after verification. Quality Self-Check refreshed for the repair diff and independent QA passed the promoted high/medium findings.
- 2026-07-17: Review cycle 1 (agent Codex, LLM GPT-5): four required fixes added; 8 advisory disclosures recorded; cognitive complexity, duplicate density, and Maintainability Index were not measured. Composed issue state remains C-fix.

- 2026-07-17: Scaffold created at issue import; awaiting planning synthesis.
- 2026-07-17: Implementation synthesis — both positions plus rebuttals merged: Codex's Bun preload delivery adopted (registered `require.main` gates vacuate under dynamic import) with Claude's per-command-flag/no-bunfig constraint; env-var transport (independently derived by both) canonical with Codex's required typed setter/reset; `resolveRepoPathField` `.spec` branch and recursive `harness/` coverage added to the seam and migration boundary; Claude's C5-first sequencing retained with Codex's hermetic-reproduction qualification; Codex's byte-identical `.spec` verification and data-vs-construction scan distinction adopted; Claude's `.temp/` sandbox fallback dropped as inert. All forks closed; awaiting operator approval.
- 2026-07-17: Review cycle 1 (agent Claude, LLM Claude Fable 5): implementation independently re-verified green across all `hooks:verify` lanes with live `.spec` byte-identical; one required fix (missing execution bookkeeping incl. C5 record), 1 advisory item, cognitive complexity/MI not measured. Issue state C-ready -> C-fix.
- 2026-07-17: Review cycle 2 (agent Claude, LLM Claude Fable 5): all required fixes from both reviewer subsections verified repaired on live surfaces; independently ran the last open V1 condition (matching active blueprint) — typecheck and 85-target selftest green, live `.spec` byte-identical; V1 checked. 1 advisory item retained (no declared timing budget); cognitive complexity/MI still not measured. Merge-ready, awaiting operator approval; phase holds at C-ready.
