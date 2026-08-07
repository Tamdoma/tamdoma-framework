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
- Correct the two machine-parsed `outputs_written` paths on `test-audit-design-impeccable/validation/anti-ai-design-smell` to the canonical square-bracket input-template syntax so its 18 shipped phase uses satisfy output parity.
- Add shipped-blueprint property coverage, update canonical docs/index entries, and refresh checksums.

## Non-Goals

- No global workspace artifact-root support.
- No relaxation for `log_path`, arbitrary repository paths, inactive workspaces, or caller-supplied roots.
- No new `SkillInfo` catalog field, handoff output-mode field, fallback adapter, or duplicate output loop.
- No reclassification of `.claude/skills/dev-build-astro/SKILL.md` and no all-skill metadata audit in this diff.
- No general angle-bracket placeholder migration, no support for angle-bracket substitution, and no edits to unrelated angle-bracket declarations.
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
8. The first implementation of the D11 property filtered canonical errors to an output-policy subset. That hid 18 `subroutine-output-parity-mismatch` failures caused by the selected impeccable-design target's two noncanonical `<run_root>` declarations. Canonical substitution and the subroutine authoring contract use `[input_key]`; correcting those two declarations and requiring the unfiltered validator result closes D11 without a skip or a new substitution mechanism.

## Judge Synthesis

Both slots converge on the load-bearing rule. A non-empty canonical selection is authoritative and exempts only when every selected target declares `handoff_output_mode: log-only`. With no selection, exemption requires both `output-type: log` and no canonical subroutine `.md` files. Batch enforcement remains unconditional.

The remaining disagreement was migration scope. Slot B requested an audit of all fourteen log declarations and `dev-build-astro` reclassification; Slot A showed neither changes a validator verdict after the catalog guard. This synthesis chooses the minimal implementation: pin the exempt inventory, leave `dev-build-astro` unchanged, and record metadata truthfulness and catalog-bearing log-only authoring as follow-ups.

Block recovery preserves that minimal posture. The impeccable-design target already declares `run_root` as a required input, so changing only its two machine-parsed output templates from `<run_root>` to `[run_root]` repairs the authored contract. A named skip would contradict D11, while teaching the shared substituter a second placeholder language would broaden runtime semantics beyond this issue.

## Execution Decisions

- **D1-D7:** Extract the message-free active named-workspace artifact-root predicate into `path-security.ts`, reuse it for inputs and outputs, and make the named-root allowance deliverable-key-only with a key-accurate diagnostic.
- **D8 refined under the same ID:** Apply explicit-selection precedence, then a catalog-free log-skill bridge when selection is absent, then unconditional batch enforcement. Catalog presence is framework-owned topology, not output posture.
- **D9-D10:** Add `handoff_output_mode: log-only` only to the four settled subroutines and add `phases/whole-skill-setup` to the shipped preflight declaration and carried handoff contract.
- **D11:** Prove dispatchability from public blueprint resolution and authored phase declarations, not a test-invented target. Acceptance means the complete, unfiltered canonical validator result is valid; filtering out target, placeholder, parity, or other canonical errors is not evidence of dispatchability.
- **D12-D13:** Preserve cache-reset discipline and treat sibling shared-surface ordering as an integration check rather than an assumed predecessor.

## Ordered Execution Steps

### W0 — Establish the integration baseline

- [x] Re-read final plans for sibling issues touching `validate-handoff-schema.ts`, `handoff-resolver.ts`, `checksums.json`, or `technical-seo-audit.md`; record the observed merge/rebase order before editing shared surfaces. **Basis: D13.** **Verify:** artifact inspection identifies current sibling dispositions without claiming an unconfirmed predecessor.
- [x] Run the narrow existing handoff schema, resolver, path-policy, posture, contract, typecheck, and sandbox-wiring tests before edits. **Basis: D1, D12, D13.** **Verify:** command results distinguish baseline failures from regressions.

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
- [x] In `.claude/skills/test-audit-design-impeccable/subroutines/validation/anti-ai-design-smell.md`, change exactly the two machine-parsed `outputs_written` prefixes from `<run_root>` to `[run_root]`; do not change shared substitution semantics or migrate other angle-bracket prose/declarations. **Basis: D11.** **Verify:** all 18 shipped phases selecting this target pass unfiltered canonical validation, and temporarily restoring either noncanonical declaration makes the property fail with `subroutine-output-parity-mismatch`.

