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

- [x] Move the current message-free active named-workspace artifact-root membership logic into `.claude/hooks/infrastructure/path-security.ts` with an injectable resolution root and no validation-layer dependency; make input-manifest validation consume it while preserving its three diagnostics byte-for-byte. **Basis: D1, D2, D5, D12.** **Verify:** independent QA confirmed the dependency shape, input-manifest vocabulary 21/21, path-security golden 8/8, and typecheck exit 2 only for the four authorized lifecycle diagnostics.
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
- [x] Register the test as the same ordered append in `package.json` `hooks:selftest` and `SANCTIONED_ADDITIONS`, using the existing sandbox preload. **Basis: D11, D12.** **Verify:** direct property execution passed 4/4 and the focused sandbox-wiring assertion passed 2/2 with exact target order; full selftest truthfully reached only the separately authorized pre-tail settings-resolution failure.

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
- [x] Run `bun .claude/hooks/scripts/generate-checksums.ts` after all source, test, contract, package, and index edits. **Basis: D12, D13.** **Verify:** independent QA generated 227 entries twice; the `files` maps were equal while bytes and `_generated` differed only by the authorized timestamp drift.
- [x] Run focused suites, `bun run hooks:typecheck`, `bun run contracts:verify`, and guarded `bun run hooks:verify`; do not add guards or fallbacks inside tests. **Basis: D1-D13.** **Verify:** independent QA recorded focused property 4/4, schema contracts 89/89, contracts exit 0, typecheck exit 2 with exactly the four authorized lifecycle diagnostics, and guarded verify exit 2 on the same four diagnostics with no changed-surface error or fixture residue.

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

Independent repair QA reconfirmed these regressions with the unfiltered blueprint-mode property at 4/4 and the schema-contract suite at 89/89. Each independent `<run_root>` restoration failed the property at 3/4 with the unresolved `skill:subroutine:path` triple and `subroutine-output-parity-mismatch` evidence; both explicit all-log-only and catalog-free no-selection batch cases emitted the missing-`deliverable_dir` and `deliverable_path` prohibition diagnostics.

## Verification Steps

- [x] Run focused path, schema, resolver, posture, and blueprint tests under the existing preload. **Basis: D1, D3, D8-D12.** **Verify:** every command exits zero.
- [x] Run `bun run hooks:typecheck`. **Basis: D1, D6, D8, D11.** **Verify:** exit 2 with exactly the four repair-authorized lifecycle-script diagnostics and no changed-surface diagnostic.
- [x] Run `bun run contracts:verify`. **Basis: D9-D11.** **Verify:** exit code 0.
- [x] Run `bun run hooks:selftest` and sandbox-wiring verification. **Basis: D11, D12.** **Verify:** sandbox wiring exited 0 at 2/2 with exact target order; full selftest exited 1 after 33 hook checks passed, with settings resolution for `bun` as the sole failure.
- [x] Run `bun run hooks:verify`. **Basis: D1-D13.** **Verify:** guarded verification exited 2 and stopped only on the exact four repair-authorized typecheck diagnostics.
- [x] Regenerate checksums once more and inspect `git diff --check` plus the focused diff. **Basis: D12, D13.** **Verify:** both generated maps contained 227 equal `files` entries; bytes and `_generated` differed, `git diff --check` exited 0, and no untracked or temporary fixture state remained.

## Repair Baseline Authorization

For this issue only, release-gate evidence is complete when changed-surface and focused checks pass and the remaining repository/environment failures reproduce these exact pre-existing baselines without additional diagnostics:

