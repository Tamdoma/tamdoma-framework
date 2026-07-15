# Implementation Plan

## Inherited Intent Snapshot

- **Requested change:** Make framework-mandated artifacts writable through framework-permitted lanes: unblock the `resume-state.md` write (Defect C), give `output-type: log` direct-executed skills a reachable log lane (Defect D), close the Bash lane, and add a blocking conformance check so no mandated output path can ever again lack a permitted write lane.
- **Execution outcome sought:** `admin-create-resume-state` completes a compact-boundary park end-to-end — artifact write, state park, and log emission — with no hook bypass and no unobtainable operator confirmation; `framework:verify` fails whenever any skill's mandated output path is unwritable under the live hook set.
- **Why this implementation matters now:** The compact-boundary park is a data-loss-prevention mandate whose only lane is blocked today; a recent hook-resolution hardening activated previously dormant guards, so more latent guard/contract contradictions may surface for consumers.
- **Constraints and exclusions:** Complete the allowlist, never weaken it; grant lanes, never evade them; `skill-registry.ts` path normalization out of scope; no consumer-app remediation; all operator locks and synthesis resolutions in `planning/plan.md` `## Constraints And Locked Decisions` bind this plan verbatim.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Concretely: two new validators, zero new enforcement pipelines, zero new schema primitives, zero new update-notes subsystems; everything else extends existing decisions, suites, and surfaces.
- **Execution trigger:** Operator approval of this implementation synthesis (`I-synth` → `I-ready`).

## Implementation Scope

