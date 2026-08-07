# Implementation Brief

Seed: `issues/open/output-declaration-unrepresentable.md`
Planning brief: `issues/open/output-declaration-unrepresentable/planning/plan.md`

## Inherited Intent Snapshot

**Requested change** — Make the active named workspace artifact root a legal location for deliverable outputs, and make the deliverable requirement reflect the resolved execution target without letting caller-authored posture weaken enforcement.

**Execution outcome sought** — `deliverable_path` and `deliverable_dir` may point beneath `.spec/`, `.temp/`, or the active named workspace artifact root. `log_path` remains restricted to `.spec/` or `.temp/`. Deliverables are optional only for an explicit all-`log-only` selection or, with no selection, a catalog-free `output-type: log` skill. Batch work still requires `deliverable_dir`.

**Why this implementation matters now** — The current validator rejects a framework-authorized named artifact root while also lacking a safe way to represent target-resolved log-only work, forcing handoffs toward fabricated deliverables or false paths.

**Constraints and exclusions** — Preserve containment, named-workspace authority, batch enforcement, existing envelope keys, caller non-authority, and full-envelope/overlay parity. Do not grant global-workspace roots, add a handoff posture field, export private blueprint internals for tests, or broaden this issue into metadata cleanup.

**Complexity posture** — Extract and reuse existing policy and traversal. Verify behavior-preserving extraction before widening policy.

**Execution trigger** — Execute only after the repaired synthesis receives a fresh faithful fidelity audit and the lifecycle advances the issue to `I-ready`.

## Scope

- Share the live named-workspace artifact-root predicate between input-manifest and output validation.
- Make output path validation key-aware through its existing entry point.
- Refine D8 under the same ID after its authorized residual-risk discovery: no-selection skill posture is trusted only when a log skill has no canonical subroutine catalog.
- Mark the four settled sole-log subroutines and author the real `seo-spider-preflight` target.
- Add shipped-blueprint property coverage, update canonical docs/index entries, and refresh checksums.

## Non-Goals

- No global workspace artifact-root support.
- No relaxation for `log_path`, arbitrary repository paths, inactive workspaces, or caller-supplied roots.
- No new `SkillInfo` catalog field, handoff output-mode field, fallback adapter, or duplicate output loop.
- No reclassification of `.claude/skills/dev-build-astro/SKILL.md` and no all-skill metadata audit in this diff.
- No exemption for unresolved catalog-bearing local planning; genuinely log-only work must identify an authored target.
- No unrelated cleanup on shared hook surfaces.

## Inputs Reviewed

- Planning decisions D1-D13 and the planning residual-risk authorization in `planning/plan.md`.
- Both implementation positions and both rebuttal rounds in `implementation/a.md` and `implementation/b.md`.
- `advisory-quality-standards.md`, including TypeScript complexity, duplication, dead-code, Agent Markdown, and execution-speed guidance.
- Configured grounding documents and the live code, tests, blueprint, skill, subroutine, package-script, sandbox-wiring, and checksum surfaces listed below.

## Findings

1. The schema validator computes the correct active named-workspace artifact-root predicate for inputs, but output policy cannot reuse it until D1 extracts it into `path-security.ts`.
2. `validateOutputPathPolicy` already receives the output key from both full-envelope and overlay callers, so D3/D6 need no new caller loop.
3. D8 read as `output-type: log` alone would exempt no-selection phases using catalog-bearing `dev-build-astro`, `test-verify`, and `test-content-quality`. Planning RR1 expressly authorized narrowing D8 when this hazard was found.
4. Recursive canonical `.md` discovery exists privately in the posture scanner while the registry owns target filesystem resolution. A shared registry primitive removes duplication rather than adding a second scanner.
5. The current catalog-free log population is exactly eleven `admin-*` skills. Pinning that inventory makes future widening review-visible but does not claim those labels prove behavior.
6. A new D11 test requires three-part registration: test file, ordered `package.json` `hooks:selftest` append, and the same ordered append to `SANCTIONED_ADDITIONS`.
7. Source and test files are checksum-covered, so checksum generation follows all edits and must be idempotent.

## Judge Synthesis

Both slots converge on the load-bearing rule. A non-empty canonical selection is authoritative and exempts only when every selected target declares `handoff_output_mode: log-only`. With no selection, exemption requires both `output-type: log` and no canonical subroutine `.md` files. Batch enforcement remains unconditional.

The remaining disagreement was migration scope. Slot B requested an audit of all fourteen log declarations and `dev-build-astro` reclassification; Slot A showed neither changes a validator verdict after the catalog guard. This synthesis chooses the minimal implementation: pin the exempt inventory, leave `dev-build-astro` unchanged, and record metadata truthfulness and catalog-bearing log-only authoring as follow-ups.

## Execution Decisions

