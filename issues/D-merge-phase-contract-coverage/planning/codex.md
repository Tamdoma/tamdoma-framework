# Position

The core fix should be a small authoring contract plus a full current-surface backfill, not a new runtime system. I now recommend absorbing the current sibling issue folders into this one umbrella issue, if absorption means "one implementation program with named workstreams" rather than "one generic coverage table replaces all concrete fixes."

The framework already teaches that work flows through workspace, blueprint, phase, skill, and subroutine, and that skills produce deliverables that later phases consume (`.claude/docs/framework-overview.md`). The runtime already writes handoffs, delegates through the Task envelope, reads logs, verifies deliverables, and advances state (`.claude/workflow/orchestrator.md`). The validation model already separates hook-owned deterministic verification from explicit `test-verify` phases (`.claude/workflow/orchestrator/verification.md`). So the missing piece is not another manager. The missing piece is an authoring rule: if a phase promise is blocking, it must say which existing layer enforces it.

My recommended mental model is: "Every important promise gets an owner label." If `navigation-spec-v1` must survive into a rendered header, that promise needs a row saying source, consumer, verifier, block point, and failure code. If writer markdown must become HTML, that promise needs an owner. If an image slot must resolve to a real asset, that promise needs an owner. The row does not do the runtime checking itself; it points to the existing hook, gate script, or `test-verify` subroutine that does.

The operator's all-case constraint changes the implementation bar, not the mechanism. We should not merely document the pattern for future authors. The implementation phase should sweep every current workspace and blueprint: `website`, `landing-pages`, `seo`, `pitch`, and the `global` template workspace; the website blueprints `technical-seo-fix`, `national-brand-website`, `local-business-website`, and `ecommerce-website`; the landing-page blueprint `advertising-landing-page`; the seo blueprints `technical-seo-audit`, `backlink-portfolio-audit`, and `satellite-network`; the pitch blueprint `client-pitch-presentation`; and the special workspace surfaces under `seo/satellite-network` and `pitch` that carry phase data outside blueprint prose. Each phase boundary should either get a local coverage declaration, receive the missing runtime owner, or be explicitly classified as advisory/not-yet-guaranteed.

Absorbing the sibling issues makes sense because the current folder set is not fifteen unrelated feature requests. It is mostly one repeated framework failure showing up in different clothes: a producing phase promises a shape, source, render result, execution rule, operator invariant, resume state, or design-system behavior, and a later phase relies on it without a first-class owner. The framework's execution hierarchy is already workspace -> blueprint -> phase -> skill -> subroutine (`.claude/docs/framework-overview.md`). The cleanest operator mental model is therefore one umbrella pass over that hierarchy, not a separate planning lifecycle for every symptom.

The current docs already say `test-verify` is for deeper cross-reference checks after risky output phases (`.claude/docs/validation.md`). The `test-verify` skill already describes itself as deterministic cross-reference verification, not open-ended review (`.claude/skills/test-verify/SKILL.md`). That makes it the natural enforcement owner for most phase-boundary artifact comparisons. Handoff validation should stay focused on invocation shape, path-backed inputs, outputs, selected subroutines, and user confirmation (`.claude/workflow/orchestrator/handoff-schema.md`). Skill-shape scanning should stay focused on skill and subroutine structure (`.claude/workflow/skill-shape-contract.md`). This issue should connect those layers, not blur them.

# Recommended Direction

Use local `## Contract Coverage` declarations plus `contracts:verify`, then backfill all current workspaces and blueprints, and absorb every current sibling issue into one implementation workstream map.

I recommend local declarations over a central registry. A central registry looks tidy at first, but it creates a second place the maintainer has to remember. The framework already tries to keep obligations near their owner: `SKILL.md` owns skill-wide rules, subroutines own target procedures, `handoff-schema.md` owns handoff shape, and `test-verify` subroutines own verification procedures (`.claude/workflow/skill-shape-contract.md`). Contract coverage should follow the same local-ownership style.

The declaration should be deliberately boring:

```markdown
## Contract Coverage

| id | source | consumer | enforced_by | blocks_at | failure_code | status |
|---|---|---|---|---|---|---|
| nav-spec-renders-header | _navigation-spec.json | Header.astro | test-verify:verify/nav-render-coverage | development-render-verify | NAV_RENDER_COVERAGE_FAILED | blocking |
```

The verifier should live in the existing `contracts:verify` lane. `package.json` already wires `contracts:verify` into `framework:verify`, and `contracts-verify.ts` already verifies generated framework contract freshness. Extending that script keeps the mental model simple: static framework contract drift belongs in contracts verification.

The all-case buildout should use existing blueprint attachment points:

- Add or validate `## Contract Coverage` near each blueprint's `## Handoffs`, `## Verification Strategy`, or equivalent phase-boundary section.
- Update `.claude/workspaces/global/blueprints/_template.md` so new blueprints inherit the pattern.
- Scan frontmatter `phases`, documented handoffs, explicit `test-verify` phases, checkpoints, and parallel declarations.
- Include non-blueprint phase data surfaces such as `seo/satellite-network/runbook.md`, `phase-input-map.json`, schemas, scripts, examples, and `pitch` config/schema files when they define data consumed by later phases.
- Produce a verifier-visible current-surface coverage result without reading from `issues/` at runtime.

The absorption should be explicit. The synthesized implementation plan should migrate each sibling issue into one of these umbrella workstreams, then delete or archive the sibling issue folder only after the migrated workstream is present in `implementation/plan.md`:

- Framework verification provenance: `P-draft-decouple-verify-issues`.
- Data-shape and canonical-source contracts: `P-draft-section-shape-alignment`, `P-draft-canonical-geo-source`, `P-draft-canonical-business-sections`.
- Render and content fidelity contracts: `P-draft-section-markdown-piping`, `P-draft-mockup-content-coverage`, `P-draft-render-image-coverage`, `P-draft-meta-verification-coverage`.
- Asset, navigation, and component wiring contracts: `P-draft-image-prop-wiring`, `P-draft-nav-rendering-layer`.
- Orchestrator execution contracts: `P-draft-parallel-execution-mandate`, `P-draft-handoff-constraint-propagation`, `P-draft-orchestrator-resume-contract`.
- Design-system propagation contracts: `P-draft-design-system-motion`.

This absorption means the final implementation issue owns the concrete verifier or runtime owner for each row, not only the authoring declaration. For example, the markdown-piping workstream still has to change the Astro generation and leak gate; the nav workstream still has to materialize typed header rendering; the parallel-execution workstream still has to harden handoff/spawn validation. The `## Contract Coverage` row is the routing label, not the fix itself.

The static check should not duplicate runtime verification. It should only answer:

- Is the declaration shaped correctly?
- If status is `blocking`, does it name an enforcement owner?
- Does the named owner exist when it is path-backed?
- Does it have a failure code?
- Is it explicitly `advisory` when no blocking runtime check exists?
- Did every current workspace, blueprint, phase boundary, and known workspace-specific phase-contract surface get classified?
- Did every absorbed sibling issue land as an implementation workstream with either a concrete enforcement owner or an explicit advisory/not-yet-guaranteed classification?

The actual runtime behavior stays in the existing owners: hooks, deterministic deliverable verification, skill-specific gate scripts, and `test-verify` phases (`.claude/docs/validation.md`).

# Risks

The main risk is ceremony creep. If every note becomes a contract row, the framework will feel heavier. The mitigation is to scope this only to blocking cross-phase promises: one phase produces or preserves something, another phase consumes it, and silent failure would change runtime output or phase progression.

The second risk is false confidence. A row saying `enforced_by: test-verify:verify/render-coverage` is only useful if that verifier actually checks the claim. This issue should require owner existence now, and should consider whether deterministic verifier-owned contracts require fixture coverage. It should not pretend a named but weak verifier solves the concrete runtime defect.