Six dependency-ordered phases executing planning Workstreams 1–6. Phases 0–2 are sequential (each consumes the previous phase's exports); phases 3 and 4 both depend on phase 0 but not on each other; phases 5–6 close. The live Write/Edit validators supply reusable pure policy decisions; hook entrypoints remain thin adapters.

## Non-Goals

Inherited unchanged from `planning/plan.md`: no weakening of `.spec/` validation; no skill-side workarounds or bypasses; no caller-identity claim for the log lane; no native PowerShell grammar; no global fail-closed conversion of observational PostToolUse hooks; no new schema primitives; no `skill-registry.ts` path-normalization fix; no consumer-app remediation. Added at implementation synthesis: no `admin` category alias (canonical `administration` only); no rewrite of `validate-yaml-frontmatter.ts` beyond its two fail-open seams; no parallel hook-topology test suite; no second skill-metadata reader outside the registry.

## Judge Synthesis

Both consultants converged on the full skeleton — six ordered slices, pure-core extraction from `validateSpecPath`, typed `outputType` parsed once in the registry, an exact two-shape log parser, injected deciders in the reachability scan, `splitShellSegments` reuse, extension of existing suites, and the framework-update report as the consumer surface. Every delta was closed inside the single rebuttal round; no operator decision remains. Adjudications:

1. **Log-lane registry lookup is exact-name only (Codex).** `getSkillByName` deliberately resolves `aliasMap` entries and returns the canonical skill tagged `resolvedFromAlias` (verified live at synthesis). Claude's proposed direct use of it would authorize an alias embedded in a log path, contradicting the locked exact-registry-name boundary. The lane uses an exact-only lookup (or explicitly rejects `resolvedFromAlias`); an alias-path BLOCK fixture is mandatory; the alias-aware helper is preserved untouched for its current consumers.
2. **Lookup timing is lazy (Claude, accepted by Codex).** `hooks:selftest` runs `test-hook-runtime-overhead.ts`, each hook invocation is a fresh process, and the registry's 5s cache TTL amortizes nothing across processes. The registry scan runs only after a `logs/` path matcher fires — never on ordinary writes.
3. **Only the two canonical log shapes authorize (Claude, accepted by Codex).** `isSkillOutputPath` currently matches three shapes; the parser resolves exactly the two the spec-path allowlist names — workspace `logs/<category>/<skill>/...` and root `<category>/logs/<skill>/...` — and the legacy workspace `<category>/logs/` alternate stays blocked unconditionally, with a regression fixture.
4. **Canonical category is `administration`; the drift is repaired, not aliased (Codex, sharpened by Claude).** `PREFIX_TO_CATEGORY` maps `admin` → `administration` in both the registry and the spec-path validator, while four live surfaces use `logs/admin/...`. Authorization uses only the canonical registry category. The audit normalizes all four surfaces — two consumer-visible contract surfaces (`admin-apply-framework-update/SKILL.md`, `admin-factory-update/SKILL.md`) plus `mini-blueprint-plan.md` and the `test-resume-state-contract.ts` fixture — and the contract-surface normalizations also enter the consumer update surface. This resolves planning Tension #8.
5. **Registry parse-failure fallback sets `outputType: null` explicitly (Claude, accepted by Codex).** The degraded `SkillInfo` constructor grants no lane; a malformed-frontmatter fixture proves it.
6. **YAML validator hardening is in scope, bounded to two seams (Codex, bounded by Claude).** `loadSchema` currently collapses a mapped-schema load failure into `null` and `validateYamlFrontmatter` then allows as if no schema were mapped; the module also falls back to a hand-rolled partial parser despite `js-yaml` being a declared dependency. Fix exactly these two seams — distinguish "no schema mapped" (allow) from "mapped schema failed to load" (block with the original error), and use the installed parser directly. `_schema_version` gating, legacy-compat mode, and field-rule semantics are untouched. Without this, the Bash lane's content parity is fail-open.
7. **The reachability scan stays declaration-driven; authority is a typed result, not inferred metadata (Codex).** The registry retains neither `user-invocable` nor `disable-model-invocation`, so the scan cannot infer execution mode. Permanent predicate: every `outputType === 'log'` contract must have its direct canonical lane, and every declared `output_path_pattern` must pass the injected path decision. The authority-only dead end (Defect D shape) is modeled as a typed violation code with fixtures, and the bounded prose-mandate audit runs separately — a registry scan cannot discover undeclared prose.
8. **Fail-closed input boundary is a discriminated required reader; topology check extends `test-hook-syntax.ts` (Codex, guarded by Claude).** `readHookStdinJson` discards the parse error; a new error-preserving required reader serves exactly the four enforcement-bearing PreToolUse entrypoints (`index.ts`, `pretool-task.ts`, `pretool-skill.ts`, `pretool-bash-astro-init.ts`), while the nullable reader remains for observational hooks. The settings-to-script resolution check extends `test-hook-syntax.ts` and derives its target list by parsing `settings.json` with `$CLAUDE_PROJECT_DIR` substitution — independent of the hand-maintained `CRITICAL_HOOKS` array.
9. **Consumer update surface is the existing framework-update report (Codex, adopted by Claude).** `admin-apply-framework-update` already owns the consolidated changes-applied/skipped/manual-attention log; extend it, no new notes file.

## Deliverables

- Patched `validate-spec-path.ts`: resume-state allowlist pattern plus an extracted pure explicit-workspace decision core with the runtime wrapper byte-compatible.
- Registry extension: `SkillOutputType = 'artifact' | 'log'`, `outputType: SkillOutputType | null` on `SkillInfo`/`SkillContract`, parsed once in `skillInfoFromFrontmatter`, `null` on the parse-failure fallback; an exact-name lookup for the log lane.
- Contract-bound direct log lane in `validate-orchestrator-work.ts`: two-shape canonical parser, lazy exact-name registry lookup, category equality, `outputType === 'log'`.
- Two consumer-less `produces` entries on `admin-create-resume-state` (`orchestrator/resume-state.md`, workspace `orchestrator/state.md`) using existing `output_path_pattern` placeholders.
- New `.claude/hooks/validation/validate-write-lane-reachability.ts` (pure core + `scanLiveWriteLaneReachability()` with injected deciders, four violation codes including `DECLARATION_UNMATERIALIZABLE` and the authority dead end) and `.claude/hooks/tests/test-write-lane-reachability.ts`, wired into `hooks:selftest`.
- Pure Bash `.spec/` mutation classifier (validation-folder module) called from `pretool-bash-astro-init.ts`; `spec-bash-write-unresolved` diagnostic; schema-bound copy/move blocking; opaque nested-interpreter blocking.
- Hardened `validate-yaml-frontmatter.ts` (two seams only) with a mapped-load-failure fixture.
- Discriminated required-input reader in `hook-logger.ts`-adjacent infrastructure; four enforcement entrypoints converted to structured BLOCK diagnostics.
- `test-hook-syntax.ts` extended with settings-to-script resolution.
- Activation-audit results: four `logs/admin/...` surfaces normalized to `logs/administration/...`, prose-mandate reconciliation, non-trivial contradictions seeded as follow-up issues, fail-open PostToolUse inventory recorded.
- Docs: `validation.md` doctrine, `skill.schema.yaml` descriptions, `reference-index.md` rows, framework-update report surface.

## Risks

- **Write-path latency regression (phase 2).** Registry scan on the Write path could trip `test-hook-runtime-overhead.ts` or slow every write. Mitigation: lookup only after a `logs/` matcher fires; the overhead test is the regression gate.
- **Alias or legacy-shape lane leak (phase 2).** Alias-resolving lookup or a sloppy parser could authorize paths outside the locked boundary. Mitigation: exact-name lookup, two-shape parser, dedicated alias-path and legacy-shape BLOCK fixtures.
- **Category drift producing a false green (phases 2/5).** Probing `administration` while real handoffs emit `admin` would pass the scan and still block the skill. Mitigation: normalize all four inventoried surfaces; assert the exact resume-handoff log path through `preWriteValidation`.
- **Deleting declarations erasing scan coverage (phase 3).** Mitigation: declaration-inventory assertion fails if either resume/state `produces` entry disappears; scan and inventory are separate assertions.
- **Schema-loader fail-open defeating Bash parity (phase 4).** Mitigation: the two-seam YAML fix lands inside phase 4 with a mapped-load-failure fixture before parity is claimed.
- **Shell classification over/under-blocking (phase 4).** Mitigation: positive form-specific recognition, per-segment testing, ALLOW cases as first-class fixtures, `spec-bash-write-unresolved` reserved for recognized mutations with a literal `.spec/` signal; unrecognizable-mutation residue recorded in doctrine.
- **Fail-closed conversion breaking Bash on malformed harness input (phases 4/5).** Mitigation: structured diagnostics name the exact failure and remediation; the static resolution selftest ships in the same release; rollout notes flag the posture change; PostToolUse observers stay fail-open.
- **Extraction refactor regression (phase 0).** Mitigation: phase 0 changes no behavior by construction; `test-path-security-golden.ts` plus phase-1 fixtures guard verdict parity.

## Ordered Execution Structure

### Phase 0 — Foundations (pure cores, no behavior change)

- [ ] Extract `decideSpecPath(normalizedPath, workspace: string | null)` (explicit-workspace core) from `validateSpecPath`; keep `validateSpecPath(filePath)` as the `activeWorkspace()` wrapper with byte-identical runtime behavior (`.claude/hooks/validation/validate-spec-path.ts`).
- [ ] Add `SkillOutputType = 'artifact' | 'log'` and `outputType: SkillOutputType | null` to `SkillInfo` and `SkillContract`; parse `fm['output-type']` once in `skillInfoFromFrontmatter`; invalid or absent values are non-authorizing; the parse-failure fallback constructor sets `outputType: null` explicitly (`.claude/hooks/infrastructure/skill-registry.ts`, `.claude/hooks/types/contracts.ts`).
- [ ] Add an exact-name registry lookup (no alias resolution) for the log lane, preserving `getSkillByName` for its current consumers.
- [ ] Gate: `bun run hooks:typecheck` green; `test-path-security-golden.ts` verdict parity.

### Phase 1 — Defect C (allowlist entry)

- [ ] Add the `orchestrator/resume-state\.md` pattern inside the existing `runtimePrefixes` loop beside the `(state|decisions)` pattern, `extractAgent: () => null`, covering both root and workspace prefixes.
- [ ] Fixtures via the phase-0 core with injected workspace (no `activeWorkspace()` mutation): workspace + root resume-state ALLOW; `orchestrator/state.md` still ALLOW; bogus `orchestrator/foo.md` BLOCK; traversal BLOCK.
- [ ] Verify `validate-yaml-frontmatter` still schema-checks the permitted write (validation order preserved).

### Phase 2 — Defect D (contract-bound log lane)

- [ ] Add a canonical log-path parser to `validate-orchestrator-work.ts` returning `{ category, skillName } | null` for exactly the two canonical shapes; the legacy workspace `<category>/logs/` alternate remains blocked.
- [ ] In the `logs` branch of `isSkillOutputPath`: on parse success, lazily perform the exact-name lookup and allow only when the entry exists, `entry.category === category` (canonical categories only), and `entry.outputType === 'log'`; every other outcome retains the `orchestrator-write` block with an extended why-not message.
- [ ] Document in-code as structural contract authorization, not caller identity (Lens `integration-write-non-canonical.ts` wording).
- [ ] Fixtures: valid owner ALLOW; unknown skill BLOCK; alias-in-path BLOCK; category mismatch BLOCK (including `logs/admin/...` vs `administration`); malformed path BLOCK; `output-type: artifact` skill BLOCK; malformed-frontmatter skill BLOCK; legacy shape BLOCK; deliverables/qa/browser-automation verdicts unchanged.
- [ ] Confirm `admin-create-resume-state` Step 5's log path (post-normalization) passes with no spawn confirmation; `test-hook-runtime-overhead.ts` stays green.

### Phase 3 — Reachability validator (depends on phase 0 only)

- [ ] Add the two consumer-less `produces` entries (`resume_state_path`, `workspace_state_path`) with `[workspace]` placeholders to `admin-create-resume-state/SKILL.md`; confirm inertness in the producer-consumer scan (consumer filter).
- [ ] Create `validate-write-lane-reachability.ts`: pure `checkSkillWriteLanes(contracts, laneEvaluator)` core; materialize only `[workspace]`/`[project]` to fixed path-safe fixture values, reject any residual placeholder as `DECLARATION_UNMATERIALIZABLE`; violation codes for allowlist rejection, missing direct-log contract, and the authority-only dead end (typed result, not inferred metadata); evaluate every `produces` entry with `output_path_pattern` plus one canonical log probe per `outputType === 'log'` skill; `scanLiveWriteLaneReachability()` injects the exported phase-0/phase-2 decision functions — no re-encoded regexes.
- [ ] Create `test-write-lane-reachability.ts`: red/green fixtures against pre-patch lane logic; declaration-inventory assertion (deleting either `produces` entry turns the suite red); one live-repository assertion; workspace-active fixture via the injected core.
- [ ] Wire the suite into `hooks:selftest` (reaches `framework:verify` via `hooks:verify`).

### Phase 4 — Bash lane (depends on phase 0 only)

- [ ] Two-seam YAML validator fix first: distinguish "no schema mapped" (allow) from "mapped schema failed to load" (block with the original schema/path error); remove the partial-parser fallback in favor of the installed `js-yaml`; mapped-load-failure fixture; `_schema_version` gate, legacy-compat, and field rules untouched (`.claude/hooks/validation/validate-yaml-frontmatter.ts`).
- [ ] New pure classifier module in the validation folder, consumed by `pretool-bash-astro-init.ts` between `runEnforcement` and the scaffolding gate; split with `splitShellSegments`; recognize redirection (`>`, `>>`), heredoc targets, `tee`, `cp`, `mv`; resolve destinations through the phase-0 core.
- [ ] Schema-bound targets: validate reconstructable literal content with the hardened `validateYamlFrontmatter`; block schema-bound `cp`/`mv` unconditionally (TOCTOU — direct callers to Write/Edit); allow copy/move to non-schema-bound permitted destinations on path verdict.
- [ ] Block recognized `.spec/` mutations with unresolvable destination or content as `spec-bash-write-unresolved`; opaque-block nested interpreters (`powershell`/`pwsh -Command` and similar) whose argument text mentions `.spec/`; commands with no `.spec/` signal unaffected.
- [ ] Convert the hook's stdin-parse and outer-catch fail-open paths to structured blocks in the same edit, using the new required-input reader.
- [ ] Fixture matrix: Write-parity ALLOWs (resume-state/state/log targets), bogus orchestrator BLOCK, traversal and compound bypass BLOCK, schema-invalid literal content BLOCK, schema-bound copy BLOCK, opaque mutation BLOCK, nested interpreter without `.spec/` ALLOW, ordinary and non-mutating `.spec/` commands ALLOW.

### Phase 5 — Audit and fail-closed sweep

- [ ] Add the discriminated required-input reader (error-preserving) beside `readHookStdinJson`; convert `index.ts`, `pretool-task.ts`, and `pretool-skill.ts` (Bash hook converted in phase 4); observational hooks keep the nullable reader; spawned malformed-stdin/module-error tests.
- [ ] Extend `test-hook-syntax.ts`: parse `settings.json` hook commands, substitute `$CLAUDE_PROJECT_DIR`, assert every script resolves — derived from settings, not `CRITICAL_HOOKS`.
- [ ] Run the phase-3 scan as the audit instrument over the live registry; separately sweep mandatory-write prose language for undeclared paths; reconcile trivial gaps into `produces`, seed non-trivial contradictions.
- [ ] Normalize the four inventoried `logs/admin/...` surfaces to `logs/administration/...`: `admin-apply-framework-update/SKILL.md` (line ~295), `admin-factory-update/SKILL.md` (line ~114), `mini-blueprint-plan.md` (line ~126), `test-resume-state-contract.ts` recovery fixture (line ~132); assert the exact resume-handoff log path through `preWriteValidation`.
- [ ] Enumerate every intentionally fail-open PostToolUse path as a recorded per-hook decision.

### Phase 6 — Docs and full verification

- [ ] `validation.md`: reachability gate doctrine, structural-lane semantics, Bash boundary residue (unrecognizable mutations), fail-closed posture, consumer-less `produces` meaning.
- [ ] `skill.schema.yaml`: `produces`/`key` description updates for the mandate use.
- [ ] `reference-index.md`: per-file rows for `validate-spec-path.ts`, `validate-orchestrator-work.ts`, `validate-yaml-frontmatter.ts`, and the new validator/suite.
- [ ] Framework-update report surface (`admin-apply-framework-update`): Bash guard, fail-closed posture, new log lane, contract-surface log-path normalizations, harness-owned residue named.
- [ ] Verification chain: `bun run hooks:typecheck`; new suite directly; `bun run hooks:selftest`; `bun run hooks:verify`; `bun run framework:verify`.

## Review Addendum

None yet.

## Regression Checklist

- [ ] `validateSpecPath` runtime verdicts unchanged for all pre-existing paths (`test-path-security-golden.ts` green after phase 0).
- [ ] Unknown `orchestrator/` paths still BLOCK after phase 1; schema validation still fires on permitted writes.
- [ ] Deliverables, QA, and browser-automation output paths keep current verdicts after phase 2; ordinary Write latency unchanged (`test-hook-runtime-overhead.ts`).
- [ ] Alias paths, legacy log shape, `admin` category paths, artifact-typed skills, unknown skills, and malformed-frontmatter skills all BLOCK on the log lane.
- [ ] Producer-consumer binding scan unaffected by the consumer-less `produces` entries.
- [ ] `_schema_version` strict gate and legacy-compat YAML behavior unchanged after the two-seam fix.
- [ ] Non-`.spec/` Bash commands and non-mutating `.spec/` mentions unaffected by the classifier.
- [ ] Observational PostToolUse hooks retain fail-open behavior.
- [ ] Full chain green: `hooks:typecheck`, new suite, `hooks:selftest`, `hooks:verify`, `framework:verify`.

## Rollout Notes

Docs-plus-update-notes rollout, no warn-only staging (operator-locked). The framework-update report must name: the new Bash `.spec/` guard and its honest boundary; the fail-closed PreToolUse posture (including that malformed harness stdin now blocks with a structured diagnostic instead of silently allowing); the new contract-bound log lane and the canonical `administration` category requirement; the SKILL.md log-path normalizations (consumer-visible contract change); and the harness-owned residue (hook spawn failure semantics are outside framework control).

## Done Means

A compact-boundary park runs end-to-end through permitted lanes on a clean framework checkout, and `framework:verify` permanently guards against any skill mandate whose output path has no permitted write lane — including via Bash — with all fixtures, docs, and update notes landed.

## Grounding Anchors

- `.claude/hooks/index.ts` — `preWriteValidation` ordering (step 0a orchestrator guard, step 2 YAML, step 3 spec-path) that places the log lane and preserves downstream enforcement.
- `.claude/hooks/validation/validate-spec-path.ts` — Defect C allowlist loop; source of the explicit-workspace core; `PREFIX_TO_CATEGORY`.
- `.claude/hooks/validation/validate-orchestrator-work.ts` — `isSkillOutputPath` three-shape matcher; home of the two-shape parser and log lane.
- `.claude/hooks/validation/validate-yaml-frontmatter.ts` — the two fail-open seams (`loadSchema` null-collapse, partial-parser fallback); Bash content oracle.
- `.claude/hooks/infrastructure/skill-registry.ts` — `skillInfoFromFrontmatter`, parse-failure fallback, `getSkillByName` alias resolution (verified at synthesis), `CACHE_TTL_MS`, `PREFIX_TO_CATEGORY`.
- `.claude/hooks/types/contracts.ts` — `ProducesEntry` optional `consumers`; `SkillContract` extension point.
- `.claude/hooks/validation/validate-producer-consumer-bindings.ts` — consumer-filter inertness proof; live-scan shape precedent.
- `.claude/hooks/infrastructure/browser-policy.ts` — `splitShellSegments` literal-text boundary.
- `.claude/hooks/pretool/pretool-bash-astro-init.ts` — classifier insertion point; fail-open conversion targets.
- `.claude/hooks/pretool/pretool-task.ts`, `.claude/hooks/pretool/pretool-skill.ts` — remaining fail-open enforcement entrypoints.
- `.claude/hooks/infrastructure/hook-logger.ts` — `readHookStdinJson` error-discarding contract; required-reader seam.
- `.claude/hooks/tests/test-hook-syntax.ts` — `CRITICAL_HOOKS`/`runTests`; settings-resolution extension home.
- `.claude/hooks/tests/test-resume-state-contract.ts` — recovery fixture `logs/admin/` drift surface.
- `.claude/hooks/infrastructure/enforcement/rules/spawn-gate.ts` — authority-reachability model input.
- `.claude/hooks/infrastructure/enforcement/rules/integration-write-non-canonical.ts` — structural-authority wording precedent.
- `.claude/skills/admin-create-resume-state/SKILL.md` — mandating contract; `produces` promotion target.
- `.claude/skills/admin-apply-framework-update/SKILL.md`, `.claude/skills/admin-factory-update/SKILL.md` — contract-surface `logs/admin` normalization targets; update-report surface.
- `.claude/workflow/orchestrator/mini-blueprint-plan.md` — workspace `logs/admin` normalization target.
- `.claude/schemas/skill.schema.yaml` — `output-type` enum, `produces[].output_path_pattern`.
- `.claude/settings.json` — hook wiring; resolution-selftest input.
- `package.json` — `js-yaml` dependency; `hooks:selftest`/`hooks:verify`/`framework:verify` chain; `test-hook-runtime-overhead.ts` membership.

## Doc/Code Tensions

1. Inherited from planning (Tensions #1–#8 in `planning/plan.md`) — all carried; Tension #8 (admin category drift) is resolved by this plan's phase-5 four-surface normalization with canonical `administration` authorization.
2. `validate-yaml-frontmatter.ts` behaves fail-open for mapped-schema load failures while `validation.md` doctrine presents frontmatter validation as an enforcement gate — repaired by the phase-4 two-seam fix and recorded in the phase-6 doctrine update.
3. `getSkillByName`'s documented role is alias-friendly skill resolution; the log lane requires exact-name authorization — resolved by a separate exact-only lookup rather than changing the existing helper's contract.

## Addendum Log

- 2026-07-15: Scaffold created at issue import.
- 2026-07-15: Implementation synthesis — merged both independent positions plus one rebuttal round each into the six-phase execution brief; all deltas closed (exact-name lookup, lazy two-shape log lane, canonical `administration` with four-surface normalization, explicit `outputType: null` fallback, two-seam YAML hardening, typed authority dead end with separate prose audit, discriminated required reader with `test-hook-syntax.ts` extension, framework-update report as consumer surface); no operator decision remains; awaiting approval.