- **D1-D7:** Extract the message-free active named-workspace artifact-root predicate into `path-security.ts`, reuse it for inputs and outputs, and make the named-root allowance deliverable-key-only with a key-accurate diagnostic.
- **D8 refined under the same ID:** Apply explicit-selection precedence, then a catalog-free log-skill bridge when selection is absent, then unconditional batch enforcement. Catalog presence is framework-owned topology, not output posture.
- **D9-D10:** Add `handoff_output_mode: log-only` only to the four settled subroutines and add `phases/whole-skill-setup` to the shipped preflight declaration and carried handoff contract.
- **D11:** Prove dispatchability from public blueprint resolution and authored phase declarations, not a test-invented target.
- **D12-D13:** Preserve cache-reset discipline and treat sibling shared-surface ordering as an integration check rather than an assumed predecessor.

## Ordered Execution Steps

### W0 — Establish the integration baseline

- [x] Re-read final plans for sibling issues touching `validate-handoff-schema.ts`, `handoff-resolver.ts`, `checksums.json`, or `technical-seo-audit.md`; record the observed merge/rebase order before editing shared surfaces. **Basis: D13.** **Verify:** artifact inspection identifies current sibling dispositions without claiming an unconfirmed predecessor.
- [ ] Run the narrow existing handoff schema, resolver, path-policy, posture, contract, typecheck, and sandbox-wiring tests before edits. **Basis: D1, D12, D13.** **Verify:** command results distinguish baseline failures from regressions.

### W1 — Extract and verify the shared workspace predicate

- [ ] Move the current message-free active named-workspace artifact-root membership logic into `.claude/hooks/infrastructure/path-security.ts` with an injectable resolution root and no validation-layer dependency; make input-manifest validation consume it while preserving its three diagnostics byte-for-byte. **Basis: D1, D2, D5, D12.** **Verify:** `bun run hooks:typecheck` and existing input-manifest/path tests pass before W2.
- [x] Preserve active named scope, manifest identity, normalized bare/leading-slash spellings, exact-root membership, and descendant membership; reject no active workspace, global scope, inactive/other roots, and arbitrary paths. **Basis: D1, D2, D5.** **Verify:** temp-root tests exercise each class through the shared predicate and public input validator.
- [x] Do not add a validation-layer adapter if extraction fails; fix the extraction root cause. **Basis: D1.** **Verify:** dependency inspection shows `path-security.ts` does not import the validation layer and original input tests use the extracted implementation.

### W2 — Make output path policy key-aware

- [x] Extend `validateOutputPathPolicy(value, key)` so every key accepts `.spec/` and `.temp/`, while only `deliverable_path` and `deliverable_dir` additionally accept the active named workspace artifact root. **Basis: D3, D4, D6.** **Verify:** schema and resolver tests accept named-root deliverables and reject named-root `log_path`.
- [x] Preserve the full-envelope loop in `validate-handoff-schema.ts` and overlay loop in `handoff-resolver.ts`; route both through the same policy without unifying callers. **Basis: D6, D13.** **Verify:** equivalent envelope and overlay cases have matching verdicts/errors.
- [x] Replace the output diagnostic with D7 text that states the named artifact root applies only to deliverable keys. **Basis: D7.** **Verify:** `bun .claude/hooks/tests/test-path-security-golden.ts` passes its exact-string assertion.
- [x] Put ambient workspace cases in existing temp-root suites, not the pure golden test: exact root, descendant, bare form, leading slash, other workspace, global workspace, no active workspace, arbitrary path, and `seo/`. **Basis: D2, D3, D5, D6, D12.** **Verify:** the schema-contract and resolver suites pass under the existing sandbox preload.
- [x] Add a cache-order regression that first resolves and warms `activeWorkspace()` for one workspace, then changes the sentinel through the shared fixture seam and checks an output against the replacement workspace; choose opposing roots so omitting the reset would reverse the verdict and fail the test. **Basis: D12.** **Verify:** the case rejects the prior workspace root, accepts the replacement root, and demonstrably fails when its reset call is temporarily removed.
- [x] Use `writeActiveWorkspaceState` / `seedWorkspaceState`, their existing `resetWorkspaceCache()` behavior, or process isolation at every fixture that writes or replaces the activation sentinel. **Basis: D12.** **Verify:** inspect every sentinel-writing fixture in the changed suites; each resets before its first output-path assertion, and no test adds a second cache-reset implementation.

### W3 — Implement fail-closed posture authority