The third risk is over-folding sibling issues. I am now accepting the folder-level consolidation, but only with a stronger guardrail: every absorbed issue must become a named implementation workstream with its original outcome preserved. The umbrella issue can delete sibling folders as process artifacts; it cannot delete their behavior. If the behavior is not implemented, the umbrella must mark that contract advisory/not-yet-guaranteed and keep it visible in the workstream map.

The fourth risk is a fake "covered" state. A blueprint row that points to a missing or weak verifier is worse than no row because it gives the maintainer confidence without protection. For current candidate contracts, implementation should either name an existing real owner, add the smallest real owner in the appropriate existing layer, or classify the promise as advisory/not-yet-guaranteed and keep the absorbed workstream open. It should not mark an issue-folder reference as enforcement.

The fifth risk is implementation blast radius. Absorbing all folders makes the issue large. The mitigation is not to split the process back into separate folders, because that recreates the coordination problem. The mitigation is to use one ordered implementation plan with independent workstreams, shared verification commands, and an explicit rule that each workstream may only touch the smallest framework surfaces needed to install or route its enforcement owner.

# Simpler Alternative

The simpler alternative is a documentation-only rule: add one paragraph saying every blocking cross-phase contract must name an owner. I reject that as too weak. The repeated failure pattern is already caused by prose promises without enforcement. The smallest credible fix needs a static verifier.

A second simpler alternative is to add the rule only to `test-verify` docs. That is also too narrow because some contracts belong in handoff validation, hook validation, skill-specific gate scripts, or `framework:verify`, not only `test-verify` (`.claude/docs/validation.md`).

# Checklist

- [ ] Choose local `## Contract Coverage` declarations unless Claude shows a lower-maintenance existing surface.
- [ ] Extend `contracts-verify.ts` instead of creating a new package script.
- [ ] Define a tiny required field set: `id`, `source`, `consumer`, `enforced_by`, `blocks_at`, `failure_code`, `status`.
- [ ] Allow `status: advisory` for prompt-facing obligations that are not runtime guarantees.
- [ ] Validate path-backed enforcement owners where practical.
- [ ] Keep runtime checks in existing owners.
- [ ] Backfill every current blueprint under `.claude/workspaces/*/blueprints/*.md`.
- [ ] Update `.claude/workspaces/global/blueprints/_template.md`.
- [ ] Scan every current blueprint frontmatter `phases` list and documented `## Handoffs` section.
- [ ] Include explicit verification phases, checkpoints, `parallelizable`, and `parallel-with` declarations when they create downstream execution contracts.
- [ ] Include `seo/satellite-network` runbook, phase input map, schemas, scripts, examples, and README when they define phase-consumed data.
- [ ] Include `pitch` blueprint config and schema files when they define phase-consumed data.
- [ ] Add examples for data-shape mismatch, canonical-source split, and rendered-output omission.
- [ ] Absorb every current sibling issue into the umbrella implementation plan as a named workstream.
- [ ] Preserve each absorbed issue's original requested behavior and acceptance criteria inside that workstream.
- [ ] Delete or skip the sibling folder process only after its behavior has been migrated into the umbrella plan.
- [ ] Require every absorbed workstream to name the existing enforcement layer it will use: handoff validation, hook validation, deterministic deliverable verification, skill gate script, `test-verify`, or `framework:verify`.
- [ ] Mark any absorbed behavior that cannot be implemented in this pass as advisory/not-yet-guaranteed in the contract coverage map, not silently solved.
- [ ] Re-run `contracts:verify`, `skills:scan`, and the relevant TypeScript checks.

## Rebuttal Addendum

Pending peer independent position.

## Addendum Log

- 2026-05-22: Wrote Codex independent planning position from the imported planning brief and live framework grounding.
- 2026-05-22: Revised Codex position to incorporate the operator's all-case buildout requirement across existing workspaces, blueprints, phases, handoffs, verification phases, and workspace-specific runtime surfaces.
- 2026-05-22: Revised Codex position to recommend absorbing all current sibling issue folders into one umbrella implementation program, with each sibling preserved as a named workstream rather than a separate consult lifecycle.