- `bun run hooks:typecheck` and guarded `bun run hooks:verify` may exit 2 only for the four unchanged lifecycle-script diagnostics at `artifact-registry-codec.ts:103` (`replaceAll` library target), `cli-self-test-contract.ts:38` (`import.meta` module target), `run-status-boundaries.ts:275` (`maxAliases`), and `run-status-concurrency-self-test.ts:75` (`import.meta` module target).
- `bun run hooks:selftest` may exit 1 only after 33 hook checks pass and the settings-resolution check reports `Unresolvable configured command: bun`; the focused sandbox-wiring test must still exit zero and preserve exact target order.
- Checksum idempotence is equality of the generated `files` map across consecutive runs. The generator's changing `_generated` timestamp is authorized metadata drift; changing the generator is outside this issue.

No failed command is represented as a zero exit, and any additional or changed-surface diagnostic remains blocking.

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
11. Focused tests, advisory quality reporting (including Maintainability Index and Elegance), contract verification, semantic checksum idempotence, and diff integrity pass; typecheck, selftest, and full guarded verification either pass or reproduce only the exact Repair Baseline Authorization diagnostics.

Independent repair QA evidence for criterion 11: property 4/4, schema contracts 89/89, contracts 0, sandbox wiring 2/2, typecheck 2 on exactly four authorized diagnostics, selftest 1 after 33 passes on only the authorized `bun` settings-resolution failure, guarded verify 2 on the same four diagnostics, equal consecutive 227-entry checksum maps with timestamp-only byte drift, and `git diff --check` 0.

## Follow-Ups

- **FU-GLOBAL-ARTIFACT-ROOT:** Design explicit authority for global workspace artifact roots; D2 excludes them.
- **FU-OUTPUT-TYPE-TRUTHFULNESS:** Audit all `output-type` declarations against the skill template, including whether `dev-build-astro` should be `artifact`. No validator verdict here depends on it.
- **FU-CATALOG-LOG-ONLY-TARGETS:** Author real targets for catalog-bearing phases that genuinely do log-only local work, then mark them `handoff_output_mode: log-only`.

## Done Means

The framework represents named-workspace artifacts and genuine log-only dispatches without trusting caller posture or unresolved catalog-bearing planning; shared predicates/scans have single owners; SEO preflight continuity is explicit; every non-excluded shipped phase passes an unfiltered canonical blueprint-mode dispatchability proof, including the corrected impeccable-design output templates; configured docs and checksums match; and independent QA confirmed focused success plus only the exact nonzero Repair Baseline Authorization diagnostics for typecheck, selftest, and guarded verification.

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
- The configured grounding docs previously reserved the unqualified term “deliverables” for `.spec/` while the live handoff contract admitted final active named-workspace artifact outputs. The C-fix repair resolves the vocabulary by distinguishing shared/intermediate `.spec` deliverables from final active named-workspace artifacts in `.claude/docs/llm-context.md` and `.claude/docs/framework-overview.md` without widening global, inactive, other-workspace, or log authority.
- `.claude/docs/reference-index.md` previously described `test-blueprint-output-declarations.ts` as shipped-blueprint property coverage while its live `dispatchHandoff` constructed `mode: direct` objects. The C-fix repair now constructs blueprint identity, phase, and objective, injects the public effective-phase context, and proves the SEO carried target is load-bearing through the canonical continuity diagnostic.

### Quality Self-Check

The current branch inventory is 25 entries: the prior 23-entry implementation inventory plus `.claude/docs/llm-context.md` and `.claude/docs/framework-overview.md`. This repair pass modified eight entries: those two configured docs, `.claude/docs/reference-index.md`, `.claude/hooks/tests/test-blueprint-output-declarations.ts`, `.claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts`, `.claude/hooks/validation/validate-subroutine-output-posture.ts`, `.claude/hooks/checksums.json`, and this implementation plan. The direct repair relationships are reuse of the existing public effective-phase validation context by the shipped-blueprint property, two batch assertions over existing validator behavior, configured-doc vocabulary aligned with the live output contract, and removal of two imports orphaned by the earlier traversal extraction. No export, dependency, schema state, production branch, or runtime fallback was added.

