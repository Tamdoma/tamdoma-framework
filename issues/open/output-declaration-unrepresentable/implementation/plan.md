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

- [ ] Re-read final plans for sibling issues touching `validate-handoff-schema.ts`, `handoff-resolver.ts`, `checksums.json`, or `technical-seo-audit.md`; record the observed merge/rebase order before editing shared surfaces. **Basis: D13.** **Verify:** artifact inspection identifies current sibling dispositions without claiming an unconfirmed predecessor.
- [ ] Run the narrow existing handoff schema, resolver, path-policy, posture, contract, typecheck, and sandbox-wiring tests before edits. **Basis: D1, D12, D13.** **Verify:** command results distinguish baseline failures from regressions.

### W1 — Extract and verify the shared workspace predicate

- [ ] Move the current message-free active named-workspace artifact-root membership logic into `.claude/hooks/infrastructure/path-security.ts` with an injectable resolution root and no validation-layer dependency; make input-manifest validation consume it while preserving its three diagnostics byte-for-byte. **Basis: D1, D2, D5, D12.** **Verify:** `bun run hooks:typecheck` and existing input-manifest/path tests pass before W2.
- [ ] Preserve active named scope, manifest identity, normalized bare/leading-slash spellings, exact-root membership, and descendant membership; reject no active workspace, global scope, inactive/other roots, and arbitrary paths. **Basis: D1, D2, D5.** **Verify:** temp-root tests exercise each class through the shared predicate and public input validator.
- [ ] Do not add a validation-layer adapter if extraction fails; fix the extraction root cause. **Basis: D1.** **Verify:** dependency inspection shows `path-security.ts` does not import the validation layer and original input tests use the extracted implementation.

### W2 — Make output path policy key-aware

- [ ] Extend `validateOutputPathPolicy(value, key)` so every key accepts `.spec/` and `.temp/`, while only `deliverable_path` and `deliverable_dir` additionally accept the active named workspace artifact root. **Basis: D3, D4, D6.** **Verify:** schema and resolver tests accept named-root deliverables and reject named-root `log_path`.
- [ ] Preserve the full-envelope loop in `validate-handoff-schema.ts` and overlay loop in `handoff-resolver.ts`; route both through the same policy without unifying callers. **Basis: D6, D13.** **Verify:** equivalent envelope and overlay cases have matching verdicts/errors.
- [ ] Replace the output diagnostic with D7 text that states the named artifact root applies only to deliverable keys. **Basis: D7.** **Verify:** `bun .claude/hooks/tests/test-path-security-golden.ts` passes its exact-string assertion.
- [ ] Put ambient workspace cases in existing temp-root suites, not the pure golden test: exact root, descendant, bare form, leading slash, other workspace, global workspace, no active workspace, arbitrary path, and `seo/`. **Basis: D2, D3, D5, D6, D12.** **Verify:** the schema-contract and resolver suites pass under the existing sandbox preload.
- [ ] Add a cache-order regression that first resolves and warms `activeWorkspace()` for one workspace, then changes the sentinel through the shared fixture seam and checks an output against the replacement workspace; choose opposing roots so omitting the reset would reverse the verdict and fail the test. **Basis: D12.** **Verify:** the case rejects the prior workspace root, accepts the replacement root, and demonstrably fails when its reset call is temporarily removed.
- [ ] Use `writeActiveWorkspaceState` / `seedWorkspaceState`, their existing `resetWorkspaceCache()` behavior, or process isolation at every fixture that writes or replaces the activation sentinel. **Basis: D12.** **Verify:** inspect every sentinel-writing fixture in the changed suites; each resets before its first output-path assertion, and no test adds a second cache-reset implementation.

### W3 — Implement fail-closed posture authority

