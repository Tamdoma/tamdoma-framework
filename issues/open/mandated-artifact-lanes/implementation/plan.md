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

- [x] Extract `decideSpecPath(normalizedPath, workspace: string | null)` (explicit-workspace core) from `validateSpecPath`; keep `validateSpecPath(filePath)` as the `activeWorkspace()` wrapper with byte-identical runtime behavior (`.claude/hooks/validation/validate-spec-path.ts`).
- [x] Add `SkillOutputType = 'artifact' | 'log'` and `outputType: SkillOutputType | null` to `SkillInfo` and `SkillContract`; parse `fm['output-type']` once in `skillInfoFromFrontmatter`; invalid or absent values are non-authorizing; the parse-failure fallback constructor sets `outputType: null` explicitly (`.claude/hooks/infrastructure/skill-registry.ts`, `.claude/hooks/types/contracts.ts`).
- [x] Add an exact-name registry lookup (no alias resolution) for the log lane, preserving `getSkillByName` for its current consumers.
- [x] Gate: `bun run hooks:typecheck` green; `test-path-security-golden.ts` verdict parity.

### Phase 1 — Defect C (allowlist entry)

- [x] Add the `orchestrator/resume-state\.md` pattern inside the existing `runtimePrefixes` loop beside the `(state|decisions)` pattern, `extractAgent: () => null`, covering both root and workspace prefixes.
- [x] Fixtures via the phase-0 core with injected workspace (no `activeWorkspace()` mutation): workspace + root resume-state ALLOW; `orchestrator/state.md` still ALLOW; bogus `orchestrator/foo.md` BLOCK; traversal BLOCK.
- [x] Verify `validate-yaml-frontmatter` still schema-checks the permitted write (validation order preserved).

### Phase 2 — Defect D (contract-bound log lane)

- [x] Add a canonical log-path parser to `validate-orchestrator-work.ts` returning `{ category, skillName } | null` for exactly the two canonical shapes; the legacy workspace `<category>/logs/` alternate remains blocked.
- [x] In the `logs` branch of `isSkillOutputPath`: on parse success, lazily perform the exact-name lookup and allow only when the entry exists, `entry.category === category` (canonical categories only), and `entry.outputType === 'log'`; every other outcome retains the `orchestrator-write` block with an extended why-not message.
- [x] Document in-code as structural contract authorization, not caller identity (Lens `integration-write-non-canonical.ts` wording).
- [x] Fixtures: valid owner ALLOW; unknown skill BLOCK; alias-in-path BLOCK; category mismatch BLOCK (including `logs/admin/...` vs `administration`); malformed path BLOCK; `output-type: artifact` skill BLOCK; malformed-frontmatter skill BLOCK; legacy shape BLOCK; deliverables/qa/browser-automation verdicts unchanged.
- [x] Confirm `admin-create-resume-state` Step 5's log path (post-normalization) passes with no spawn confirmation; `test-hook-runtime-overhead.ts` stays green.

### Phase 3 — Reachability validator (depends on phase 0 only)

- [x] Add the two consumer-less `produces` entries (`resume_state_path`, `workspace_state_path`) with `[workspace]` placeholders to `admin-create-resume-state/SKILL.md`; confirm inertness in the producer-consumer scan (consumer filter).
- [x] Create `validate-write-lane-reachability.ts`: pure `checkSkillWriteLanes(contracts, laneEvaluator)` core; materialize only `[workspace]`/`[project]` to fixed path-safe fixture values, reject any residual placeholder as `DECLARATION_UNMATERIALIZABLE`; violation codes for allowlist rejection, missing direct-log contract, and the authority-only dead end (typed result, not inferred metadata); evaluate every `produces` entry with `output_path_pattern` plus one canonical log probe per `outputType === 'log'` skill; `scanLiveWriteLaneReachability()` injects the exported phase-0/phase-2 decision functions — no re-encoded regexes.
- [x] Create `test-write-lane-reachability.ts`: red/green fixtures against pre-patch lane logic; declaration-inventory assertion (deleting either `produces` entry turns the suite red); one live-repository assertion; workspace-active fixture via the injected core.
- [x] Wire the suite into `hooks:selftest` (reaches `framework:verify` via `hooks:verify`).

### Phase 4 — Bash lane (depends on phase 0 only)