### W5 — Add shipped-blueprint property coverage

- [x] Add one focused blueprint-output-declaration test that enumerates shipped blueprints through `listAvailableBlueprints()` / `resolveBlueprint()`, derives skill, selection, scope, and root from declarations, uses the existing public phase parser, and requires the complete handoff's unfiltered `validateHandoffSchema` result to be valid. Remove `outputPolicyErrors` or any equivalent error projection once unused. **Basis: D11.** **Verify:** it neither exports/imports private `validatePlacement`, implements a second parser, invents the target it validates, nor filters canonical target/placeholder/output-parity errors.
- [x] Partition shipped blueprint files by `workspace_scope` and, for every named-scope blueprint, assert that its resolved `artifact_root` is accepted by the shared workspace predicate and by the canonical output validator for both deliverable keys. **Basis: D2, D11.** **Verify:** the named partition is exactly 11 files, both `deliverable_path` and `deliverable_dir` pass, and a population change fails with an explicit expected-set/count difference.
- [x] For every named-scope blueprint, activate its resolved workspace and assert that the sentinel-derived legal root equals both the placement-forced `${resolved.workspace_package}/` root and `resolved.artifact_root`, using only public resolution plus the extracted predicate. **Basis: D1, D11.** **Verify:** the assertion fails if placement resolution and ambient output legality disagree; private `validatePlacement` remains unexported.
- [x] Assert the global partition is knowingly excluded under `FU-GLOBAL-ARTIFACT-ROOT`, with the excluded files exactly `_template.md` and `fixture-extension-proof.md`. **Basis: D2, D11.** **Verify:** a newly added global blueprint fails the expected-set assertion instead of silently joining the exclusion.
- [x] Exclude manual/user phases through declared attributes and encode only named sibling skips authorized by D13; retain the named `seo/technical-seo-audit:seo-analysis` skip and add no impeccable-design skip. **Basis: D11, D13.** **Verify:** every skip is traceable; no catch-all or parity-error exclusion exists.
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
- `.claude/skills/test-audit-design-impeccable/subroutines/validation/anti-ai-design-smell.md`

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
- [x] D11 uses shipped declarations/public resolvers and fails on the full canonical error set when a dispatchable shipped phase cannot form a compliant handoff, including selected-target existence, unresolved placeholders, and `outputs_written` parity. **Basis: D11.** **Verify:** test review confirms inputs are derived before canonical validation; reverting either impeccable-design `[run_root]` declaration or replacing an authored selected target makes the property fail.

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
9. The dispatchability property derives from public resolution/authored declarations and requires an unfiltered valid canonical result for every non-manual/user phase not covered by an authorized named sibling block. The 18 impeccable-design target uses pass through corrected `[run_root]` declarations, and a selected-target or `outputs_written` parity mutation fails the property.
10. A cache-order regression fails if a previously active workspace leaks into a later output check, and every sentinel-writing fixture uses the shared reset seam or process isolation.
11. Focused tests, advisory quality reporting (including Maintainability Index and Elegance), typecheck, contract verification, full guarded verification, checksum idempotence, and diff integrity pass.

## Follow-Ups

- **FU-GLOBAL-ARTIFACT-ROOT:** Design explicit authority for global workspace artifact roots; D2 excludes them.
- **FU-OUTPUT-TYPE-TRUTHFULNESS:** Audit all `output-type` declarations against the skill template, including whether `dev-build-astro` should be `artifact`. No validator verdict here depends on it.
- **FU-CATALOG-LOG-ONLY-TARGETS:** Author real targets for catalog-bearing phases that genuinely do log-only local work, then mark them `handoff_output_mode: log-only`.