- [ ] Extract recursive canonical subroutine `.md` discovery into `subroutine-registry.ts` and make the posture scanner reuse it. Count files recursively, not directory existence; empty directories remain catalog-free and full-tree discovery retains the `_`-prefixed skill/template exclusion. **Basis: D8.** **Verify:** posture tests cover nested files, empty directories, non-Markdown files, and `_`-prefixed skills; code search finds no duplicate scanner.
- [ ] Give the primitive an injectable resolution root and export only the smallest API needed by the scanner and validator. **Basis: D8, D12.** **Verify:** call-site search finds both consumers, no unused export, and no new `SkillInfo` field.
- [ ] Refine `validateHandoffOutputs` in order: explicit non-empty selection exempts only if every target is `log-only`; no selection exempts only for a resolved catalog-free log skill; `validateBatchOutputs` runs after both branches. **Basis: D8.** **Verify:** the schema matrix covers every branch and malformed selections still fail canonically.
- [ ] Pin the catalog-free log inventory as exactly `admin-activate-partner`, `admin-activate-workspace`, `admin-apply-framework-update`, `admin-create-resume-state`, `admin-design-mini-blueprint`, `admin-satellite-approve`, `admin-satellite-help`, `admin-satellite-mark-handoff`, `admin-satellite-reject`, `admin-satellite-resume`, and `admin-satellite-status`; label it membership, not behavior proof. **Basis: D8.** **Verify:** additions, removals, or first catalog files produce an explicit set diff.
- [ ] Leave `.claude/skills/dev-build-astro/SKILL.md` unchanged. **Basis: D8.** **Verify:** `git diff -- .claude/skills/dev-build-astro/SKILL.md` is empty for this issue.

### W4 — Author settled targets and preflight selection

- [ ] Add `handoff_output_mode: log-only` to `test-audit-technical-seo/subroutines/phases/whole-skill-setup.md` and the three settled `dev-build-astro` batch/finalize subroutines, preserving unrelated machine-parsed frontmatter. **Basis: D9.** **Verify:** posture validation accepts all four and rejects a log-only marker paired with an envelope deliverable key.
- [ ] Add `subroutines: [phases/whole-skill-setup]` to `seo-spider-preflight` in `.claude/workspaces/seo/blueprints/technical-seo-audit.md` and carry the identical selection in `technical-seo-audit-preflight-crawl-handoff`. **Basis: D10.** **Verify:** `bun run contracts:verify` reports no continuity error for the row.
- [ ] Keep `seo-spider-crawl` target-free and verify its named-root deliverable independently. **Basis: D3, D10.** **Verify:** crawl accepts `deliverable_dir` under `seo/` with no authored crawl selection.

### W5 — Add shipped-blueprint property coverage

- [ ] Add one focused blueprint-output-declaration test that enumerates shipped blueprints through `listAvailableBlueprints()` / `resolveBlueprint()`, derives skill, selection, scope, and root from declarations, uses the existing public phase parser, and delegates output validity to the canonical validator. **Basis: D11.** **Verify:** it neither exports/imports private `validatePlacement`, implements a second parser, nor invents the target it validates.
- [ ] Partition shipped blueprint files by `workspace_scope` and, for every named-scope blueprint, assert that its resolved `artifact_root` is accepted by the shared workspace predicate and by the canonical output validator for both deliverable keys. **Basis: D2, D11.** **Verify:** the named partition is exactly 11 files, both `deliverable_path` and `deliverable_dir` pass, and a population change fails with an explicit expected-set/count difference.
- [ ] For every named-scope blueprint, activate its resolved workspace and assert that the sentinel-derived legal root equals both the placement-forced `${resolved.workspace_package}/` root and `resolved.artifact_root`, using only public resolution plus the extracted predicate. **Basis: D1, D11.** **Verify:** the assertion fails if placement resolution and ambient output legality disagree; private `validatePlacement` remains unexported.
- [ ] Assert the global partition is knowingly excluded under `FU-GLOBAL-ARTIFACT-ROOT`, with the excluded files exactly `_template.md` and `fixture-extension-proof.md`. **Basis: D2, D11.** **Verify:** a newly added global blueprint fails the expected-set assertion instead of silently joining the exclusion.
- [ ] Exclude manual/user phases through declared attributes and encode only named sibling skips authorized by D13. **Basis: D11, D13.** **Verify:** every skip is traceable; no catch-all exclusion exists.
- [ ] Register the test as the same ordered append in `package.json` `hooks:selftest` and `SANCTIONED_ADDITIONS`, using the existing sandbox preload. **Basis: D11, D12.** **Verify:** direct execution and `bun run hooks:selftest` pass the exact target-order assertion.