- [x] Two-seam YAML validator fix first: distinguish "no schema mapped" (allow) from "mapped schema failed to load" (block with the original schema/path error); remove the partial-parser fallback in favor of the installed `js-yaml`; mapped-load-failure fixture; `_schema_version` gate, legacy-compat, and field rules untouched (`.claude/hooks/validation/validate-yaml-frontmatter.ts`).
- [x] New pure classifier module in the validation folder, consumed by `pretool-bash-astro-init.ts` between `runEnforcement` and the scaffolding gate; split with `splitShellSegments`; recognize redirection (`>`, `>>`), heredoc targets, `tee`, `cp`, `mv`; resolve destinations through the phase-0 core.
- [x] Schema-bound targets: validate reconstructable literal content with the hardened `validateYamlFrontmatter`; block schema-bound `cp`/`mv` unconditionally (TOCTOU — direct callers to Write/Edit); allow copy/move to non-schema-bound permitted destinations on path verdict.
- [x] Block recognized `.spec/` mutations with unresolvable destination or content as `spec-bash-write-unresolved`; opaque-block nested interpreters (`powershell`/`pwsh -Command` and similar) whose argument text mentions `.spec/`; commands with no `.spec/` signal unaffected.
- [x] Convert the hook's stdin-parse and outer-catch fail-open paths to structured blocks in the same edit, using the new required-input reader.
- [x] Fixture matrix: Write-parity ALLOWs (resume-state/state/log targets), bogus orchestrator BLOCK, traversal and compound bypass BLOCK, schema-invalid literal content BLOCK, schema-bound copy BLOCK, opaque mutation BLOCK, nested interpreter without `.spec/` ALLOW, ordinary and non-mutating `.spec/` commands ALLOW.

### Phase 5 — Audit and fail-closed sweep

- [x] Add the discriminated required-input reader (error-preserving) beside `readHookStdinJson`; convert `index.ts`, `pretool-task.ts`, and `pretool-skill.ts` (Bash hook converted in phase 4); observational hooks keep the nullable reader; spawned malformed-stdin/module-error tests.
- [x] Extend `test-hook-syntax.ts`: parse `settings.json` hook commands, substitute `$CLAUDE_PROJECT_DIR`, assert every script resolves — derived from settings, not `CRITICAL_HOOKS`.
- [x] Run the phase-3 scan as the audit instrument over the live registry; separately sweep mandatory-write prose language for undeclared paths; reconcile trivial gaps into `produces`, seed non-trivial contradictions.
- [x] Normalize the four inventoried `logs/admin/...` surfaces to `logs/administration/...`: `admin-apply-framework-update/SKILL.md` (line ~295), `admin-factory-update/SKILL.md` (line ~114), `mini-blueprint-plan.md` (line ~126), `test-resume-state-contract.ts` recovery fixture (line ~132); assert the exact resume-handoff log path through `preWriteValidation`.
- [x] Enumerate every intentionally fail-open PostToolUse path as a recorded per-hook decision.

### Phase 6 — Docs and full verification

- [x] `validation.md`: reachability gate doctrine, structural-lane semantics, Bash boundary residue (unrecognizable mutations), fail-closed posture, consumer-less `produces` meaning.
- [x] `skill.schema.yaml`: `produces`/`key` description updates for the mandate use.
- [x] `reference-index.md`: per-file rows for `validate-spec-path.ts`, `validate-orchestrator-work.ts`, `validate-yaml-frontmatter.ts`, and the new validator/suite.
- [x] Framework-update report surface (`admin-apply-framework-update`): Bash guard, fail-closed posture, new log lane, contract-surface log-path normalizations, harness-owned residue named.
- [x] Verification chain: `bun run hooks:typecheck`; new suite directly; `bun run hooks:selftest`; `bun run hooks:verify`; `bun run framework:verify`.

### Promoted Quality Repairs — 2026-07-15

- [x] `AQ-COMPLEXITY-01` — reduce the changed `preWriteValidation` and `pretool-task.ts` `main` functions out of the above-15 hard band without changing their validation order or fail-closed behavior.
- [x] `AQ-COMPLEXITY-02` — reduce the changed `runTests`, `suggestCorrection`, `decideTarget`, `parseHookStdin`, and `skillInfoFromFrontmatter` functions to the at-most-10 band while preserving their current contracts and fixtures.

### Quality Self-Check