Repair measurements used line-numbered source inspection, manual decision-point counts under the advisory rules, reference/import inspection, focused test execution, and consecutive checksum-map comparison. `firstDeclaredOutput` measured complexity 3 / nesting 2 / 25 body lines / 2 parameters; its decision-bearing `flatMap` callback measured 3 / 1 / 8 / 1. `dispatchHandoff` measured 8 / 3 / 34 / 2, `blueprintValidationContext` 1 / 0 / 8 / 2, and `validatePhaseOutputPolicy` 5 / 2 / 38 / 3. The two modified batch test callbacks add no nesting beyond their existing test bodies. No repair function exceeds complexity 10, nesting 4, 50 body lines, or 3 parameters. Cognitive complexity and rebased Maintainability Index remain not measured because the repository has no Sonar-compatible or Halstead/MI analyzer; no proxy was substituted. The repair adds no production function body, so the prior production measurements and AQ IDs below remain current.

Agent Markdown inspection covered the three modified docs and this plan. The 173-line always-loaded `llm-context.md` remains below 200 lines; the longer framework overview and reference index retain their existing heading structure and navigation surfaces, and the repair adds no skipped heading or bold pseudo-heading. Diff/reference inspection found no new 100-token/10-line clone family, duplicate policy, unused export, single-use production abstraction, or information-free comment. `hooks:typecheck` reports only the four authorized pre-existing lifecycle diagnostics, confirming no changed-surface unused import after the posture cleanup. No timing budget exists; the repaired blueprint property completed in 1.442 seconds, full selftest reached its authorized 33-pass environment failure, and guarded verification stopped at the authorized typecheck baseline with no changed-surface diagnostic.

Pre-repair QA reran an ephemeral TypeScript compiler-AST measurement over every function overlapping an added or modified tracked line and every function in the then-current property test. Nested callbacks were measured as their own functions rather than charged to their enclosing function. Results are reported as cyclomatic complexity / maximum lexical control-flow nesting / physical body lines / declared parameters. Changed production functions measured: `workspaceAtResolutionRoot` 7/1/19/1, `isActiveNamedWorkspaceArtifactPath` 4/1/10/2, `validatePathSecurity` 12/2/51/2, `validateOutputPathPolicy` 5/1/15/2, `recursiveMarkdownFiles` 6/4/13/1, `canonicalSubroutineMarkdownFiles` 2/1/15/1 with its decision-bearing `flatMap` callback 4/1/10/1, `validateWorkspaceArtifactRoot` 4/1/15/2, `validateSubroutineOutputModes` 4/1/17/3, `hasCatalogFreeLogSkillPosture` 6/1/11/1, `validateHandoffOutputs` 11/1/21/2, and `scanLiveSubroutineOutputPostures` 1/0/12/1 with its callback 3/1/10/1. The pre-repair changed-test scan found no threshold exceedance; its repair-modified property-function measurements are superseded by the current repair measurements above. Below-threshold samples that remain current were the resolver path matrix callback at 6/2/20/0 and the recursive-catalog test at 2/1/23/0.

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

### Review - QA Repair

- **Findings:** No blocking repair finding. A-01/A-02 and B-01 through B-04 match the live repair diff and their mutation/continuity/batch failure modes are load-bearing.
- **Verification:** Property 4/4, schema contracts 89/89, contracts exit 0 with existing warnings, sandbox wiring 2/2, both independent `<run_root>` probes exit 1 at 3/4 with `subroutine-output-parity-mismatch`, typecheck exit 2 on exactly four authorized diagnostics, selftest exit 1 after 33 passes on only settings resolution for `bun`, guarded verify exit 2 on the same four diagnostics, equal consecutive 227-entry checksum maps with timestamp-only byte drift, and diff check exit 0.
- **Scope and quality:** Reviewed the seven repair files and the canonical control-root plan amendment, ignored the inert worktree plan snapshot, found no private blueprint internals, runtime fallback, duplicated parser/scanner/policy, production batch change, or docs widening, reproduced AQ complexity 12/11 and function size 51, sampled repaired functions below threshold, and confirmed analyzer absences.
- **Unresolved items:** None under the explicit Repair Baseline Authorization; the authorized nonzero exits remain recorded as nonzero and the existing unpromoted AQ items remain advisory.