## Done Means

The framework represents named-workspace artifacts and genuine log-only dispatches without trusting caller posture or unresolved catalog-bearing planning; shared predicates/scans have single owners; SEO preflight continuity is explicit; every non-excluded shipped phase passes an unfiltered canonical dispatchability proof, including the corrected impeccable-design output templates; docs/checksums match; and guarded verification passes.

## Grounding Anchors

- `.claude/docs/reference-index.md`, `.claude/docs/llm-context.md`, `.claude/docs/framework-overview.md` — configured ownership and vocabulary.
- `.claude/hooks/infrastructure/path-security.ts`, `.claude/hooks/infrastructure/paths.ts` — output policy, active workspace resolution, normalization, cache reset.
- `.claude/hooks/validation/validate-handoff-schema.ts`, `.claude/hooks/infrastructure/handoff-resolver.ts` — envelope and overlay validation.
- `.claude/hooks/infrastructure/subroutine-registry.ts`, `.claude/hooks/validation/validate-subroutine-output-posture.ts` — target resolution and recursive catalog traversal.
- `.claude/hooks/infrastructure/skill-registry.ts` — `outputType` with no catalog field.
- `.claude/hooks/infrastructure/blueprint-resolution.ts`, `.claude/hooks/infrastructure/phase-actor.ts` — public blueprint/phase derivation.
- `.claude/hooks/tests/test-blueprint-output-declarations.ts` — active-worktree D11 property whose filtered canonical result exposed the recovery gap.
- `.claude/workspaces/seo/blueprints/technical-seo-audit.md`, `.claude/workspaces/seo/manifest.yaml` — named root, phases, contract rows.
- `.claude/skills/test-audit-design-impeccable/subroutines/validation/anti-ai-design-smell.md` — required `run_root` input and the two machine-parsed output templates selected by 18 shipped phases.
- `.claude/skills/_template/SKILL.md`, `.claude/skills/admin-activate-workspace/SKILL.md`, `.claude/skills/dev-build-astro/SKILL.md`, `.claude/skills/test-verify/SKILL.md`, `.claude/skills/test-content-quality/SKILL.md` — posture semantics and boundaries.
- `.claude/hooks/tests/harness/state-fixtures.ts`, `.claude/hooks/tests/harness/temp-project-root.ts` — isolation/cache seams.
- `package.json`, `.claude/hooks/tests/test-hooks-selftest-sandbox-wiring.ts`, `.claude/hooks/scripts/generate-checksums.ts` — registration and integrity.

## Doc/Code Tensions

- The template says artifact work is the deliverable, while live `dev-build-astro` declares log and builds project files. Catalog presence makes this non-load-bearing here; `FU-OUTPUT-TYPE-TRUTHFULNESS` owns correction.
- Pre-implementation docs described `.spec/`/`.temp/` outputs but not named-root deliverables or the catalog-free bridge; W6 now updates the canonical contract atomically.
- Planning D8 names log posture for no selection, while RR1 authorizes narrowing after artifact-producing references are found. This inventory found them, so D8 retains its ID and gains catalog absence.
- Sibling ordering on shared validators, checksums, and the SEO blueprint remains unsettled. W0/W7 require re-read/rebase rather than an asserted predecessor.
- The active-worktree D11 test described itself as a canonical dispatchability property but filtered validator errors through `outputPolicyErrors`; unfiltered validation diverged on 18 impeccable-design phases. The implementation amendment removes that projection and repairs the two source declarations using the repository's canonical `[input_key]` syntax.
- The configured grounding docs still reserve the unqualified term “deliverables” for `.spec/` while the live handoff contract now admits final active named-workspace artifact outputs through `outputs.deliverable_path` and `outputs.deliverable_dir`. `.claude/docs/llm-context.md` (`## Three Zones`, `## Deliverables`) and `.claude/docs/framework-overview.md` (`## Deliverables — Where the Work Product Lives`) need the intermediate-versus-final distinction recorded by Review B.
- `.claude/docs/reference-index.md` describes `test-blueprint-output-declarations.ts` as shipped-blueprint property coverage, but the live `dispatchHandoff` constructs `mode: direct` objects and therefore bypasses blueprint identity, phase membership, objective, invariant, and subroutine-continuity validation. Review B treats the current D10/D11 proof as incomplete despite the focused test passing 4/4.