Assessed inventory: TypeScript implementation surfaces `.claude/hooks/index.ts`, `infrastructure/hook-logger.ts`, `infrastructure/skill-registry.ts`, `pretool/pretool-bash-astro-init.ts`, `pretool/pretool-skill.ts`, `pretool/pretool-task.ts`, `types/contracts.ts`, `validation/validate-orchestrator-work.ts`, `validation/validate-spec-path.ts`, `validation/validate-yaml-frontmatter.ts`, new `validation/classify-spec-bash-mutation.ts`, and new `validation/validate-write-lane-reachability.ts`; TypeScript verification surfaces `tests/test-browser-path-policy-hooks.ts`, `tests/test-hook-syntax.ts`, `tests/test-resume-state-contract.ts`, and new `tests/test-write-lane-reachability.ts`; Agent Markdown surfaces `.claude/docs/reference-index.md`, `.claude/docs/validation.md`, six changed `SKILL.md` files (`admin-activate-partner`, `admin-apply-framework-update`, `admin-create-resume-state`, `admin-factory-update`, `admin-select-blueprint`, `arch-create-analytics-config`), and `.claude/workflow/orchestrator/mini-blueprint-plan.md`; contract/wiring surfaces `.claude/schemas/skill.schema.yaml`, regenerated `.claude/workflow/skill-dependencies.yaml`, and `package.json`; workflow evidence is this plan. Direct dependency relationships created are registry output metadata → orchestrator log decision/reachability scan, explicit spec-path core → Write wrapper/Bash classifier/reachability scan, YAML schema decision → Write/Bash, required stdin reader → four enforcement adapters, and both new validators → the new selftest suite/package chain. Tier-2 bands: TypeScript uses Tier 1 plus host checks, Agent Markdown uses the Agent Markdown band, and YAML/JSON/issue workflow evidence has no additional Tier-2 numeric band. Measurement used a TypeScript compiler-AST script over changed implementation files for McCabe decisions, lexical nesting, physical function lines, and declared parameters; `git diff --numstat`, `rg` reference checks, file line counts, `bun pm ls`, `git diff --check`, and the repository timing fixture supplied the remaining evidence.

C-fix protocol refresh: the classifier now uses one quote-preserving tokenizer and one simple-command resolver for mutation/interpreter recognition, plus one terminator-aware copy/move operand parser. The hook boundary shares one raw-object parse while keeping observational parsing permissive and required parsing strict. No new file, dependency, export, schema value, or enforcement pipeline was added.

- AQ-COMPLEXITY-01 — high — Complexity — after operator promotion, the compiler-AST McCabe scan measured `preWriteValidation` at 4 and `pretool-task.ts` `main` at 5 versus the at-most-10 band; their extracted decision helpers measure 4–9, so the prior 31/16 exceedances are resolved without changing validation order or fail-closed behavior.
- AQ-COMPLEXITY-02 — medium — Complexity — after operator promotion, the same scan measured `runTests` 3, `suggestCorrection` 1, `decideTarget` 4, `parseHookStdin` 1, and `skillInfoFromFrontmatter` 1 versus the at-most-10 band. Current command/input helpers other than the separately recorded advisories remain at 10 or below, so every promoted soft-band exceedance remains resolved.
- AQ-COMPLEXITY-03 — medium — Complexity — the modified async CLI entrypoint remains at McCabe 11 versus the advisory threshold 10; smallest optional remedy: extract manual-versus-hook dispatch. This item was not operator-promoted.
- AQ-COMPLEXITY-04 — medium — Complexity — `firstUnquotedShellOperator` remains at McCabe 11 versus the advisory threshold 10; smallest optional remedy: extract quote/escape state transition. This item was not operator-promoted.
- AQ-COMPLEXITY-05 — medium — Complexity — the current compiler-AST scan measured new `copyMoveArguments` at McCabe 14 versus the advisory threshold 10, with nesting 4, 32 physical lines, and one parameter; smallest optional remedy: extract pre-terminator target-directory option recognition. This item was not operator-promoted.
- AQ-FUNCTION-SIZE-01 — low — Function size — the promoted complexity extraction reduced `preWriteValidation`, Task `main`, and syntax `runTests` to 21, 29, and 29 physical lines. Remaining changed functions above 50 lines are `buildValidSpecPatterns` 207, Bash `main` 65, Skill `main` 53, `decideSkillOutputPath` 58, `decideSpecPath` 61, and `validateYamlFrontmatter` 60 versus the 50-line advisory threshold; no size item was promoted.
- AQ-NESTING-01 — low — Nesting — the AST scan found maximum changed/new lexical control-flow depth 4 versus the threshold 4; no exceedance.
- AQ-PARAMS-01 — low — Signature width — no new or signature-modified function exceeded 3 declared parameters; no exceedance.
- AQ-COGNITIVE-01 — low — Cognitive complexity — not measured because no Sonar-compatible analyzer is installed (`bun pm ls` found none); the smallest optional analyzer is `eslint-plugin-sonarjs` using its published algorithm.
- AQ-DRY-01 — low — Duplication — changed-line duplicate density was not measured because no `jscpd`-class analyzer is installed; manual diff inspection found no clone family meeting both 100 tokens and 10 lines and no re-inlined single-source constant. Supported-command consumers share `simpleCommand()`, and required/observational readers share the raw parse/mapping helpers. The smallest optional analyzer is `jscpd` scoped to the changed files.
- AQ-MAINTAINABILITY-01 — low — Maintainability index — not measured because Halstead Volume inputs were not produced and no installed analyzer supplies the Visual Studio rebased formula; the smallest optional analyzer is a TypeScript Halstead/MI reporter.
- AQ-DEADCODE-01 — low — Dead code — `rg` reference checks found consumers for every new export, file, union member, and schema field; `hooks:typecheck` and the selftest load the new files, so no unused changed surface was found.
- AQ-CHURN-01 — low — Churn and clones — `git diff --numstat` plus manual relationship review found no full-file clone, re-inlined constant, information-free comment, or unowned shadow pipeline; the single-production-caller pure parsers/deciders are explicit fixture seams required by the plan.
- AQ-ELEGANCE-01 — low — Elegance — the changed design passes focused and full hook tests, exposes shared decisions instead of regex copies, and adds no parallel enforcement pipeline; no Beck/Ousterhout red flag was found in the diff.
- AQ-SPEED-01 — low — Execution speed — no numeric runtime budget is declared; `test-hook-runtime-overhead.ts` remains green at 7/7, the expanded write-lane suite passes 18/18, and the new loops are bounded linear scans. The missing declared budget is the advisory item.
- AQ-AGENT-MARKDOWN-01 — low — Agent Markdown — all changed skill bodies remain under 500 lines (maximum 319), `validation.md` is 107 lines, and `mini-blueprint-plan.md` is 150 lines; the 602-line pre-existing `reference-index.md` remains a sectioned lookup index rather than an always-loaded skill body. No heading-level or duplicated-authority defect was found in the changed prose.
- AQ-NONAPPLICABLE-01 — low — Surface bands — Python, CSS, HTML/accessibility, and Web Performance are not applicable to this TypeScript/YAML/Agent-Markdown diff.


