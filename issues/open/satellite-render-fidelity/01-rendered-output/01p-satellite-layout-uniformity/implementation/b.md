# Position

The direction is implementable, but the current implementation scaffold and inherited packets are not executable verbatim. Before execution, synthesis must correct audit semantics, wire config into the operational build handoff, remove duplicate selector names, add schema migration work, and replace source-text template tests with rendered-output verification.

### C1 — Make the implementation brief executable

Recommendation: Replace the implementation scaffold with an execution brief before implementation starts.

Evidence: The current brief still says �Pending planning synthesis� and has no grounding anchors, executable packets, or verification contract at `issues/open/satellite-render-fidelity/01-rendered-output/01p-satellite-layout-uniformity/implementation/plan.md:Inherited Intent Snapshot`, `:Grounding Anchors`, and `:Doc/Code Tensions`.

Smallest safe change: Synthesize P1 through P5 with the corrections in C2 through C8. Do not execute the inherited planning packets verbatim.

Verify: The resulting brief names every edited file, dependency order, acceptance command, preservation check, and migration step.

### C2 — Repair digest aggregation

Recommendation: Repair the existing DOM metric, but do not assume changing only `structuralHash` repairs network comparison.

Evidence: `structuralHash` already hashes tag-name order and is therefore copy-invariant, contrary to the packet diagnosis. `structuralSimilarity` Jaccards sets of exact per-page hashes, while `pairwiseResults` applies that result to every site pair and `pair` fails only when `value > threshold` at `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:structuralHash`, `:structuralSimilarity`, `:pairwiseResults`, and `:pair`.

Smallest safe change: Export `structuralHash`, replace its all-tag signature with the ordered landmark skeleton plus literal `data-section` sequence, and preserve `dom_structural_similarity`, its threshold key, halt code, and `pair` comparator. Add a multi-page fixture with unequal page inventories before locking `structuralSimilarity` unchanged. If that fixture fails the intended condition, P1 must explicitly authorize the smallest aggregation correction under the same metric.

Verify: Run the source digest test and `bun run test:audit-satellite-network`. Confirm same skeleton with different copy fails the gate, different skeleton passes, and unequal page inventories do not hide shared rendered structure.

### C3 — Preserve existing seed names

Recommendation: Use `picker_seed` and `layout_variance_seed_offset` unchanged from config through the handoff and selector.

Evidence: Those are the existing schema names at `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json:properties.picker_seed` and `:properties.layout_variance_seed_offset`. `DevBuildAstroHandoffInputs` and `buildDevBuildAstroHandoffInputs` currently carry neither at `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts:DevBuildAstroHandoffInputs` and `:buildDevBuildAstroHandoffInputs`.

Smallest safe change: Delete `layout_structure_seed` and `layout_structure_offset` from P2. Add the existing two names as required fields on the satellite TypeScript handoff and as one optional all-present-or-all-absent group in `.claude/skills/dev-build-astro/SKILL.md:inputs.optional`. Use required `project_name` as the selector's site identifier.

Verify: Extend `.claude/hooks/tests/test-satellite-network-orchestrator-wrapper.ts:buildDevBuildAstroHandoffInputs` to assert exact names, values, and absence of an ordinal or renamed aliases.

### C4 — Wire the config-aware handoff

Recommendation: Add the same config-aware builder, resolver, and CLI route already used by image bootstrap.

Evidence: `buildDevBuildAstroHandoffInputs(siteId, siteRoot)` is synchronous and cannot access network config. The adjacent pattern passes parsed config into `buildImageBootstrapHandoffInputs`, loads it in `resolveImageBootstrapHandoffInputs`, and exposes only the image-bootstrap command through `main` at `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts:buildDevBuildAstroHandoffInputs`, `:buildImageBootstrapHandoffInputs`, `:resolveImageBootstrapHandoffInputs`, and `:main`. The runbook gives image bootstrap an operational resolver command but gives `per-site-build` none at `.claude/workspaces/seo/satellite-network/runbook.md:per-site-image-bootstrap` and `:per-site-build`.