### Quality Self-Check

The assessed inventory is all 23 entries in the supplied status artifact: four production TypeScript files (`path-security.ts`, `subroutine-registry.ts`, `validate-handoff-schema.ts`, and `validate-subroutine-output-posture.ts`); five TypeScript test files (`test-path-security-golden.ts`, `test-handoff-schema-subroutine-contracts.ts`, `test-handoff-resolver.ts`, `test-blueprint-output-declarations.ts`, and `test-hooks-selftest-sandbox-wiring.ts`); the four D9 subroutines plus `anti-ai-design-smell.md`; `technical-seo-audit.md`; the three orchestrator contract documents; `.claude/docs/input-manifests.md`; `.claude/docs/reference-index.md`; `package.json`; `.claude/hooks/checksums.json`; and the implementation-plan artifact. The direct relationships created are one active-named-workspace predicate shared by input and output validation, one canonical recursive catalog traversal shared by handoff posture and static posture scanning, and one shipped-blueprint property registered on both selftest-order surfaces.

QA reran an ephemeral TypeScript compiler-AST measurement over every function overlapping an added or modified tracked line and every function in the new property test. Nested callbacks were measured as their own functions rather than charged to their enclosing function. Results are reported as cyclomatic complexity / maximum lexical control-flow nesting / physical body lines / declared parameters. Changed production functions measured: `workspaceAtResolutionRoot` 7/1/19/1, `isActiveNamedWorkspaceArtifactPath` 4/1/10/2, `validatePathSecurity` 12/2/51/2, `validateOutputPathPolicy` 5/1/15/2, `recursiveMarkdownFiles` 6/4/13/1, `canonicalSubroutineMarkdownFiles` 2/1/15/1 with its decision-bearing `flatMap` callback 4/1/10/1, `validateWorkspaceArtifactRoot` 4/1/15/2, `validateSubroutineOutputModes` 4/1/17/3, `hasCatalogFreeLogSkillPosture` 6/1/11/1, `validateHandoffOutputs` 11/1/21/2, and `scanLiveSubroutineOutputPostures` 1/0/12/1 with its callback 3/1/10/1. The complete changed-test scan found no threshold exceedance: its maxima were complexity 10 (`manifestValue`), nesting 3 (`populateInputs`, `firstDeclaredOutput`, and `dispatchHandoff`), body size 31 (`dispatchHandoff`), and three parameters. Below-threshold samples were the resolver path matrix callback at 6/2/20/0, the recursive-catalog test at 2/1/23/0, and `dispatchHandoff` at 7/3/31/2.