## Review Addendum

### Independent QA Review — 2026-07-15

Disposition: **accepted; no blocking findings remain.** The two implementation defects from the first pass are fixed, and the placeholder concern is non-applicable to the live `.spec` policy boundary.

1. **Resolved — direct-log reachability now exercises both ordered Write decisions.** The canonical probe is date-valid (`2026-07-15-fixture.md`), and exported `evaluateLiveWriteLaneProbe()` requires `decideSpecPath()` before `decideSkillOutputPath()`. Focused fixtures independently prove path-allowlist rejection and missing direct-log-contract rejection, while the live scan remains green.
2. **Closed as non-applicable — non-`.spec` placeholders do not require materialization by this validator.** Non-`.spec` destinations never enter the `.spec` allowlist and are reachable regardless of placeholder values. The only live example is an existing satellite-network handoff path with domain-owned `[network_id]`/`[site_id]` placeholders. Treating those as `DECLARATION_UNMATERIALIZABLE` would broaden this issue into unrelated contract drift; residual-placeholder materialization remains correctly scoped to `.spec` paths that require a concrete policy decision.
3. **Resolved — generated producer ownership is unique.** The blueprint declaration now uses `blueprint_workspace_state_path`; `workspace_state_path` remains owned by `admin-create-resume-state`. Regenerated `skill-dependencies.yaml` contains both entries, and the live registry fixture asserts unique keys plus exact expected ownership.

Final focused verification: `bun run hooks:typecheck` green; `bun .claude/hooks/tests/test-write-lane-reachability.ts` 15/15; `git diff --check` green. Prior QA evidence remains green for path security (8/8), producer-consumer bindings (6/6), runtime overhead (7/7), and the reported full `hooks:selftest`/`hooks:verify`/`framework:verify` chain. The Quality Self-Check counts remain reproducible; no AQ correction is required.

### Review - Claude

- Last review date: 2026-07-15
- Checked by agent: Claude
- Checker LLM: claude-fable-5 (Claude Code session)
- Addendum authored by: Claude
- Issue state: C-fix
- Merge readiness: not yet merge-ready
- Summary: The implementation matches the six-phase brief on every inspected surface and the verification chain re-ran green in this review; one required capture gap remains — two contract-affecting audit reconciliations are recorded neither in `## Doc/Code Tensions` nor in the framework-update consumer surface.