- [x] Extract recursive canonical subroutine `.md` discovery into `subroutine-registry.ts` and make the posture scanner reuse it. Count files recursively, not directory existence; empty directories remain catalog-free and full-tree discovery retains the `_`-prefixed skill/template exclusion. **Basis: D8.** **Verify:** posture tests cover nested files, empty directories, non-Markdown files, and `_`-prefixed skills; code search finds no duplicate scanner.
- [x] Give the primitive an injectable resolution root and export only the smallest API needed by the scanner and validator. **Basis: D8, D12.** **Verify:** call-site search finds both consumers, no unused export, and no new `SkillInfo` field.
- [x] Refine `validateHandoffOutputs` in order: explicit non-empty selection exempts only if every target is `log-only`; no selection exempts only for a resolved catalog-free log skill; `validateBatchOutputs` runs after both branches. **Basis: D8.** **Verify:** the schema matrix covers every branch and malformed selections still fail canonically.
- [x] Pin the catalog-free log inventory as exactly `admin-activate-partner`, `admin-activate-workspace`, `admin-apply-framework-update`, `admin-create-resume-state`, `admin-design-mini-blueprint`, `admin-satellite-approve`, `admin-satellite-help`, `admin-satellite-mark-handoff`, `admin-satellite-reject`, `admin-satellite-resume`, and `admin-satellite-status`; label it membership, not behavior proof. **Basis: D8.** **Verify:** additions, removals, or first catalog files produce an explicit set diff.
- [x] Leave `.claude/skills/dev-build-astro/SKILL.md` unchanged. **Basis: D8.** **Verify:** `git diff -- .claude/skills/dev-build-astro/SKILL.md` is empty for this issue.

### W4 — Author settled targets and preflight selection

- [x] Add `handoff_output_mode: log-only` to `test-audit-technical-seo/subroutines/phases/whole-skill-setup.md` and the three settled `dev-build-astro` batch/finalize subroutines, preserving unrelated machine-parsed frontmatter. **Basis: D9.** **Verify:** posture validation accepts all four and rejects a log-only marker paired with an envelope deliverable key.
- [x] Add `subroutines: [phases/whole-skill-setup]` to `seo-spider-preflight` in `.claude/workspaces/seo/blueprints/technical-seo-audit.md` and carry the identical selection in `technical-seo-audit-preflight-crawl-handoff`. **Basis: D10.** **Verify:** `bun run contracts:verify` reports no continuity error for the row.
- [x] Keep `seo-spider-crawl` target-free and verify its named-root deliverable independently. **Basis: D3, D10.** **Verify:** crawl accepts `deliverable_dir` under `seo/` with no authored crawl selection.

### W5 — Add shipped-blueprint property coverage

- [ ] Add one focused blueprint-output-declaration test that enumerates shipped blueprints through `listAvailableBlueprints()` / `resolveBlueprint()`, derives skill, selection, scope, and root from declarations, uses the existing public phase parser, and delegates output validity to the canonical validator. **Basis: D11.** **Verify:** it neither exports/imports private `validatePlacement`, implements a second parser, nor invents the target it validates.
- [x] Partition shipped blueprint files by `workspace_scope` and, for every named-scope blueprint, assert that its resolved `artifact_root` is accepted by the shared workspace predicate and by the canonical output validator for both deliverable keys. **Basis: D2, D11.** **Verify:** the named partition is exactly 11 files, both `deliverable_path` and `deliverable_dir` pass, and a population change fails with an explicit expected-set/count difference.
- [x] For every named-scope blueprint, activate its resolved workspace and assert that the sentinel-derived legal root equals both the placement-forced `${resolved.workspace_package}/` root and `resolved.artifact_root`, using only public resolution plus the extracted predicate. **Basis: D1, D11.** **Verify:** the assertion fails if placement resolution and ambient output legality disagree; private `validatePlacement` remains unexported.
- [x] Assert the global partition is knowingly excluded under `FU-GLOBAL-ARTIFACT-ROOT`, with the excluded files exactly `_template.md` and `fixture-extension-proof.md`. **Basis: D2, D11.** **Verify:** a newly added global blueprint fails the expected-set assertion instead of silently joining the exclusion.
- [x] Exclude manual/user phases through declared attributes and encode only named sibling skips authorized by D13. **Basis: D11, D13.** **Verify:** every skip is traceable; no catch-all exclusion exists.
- [ ] Register the test as the same ordered append in `package.json` `hooks:selftest` and `SANCTIONED_ADDITIONS`, using the existing sandbox preload. **Basis: D11, D12.** **Verify:** direct execution and `bun run hooks:selftest` pass the exact target-order assertion.

### W6 — Update contract documentation

- [x] Update handoff-schema and input-manifest/invocation contract docs so accepted path classes, the deliverable-key restriction, explicit-selection precedence, the catalog-free bridge, and batch rule match code. **Basis: D2, D3, D4, D7, D8.** **Verify:** targeted search finds no claim that roots apply to `log_path` or that log posture alone exempts catalog-bearing skills.
- [x] Update `.claude/docs/reference-index.md` for the shared predicate, catalog primitive, output policy, and property test without duplicating canonical prose. **Basis: D1, D8, D11.** **Verify:** each changed/new surface has one current row and every path exists.
- [x] Record global artifact-root support as a follow-up, not an available feature. **Basis: D2.** **Verify:** docs explicitly limit support to the active named workspace.

### W7 — Integrity and final gates