### Review - A

- Last review date: 2026-08-07
- Checked by slot: A
- Checker LLM: claude-opus-5[1m] (Claude Code session)
- Addendum authored by: A
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting peer verdict
- Summary: Re-check of the C-fix repair confirms A-01/A-02 and B-01 through B-04 landed as specified and reproduces every load-bearing proof; no blocking finding remains. Advisory items carry forward unchanged plus the still-present unreachable allowlist member.

#### Fix Checklist

- [x] **A-01 — Remove the imports the traversal extraction orphaned.** `.claude/hooks/validation/validate-subroutine-output-posture.ts:2` (`import * as path`) and `:4` (`import { resolveInClaude }`) became unused when `subroutineFiles()` was replaced by `canonicalSubroutineMarkdownFiles`; the file now declares a `paths` dependency it does not use. Slot B recorded this as advisory `AQ-DEAD-CODE-01`; this subsection binds it as required because the residue was created by this diff and W7 checked unused *exports* only. **Smallest fix:** delete both import lines.
  - [x] Confirm `fs`, `frontmatter-utils`, and `subroutine-registry` remain the only imports and that `bun run hooks:typecheck` produces no new diagnostic beyond the four pre-existing `issues/.scripts/lifecycle/` errors.
- [x] **A-02 — Restore the unresolved-placeholder arm of the D11 proof.** `.claude/hooks/tests/test-blueprint-output-declarations.ts:142` (`if (value.includes('[') || value.includes('<')) return null;`) discards a declared output that did not fully substitute, after which `dispatchHandoff` fabricates a synthetic `deliverable_dir`. Acceptance Criterion 9 requires the property to fail on "unresolved placeholders", but that condition can never reach the validator. Instrumenting the branch over every shipped phase produced zero hits, so the arm is latent rather than actively masking today — it is still the one canonical error class the property provably cannot surface. **Smallest fix:** collect the non-substituting `skill:subroutine:path` triples and assert that set is empty, instead of falling back to a fabricated deliverable.
  - [x] Keep the fabricated-deliverable path for phases that declare no `outputs_written` at all; only the unsubstituted case becomes an assertion.
  - [x] Re-run the unfiltered property and re-confirm that restoring either `<run_root>` prefix still fails with `subroutine-output-parity-mismatch`.

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