Smallest safe change: Make the builder accept `SatelliteNetworkConfig`, add `resolveDevBuildAstroHandoffInputs(networkId, siteId, siteRoot)`, add a `dev-build-astro-handoff-inputs` CLI branch, and document that command on the runbook build row.

Verify: Run `bun run hooks:selftest` and execute both CLI commands against a fixture config, asserting their JSON handoffs.

### C5 — Invoke selection during BaseLayout generation

Recommendation: Wire selection into BaseLayout generation, not only into a catalog, selector module, and template prop.

Evidence: The skill startup resolves declared handoff inputs, while the whole-skill path separately loads the pattern template when generating BaseLayout at `.claude/skills/dev-build-astro/SKILL.md:Startup Contract` and `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md:pattern-layout-template.astro load step`. The current template has one fixed body and no selection prop at `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro:Props` and `:<body>`.

Smallest safe change: Add the catalog and build-owned selector, then update the whole-skill BaseLayout step to invoke the selector from the two seed fields plus `project_name` and bake the selected ID into the generated layout. Keep the current branch as the absent-input default.

Verify: A satellite fixture must travel from resolved handoff inputs through selector output to built `dist` HTML. A generic fixture with no selection group must render the current landmark arrangement.

### C6 — Handle schema migration

Recommendation: Treat making the seed fields required as a schema migration.

Evidence: The schema currently fixes `_schema_version` at `0.5.0`, and the workspace contract says required-field changes need a version bump and migration note at `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json:properties._schema_version` and `.claude/workspaces/seo/satellite-network/README.md:Schema Version`. The TypeScript config interface does not declare either seed at `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts:SatelliteNetworkConfig`.

Smallest safe change: Bump the config version, update the README version and migration note, promote both fields to required, type them explicitly in `SatelliteNetworkConfig`, and update every versioned config fixture while preserving existing values.

Verify: Run the repository config-schema fixtures, hooks typecheck, and hooks selftest. Confirm old-version fixtures fail as migration cases rather than appearing current.

### C7 — Render and register tests

Recommendation: Replace source-presence template tests with real Astro rendering and register every new test.

Evidence: Literal source checks cannot prove that conditional Astro branches compile, preserve one landmark each, or produce different HTML. The template owns slots, transitions, scripts, and shared head behavior at `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro:Props` and `:<body>`. The fidelity verifier also accepts only literal `header|section|footer` markers and rejects dynamic marker values at `.claude/skills/dev-build-astro/scripts/verify-mockup-fidelity.js:extractMarkers`. The audit script currently runs only `run-fixtures.ts`, and framework verification has no generic `.test.ts` discovery at `package.json:scripts.test:audit-satellite-network` and `:scripts.framework:verify:core`.

Smallest safe change: Build one temporary Astro fixture per catalog ID plus the absent-ID default, inspect rendered `dist` landmarks and `data-section` order, and feed those files through the exported digest. Make `test:audit-satellite-network` run its source test and fixture runner, add a registered layout-structure test command, and invoke both from `framework:verify:core`.

Verify: Run both registered commands and `bun run framework:verify`. Assert distinct catalog IDs produce distinct rendered digests and the default preserves the existing arrangement.

### C8 — Define the network variety guarantee

Recommendation: Lock the selector acceptance to the actual guarantee before execution.

Evidence: Supported network sizes are 5, 10, and 15 at `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json:properties.package.properties.size`. A hash reduced over a catalog of at least three entries can collide, while the audit evaluates every site pair at `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:pairwiseResults`.

Smallest safe change: State whether acceptance requires at least two rendered structures per network or pairwise structural uniqueness. Do not claim the latter from the current per-site modulo selector. Keep site ordinal and an all-members field out unless synthesis changes the planning decision.

Verify: Test deterministic selection and rendered outcomes for representative 5-, 10-, and 15-site fixtures, then assert the exact locked network-level condition.

### C9 — Preserve boundaries and the barrier

Recommendation: Preserve generic builds, both anonymizer passes, terminology, and the series barrier as explicit diff gates.