- [x] Review changed TypeScript functions against advisory limits: cyclomatic complexity at most 10, cognitive complexity at most 15 if measured, nesting at most 4, body at most 50 lines, and at most 3 parameters unless justified. **Basis: D1, D6, D8, D11.** **Verify:** report repository-tool measurements; otherwise state cognitive complexity was not measured and manually report the other changed-function counts.
- [x] Evaluate the rebased Visual Studio Maintainability Index for each changed production TypeScript function, recording Halstead Volume, cyclomatic complexity, and logical lines used by the formula. Flag a red score (0-9) or a band drop from the pre-change version/closest existing sibling; if the inputs are unavailable, report `not measured` and the reason rather than substituting line count. **Basis: D1, D6, D8.** **Verify:** execution notes include the three formula inputs and 0-100 result for every measured function, or an explicit per-function `not measured` entry.
- [x] Apply Beck's simple-design rules and an Ousterhout red-flag scan to changed production TypeScript: passes tests, reveals intent, contains no duplication, and uses the fewest elements; report qualitative red flags by kind rather than inventing counts. **Basis: D1, D6, D8.** **Verify:** execution notes give a pass/finding for each rule and identify any information hiding, shallow-module, temporal-coupling, or duplicated-policy red flag with its concrete surface.
- [x] Check changed lines for duplicate policy/scanner logic, clone families at least 100 tokens or 10 lines, unused exports, and single-use abstractions. **Basis: D1, D8.** **Verify:** search identifies one workspace predicate and one catalog traversal; typecheck reports no unused production export.
- [x] Validate Agent Markdown: one H1, no skipped headings/bold pseudo-headings, and no unintended changes to frontmatter, identifiers, paths, contract IDs, or locked strings. **Basis: D7, D9, D10.** **Verify:** `bun run contracts:verify` passes and focused diff shows only intended contract edits.
- [x] Record wall times for the property test and full verification; inspect catalog traversal for unbounded nested recomputation or repeated scans. No timing budget exists, so report low/no-budget risk rather than inventing a threshold. **Basis: D8, D11.** **Verify:** execution notes include wall times and the scan call path.
- [ ] Run `bun .claude/hooks/scripts/generate-checksums.ts` after all source, test, contract, package, and index edits. **Basis: D12, D13.** **Verify:** a second generator run produces no diff.
- [ ] Run focused suites, `bun run hooks:typecheck`, `bun run contracts:verify`, and guarded `bun run hooks:verify`; do not add guards or fallbacks inside tests. **Basis: D1-D13.** **Verify:** all commands exit zero and no fixture state remains.

## Concrete Target Surfaces

### Production code

- `.claude/hooks/infrastructure/path-security.ts`
- `.claude/hooks/validation/validate-handoff-schema.ts`
- `.claude/hooks/infrastructure/subroutine-registry.ts`
- `.claude/hooks/validation/validate-subroutine-output-posture.ts`

### Authored contracts

- `.claude/workspaces/seo/blueprints/technical-seo-audit.md`
- `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-setup.md`
- `.claude/skills/dev-build-astro/subroutines/batch/content-extraction-batch.md`
- `.claude/skills/dev-build-astro/subroutines/batch/page-assembly-batch.md`
- `.claude/skills/dev-build-astro/subroutines/finalize/content-extraction-finalize.md`

### Tests, registration, docs, integrity

- `.claude/hooks/tests/test-path-security-golden.ts`
- `.claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts`
- `.claude/hooks/tests/test-handoff-resolver.ts`
- The existing posture-test owner located in W0
- One new focused blueprint output-declaration test under `.claude/hooks/tests/`
- `.claude/hooks/tests/test-hooks-selftest-sandbox-wiring.ts`
- `package.json`
- Canonical handoff and input-manifest/invocation contract docs located in W0
- `.claude/docs/reference-index.md`
- `.claude/hooks/checksums.json`

### Verified without structural rewrite

- `.claude/hooks/infrastructure/handoff-resolver.ts` caller loop
- `.claude/hooks/infrastructure/paths.ts` cache/reset behavior
- `.claude/hooks/infrastructure/blueprint-resolution.ts` public API
- Existing `validateBatchOutputs` behavior

## Regression Sub-Checklists

### Output paths

- [x] `.spec/` and `.temp/` remain valid for every output key. **Basis: D3.** **Verify:** focused schema/resolver cases pass for every key/class pair.
- [x] The active named root is valid only for deliverable keys, in exact-root and descendant, bare and leading-slash forms. **Basis: D2, D3, D5.** **Verify:** temp-root matrix passes.
- [x] Named-root `log_path`, inactive/global/missing roots, and arbitrary repository paths fail. **Basis: D2, D3, D4.** **Verify:** envelope and overlay rejection cases pass.

### Deliverable posture