#### Fix Checklist
- [x] Record the two undocumented contract-affecting audit reconciliations (Judge Synthesis items 4/9 route contract-surface changes into the consumer update surface; the grounding contract requires divergences captured in `## Doc/Code Tensions` in the discovering pass).
  - [x] Add a `## Doc/Code Tensions` entry in `implementation/plan.md` covering (a) the agent-deliverable pattern broadening `(?:\.[a-z0-9]+|/.+)?` in both the workspace and root deliverable patterns of `.claude/hooks/validation/validate-spec-path.ts` — a live `.spec` allowlist behavior change (e.g. `deliverables/architecture/ia/<project>.md` now allows) required so `arch-create-ia`'s declared `[project].md` probe materializes to a permitted path — and (b) the `[project_slug]` → `[project]` placeholder normalization across the six `arch-create-analytics-config/SKILL.md` `produces` patterns, required because only `[workspace]`/`[project]` materialize in the reachability scan.
  - [x] Extend the `### Enforcement Changes` list in `.claude/skills/admin-apply-framework-update/SKILL.md` to name both changes (deliverable filenames with extensions are now permitted `.spec` writes; `arch-create-analytics-config` output patterns use the canonical `[project]` placeholder — a consumer-visible contract surface).

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

- AQ-COMPLEXITY-01 — high — Complexity — `preWriteValidation` remains above the 15 hard band (implementer-recorded AST McCabe 31, baseline 30); this review reproduced the counting method manually on `decideTarget` in `classify-spec-bash-mutation.ts` (11, matching the recorded soft-band value), so the recorded counts stand; smallest remedy remains extracting the YAML fatal-gate decision. Not promoted.
- AQ-DRY-01 — low — DRY — `classifySpecBashMutation` encodes the recognized mutation-form set twice: through the `mutationTargets` recognizers (redirection regex plus `tee`/`cp`/`mv`) and again in the separate `unresolvedMutation` regex `(?:tee|cp|mv)\s|(?:>>|>)`; a form added to one encoding but not the other silently reclassifies. Smallest remedy: derive the unresolved check from the same recognizer list. Changed-line duplicate density was not measured (no `jscpd`-class analyzer installed); no ≥100-token/10-line clone family was observed manually.
- AQ-COGNITIVE-01 — low — Cognitive complexity — not measured by this review; no Sonar-compatible analyzer is installed. Smallest optional analyzer: `eslint-plugin-sonarjs`.
- AQ-MAINTAINABILITY-01 — low — Maintainability index — not measured by this review; Halstead Volume inputs were not produced. Smallest optional analyzer: a TypeScript Halstead/MI reporter.
- AQ-SPEED-01 — low — Execution speed — no declared numeric timing budget exists; `test-hook-runtime-overhead.ts` passed inside the re-run `hooks:selftest`, and the lazy exact-name lookup in `decideSkillOutputPath` keeps ordinary Writes off the registry scan (verified by reading the `logs`-matcher gate). The missing declared budget is the advisory item.

### Review - Codex

- Last review date: 2026-07-15
- Checked by agent: Codex
- Checker LLM: GPT-5
- Addendum authored by: Codex
- Issue state: C-fix
- Merge readiness: not yet merge-ready
- Summary: Focused checks and a fresh `framework:verify` are green, but three uncovered boundary defects remain: leading shell assignments bypass supported command/interpreter classification, structurally malformed hook payloads fail open, and `cp`/`mv` option parsing ignores `--`.

#### Fix Checklist

- [x] High — Resolve the executable after leading POSIX assignment words in `.claude/hooks/validation/classify-spec-bash-mutation.ts`; Phase 4 and the prior command-position repair require literal `cp`/`mv`/`tee` mutations and opaque interpreter execution to remain classified. `FOO=1 /bin/cp source.txt .spec/workspaces/website/orchestrator/foo.md`, assignment-prefixed `tee`, and `FOO=1 python -c ...` currently return ALLOW, including through the spawned Bash hook.
  - [x] Reuse one quote-preserving simple-command resolver for mutation commands and interpreter detection, skipping only syntactically leading assignment words before basename matching.
  - [x] Add pure and spawned regressions for unquoted and quoted assignment-prefixed mutators and actual interpreter execution, plus canonical and non-mutating controls.