### W6 — Update contract documentation

- [ ] Update handoff-schema and input-manifest/invocation contract docs so accepted path classes, the deliverable-key restriction, explicit-selection precedence, the catalog-free bridge, and batch rule match code. **Basis: D2, D3, D4, D7, D8.** **Verify:** targeted search finds no claim that roots apply to `log_path` or that log posture alone exempts catalog-bearing skills.
- [ ] Update `.claude/docs/reference-index.md` for the shared predicate, catalog primitive, output policy, and property test without duplicating canonical prose. **Basis: D1, D8, D11.** **Verify:** each changed/new surface has one current row and every path exists.
- [ ] Record global artifact-root support as a follow-up, not an available feature. **Basis: D2.** **Verify:** docs explicitly limit support to the active named workspace.

### W7 — Integrity and final gates

- [ ] Review changed TypeScript functions against advisory limits: cyclomatic complexity at most 10, cognitive complexity at most 15 if measured, nesting at most 4, body at most 50 lines, and at most 3 parameters unless justified. **Basis: D1, D6, D8, D11.** **Verify:** report repository-tool measurements; otherwise state cognitive complexity was not measured and manually report the other changed-function counts.
- [ ] Evaluate the rebased Visual Studio Maintainability Index for each changed production TypeScript function, recording Halstead Volume, cyclomatic complexity, and logical lines used by the formula. Flag a red score (0-9) or a band drop from the pre-change version/closest existing sibling; if the inputs are unavailable, report `not measured` and the reason rather than substituting line count. **Basis: D1, D6, D8.** **Verify:** execution notes include the three formula inputs and 0-100 result for every measured function, or an explicit per-function `not measured` entry.
- [ ] Apply Beck's simple-design rules and an Ousterhout red-flag scan to changed production TypeScript: passes tests, reveals intent, contains no duplication, and uses the fewest elements; report qualitative red flags by kind rather than inventing counts. **Basis: D1, D6, D8.** **Verify:** execution notes give a pass/finding for each rule and identify any information hiding, shallow-module, temporal-coupling, or duplicated-policy red flag with its concrete surface.
- [ ] Check changed lines for duplicate policy/scanner logic, clone families at least 100 tokens or 10 lines, unused exports, and single-use abstractions. **Basis: D1, D8.** **Verify:** search identifies one workspace predicate and one catalog traversal; typecheck reports no unused production export.
- [ ] Validate Agent Markdown: one H1, no skipped headings/bold pseudo-headings, and no unintended changes to frontmatter, identifiers, paths, contract IDs, or locked strings. **Basis: D7, D9, D10.** **Verify:** `bun run contracts:verify` passes and focused diff shows only intended contract edits.
- [ ] Record wall times for the property test and full verification; inspect catalog traversal for unbounded nested recomputation or repeated scans. No timing budget exists, so report low/no-budget risk rather than inventing a threshold. **Basis: D8, D11.** **Verify:** execution notes include wall times and the scan call path.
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

- [ ] `.spec/` and `.temp/` remain valid for every output key. **Basis: D3.** **Verify:** focused schema/resolver cases pass for every key/class pair.
- [ ] The active named root is valid only for deliverable keys, in exact-root and descendant, bare and leading-slash forms. **Basis: D2, D3, D5.** **Verify:** temp-root matrix passes.
- [ ] Named-root `log_path`, inactive/global/missing roots, and arbitrary repository paths fail. **Basis: D2, D3, D4.** **Verify:** envelope and overlay rejection cases pass.