- [x] Explicit all-log-only selection exempts; mixed, artifact-producing, unresolved, or malformed selection does not. **Basis: D8.** **Verify:** canonical selection matrix passes.
- [x] Catalog-free log `admin-activate-workspace` exempts with no selection; catalog-bearing `test-verify`, `test-content-quality`, and unchanged `dev-build-astro` do not. **Basis: D8.** **Verify:** no-selection matrix passes in fixture roots.
- [x] Adding a nested canonical `.md` to a catalog-free log skill revokes exemption; an empty directory or non-Markdown file does not. **Basis: D8.** **Verify:** mutation-style fixture cases pass.
- [x] Batch always requires `deliverable_dir`. **Basis: D8.** **Verify:** existing exact batch failure remains.

### Blueprint and posture contracts

- [x] All four D9 markers pass posture validation and no other subroutine changes. **Basis: D9.** **Verify:** posture suite and focused diff pass.
- [x] Preflight declaration and carried selection match; crawl stays target-free. **Basis: D10.** **Verify:** continuity and blueprint contract tests pass.
- [ ] D11 uses shipped declarations/public resolvers and fails when a dispatchable shipped phase cannot form a compliant output declaration. **Basis: D11.** **Verify:** test review confirms inputs are derived before canonical validation.

## Verification Steps

- [x] Run focused path, schema, resolver, posture, and blueprint tests under the existing preload. **Basis: D1, D3, D8-D12.** **Verify:** every command exits zero.
- [ ] Run `bun run hooks:typecheck`. **Basis: D1, D6, D8, D11.** **Verify:** exit code 0.
- [x] Run `bun run contracts:verify`. **Basis: D9-D11.** **Verify:** exit code 0.
- [ ] Run `bun run hooks:selftest` and sandbox-wiring verification. **Basis: D11, D12.** **Verify:** exit code 0 and target order matches.
- [ ] Run `bun run hooks:verify`. **Basis: D1-D13.** **Verify:** exit code 0 through `run-with-root-state-guard.ts`.
- [ ] Regenerate checksums once more and inspect `git diff --check` plus the focused diff. **Basis: D12, D13.** **Verify:** generator is idempotent, diff check exits zero, and no unrelated/temporary state is attributed to this issue.

## Dependencies and Rollout

1. W1 is a hard gate before W2.
2. W2/W3 establish runtime policy before D9-D10 declarations depend on it.
3. W4 precedes the D11 shipped-blueprint property.
4. W5/W6 precede checksums.
5. Rebase shared sibling surfaces immediately before W7 and rerun focused/full gates.
6. No migration fallback is needed; invalid declarations continue to fail explicitly.

## Acceptance Criteria

1. Named-scope handoffs can declare deliverables under the resolved root, including `seo/`, without allowing root-based logs.
2. Inactive, global, missing, caller-invented, and arbitrary roots remain invalid.
3. Catalog-free log `admin-activate-workspace` may emit only a log with no selection.
4. Catalog-bearing `dev-build-astro`, `test-verify`, and `test-content-quality` still require a deliverable with no selection.
5. Explicit all-log-only selection may omit a deliverable; mixed/artifact-producing selection may not.
6. Batch always requires `deliverable_dir`.
7. SEO preflight carries `phases/whole-skill-setup`; crawl remains target-free and declares its named-root deliverable.
8. The named-scope property proves each resolved artifact root is legal for deliverable keys and equals the sentinel-derived, placement-forced `${workspace_package}/` root; `_template.md` and `fixture-extension-proof.md` are knowingly excluded under `FU-GLOBAL-ARTIFACT-ROOT`, and any new global blueprint fails the expected partition.
9. The dispatchability property derives from public resolution/authored declarations and is registered on all three surfaces.
10. A cache-order regression fails if a previously active workspace leaks into a later output check, and every sentinel-writing fixture uses the shared reset seam or process isolation.
11. Focused tests, advisory quality reporting (including Maintainability Index and Elegance), typecheck, contract verification, full guarded verification, checksum idempotence, and diff integrity pass.

## Follow-Ups

- **FU-GLOBAL-ARTIFACT-ROOT:** Design explicit authority for global workspace artifact roots; D2 excludes them.
- **FU-OUTPUT-TYPE-TRUTHFULNESS:** Audit all `output-type` declarations against the skill template, including whether `dev-build-astro` should be `artifact`. No validator verdict here depends on it.
- **FU-CATALOG-LOG-ONLY-TARGETS:** Author real targets for catalog-bearing phases that genuinely do log-only local work, then mark them `handoff_output_mode: log-only`.

## Done Means

The framework represents named-workspace artifacts and genuine log-only dispatches without trusting caller posture or unresolved catalog-bearing planning; shared predicates/scans have single owners; SEO preflight continuity is explicit; tests derive claims from shipped declarations; docs/checksums match; and guarded verification passes.

## Grounding Anchors