- [x] High — Make `readRequiredHookStdinJson()` validate the hook protocol shape at the shared boundary instead of treating every syntactically valid JSON value as trusted `HookStdinData`. All four enforcement entrypoints currently exit 0 for `{}`, `42`, a non-string `tool_name`, or a selected `tool_input` that is not an object, contradicting Phase 5 and `validation.md`'s fail-closed malformed-input contract.
  - [x] Reject non-object roots, missing/non-string tool names, and non-object selected inputs with specific preserved errors while retaining established alias precedence.
  - [x] Add spawned regressions across Write/Edit, Task/Agent, Skill, and Bash; preserve nullable observational behavior and valid tool-less `UserPromptSubmit` handling.
- [x] Medium — Honor the `--` option terminator in `cp`/`mv` parsing. `cp -- --target-directory .spec/workspaces/website/orchestrator/foo.md output.txt` only reads the `.spec` path but is misclassified as a write because `targetDirectoryOption()` continues parsing options after `--`.
  - [x] Treat every post-terminator token as an operand, including dash-prefixed filenames, while preserving real pre-terminator target-directory enforcement.
  - [x] Add pure and spawned ALLOW regressions for post-terminator operands plus BLOCK controls for real pre-terminator target-directory forms.

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

- AQ-COMPLEXITY-03 — medium — Complexity — a fresh TypeScript compiler-AST decision-point scan measured the modified async CLI entrypoint at `.claude/hooks/index.ts:212` at McCabe 11 versus the advisory threshold 10; smallest remedy: extract manual-versus-hook dispatch into a single-purpose decision helper.
- AQ-COMPLEXITY-04 — medium — Complexity — the same compiler-AST scan measured new `firstUnquotedShellOperator` at McCabe 11 versus the advisory threshold 10, with maximum nesting 3, 22 physical lines, and one parameter; smallest remedy: extract the quote/escape state transition.
- AQ-FUNCTION-SIZE-01 — low — Function size — compiler-AST physical-line measurement found changed functions above 50 lines: `buildValidSpecPatterns` 207, Bash `main` 65, Skill `main` 53, `decideSkillOutputPath` 54, `decideSpecPath` 61, and `validateYamlFrontmatter` 56 versus the 50-line advisory threshold; smallest optional remedy: extract only along existing decision sections.
- AQ-COGNITIVE-01 — low — Cognitive complexity — not measured because `bun pm ls` found no Sonar-compatible analyzer; smallest optional analyzer: `eslint-plugin-sonarjs` using its published algorithm.
- AQ-DRY-01 — low — Duplication — changed-line duplicate density was not measured because `bun pm ls` found no `jscpd`-class analyzer; manual diff review found no clone family meeting both 100 tokens and 10 lines and no re-inlined single-source constant. Smallest optional analyzer: `jscpd` scoped to the changed files.
- AQ-MAINTAINABILITY-01 — low — Maintainability index — not measured because Halstead Volume inputs were not produced and no installed analyzer supplies the Visual Studio rebased formula; smallest optional analyzer: a TypeScript Halstead/MI reporter.
- AQ-SPEED-01 — low — Execution speed — no numeric timing budget is declared; `Measure-Command` ran `test-hook-runtime-overhead.ts` (7 fixtures) in 213.52 ms, and the changed classifier/reachability loops are bounded linear scans without nested recomputation. The smallest remedy is declaring a timing budget if one is operationally required.

No threshold was exceeded for changed/new nesting (maximum 3 versus 4) or new/signature-modified parameter width (maximum 3 versus 3). Reference and verification loading found no unused new export, file, union member, or schema field; no shadow pipeline or qualitative elegance defect was found beyond the blocking findings. Agent Markdown stayed within its applicable bands except the pre-existing sectioned 602-line lookup index; Python, CSS, HTML/accessibility, and Web Performance bands are not applicable to this diff.

### Independent QA Repair Review — 2026-07-15

Disposition: **accepted; no blocking findings remain.** The assessed inventory matches the implementation diff, and the repair diff is confined to the reviewed hook decisions, adapters, tests, update surface, and this plan.