- AQ-COMPLEXITY-01 — medium — Complexity — `validatePathSecurity` measured 12: base 1, five early `if` branches, one loop, its sensitive-pattern `if`, two short-circuit decisions, and the final `if` plus `&&`. `validateHandoffOutputs` measured 11: base 1, the log `if`, posture ternary, missing-output `if` plus two `&&`, mutual-exclusion `if` plus `&&`, and ownership `if` plus two `&&`. Both exceed the advisory threshold of 10 (McCabe/NIST); extracting the accepted-prefix decision and deliverable-exemption decision are the smallest optional remedies, but neither advisory reshape was promoted over the minimal-diff contract.
- AQ-FUNCTION-SIZE-01 — low — Function size — `validatePathSecurity` measured 51 physical body lines against the advisory threshold of 50; the same optional accepted-prefix extraction is the smallest remedy.
- AQ-READABILITY-01 — not measured — Cognitive complexity — `package.json` and installed packages contain no Sonar-compatible cognitive-complexity analyzer, so cyclomatic complexity was not substituted; `eslint-plugin-sonarjs` is the smallest optional measurement path.
- AQ-MAINTAINABILITY-01 — not measured — Maintainability — no configured or installed analyzer provides Halstead Volume, so the Visual Studio rebased Maintainability Index and its required Volume/complexity/logical-line inputs were not fabricated; a compatible Halstead/MI analyzer is the smallest optional measurement path.
- AQ-NESTING-01 — no exceedance — Nesting and signature width — the maximum changed-function nesting was 4 against the threshold of 4, and every changed function had at most 3 parameters against the threshold of 3.
- AQ-DRY-01 — no observed clone family; density not measured — DRY, clones, and churn — no configured clone analyzer is installed, so exact duplicate-line density was not fabricated. Diff and reference inspection found one workspace predicate, one production recursive catalog traversal, no re-inlined single-source constant, no changed 100-token/10-line clone family, and no information-free comment. The other recursive walks found by search belong to independent test-manifest discovery rather than catalog-policy duplication.
- AQ-DEAD-CODE-01 — no exceedance — Dead code — both new production exports have multiple live consumers, the new test is registered on both required surfaces, no dependency or representable schema state was added, and direct Bun execution compiled every changed test surface. Repository-wide typecheck still stops on the four pre-existing lifecycle-script compiler errors recorded below, with no changed-surface unused-export diagnostic.
- AQ-ELEGANCE-01 — no exceedance — Elegance — focused tests pass, names expose active-root and catalog authority, the posture scanner now consumes the registry traversal instead of duplicating it, and no new information-hiding, shallow-module, temporal-coupling, or duplicated-policy red flag was found beyond the pre-existing ambient workspace cache covered by the reset-order regression.
- AQ-AGENT-MARKDOWN-01 — no exceedance — Agent Markdown — the changed subroutines, blueprint, and contract surfaces retain one H1 and valid heading progression; the diff changes only the four intended posture markers, the preflight selection, the two canonical `[run_root]` prefixes, and governing prose. `contracts:verify` exited 0 with the pre-existing backlink warnings.
- AQ-EXECUTION-SPEED-01 — low — Execution speed — no timing budget exists. QA reran the shipped-blueprint property in 718 ms; the prior full selftest reached its unchanged environment failure in 54.502 s and guarded verification reached the baseline typecheck failure in 2.069 s. A fresh 100-iteration catalog benchmark traversed 463 Markdown files in 820.397 ms, or 8.204 ms per scan. The walk is bounded by the shipped skills tree and contains no nested recomputation inside its traversal; each no-selection handoff performs one scan.

## Review Addendum

### Review - QA

- [x] **QA-01 — D11 complete canonical dispatchability verified.** The property derives shipped blueprints and phases through public resolvers, constructs inputs before validation, has no private placement import or canonical-error projection, and requires the unfiltered `validateHandoffSchema` result to be valid. Restoring either impeccable-design output prefix independently was evidenced to fail with `subroutine-output-parity-mismatch`; the canonical source passes 4/4.
- [x] Contract/path/posture checks verified: full-envelope and overlay path matrices, active-root isolation, explicit-selection precedence, the catalog-free no-selection bridge, nested-catalog revocation, unconditional batch enforcement, all four posture markers, SEO preflight continuity, unchanged target-free crawl, docs/index registration, and unchanged `dev-build-astro/SKILL.md`.
- [x] Scope checks verified: no private blueprint internals, global-root support, substitution-language expansion, duplicate production catalog scanner, or unrelated skill reclassification was introduced.
- [x] Quality evidence is proportional to the 23-entry inventory: both complexity exceedances and the 51-line function were reproduced, all changed test functions were threshold-scanned, below-threshold samples were checked, analyzer absences were confirmed from installed dependencies, and the 463-file traversal was retimed.
- [x] Review coverage compensated for the supplied diff artifact containing 21 file headers while the status inventory contains 23 entries: QA inspected the live untracked D11 property test and used the worktree plan only as prior-execution evidence, so no changed surface was omitted from this pass.
- [ ] Full gates remain baseline/environment blocked: `hooks:typecheck` and guarded `hooks:verify` stop on the same four pre-existing `issues/.scripts/lifecycle/` compiler errors, while full `hooks:selftest` reaches the unchanged settings-resolution fixture and fails because its spawned process cannot find `bun`. These full-gate items remain unchecked despite all focused suites passing.
- [ ] Byte-identical checksum idempotence remains impossible under the unchanged timestamped generator: consecutive generated file maps were identical, but `_generated` changes on every run. Timestamp-byte-idempotence items remain unchecked.