### Deliverable posture

- [ ] Explicit all-log-only selection exempts; mixed, artifact-producing, unresolved, or malformed selection does not. **Basis: D8.** **Verify:** canonical selection matrix passes.
- [ ] Catalog-free log `admin-activate-workspace` exempts with no selection; catalog-bearing `test-verify`, `test-content-quality`, and unchanged `dev-build-astro` do not. **Basis: D8.** **Verify:** no-selection matrix passes in fixture roots.
- [ ] Adding a nested canonical `.md` to a catalog-free log skill revokes exemption; an empty directory or non-Markdown file does not. **Basis: D8.** **Verify:** mutation-style fixture cases pass.
- [ ] Batch always requires `deliverable_dir`. **Basis: D8.** **Verify:** existing exact batch failure remains.

### Blueprint and posture contracts

- [ ] All four D9 markers pass posture validation and no other subroutine changes. **Basis: D9.** **Verify:** posture suite and focused diff pass.
- [ ] Preflight declaration and carried selection match; crawl stays target-free. **Basis: D10.** **Verify:** continuity and blueprint contract tests pass.
- [ ] D11 uses shipped declarations/public resolvers and fails when a dispatchable shipped phase cannot form a compliant output declaration. **Basis: D11.** **Verify:** test review confirms inputs are derived before canonical validation.

## Verification Steps

- [ ] Run focused path, schema, resolver, posture, and blueprint tests under the existing preload. **Basis: D1, D3, D8-D12.** **Verify:** every command exits zero.
- [ ] Run `bun run hooks:typecheck`. **Basis: D1, D6, D8, D11.** **Verify:** exit code 0.
- [ ] Run `bun run contracts:verify`. **Basis: D9-D11.** **Verify:** exit code 0.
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

## Addendum Log

- 2026-08-07 — Scaffolded during portable seed import.
- 2026-08-07 — Round-2 classification identified `IF1-no-selection-posture-authority` and temporarily froze the competing claims.
- 2026-08-07 — **Fork IF1 claims preserved:** Slot A round-1: > audit all fourteen `output-type: log` skills against their live write behavior, correct every false declaration, and record the audit. Slot B round-1: > the skill-level exemption is legal only when the resolved skill is `output-type: log` and has no selectable subroutine catalog.
- 2026-08-07 — **Fork IF1 consequence:** posture alone depends on a drifting coarse label for unresolved catalog-bearing work; catalog absence fails closed but requires log-only catalog-bearing work to author its target.
- 2026-08-07 — **Fork IF1 disposition:** adopt explicit-selection precedence plus catalog absence; deduplicate catalog traversal in the registry; pin the eleven-member inventory; omit the non-load-bearing audit and `dev-build-astro` reclassification; retain named follow-ups.
- 2026-08-07 — Implementation synthesis merged D1-D13, both positions, both rebuttal rounds, repository grounding, and advisory quality constraints. Fidelity audit is next.
- 2026-08-07 — Fidelity repair after audit attempt 1 carried all three mismatches into the executable brief: W5 and acceptance criteria now require D11's named-root legality, sentinel/placement-root equality, and exact global exclusion tied to `FU-GLOBAL-ARTIFACT-ROOT`; W2 and acceptance criteria now require D12's cache-leak-failing case plus reset-seam inspection; W7 now names rebased Maintainability Index and Beck/Ousterhout Elegance reporting. No planning decision changed.
- 2026-08-07 — Refreshed implementation synthesis re-joined the repaired brief to active decisions D1-D13 and the applicable advisory standards. The inherited intent block now carries the required rationale and execution gate; all attempt-1 repair requirements remain integrated in W2, W5, W7, and acceptance criteria. Fresh slot-A fidelity audit is required before auto-approval can be evaluated.