1. **Claude capture item verified.** `## Doc/Code Tensions` records both the deliverable-pattern broadening and analytics placeholder normalization, while `admin-apply-framework-update` names both under `### Enforcement Changes`.
2. **Codex Bash and accounting items verified.** Pure and spawned-hook fixtures block compact/file-descriptor redirection, separate/long/attached `cp`/`mv` target-directory forms, and execution flags after benign options for the PowerShell, Python, shell, and Node interpreter families. Canonical equivalents retain their expected verdicts, and the syntax suite reports 34/34.
3. **Promoted quality repairs reproduced.** A TypeScript compiler-AST McCabe scan measured `preWriteValidation` 4, Task `main` 5, `runTests` 3, `suggestCorrection` 1, `decideTarget` 4, `parseHookStdin` 1, and `skillInfoFromFrontmatter` 1; new Bash helpers remain at or below 8. Direct diff review confirmed validation order, fail-closed Task behavior, stdin alias precedence, registry frontmatter semantics, and suggestion ordering are preserved.
4. **Quality evidence sampled.** `git diff --name-only bca76dba` matches the 29-file assessed inventory; `rg` found consumers for the new exports; no new clone family or shadow pipeline was observed. Cognitive complexity, duplicate density, and maintainability index remain honestly not measured because `bun pm ls` exposes no Sonar-compatible, `jscpd`-class, or Halstead/MI analyzer; the stated optional analyzers remain appropriate.

Independent focused verification: `bun run hooks:typecheck` green; `bun .claude/hooks/tests/test-write-lane-reachability.ts` 16/16; `bun .claude/hooks/tests/test-hook-syntax.ts` 34/34; attached `-t`, option-prefixed interpreter, and clustered-option reproductions block; `git diff --check` green. The implementer's reported full `hooks:selftest`/`hooks:verify`/`framework:verify` chain remains green.

### Independent QA Protocol C-fix Review — 2026-07-15

Disposition: **accepted; no blocking findings remain.** QA reproduced and closed one final quoted-whitespace assignment tokenizer edge, then verified all three Codex findings end to end.

1. Assignment-aware `cp`/`mv`/`tee` and real nested-interpreter execution block in pure and spawned paths, including assignment values containing quoted whitespace; canonical and non-mutating controls allow.
2. Required readers reject malformed protocol roots, tool names, and selected inputs across all four enforcement entrypoints. Alias precedence, the nullable observational reader, and valid tool-less `UserPromptSubmit` behavior remain compatible.
3. Copy/move parsing treats every token after `--` as an operand while retaining enforcement for real pre-terminator target-directory forms.

Independent verification: `hooks:typecheck` green; write-lane reachability 18/18; hook syntax 34/34; path security 8/8; runtime overhead 7/7; reference-index drift rows empty; fresh full `framework:verify` exit 0; `git diff --check` green apart from line-ending notices.

## Regression Checklist

- [x] `validateSpecPath` runtime verdicts unchanged for all pre-existing paths (`test-path-security-golden.ts` green after phase 0).
- [x] Unknown `orchestrator/` paths still BLOCK after phase 1; schema validation still fires on permitted writes.
- [x] Deliverables, QA, and browser-automation output paths keep current verdicts after phase 2; ordinary Write latency unchanged (`test-hook-runtime-overhead.ts`).
- [x] Alias paths, legacy log shape, `admin` category paths, artifact-typed skills, unknown skills, and malformed-frontmatter skills all BLOCK on the log lane.
- [x] Producer-consumer binding scan unaffected by the consumer-less `produces` entries.
- [x] `_schema_version` strict gate and legacy-compat YAML behavior unchanged after the two-seam fix.
- [x] Non-`.spec/` Bash commands and non-mutating `.spec/` mentions unaffected by the classifier.
- [x] Observational PostToolUse hooks retain fail-open behavior.
- [x] Full chain green: `hooks:typecheck`, new suite, `hooks:selftest`, `hooks:verify`, `framework:verify`.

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
- `.claude/hooks/types/index.ts` — `HookStdinData` post-boundary non-null protocol contract.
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
4. The live `.spec` validator's known-category fallback omitted canonical `administration` even though both registry and path prefix maps use that category; the implementation added `administration` to the existing fallback so canonical admin logs can pass both ordered Write decisions.
5. The bounded prose audit found two precise direct-Write mandates absent from structured declarations: root `.spec/schema.md` (`admin-select-blueprint`) and `.spec/shared/infrastructure/partner.yaml` (`admin-activate-partner`). Both were resolved with exact allowlist entries plus consumer-less `produces`; connector-owned destinations assembled inside scripts remain the documented static Bash boundary rather than being claimed as PreToolUse-covered.
6. `settings.json` already uses `$CLAUDE_PROJECT_DIR` command targets while two browser-policy hook assertions still expected legacy relative command strings; the settings-derived topology check confirmed the live commands, and the stale assertions were normalized to that existing configuration.