- `.claude/docs/reference-index.md`, `.claude/docs/llm-context.md`, `.claude/docs/framework-overview.md` — configured ownership and vocabulary.
- `.claude/hooks/infrastructure/path-security.ts`, `.claude/hooks/infrastructure/paths.ts` — output policy, active workspace resolution, normalization, cache reset.
- `.claude/hooks/validation/validate-handoff-schema.ts`, `.claude/hooks/infrastructure/handoff-resolver.ts` — envelope and overlay validation.
- `.claude/hooks/infrastructure/subroutine-registry.ts`, `.claude/hooks/validation/validate-subroutine-output-posture.ts` — target resolution and recursive catalog traversal.
- `.claude/hooks/infrastructure/skill-registry.ts` — `outputType` with no catalog field.
- `.claude/hooks/infrastructure/blueprint-resolution.ts`, `.claude/hooks/infrastructure/phase-actor.ts` — public blueprint/phase derivation.
- `.claude/workspaces/seo/blueprints/technical-seo-audit.md`, `.claude/workspaces/seo/manifest.yaml` — named root, phases, contract rows.
- `.claude/skills/_template/SKILL.md`, `.claude/skills/admin-activate-workspace/SKILL.md`, `.claude/skills/dev-build-astro/SKILL.md`, `.claude/skills/test-verify/SKILL.md`, `.claude/skills/test-content-quality/SKILL.md` — posture semantics and boundaries.
- `.claude/hooks/tests/harness/state-fixtures.ts`, `.claude/hooks/tests/harness/temp-project-root.ts` — isolation/cache seams.
- `package.json`, `.claude/hooks/tests/test-hooks-selftest-sandbox-wiring.ts`, `.claude/hooks/scripts/generate-checksums.ts` — registration and integrity.

## Doc/Code Tensions

- The template says artifact work is the deliverable, while live `dev-build-astro` declares log and builds project files. Catalog presence makes this non-load-bearing here; `FU-OUTPUT-TYPE-TRUTHFULNESS` owns correction.
- Current docs describe `.spec/`/`.temp/` outputs but not named-root deliverables or the catalog-free bridge. W6 updates the canonical contract atomically.
- Planning D8 names log posture for no selection, while RR1 authorizes narrowing after artifact-producing references are found. This inventory found them, so D8 retains its ID and gains catalog absence.
- Sibling ordering on shared validators, checksums, and the SEO blueprint remains unsettled. W0/W7 require re-read/rebase rather than an asserted predecessor.
- W0 re-confirmed the live anchors: input artifact-root diagnostics remain in `validateWorkspaceArtifactRoot`, both output callers already pass `outputs.<key>`, and recursive catalog discovery remains private to the posture scanner. The reference index has no `path-security.ts` row and its validator row still describes explicit-selection exemption only; those are W6 documentation/index drift, not W0-W3 scope.
- Sibling integration is observed, not ordered: the final `intra-phase-dependency-undispatchable` plan requests this issue first but is blocked and has no managed worktree, while `unit-execution-mandate-overreach` has uncommitted work on separate runtime code plus shared handoff prose. No merged predecessor is confirmed; preserve the output caller loops, avoid the unit worktree, and regenerate checksums only after later integration.
- W0 baseline passed path-policy (8), input-schema (21), schema/posture (77), resolver (45), contracts, and sandbox-wiring (2). `bun run hooks:typecheck` failed before edits in four `issues/.scripts/lifecycle/` locations: unsupported `replaceAll`, two incompatible `import.meta` module settings, and the unsupported `LoadOptions.maxAliases` property; W1-W7 do not attribute those existing failures to this diff.
- Final guarded verification reproduced those four baseline typecheck errors before reaching changed hook code. Direct focused suites, the 654 ms shipped-blueprint property, contracts, and sandbox wiring passed; full `hooks:selftest` ran for 54.502 s before the unchanged hook-syntax fixture reported that its spawned settings resolver could not resolve `bun` in this environment.
- The checksum generator's hook-file map was stable across consecutive runs, but its `_generated` timestamp changes on every invocation, so byte-for-byte generator idempotence is unrepresentable without changing the out-of-scope generator contract.
- D11 requires a complete dispatchability proof, but the live property filters out canonical target and output-parity failures; `Review - QA` item QA-01 records the reproduced divergence and leaves the affected checklist items open.

### Quality Self-Check

Assessed changed-file inventory: production TypeScript in `.claude/hooks/infrastructure/path-security.ts`, `.claude/hooks/infrastructure/subroutine-registry.ts`, `.claude/hooks/validation/validate-handoff-schema.ts`, and `.claude/hooks/validation/validate-subroutine-output-posture.ts`; TypeScript fixtures in `test-path-security-golden.ts`, `test-handoff-schema-subroutine-contracts.ts`, `test-handoff-resolver.ts`, `test-blueprint-output-declarations.ts`, and `test-hooks-selftest-sandbox-wiring.ts`; the four settled subroutine Markdown files, the technical SEO blueprint, the handoff/input/invocation contract documents, `.claude/docs/input-manifests.md`, `.claude/docs/reference-index.md`, `package.json`, `.claude/hooks/checksums.json`, and this plan. The direct relationships created are one shared workspace predicate consumed by input and output validation, one shared canonical catalog traversal consumed by posture scanning and handoff posture, and one registered shipped-blueprint property test.