Evidence: The current layout template is the generic source copied into generated layouts at `.claude/skills/dev-build-astro/kit/README.md:pattern-layout-template.astro`. The series still incorrectly declares the audit-owning leaves disjoint and parallel at `issues/open/satellite-render-fidelity/SERIES.md:01-rendered-output`. Framework verification is rooted at `bun run framework:verify` at `.claude/docs/architecture.md:Verification`.

Smallest safe change: Default absent selection to the existing branch, leave both dev-anonymize-dom scripts untouched, introduce only �layout structure� terminology, and correct the series to layout-before-mobile without changing phase 02.

Verify: Inspect `git --no-pager diff --stat`, run lifecycle selftest and framework verification, and confirm neither anonymizer script nor existing `archetype` identifiers changed.

# Recommended Direction

1. P1 repairs and exports the rendered digest, then proves metric behavior through source and multi-page network fixtures.
2. P2 adds the catalog, selector, exact seed names, config-aware builder/resolver, CLI route, schema migration, phase hash, runbook handoff, and wrapper tests.
3. P3 wires selection into whole-skill BaseLayout generation and proves each branch through rendered Astro output.
4. P4 registers audit and layout commands in `package.json:scripts.framework:verify:core`.
5. P5 corrects and preserves the serial barrier in `issues/open/satellite-render-fidelity/SERIES.md:01-rendered-output`.

# Simpler Alternative

If synthesis cannot resolve C2 and C8, implement only the audit repair and fixtures as a separate bounded change. Do not ship an unwired catalog, selector, or template branches. That alternative does not complete this leaf.

# Checklist

- [ ] A1 Replace the implementation scaffold with ordered P1 through P5 packets.
- [ ] A2 Correct the audit diagnosis and add unequal-page-inventory coverage.
- [ ] A3 Use `picker_seed` and `layout_variance_seed_offset` end to end.
- [ ] A4 Add the config-aware build resolver, CLI route, runbook command, and phase input.
- [ ] A5 Bump the config schema version and record migration.
- [ ] A6 Wire selector output into generated BaseLayout.
- [ ] A7 Build and compare real rendered fixtures for every catalog branch and the default.
- [ ] A8 Register all new tests in the framework verification chain.
- [ ] A9 Lock the network-level variety guarantee.
- [ ] A10 Preserve generic output, anonymizers, terminology, and the barrier.

## Decision Table

| Fork | Decision | Choice | Why | Risk | Claims |
| --- | --- | --- | --- | --- | --- |
| F1 | Where is structural variety defined? | Build-kit catalog and build-owned selector | Matches the selected satellite render path | Dead code unless BaseLayout generation invokes it | C4, C5 |
| F2 | How does the handoff reach config? | Config-aware satellite handoff resolver | Existing builder cannot access seed config | Runbook may continue dispatching the old five-field handoff | C3, C4 |
| F3 | How is the metric repaired? | Repair the existing DOM metric | Existing pair and halt surfaces already own enforcement | Digest-only repair may not handle page inventory differences | C2 |
| F4 | What is scored? | Compare rendered dist HTML | buildPayload already reads rendered files | Ledger provenance could be substituted accidentally | C2 |
| F5 | What is preserved for generic builds? | Preserve absent-input generic behavior and anonymizers | Keeps non-satellite callers and cosmetic passes unchanged | Branch defaults can drift without rendered regression coverage | C5, C9 |
| F6 | What vocabulary is used? | Use layout structure, not archetype | Avoids a third meaning for an existing term | New aliases could reintroduce ambiguity | C3, C9 |
| F7 | How are tests registered? | Register source, fixture, and render tests | No generic test discovery covers new files | Passing local tests could remain outside core verification | C7 |
| F8 | What is the rollout barrier? | Preserve layout-before-mobile barrier | Both leaves own audit-core work | Parallel execution can conflict in the shared file | C9 |

## Outside Frame