- AQ-COMPLEXITY-01 — medium — Complexity — independent decision-point recount measured `validatePathSecurity` at 12 (base 1; five early `if`; one `for`; the sensitive-pattern `if`; two `||` short-circuits; the final `if` plus one `&&`) and `validateHandoffOutputs` at 11 (base 1; the `log_path` `if`; the posture ternary; the missing-output `if` plus two `&&`; the mutual-exclusion `if` plus one `&&`; the ownership `if` plus two `&&`), both above the advisory threshold of 10 (McCabe/NIST); extracting the accepted-prefix decision and the deliverable-exemption decision are the smallest optional remedies.
- AQ-FUNCTION-SIZE-01 — low — Function size — `validatePathSecurity` spans `path-security.ts:46-96`, a 51-line body against the advisory threshold of 50 (ESLint `max-lines-per-function`); the same accepted-prefix extraction is the smallest optional remedy.
- AQ-DEAD-CODE-02 — low — Dead code — still present after the repair: `test-blueprint-output-declarations.ts:232` allows the blocker values `intra-phase-dependency-undispatchable` and `unit-execution-mandate-overreach`, but `SIBLING_BLOCKED_PHASES` names only the first, so the second remains an unreachable allowlist member (Knip/ts-prune convention); drop it or add the entry that justifies it. The A-01 imports were removed, so no dead-import item remains.
- AQ-ELEGANCE-02 — low — Test durability — `SIBLING_BLOCKED_PHASES` keys are still never asserted as consumed, so renaming or removing `seo/technical-seo-audit:seo-analysis` would leave a stale authorization without failing the property; track consumed keys and assert equality with the configured map. Concurs with slot B's `AQ-ELEGANCE-01`.
- AQ-EXECUTION-SPEED-01 — low — Execution speed — no timing budget is declared for this surface. The repaired blueprint-mode property completed in 0.747 s wall in this re-check; the catalog traversal is one bounded walk of the shipped skills tree per no-selection handoff with no nested recomputation inside the loop.
- AQ-NESTING-01 — no exceedance — Nesting and signature width — maximum changed-function control-flow nesting is 4 against the threshold of 4 (`recursiveMarkdownFiles`), and every changed function declares at most 3 parameters. Independent recount of the repair-added test functions found `firstDeclaredOutput` at 3 / nesting 2 / 25 body lines / 2 parameters, `dispatchHandoff` at 10 / 2 / 34 / 2, `blueprintValidationContext` at 1 / 0 / 8 / 2, and `validatePhaseOutputPolicy` at 6 / 2 / 42 / 3 — `dispatchHandoff` sits at the complexity threshold of 10 rather than above it.
- AQ-DRY-01 — no qualifying clone family; density not measured — DRY and clones — no clone analyzer is installed (`jscpd` absent from `package.json`), so exact duplicate-line density on changed lines was not fabricated. Reference search confirms exactly one active-named-workspace predicate and one production recursive catalog traversal after the extraction, and no changed clone family reaching 100 tokens and 10 lines.
- AQ-AGENT-MARKDOWN-01 — no exceedance — Agent Markdown — the four posture markers, the preflight selection, the two `[run_root]` prefixes, and the contract/doc prose keep one H1 and unskipped heading progression; `bun run contracts:verify` exits 0 with only the pre-existing `test-audit-backlink-portfolio` `outputs_written` warnings, which this diff neither introduces nor worsens.
- AQ-READABILITY-01 — not measured — Cognitive complexity — no Sonar-compatible analyzer is installed (`package.json` declares no `eslint-plugin-sonarjs`), so cyclomatic complexity was not substituted; installing `eslint-plugin-sonarjs` is the smallest optional measurement path.
- AQ-MAINTAINABILITY-01 — not measured — Maintainability — no installed analyzer produces Halstead Volume, so the Visual Studio rebased Maintainability Index and its three formula inputs were not fabricated; a compatible Halstead/MI analyzer is the smallest optional measurement path.

### Review - B

- Last review date: 2026-08-07
- Checked by slot: B
- Checker LLM: openai-codex/gpt-5.6-sol
- Addendum authored by: B
- Issue state: D-merge
- Merge readiness: merge-ready, advanced to D-merge
- Summary: No blocking findings. Re-check verified B-01 through B-04, the complete D1-D13 contract, both load-bearing mutation probes, and all focused or baseline-authorized verification evidence; the dual merge-ready verdict advanced the issue automatically.

#### Fix Checklist

- [x] **B-01 — Make D10/D11 exercise a real blueprint-phase handoff.** `test-blueprint-output-declarations.ts:dispatchHandoff` currently sets `mode: direct` and omits `blueprint`, `phase`, and `objective`, so the 4/4 result bypasses `resolveHandoffPhaseContext`, `validateBlueprintContinuity`, phase membership, operator-invariant propagation, and blueprint-only manifest behavior.
  - [x] Construct the property handoffs in blueprint mode from the resolved blueprint and authored phase, using the existing public phase/context seam rather than a second parser or private placement export.
  - [x] Prove the SEO preflight carried selection is load-bearing by showing omission or reordering fails with the canonical continuity diagnostic.
  - [x] Rerun the unfiltered shipped-phase property and focused schema suites.