Measurement used an ephemeral TypeScript compiler-AST script over the changed production function inventory to count the advisory standard's McCabe decision points, maximum lexical control-flow nesting, physical body lines, and declared parameters; the script was removed after measurement. Results were `workspaceAtResolutionRoot` 7/1/19/1, `isActiveNamedWorkspaceArtifactPath` 4/1/10/2, `validatePathSecurity` 12/2/51/2, `validateOutputPathPolicy` 5/1/15/2, `recursiveMarkdownFiles` 6/4/13/1, `canonicalSubroutineMarkdownFiles` 5/1/15/1, `validateWorkspaceArtifactRoot` 4/1/15/2, `validateSubroutineOutputModes` 4/1/17/3, `hasCatalogFreeLogSkillPosture` 6/1/11/1, `validateHandoffOutputs` 11/1/21/2, and `scanLiveSubroutineOutputPostures` 3/1/12/1, reported as cyclomatic/nesting/body-lines/parameters. A second AST threshold scan found no remaining new-property-test function over complexity 10, nesting 4, body 50, or parameters 3 after input population and phase validation were separated. QA manually reproduced the two complexity exceedances and 51-line size result under the same decision-point rules, and sampled the below-threshold shared predicate, recursive traversal, and revised output-mode function.

- AQ-COMPLEXITY-01 — medium — Complexity — modified `validatePathSecurity` measured 12 (base, five early `if` branches, one loop, its sensitive-pattern `if`, two short-circuits in prefix/relative decisions, and the final `if` plus `&&`) and `validateHandoffOutputs` measured 11 (base, log `if`, posture ternary, missing-output `if` plus two `&&`, mutual-exclusion `if` plus `&&`, and ownership `if` plus two `&&`) against the advisory threshold of 10 (McCabe/NIST); the smallest optional remedies are extracting the accepted-prefix decision and the deliverable-exemption decision, but those advisory reshapes were not promoted over this issue's minimal-diff contract.
- AQ-FUNCTION-SIZE-01 — low — Function size — modified `validatePathSecurity` measured 51 physical body lines from opening through closing brace against the advisory threshold of 50; the same optional accepted-prefix extraction is the smallest remedy.
- AQ-READABILITY-01 — not measured — Cognitive complexity — the installed repository tooling does not include a configured Sonar-compatible cognitive-complexity analyzer; `eslint-plugin-sonarjs` is the smallest optional analyzer, and cyclomatic complexity was not substituted.
- AQ-MAINTAINABILITY-01 — not measured — Maintainability — no installed analyzer produced Halstead Volume, so the Visual Studio rebased Maintainability Index and its required Volume/complexity/logical-line inputs were not fabricated; a compatible Halstead/MI analyzer is the smallest optional measurement path.
- AQ-NESTING-01 — no exceedance — Nesting and signature width — production maximum nesting measured 4 against the threshold of 4 and every changed production function had at most 3 parameters against the threshold of 3.
- AQ-DRY-01 — no exceedance — DRY, clones, and churn — diff and reference inspection found one workspace predicate, one recursive catalog traversal, no re-inlined single-source constant, and no 100-token/10-line clone family created by changed lines; the extraction replaces the posture scanner rather than duplicating it, and QA removed a redundant second canonical-selection resolution from the output-posture path.
- AQ-DEAD-CODE-01 — no exceedance — Dead code — both new production exports have validator/scanner consumers, the new fixture is registered on both required surfaces, no dependency or representable schema state was added, and direct Bun execution compiled every changed test surface; repository-wide typecheck remains blocked by the four baseline lifecycle-script errors above.
- AQ-ELEGANCE-01 — no exceedance — Elegance — focused tests pass, names reveal the active-root and catalog authority, duplicated policy was removed, and the change uses the fewest existing seams; the Ousterhout scan found no new information-hiding, shallow-module, temporal-coupling, or duplicated-policy red flag beyond the existing ambient workspace cache explicitly covered by the reset-order regression.
- AQ-AGENT-MARKDOWN-01 — no exceedance — Agent Markdown — the changed skill, blueprint, and contract surfaces retain one H1, valid heading progression, existing identifiers and machine-parsed keys, and only the four intended posture markers plus one intended phase selection changed frontmatter; `contracts:verify` exited 0 with unrelated backlink-portfolio warnings.
- AQ-EXECUTION-SPEED-01 — low — Execution speed — no timing budget exists; QA reran the shipped-blueprint property in 736 ms, while the prior full selftest reached its unrelated environment failure in 54.502 s and QA's guarded verification reached the baseline typecheck failure in 2.069 s. The live catalog contains 463 Markdown files across 41 skills; 100 in-process traversals took 937.320 ms, or 9.373 ms per scan. Traversal is bounded by the shipped skills tree and has no nested recomputation inside its own walk, though each no-selection handoff performs one catalog scan.