7. The activation audit also broadened both workspace and root deliverable filename patterns in `validate-spec-path.ts` so declared paths ending in an extension can pass, and normalized six `arch-create-analytics-config` declarations from unsupported `[project_slug]` to canonical `[project]`. These contract-affecting reconciliations are captured here and now named in the framework-update `### Enforcement Changes` consumer surface.
8. `validation.md` states that literal redirection, `cp`/`mv`, and nested interpreters mentioning `.spec/` receive Bash-lane enforcement, but the reviewed classifier allowed supported spellings including compact `>`, file-descriptor `1>`, `cp -t`, and `node -e` to target a forbidden orchestrator path. Resolved term: these were recognized supported-form bypasses, not the documented statically assembled-destination residue; the classifier and pure/spawned fixtures now close each reviewed form.
9. `validation.md` claims that literal `tee`/`cp`/`mv` mutations receive Bash-lane enforcement and that commands with no `.spec/` mutation are unaffected, while the reviewed classifier permitted path-qualified executables and later `tee` destinations to bypass the guard and treated a non-executed interpreter token as opaque execution. These were supported-command classification defects, not the documented dynamically assembled-destination residue; the prior C-fix resolves executable basenames at command position, evaluates every non-option `tee` destination, and limits interpreter detection to the command executable, with pure and spawned regressions for both sides of the doctrine.
10. Leading POSIX assignment words previously occupied the executable position in command parsing. Resolved by the shared quote-preserving simple-command resolver used by both supported mutation commands and nested interpreters.
11. `readRequiredHookStdinJson()` previously validated JSON syntax without protocol shape. Resolved by strict root/tool/input validation at the shared boundary while preserving observational nullable behavior.
12. Copy/move option parsing previously continued past `--`. Resolved by one terminator-aware operand parse that preserves post-terminator dash-prefixed filenames and real pre-terminator target-directory enforcement.

## Addendum Log

- 2026-07-15: Scaffold created at issue import.
- 2026-07-15: Implementation synthesis — merged both independent positions plus one rebuttal round each into the six-phase execution brief; all deltas closed (exact-name lookup, lazy two-shape log lane, canonical `administration` with four-surface normalization, explicit `outputType: null` fallback, two-seam YAML hardening, typed authority dead end with separate prose audit, discriminated required reader with `test-hook-syntax.ts` extension, framework-update report as consumer surface); no operator decision remains; awaiting approval.
- 2026-07-15: Implementation pass — completed the six execution phases, reconciled the bounded activation-audit gaps, ran focused and full hook verification, and refreshed the advisory Quality Self-Check before independent QA.
- 2026-07-15: Independent QA closure — confirmed the direct-log conformance fix and unique generated producer ownership, closed non-`.spec` placeholder materialization as outside the validator's runtime scope, marked the evidenced plan and regression items complete, and accepted the implementation with no blocking findings.
- 2026-07-15: Contract review — Claude (claude-fable-5): re-ran `hooks:typecheck`, the reachability suite (15/15), `hooks:verify`, and `framework:verify` (all green); one required fix (capture of the deliverable-pattern allowlist broadening and `[project_slug]` → `[project]` normalization in Doc/Code Tensions plus the framework-update Enforcement Changes); 5 advisory items, 2 dimensions not measured (cognitive complexity, MI).
- 2026-07-15: Review - Codex — checked by agent Codex; checker LLM GPT-5; addendum authored by Codex; found two required fixes, composed with Claude's existing open item to C-fix; advisory items=7; measurement gaps=cognitive complexity, duplicate density, maintainability index.
- 2026-07-15: Implementation repair pass — closed the Claude/Codex review findings, promoted and resolved `AQ-COMPLEXITY-01`/`AQ-COMPLEXITY-02`, and reran focused plus full framework verification before independent QA.
- 2026-07-15: Independent QA repair closure — reproduced every Claude/Codex repair and both promoted complexity reductions, caught and closed attached `-t` plus option-prefixed interpreter bypasses during QA, reran focused hook checks, and accepted the repair pass with no blocking findings.
- 2026-07-15: C-fix consult addendum update — reconciled the latest Codex review findings into the authoritative control-root plan and sharpened the repair contract around one shared simple-command resolver, strict hook-protocol boundary validation, and terminator-aware copy/move operand parsing; no advisory item was promoted.
- 2026-07-15: C-fix implementation pass — closed the three open Codex findings with assignment-aware command resolution, strict required hook-protocol parsing, and terminator-aware copy/move operands; expanded the write-lane suite to 18/18.
- 2026-07-15: Independent QA protocol C-fix closure — caught and closed the quoted-whitespace assignment edge, verified focused suites and reference-index drift, and accepted the repair after a fresh full `framework:verify` run.