- [x] **B-02 — Reconcile configured grounding vocabulary with the live output contract.** `.claude/docs/llm-context.md` and `.claude/docs/framework-overview.md` still state categorically that deliverables live in `.spec/`, while deliverable keys now legally target active named roots such as `website/` and `seo/`.
  - [x] Distinguish `.spec` intermediate/shared/workspace deliverables from final named-workspace artifact outputs in both configured docs without weakening global/inactive/other-workspace refusal.
  - [x] Refresh any materially affected reference-index wording and retain the resolved tension under `## Doc/Code Tensions`.
- [x] **B-03 — Resolve the required release-gate contract before sign-off.** Focused suites and contracts pass, but `hooks:typecheck` and guarded `hooks:verify` exit 2 on four unchanged lifecycle TypeScript errors; `hooks:selftest` exits 1 because settings-resolution cannot resolve `bun`; and consecutive checksum generations have equal `files` maps but unequal bytes because `_generated` changes.
  - [x] Obtain zero-exit evidence in the supported environment or amend the implementation plan with explicit baseline authorization; do not mark failed commands complete or weaken the commands.
  - [x] Define checksum idempotence over the semantic `files` map or explicitly authorize changing the timestamped generator, then rerun the agreed integrity check.
  - [x] Refresh the core execution/verification checkboxes and final evidence so Acceptance Criterion 11 and `Done Means` describe the result actually achieved.
- [x] **B-04 — Pin both unconditional batch prohibitions under both deliverable-exemption paths.** The explicit all-log-only and catalog-free no-selection batch tests assert only that `work.items` requires `outputs.deliverable_dir`; removing the existing `outputs.deliverable_path` rejection from `validateBatchOutputs` would leave both tests green.
  - [x] Add an explicit all-log-only batch case carrying `outputs.deliverable_path` and assert both the missing-`deliverable_dir` diagnostic and `Do not use outputs.deliverable_path with work.items`.
  - [x] Add the equivalent catalog-free no-selection batch case so both D8 exemption paths prove `validateBatchOutputs` remains unconditional.
  - [x] Rerun `test-handoff-schema-subroutine-contracts.ts` and preserve the existing batch production behavior unchanged.

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