## Review Addendum

### Review - QA

- [ ] **High — QA-01 — D11 dispatchability remains unproved.** `test-blueprint-output-declarations.ts` filters canonical validator errors through `outputPolicyErrors`, so nonexistent selected targets and `subroutine-output-parity-mismatch` do not fail the property. QA temporarily replaced one authored target with a nonexistent target and the test still passed; an unfiltered run exposed 18 shipped impeccable-audit phases whose `<run_root>` declarations cannot satisfy canonical output parity. W5's first item, the D11 regression item, acceptance criterion 9, and Done Means remain open. The smallest repair is an honest complete-handoff assertion with only specifically authorized named skips; do not invent replacement targets or hide output-contract errors.
- [x] **Low — QA-02 — redundant selected-target resolution fixed.** `validateHandoffOutputs` now resolves canonical subroutines once and passes that result to `validateSubroutineOutputModes`; the posture/schema suite passes 89/89 and no policy branch changed.
- [x] Contract/path/posture checks verified: full-envelope and overlay path matrices, active-root isolation, explicit-selection precedence, catalog-free bridge, nested-catalog revocation, unconditional batch enforcement, four posture markers, SEO preflight/crawl continuity, docs/index registration, and unchanged `dev-build-astro/SKILL.md`.
- [x] Cache regression verified negatively: removing the shared helper's reset made the resolver suite fail the prior-root rejection, including the named cache-order case; the helper was restored byte-for-byte.
- [x] Quality evidence sampled: AQ complexity 12/11 and function size 51 were manually reproduced, below-threshold shared/traversal/output-mode functions were sampled, cognitive complexity and Maintainability Index remain honestly unmeasured because no configured analyzer or Halstead/MI package is installed, and the bounded 463-file traversal was timed.
- [ ] Full gates remain blocked: `hooks:typecheck` and guarded `hooks:verify` reproduce only the four pre-existing `issues/.scripts/lifecycle/` errors; full `hooks:selftest` retains the previously observed unchanged `bun` resolution failure. These checklist items stay unchecked.
- [ ] Byte-identical checksum idempotence remains unrepresentable under the unchanged timestamped generator: consecutive runs produced identical 227-entry file maps but different `_generated` values. The checksum-idempotence checklist items stay unchecked.

## Addendum Log

- 2026-08-07 — Scaffolded during portable seed import.
- 2026-08-07 — Round-2 classification identified `IF1-no-selection-posture-authority` and temporarily froze the competing claims.
- 2026-08-07 — **Fork IF1 claims preserved:** Slot A round-1: > audit all fourteen `output-type: log` skills against their live write behavior, correct every false declaration, and record the audit. Slot B round-1: > the skill-level exemption is legal only when the resolved skill is `output-type: log` and has no selectable subroutine catalog.
- 2026-08-07 — **Fork IF1 consequence:** posture alone depends on a drifting coarse label for unresolved catalog-bearing work; catalog absence fails closed but requires log-only catalog-bearing work to author its target.
- 2026-08-07 — **Fork IF1 disposition:** adopt explicit-selection precedence plus catalog absence; deduplicate catalog traversal in the registry; pin the eleven-member inventory; omit the non-load-bearing audit and `dev-build-astro` reclassification; retain named follow-ups.
- 2026-08-07 — Implementation synthesis merged D1-D13, both positions, both rebuttal rounds, repository grounding, and advisory quality constraints. Fidelity audit is next.
- 2026-08-07 — Fidelity repair after audit attempt 1 carried all three mismatches into the executable brief: W5 and acceptance criteria now require D11's named-root legality, sentinel/placement-root equality, and exact global exclusion tied to `FU-GLOBAL-ARTIFACT-ROOT`; W2 and acceptance criteria now require D12's cache-leak-failing case plus reset-seam inspection; W7 now names rebased Maintainability Index and Beck/Ousterhout Elegance reporting. No planning decision changed.
- 2026-08-07 — Refreshed implementation synthesis re-joined the repaired brief to active decisions D1-D13 and the applicable advisory standards. The inherited intent block now carries the required rationale and execution gate; all attempt-1 repair requirements remain integrated in W2, W5, W7, and acceptance criteria. Fresh slot-A fidelity audit is required before auto-approval can be evaluated.
- 2026-08-07 — W0 implementation baseline re-confirmed grounding and sibling shared-surface dispositions without naming a predecessor; all focused suites passed except the pre-existing lifecycle-script `hooks:typecheck` module-setting failure recorded under Doc/Code Tensions.
- 2026-08-07 — Implementation pass completed W1-W7, refreshed the single Quality Self-Check, and recorded focused/full verification evidence plus the unchanged baseline and environment blockers.
- 2026-08-07 — Mandatory QA pass fixed duplicate canonical-selection resolution, reran focused/contract/parity gates, reproduced quality and cache evidence, and left the D11 dispatchability proof plus blocked full gates explicitly open.
