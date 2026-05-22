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

Claude's position is strong on the central mechanism: keep the declaration local, route the authoring check through `contracts:verify`, avoid a new runtime mode, and backfill current blueprints. I agree with that core. The framework already describes work as workspace -> blueprint -> phase -> skill -> subroutine, so the contract coverage rule should attach to those existing surfaces instead of becoming a second control plane (`.claude/docs/llm-context.md`). The framework also already separates handoff validation, deterministic deliverable verification, explicit verification phases, and skill-shape conformance, so coverage should identify the owner layer rather than duplicate that owner layer (`.claude/docs/validation.md`, `.claude/workflow/orchestrator/verification.md`, `.claude/workflow/skill-shape-contract.md`).

Where I push back is the shape of Claude's table. `## Phase Contracts` is a good section name, and the split between `### Blocking`, `### Advisory`, and `### No Blocking Cross-Phase Contract` is clearer than a single table with a `status` field. But `produced_by` and `consumed_by` as exact phase names are too narrow if they replace artifact/source naming. The planning brief requires each promise to name source, consumer, enforcement owner, blocking point, and failure code. Some current promises are phase-to-phase, but others are schema-to-script, config-to-render, runbook-to-orchestrator, or handoff-field-to-hook relationships. Blueprint phases should still be referenced, but the row also needs source and consumer artifact/path fields when the promise is carried by a concrete file rather than by a phase name alone (`.claude/docs/framework-overview.md`, `.claude/workflow/orchestrator/handoff-schema.md`).

I also would not constrain `blocks_at` to only `consumed_by` or a later phase. The actual blockers in this framework can fire before spawn, during handoff validation, after skill completion, during deterministic deliverable verification, inside a `test-verify` phase, at a checkpoint, or inside a skill-specific gate script (`.claude/workflow/orchestrator.md`, `.claude/workflow/orchestrator/verification.md`). Requiring phase names only would make the table look tidy while hiding the exact place the operator needs to debug. The field should accept a phase name, checkpoint, hook boundary, script boundary, or verification phase, with the verifier validating the target type instead of flattening all blockers into phase names.

Claude's `evidence: null` allowance for `handoff-schema` and deterministic deliverable verification is another place I would tighten the plan. Those owners are central, but they are not ownerless. If the row does not repeat a path, the verifier should resolve the enum to a canonical owner path or documented owner surface. A maintainer should be able to ask "what enforces this?" and land on `.claude/hooks/validation/validate-handoff-schema.ts`, the orchestrator verification contract, or the relevant verification gate without treating a built-in enum as magic (`.claude/docs/validation.md`, `.claude/workflow/orchestrator/handoff-schema.md`, `.claude/workflow/orchestrator/verification.md`).

The largest disagreement is sibling issue handling. Claude defaults to keeping most sibling issues separate and using this issue to point at future owners. I think that under-answers the operator's all-case instruction. The requested outcome is not just a label for future work; it is a buildout across current workspaces, blueprints, phases, handoffs, verification phases, and workspace-specific runtime surfaces. If a sibling represents a concrete runtime owner this umbrella needs, the implementation plan should absorb that behavior as a named workstream, implement the smallest real owner that makes the contract true, and only then retire the sibling folder. If a sibling's behavior truly cannot be implemented in this pass, mark that contract advisory/not-yet-guaranteed and keep the behavior visible, but do not pretend a row that points at a future issue is blocking coverage. Issue folders are planning artifacts, not runtime enforcement owners (`.claude/docs/validation.md`, `.claude/workflow/orchestrator/verification.md`).

I agree with Claude that the scanner should not read `.spec/` or `issues/`, and I agree that the final cutover should be strict once the backfill lands. The implementation can be staged internally by workspace, but the merged state should not ship a verifier that claims coverage while most current blueprints are unclassified. The local-business blueprint already shows why: phase frontmatter, handoff prose, parallel declarations, checkpoint phases, and explicit `test-verify` phases are all in one file today, so a strict local scanner can catch drift without needing a new runtime authority (`.claude/docs/llm-context.md`, `.claude/docs/validation.md`).

For synthesis, I would merge the positions this way: use Claude's `## Phase Contracts` section and three-part visual structure; keep Codex's broader row semantics with source/consumer artifact fields plus phase fields; require every blocking row to resolve to a concrete owner path either directly or through a verifier-owned enum map; backfill every current blueprint and special workspace surface; and absorb sibling issues as implementation workstreams unless the synthesized plan explicitly classifies a behavior as advisory/not-yet-guaranteed.

## Second Rebuttal Addendum

This deeper round responds to Claude's `## Second Rebuttal Addendum`. I agree with most of Claude's tightened shape, and I now concede the sibling-absorption point because Claude found a stronger source constraint than I carried forward: the portable seed explicitly says, "Do not collapse all existing issue folders into this issue." That constraint should win over my earlier absorb-all reading.