### Review - B

- Last review date: 2026-08-07
- Checked by slot: B
- Checker LLM: openai-codex/gpt-5.6-sol
- Addendum authored by: B
- Issue state: C-fix
- Merge readiness: not yet merge-ready
- Summary: Three required contract gaps remain: the shipped-phase property bypasses blueprint-only validation, configured grounding docs contradict the new deliverable location, and the plan's full-gate/checksum acceptance evidence is unresolved.

#### Fix Checklist

- [ ] **B-01 — Make D10/D11 exercise a real blueprint-phase handoff.** `test-blueprint-output-declarations.ts:dispatchHandoff` currently sets `mode: direct` and omits `blueprint`, `phase`, and `objective`, so the 4/4 result bypasses `resolveHandoffPhaseContext`, `validateBlueprintContinuity`, phase membership, operator-invariant propagation, and blueprint-only manifest behavior.
  - [ ] Construct the property handoffs in blueprint mode from the resolved blueprint and authored phase, using the existing public phase/context seam rather than a second parser or private placement export.
  - [ ] Prove the SEO preflight carried selection is load-bearing by showing omission or reordering fails with the canonical continuity diagnostic.
  - [ ] Rerun the unfiltered shipped-phase property and focused schema suites.
- [ ] **B-02 — Reconcile configured grounding vocabulary with the live output contract.** `.claude/docs/llm-context.md` and `.claude/docs/framework-overview.md` still state categorically that deliverables live in `.spec/`, while deliverable keys now legally target active named roots such as `website/` and `seo/`.
  - [ ] Distinguish `.spec` intermediate/shared/workspace deliverables from final named-workspace artifact outputs in both configured docs without weakening global/inactive/other-workspace refusal.
  - [ ] Refresh any materially affected reference-index wording and retain the resolved tension under `## Doc/Code Tensions`.
- [ ] **B-03 — Resolve the required release-gate contract before sign-off.** Focused suites and contracts pass, but `hooks:typecheck` and guarded `hooks:verify` exit 2 on four unchanged lifecycle TypeScript errors; `hooks:selftest` exits 1 because settings-resolution cannot resolve `bun`; and consecutive checksum generations have equal `files` maps but unequal bytes because `_generated` changes.
  - [ ] Obtain zero-exit evidence in the supported environment or amend the implementation plan with explicit baseline authorization; do not mark failed commands complete or weaken the commands.
  - [ ] Define checksum idempotence over the semantic `files` map or explicitly authorize changing the timestamped generator, then rerun the agreed integrity check.
  - [ ] Refresh the core execution/verification checkboxes and final evidence so Acceptance Criterion 11 and `Done Means` describe the result actually achieved.

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

