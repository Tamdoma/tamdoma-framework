# Round 26 A view (repair-routing, gate-binding, batch-or-inline)

HEAD 09f8b8047, 2026-10-06. Written blind to round26-B.md.

## Agreed facts (A)
- Foundation gate: development-foundation-verify runs test-verify route foundation (content-extraction-coverage plus component-coverage) with `repairs_with: dev-extract-batch` (local-business-website.md:161-166). component-coverage.md:62-65 marks every component and nav-marker finding `unmappable` by design. gate-repairs.ts:18-26 keys repair kinds by blueprint phase name (`development-foundation-verify: ['missing_fields']`) and throws UnmappableFinding at :106-108. The repair lane only dispatches a batch skill (parallel.md:183-185, batch-lane.ts:347-387).
- An owner already exists for component fixes: dev-build-astro routes `targeted` and `apply-change` (SKILL.md:291-296), with targeted/failing-checks.md and apply-change.md reading the existing project.
- Gate-run binding already holds: advance-phase checkGateRule accepts only a repairs.json whose gate_handoff_id equals the latest gate handoff (advance-phase.ts:366-388), and batch-lane repair refuses stale runs (parallel.md:184). The loss is evidence, not safety: test-verify writes fixed basenames `<log_dir>/findings.json` and `repairs.json` (test-verify SKILL.md:214,231-233), so every gate sharing the logs folder overwrites earlier receipts.
- Split gates: all 16 dev-build-astro gates declare `phases: ["development"]` (verification-gates.json), and runVerificationGates matches the exact handoff phase or `*` (skill-completion.ts:556-557). No blueprint has a `development` phase. Direct mode passes `direct-mode` (skill-completion.ts:159), so gates never run there either. Six blueprints dispatch dev-build-astro by route (component-build, data-extraction-prep/finalize, page-assembly-prep/finalize, forms-declaration). post-build-gate.md:159-196 already runs most of the same scripts inline in page-assembly-finalize.
- Shape discovery: inline Step 4b samples every CUSTOM page plus the first per stem (whole-skill-default.md:154-193, L04 lock). The unused prep route compute-batch-assignments assigns every scoped completed page, not the sample, and falls back to all pages with a warning when the scope matches nothing (compute-batch-assignments.md:~110-115). design-shape-extraction-batch exists (allowed-tools Read, Write) but no blueprint phase uses it. Stopsol ran every page through batch: 32/32 manifests, 45 components, audit passed (#138).

## Q1 · Who fixes a failed foundation finding?
- 1a (recommended): each finding kind names its owner. The verify subroutine's finding-to-kind table (component-coverage.md:62-63, content-extraction-coverage.md:63) declares owner skill and route per kind. gate-repairs groups findings by owner instead of keying kinds by blueprint phase name. Batch owners go through batch-lane repair as today. A non-batch owner (dev-build-astro `targeted`, failing component files and nav markers) gets one targeted dispatch reading the same findings bound to the gate handoff id. Acceptance stays the gate rerun with `repairs: []`. `unmappable` remains only for a finding with no owner. Breaks later: a new kind needs an owner row; a missing row is a named error at emit.
- 1b: split the foundation gate into a data gate (repairs_with dev-extract-batch) and a component gate. Still needs a non-batch repair path for components, so it adds a phase without removing the mechanism 1a needs.
- 1c: keep unmappable plus a hand fix by the operator. Today's behavior. Every component finding stops the run for a human.

## Q2 · When does a dev-build-astro gate run?
- 2a (recommended): bind gates to the skill's own routes (`routes: [page-assembly-finalize]`), matched against the resolved route of the handoff. Route names belong to the skill, so no blueprint phase names are hardcoded and every blueprint plus direct mode (`default` runs all) gets the same gates. Each gate lists the first route where its inputs exist. Breaks later: a renamed route must update the gate list in the same skill folder.
- 2b: bind to exact blueprint phase names (`development-page-assembly-finalize`). Works today, but the skill hardcodes names from four blueprints and breaks on any rename or new blueprint. Direct mode stays ungated.
- 2c: artifact-based applicability (run when inputs exist). A missing input then means a silent skip, which hides exactly the failure the gate should catch.
- Sequencing: architecture, sitemap, consent and schema gates turn on in the same change as their verifier-boundaries fixes (Round 23 Taken). Otherwise every build blocks on known-broken verifiers.

## Q3 · How does shape discovery run?
- 3a (recommended): batch every completed page, one shape manifest per page, finalize merges per shape and counts frequency (whole-skill-default.md:198 already selects the best sample per shape). Stopsol proved it end to end. Reverses L04's sample: L04 removed the cost of 188 redundant samples, while parallel batches remove the time cost and every page's content variance reaches the components. Phases become design-components-prep, design-components (batch), design-components-finalize. Cost: more tokens on large sites, and the operator reverses a delivered lock.
- 3b: batch the same CUSTOM plus first-per-stem sample. Keeps L04, but for most sites the sample fits one or two batches, so three phases buy little speed.
- 3c: keep inline on the sample. Fewest moving parts. The unused prep route and batch skill stay dead or get removed, and unsampled pages can still carry shapes the components cannot hold.

## Plain repairs (no choice)
- Gate receipts are unique per gate run (findings and repairs under the gate handoff's own directory or id), so later gates never overwrite earlier evidence. The gate_handoff_id check stays.
- gate-repairs stops keying kinds by blueprint phase names (gate-repairs.ts:18-26). This is the same hardcoding as Q2.
- Under any Q3 option, the prep scope fallback ("warn and fall back to all completed pages") is removed per the no-fallback rule. A batch worker reads its page through `reads: create: [spec_path]` (docs-identity 20b: helpers get what they need). The manifest leaves pending only once workflow-point-repairs #135 (indented units sync) lands.
- The post-build-gate inline runs and the hook gates read one gate list, so the two cannot drift.

## Pitfalls (A)
- Done criteria: a component nav-marker finding reaches dev-build-astro and passes on the rerun. Two gates in one logs folder keep both receipts. A split blueprint and direct mode both run page-assembly-finalize gates. A fixture site with three stems and two CUSTOM pages is covered as Q3 decides.
- Moot check: none of the three questions is moot after the Taken decisions. The verifier-boundaries Taken only sets Q2's sequencing.