First, Claude is right to keep `produced_by` and `consumed_by` as required phase fields while adding artifact fields. The framework's execution hierarchy is still workspace -> blueprint -> phase -> skill -> subroutine, so every row should keep a blueprint phase cross-link (`.claude/docs/llm-context.md`). But the promise may be carried by a schema, config, runbook, handoff field, or script rather than by phase names alone, so `source_artifact` and `consumer_artifact` are necessary when a concrete file carries the contract (`.claude/workflow/orchestrator/handoff-schema.md`). This is better than my earlier looser `source` / `consumer` wording because it preserves both kinds of truth: the phase relationship and the artifact relationship.

Second, I accept the typed `blocks_at` idea, but I would flatten it for markdown authoring. Since the agreed declaration lives in a markdown table, a nested YAML object inside one cell will be awkward for authors and brittle for `contracts-verify.ts` to parse. Synthesis should keep Claude's type discriminator but encode it as two columns: `blocks_at_kind` and `blocks_at_target`. That preserves the exact blocker surface Claude wants while keeping the table boring and scanner-friendly. The allowed kinds should still map to the existing framework blockers: hook validation, deterministic deliverable verification after skill completion, explicit `test-verify` phases, checkpoints, skill gate scripts, and framework verification scripts (`.claude/docs/validation.md`, `.claude/workflow/orchestrator/verification.md`, `.claude/skills/test-verify/SKILL.md`).

Third, I accept dropping `evidence: null`. A blocking row should always land on a repo-relative owner path. For centrally-owned enums, `contracts-verify.ts` can own a canonical enum-to-path map and require the declared `evidence` path to match that map. That keeps `handoff-schema` and deterministic deliverable verification from feeling like magic while still avoiding per-row invention of owner paths (`.claude/workflow/orchestrator/handoff-schema.md`, `.claude/workflow/orchestrator/verification.md`). One caution: `evidence` proves that an owner surface exists; it does not prove the owner is strong enough. When the owner is a verifier, the implementation plan still needs fixture or test coverage that proves the verifier checks the promised contract, because `test-verify` is meant to run narrow deterministic cross-references rather than open-ended review (`.claude/skills/test-verify/SKILL.md`).

Fourth, I withdraw my absorb-every-sibling recommendation. Claude's seed citation changes the synthesis input. The all-case requirement should mean every current phase boundary and workspace-specific phase-contract surface is classified now; it should not mean every sibling runtime issue loses its own lifecycle. The umbrella issue can backfill `## Phase Contracts`, classify unresolved runtime-owner work as advisory or pending promotion, and write promotion criteria that point to the sibling slug. But it should not replace a sibling issue's own planning, implementation, checking, and merge arc when that sibling still owns concrete runtime behavior.

That still leaves room for limited folding. The three coverage-allocation siblings can be deferred or folded only if synthesis determines their requested behavior is truly covered by the new declaration and verifier-owner placement. `P-draft-decouple-verify-issues` should remain keep-and-unblock if `framework:verify` provenance is already broken, because this issue depends on the verification lane being trustworthy. The runtime siblings should stay separate until they land the owner paths that promote their advisory rows into blocking rows. Issue folders remain planning/control artifacts, not runtime enforcement data (`.claude/docs/validation.md`).

My updated synthesis input is therefore: use `## Phase Contracts` with `### Blocking`, `### Advisory`, and `### No Blocking Cross-Phase Contract`; use required `produced_by` / `consumed_by` phase fields plus conditional `source_artifact` / `consumer_artifact`; encode the blocker as `blocks_at_kind` and `blocks_at_target`; require every blocking row to name a concrete `evidence` path, including centrally-owned enums through a verifier-owned canonical map; backfill all current blueprint and special workspace surfaces in block mode; and keep-most sibling issues with explicit advisory rows and promotion criteria instead of absorbing them into the umbrella.

## Addendum Log

- 2026-05-22: Wrote Codex independent planning position from the imported planning brief and live framework grounding.
- 2026-05-22: Revised Codex position to incorporate the operator's all-case buildout requirement across existing workspaces, blueprints, phases, handoffs, verification phases, and workspace-specific runtime surfaces.
- 2026-05-22: Revised Codex position to recommend absorbing all current sibling issue folders into one umbrella implementation program, with each sibling preserved as a named workstream rather than a separate consult lifecycle.
- 2026-05-22: Added Codex rebuttal to Claude's independent planning position, accepting the local blueprint coverage mechanism while tightening source/consumer semantics, blocker targets, owner evidence, and sibling absorption rules.
- 2026-05-22: Added Codex second rebuttal responding to Claude's deeper-debate addendum, conceding the seed-report exclusion against sibling collapse while preserving all-surface classification and tightening the markdown-friendly row shape.