- AQ-COMPLEXITY-01 — medium — Complexity — manual decision-point counts measured `validatePathSecurity` at 12 and `validateHandoffOutputs` at 11 versus the advisory threshold of 10 (McCabe/NIST); extracting the accepted-prefix and deliverable-exemption decisions is the smallest optional remedy.
- AQ-FUNCTION-SIZE-01 — low — Function size — `validatePathSecurity` measured 51 physical body lines versus the advisory threshold of 50; the same accepted-prefix extraction is the smallest optional remedy.
- AQ-DEAD-CODE-01 — low — Dead code — `validate-subroutine-output-posture.ts` retains unused `path` and `resolveInClaude` imports after traversal moved to the registry; remove those imports.
- AQ-ELEGANCE-01 — low — Test durability — `SIBLING_BLOCKED_PHASES` entries are not asserted as consumed, so a renamed or removed skipped phase can leave stale authorization without failing the property; track consumed keys and assert equality with the configured map.
- AQ-READABILITY-01 — not measured — Cognitive complexity — no compatible Sonar analyzer is installed, so cyclomatic complexity was not substituted; `eslint-plugin-sonarjs` is the smallest optional measurement path.
- AQ-MAINTAINABILITY-01 — not measured — Maintainability — Halstead Volume was not available, so the rebased Visual Studio Maintainability Index was not fabricated; a compatible Halstead/MI analyzer is the smallest optional measurement path.
- AQ-EXECUTION-SPEED-01 — low — Execution speed — no timing budget is declared; the focused property completed in 2.113 seconds in this review and the catalog traversal remains one full scan for each no-selection handoff, with no unbounded nested recomputation observed.

## Addendum Log

- 2026-08-07 — Scaffolded during portable seed import.
- 2026-08-07 — Round-2 classification identified `IF1-no-selection-posture-authority` and temporarily froze the competing claims.
- 2026-08-07 — **Fork IF1 claims preserved:** Slot A round-1: > audit all fourteen `output-type: log` skills against their live write behavior, correct every false declaration, and record the audit. Slot B round-1: > the skill-level exemption is legal only when the resolved skill is `output-type: log` and has no selectable subroutine catalog.
- 2026-08-07 — **Fork IF1 consequence:** posture alone depends on a drifting coarse label for unresolved catalog-bearing work; catalog absence fails closed but requires log-only catalog-bearing work to author its target.
- 2026-08-07 — **Fork IF1 disposition:** adopt explicit-selection precedence plus catalog absence; deduplicate catalog traversal in the registry; pin the eleven-member inventory; omit the non-load-bearing audit and `dev-build-astro` reclassification; retain named follow-ups.
- 2026-08-07 — Implementation synthesis merged D1-D13, both positions, both rebuttal rounds, repository grounding, and advisory quality constraints. Fidelity audit is next.
- 2026-08-07 — Fidelity repair after audit attempt 1 carried all three mismatches into the executable brief: W5 and acceptance criteria now require D11's named-root legality, sentinel/placement-root equality, and exact global exclusion tied to `FU-GLOBAL-ARTIFACT-ROOT`; W2 and acceptance criteria now require D12's cache-leak-failing case plus reset-seam inspection; W7 now names rebased Maintainability Index and Beck/Ousterhout Elegance reporting. No planning decision changed.
- 2026-08-07 — Refreshed implementation synthesis re-joined the repaired brief to active decisions D1-D13 and the applicable advisory standards. The inherited intent block now carries the required rationale and execution gate; all attempt-1 repair requirements remain integrated in W2, W5, W7, and acceptance criteria. Fresh slot-A fidelity audit is required before auto-approval can be evaluated.
- 2026-08-07 — Block `18754ed4-7518-46f1-a345-7c58139a47df` amended implementation scope under existing D11: correct only the impeccable-design target's two `<run_root>` `outputs_written` declarations to canonical `[run_root]`, require the shipped-phase property to use the unfiltered canonical result, and authorize no skip or substitution-language expansion. No planning decision changed; the prior fidelity verdict is invalidated and recovery resumes at `fidelity.audit`.
- 2026-08-07 — Final QA reviewer pass inspected all 23 changed entries, reran focused/contract/diff gates, reproduced advisory measurements, and found no implementation defect; baseline full gates and timestamp-byte-idempotence remain open.
- 2026-08-07 — Slot B review by openai-codex/gpt-5.6-sol recorded three required fixes and seven advisory items; cognitive complexity, Maintainability Index, and exact duplicate-line density remain measurement gaps.