- OF1 No changes to `design-pick-from-pool` or `design-create-compositions`.
- OF2 No changes to either dev-anonymize-dom pass.
- OF3 No ledger-hash audit evidence.
- OF4 No site ordinal, run counter, wall clock, or separate all-members field.
- OF5 No generic layout redesign beyond preserving the existing default branch.
- OF6 No phase-02 series changes.

## Rebuttal Addendum

### Rebuttal Round 1

- **Adopt `a-C1` / `a-F4`.** P1 must reuse the literal `header|section|footer` `data-section` extraction contract.
- **Adopt `a-C2` / `a-F1`, refining `b-C2` / `b-F3`.** Replace set-Jaccard with `maxContainment`; a structuralHash-only change cannot repair unequal inventories. Replace the ineffective copy-length test with `a-C3`�s same-sequence, unequal-inventory fixture at threshold `0.7`.
- **Adopt `a-C4` / `a-F2`.** P2 must mirror the config-aware image-bootstrap builder/resolver and migrate the CLI, runbook, phase input map, typed config, schema version, README note, fixtures, and sole wrapper-test caller.
- **Adopt `a-C5` / `a-F3`.** Register every authored test explicitly in `framework:verify:core`.
- **Contest `a-C6` / `a-F5`.** P4 must retain `after: P1, P3` because `a-C7` requires rendered P3 evidence. Running P4 before P3 would leave that evidence unavailable.
- **Adopt `a-C7` / `a-F6`.** Use a rendered fixture for selected-kit behavior and generic absent-input output rather than source-presence assertions.
- **Refine the `b-C8` escalation.** Catalog collisions across five sites remain unresolved and synthesis must define the network-level variety guarantee or selector behavior. Digest �domination� is not the issue because hash equality is exact; the rendered skeleton must simply encode kit differences.
- **No delta** to `b-C3`, `b-C5`, `b-C9`, or the phase-02 exclusion.
- **Mechanical correction:** change B�s owned table header to `Fork | Decision | Choice | Why | Risk | Claims` before synthesis. This is not a new fork.

### Rebuttal Round 2

- **Refine `a-F1`: adopt `a-C2` and sharpen the `b-C8` escalation.** Repair `structuralHash` and replace `structuralSimilarity` set-Jaccard with containment over rendered page digests. Preserve `buildPayload` reading `dist`, `pairwiseResults` checking every site pair, and `pair` failing only above the existing threshold. Contest any claim that the current hash-modulo selector guarantees pairwise uniqueness.
- The existing contract cannot guarantee pairwise uniqueness. `project_name`, `picker_seed`, `layout_variance_seed_offset`, and `package.size` provide no collision-resolution authority. A finite JSON catalog selected independently per site cannot map arbitrary identifiers injectively without a members list, assignment field, ordinal, or declared/sorted site order.
- **O1:** Preserve the boundary and define collisions as a blocking audit failure rather than guaranteed successful generation.
- **O2:** Require successful pairwise-unique generation and explicitly authorize one currently forbidden network-aware input. Synthesis must define that input before implementation.
- **O3:** Weaken acceptance to a collision-tolerant network condition and define its audit rule. Hash-modulo still cannot guarantee even two structures without fail-closed validation.
- The smallest safe change before that choice is the metric repair and fixtures only. Do not lock catalog cardinality or ship selector/template wiring as complete. If O2 uses one static recipe per structure, 15 recipes are necessary for size 15 but remain insufficient without collision-free assignment.
- Verification must prove unequal page inventories cannot hide a shared digest, same rendered structure with different copy fails, and different ordered landmark/`data-section` structures pass. After the choice, test noncanonical 5-, 10-, and 15-site identifiers against the exact selected condition.
- Any later selection wiring must carry the existing seed names through the satellite handoff builder, phase input map, and dev-build-astro input manifest, invoke the CommonJS selector during BaseLayout generation, and verify `pattern-layout-template.astro` `Props` and body through rendered `dist` HTML. Preserve the existing JSON catalog and CommonJS module conventions, with no ordinal, members list, assignment field, or hidden site ranking.

**`a-F1` remains unresolved until synthesis or the operator selects O1, O2, or O3. Execution must not claim a network guarantee before that decision.**