- AQ-COMPLEXITY-01 — medium — Complexity — manual decision-point counts measured `validatePathSecurity` at 12 and `validateHandoffOutputs` at 11 versus the advisory threshold of 10 (McCabe/NIST); extracting the accepted-prefix and deliverable-exemption decisions is the smallest optional remedy.
- AQ-FUNCTION-SIZE-01 — low — Function size — `validatePathSecurity` measured 51 physical body lines versus the advisory threshold of 50; the same accepted-prefix extraction is the smallest optional remedy.
- AQ-ELEGANCE-01 — low — Test durability — `SIBLING_BLOCKED_PHASES` entries are not asserted as consumed, and `validatePhaseOutputPolicy` accepts the unused `unit-execution-mandate-overreach` blocker value, so a stale or unreachable authorization can survive; assert consumed keys equal the configured map and remove the unreachable value.
- AQ-READABILITY-01 — not measured — Cognitive complexity — no compatible Sonar analyzer is installed, so cyclomatic complexity was not substituted; `eslint-plugin-sonarjs` is the smallest optional measurement path.
- AQ-MAINTAINABILITY-01 — not measured — Maintainability — Halstead Volume was not available, so the rebased Visual Studio Maintainability Index was not fabricated; a compatible Halstead/MI analyzer is the smallest optional measurement path.
- AQ-NESTING-01 — no exceedance — Nesting and signature width — maximum changed-function nesting is 4 against the threshold of 4, and every changed function has at most 3 parameters.
- AQ-DRY-01 — no qualifying clone family; density not measured — DRY and clones — no clone analyzer is installed, so exact duplicate-line density was not fabricated; live inspection found one active-root predicate, one production catalog traversal, and no changed 100-token/10-line clone family.
- AQ-DEAD-CODE-01 — no changed-production exceedance — Dead code — the repaired posture validator imports are all consumed, both new production exports have multiple live consumers, and typecheck reports no changed-surface unused symbol; the test-only unreachable blocker value remains under AQ-ELEGANCE-01.
- AQ-AGENT-MARKDOWN-01 — no exceedance — Agent Markdown — changed docs, blueprint, and subroutines retain one H1 and valid heading progression, and `contracts:verify` exits 0 with only the recorded pre-existing backlink warnings.
- AQ-EXECUTION-SPEED-01 — low — Execution speed — no timing budget is declared; the focused property completed in 0.996 seconds in this review and the catalog traversal remains one bounded scan for each no-selection handoff, with no unbounded nested recomputation observed.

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
- 2026-08-07 — Slot B incorporated the completed independent-review evidence, confirmed the missing `deliverable_path` batch assertions in both exemption branches, and expanded the required-fix checklist from three to four items without changing the seven advisory items or `C-fix` composition.
- 2026-08-07 — Slot A review by claude-opus-5[1m] recorded two required fixes (orphaned imports, unreachable placeholder arm of the D11 proof) and nine advisory items; cognitive complexity, Maintainability Index, and duplicate-line density remain measurement gaps. Reproduced both load-bearing mutation proofs, confirmed the suite runs on a copied temp project root with no live-tree pollution, and confirmed the typecheck, selftest, and checksum-timestamp gate failures on unmodified `main`. Composition unchanged at `C-fix`.
- 2026-08-07 — C-fix implementation pass addressed A-01/A-02 and B-01 through B-04: removed orphaned imports; made unresolved authored outputs explicit; moved the shipped-phase property onto canonical blueprint-mode phase context with load-bearing SEO continuity; reconciled configured deliverable vocabulary; authorized only the reproduced baseline gate diagnostics and semantic checksum-map equality; and pinned both batch prohibitions under both exemption paths. Focused suites, contracts, sandbox wiring, both `<run_root>` mutation probes, and semantic checksum idempotence pass; full gates reproduce only the authorized baselines. Mandatory repair QA is next.
- 2026-08-07 — Independent QA repair pass verified A-01/A-02 and B-01 through B-04, reproduced all focused, mutation, baseline, checksum, diff, scope, and quality evidence, checked the completed repair items, and found no unresolved blocker under the explicit baseline authorization.
- 2026-08-07 — Slot A re-check by claude-opus-5[1m] recorded zero required fixes and nine advisory items (AQ-DEAD-CODE-02 and AQ-ELEGANCE-02 remain open, no item promoted). Verified A-01 import removal, the A-02 unresolved-output assertion failing at 18 triples under a restored `<run_root>` probe, B-01 blueprint-mode context with a load-bearing continuity diagnostic, B-02 configured-doc vocabulary, B-03 baseline authorization, and B-04 both batch prohibitions; property 4/4, schema contracts 89/89, resolver 49/49, path-security golden 8/8, sandbox wiring 2/2, contracts exit 0, typecheck exit 2 on exactly the four authorized lifecycle diagnostics, equal consecutive 227-entry checksum maps with timestamp-only drift, `git diff --check` exit 0. Cognitive complexity and Maintainability Index remain measurement gaps. Verdict merge-ready; composition depends on the peer verdict.
- 2026-08-07 — Slot B re-check by openai-codex/gpt-5.6-sol recorded zero required fixes and ten advisory items with cognitive-complexity, Maintainability Index, and duplicate-density measurement gaps. Verified B-01 through B-04, D1-D13, property 4/4, schema contracts 89/89, resolver 49/49, path golden 8/8, vocabulary 21/21, sandbox wiring 2/2, contracts exit 0, both `<run_root>` probes failing at 3/4, only the authorized typecheck/selftest/guarded-verify baselines, equal consecutive 227-entry checksum maps, and `git diff --check` exit 0. Verdict merge-ready; the dual lifecycle verdict advanced the issue to D-merge.
