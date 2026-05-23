# Position

Codex supports the issue, but the planning brief should be tightened before synthesis. The user intent is sound: `client-gallery` and `service-area-grid` are recurring local-business section patterns, and the framework should stop making each consumer rediscover their section shape, copy fields, data binding, and verifier expectations. The right Tamdoma shape is not a shared Astro component library. It is a canonical section bundle: a required component ID, a reference template, a coverage contract, a composition binding contract, writer unit-spec guidance, and deterministic verification.

That recommendation follows the framework's execution model: blueprints call specialized skills in sequence, and each skill owns one class of deliverable (`.claude/docs/framework-overview.md`). The local-business blueprint routes through `write-content`, `design-create-components`, and `design-create-compositions`, so the canonical behavior has to land inside those existing skills rather than in a parallel delivery lane (`.claude/docs/llm-context.md`). `design-create-components` already treats component-library coverage as a completion invariant, and its E-commerce Coverage Contract is the closest live precedent for "required components when upstream page metadata proves the need" (`.claude/skills/design-create-components/SKILL.md`, `.claude/skills/design-create-components/kit/contracts.md`).

I did not read the peer consultant file for this pass.

# Recommended Direction

Use the E-commerce Coverage Contract pattern as the model, but do not copy the current planning brief exactly.

First, define a Local-Business Coverage Contract in `design-create-components/kit/contracts.md` and wire it into `analysis/gap-analysis.md` plus component construction. The trigger should be explicit and data-backed: local-business scope from the IA/handoff plus homepage and at least one service or industry template. The contract should require `comp-section-client-gallery` and `comp-section-service-area-grid`, then halt with `LOCAL_BUSINESS_COVERAGE_FAILED` when the gap table omits either component. This matches the framework's existing content-shape coverage invariant instead of creating another abstraction (`.claude/skills/design-create-components/SKILL.md`, `.claude/skills/design-create-components/kit/contracts.md`).

Second, put the canonical section details under `design-create-components/libraries/canonical-sections/`. The templates should specify the stable structure, prop shapes, accessibility expectations, lazy-loading/default media rules, and per-project adaptation boundaries. They should not be production Astro components. Per-project extraction remains the way the framework preserves the chosen mockup's visual language, and the design/development principles favor copying upstream structure and minimizing new code over inventing a bypass (`.claude/skills/_principles/principles-design.md`, `.claude/skills/_principles/principles-dev.md`).

Third, change the composition plan for copy plus structured data. The current live contract says a section has exactly one content authority: `content_source` or `dataSource` for `composition-v1`, and `content_mapping` or `dataSource` for template compositions (`.claude/skills/design-create-compositions/kit/contracts.md`). That works for pure canonical inventories, but these two sections also need writer-owned framing copy. Synthesis should choose an explicit non-inventory copy binding, such as `framing_source`, allowed alongside `dataSource` and media assignments, rather than treating `mediaSource` as mutually exclusive with `content_source`. The canonical-data-source doc already separates structured inventories from editorial framing; the schema needs to make that split representable (`.claude/docs/canonical-data-sources.md`).

Fourth, treat `service-area-grid` as the canonical data-source consumer, not as a second owner of geo data. The live framework already has `dataSource`, `county-grouped-cities`, Gate 8 Canonical Source Coherence, and `dev-build-astro` dataset generation/coverage checks. The planning brief's hard dependency on an unmerged sibling issue appears stale in this worktree. What remains unresolved is the URL-transform variant. If the section needs `default` and per-service route behavior, then the dataSource contract, composition validator, production projection resolver, and coverage script must all understand that variant. A field in the planning prose is not enough (`.claude/docs/canonical-data-sources.md`).

Fifth, narrow or demote the section-catalog deliverable. The live `.claude/shared/section-catalogs/` surface currently has only `electrical`, `hvac`, `plumbing`, and `roofing`, and the `design-pick-from-pool` schema only allows those four industries. That skill's quick reference also scopes the catalog to satellite-network design-pool selection, not the local-business website blueprint. Adding `cleaning` and `landscaping` catalogs inside this issue would expand a separate picker contract. If catalog entries remain in scope, they should be limited to existing schema-supported catalogs or moved behind a separate picker/schema issue.

Finally, make verification executable. The implementation plan should add a focused verifier, likely `design-create-components/scripts/verify-local-business-coverage.ts`, with fixtures for triggered coverage, inert non-local-business coverage, inert missing-template coverage, and preservation of the e-commerce coverage path. The local-business blueprint Phase Contracts row should then point at that real evidence with `enforced_by: skill-gate-script` and `blocks_at_kind: skill-gate-script`, consistent with the merged Phase Contracts vocabulary (`.claude/workflow/skill-shape-contract.md`).

# Risks

The biggest implementation risk is a hidden schema contradiction: `service-area-grid` needs both canonical inventory data and writer-authored headings, but the live composition contract currently forbids `content_source` plus `dataSource` in the same section. If synthesis does not resolve that representation, implementers will either violate the validator or push headings into the wrong data source.

The second risk is catalog overreach. The plan says to add cleaning and landscaping catalogs if missing, but the live picker schema rejects industries outside `hvac`, `plumbing`, `roofing`, and `electrical`. Treating that as a simple catalog addition would create invalid framework data.

The third risk is stale dependency language. The canonical data-source machinery appears to be live already, while the named sibling issue root is not present in this worktree. The implementation plan should depend on the live contract surfaces now present, not on a missing planning folder.

The fourth risk is a Phase Contracts mismatch. The planning brief says the local-business blueprint carries an advisory row for this issue, but the live blueprint's Advisory table is empty in this worktree. Synthesis should either update the plan to require adding that advisory/blocking row during implementation or remove the claim that it already exists.

The fifth risk is under-verifying media. A gallery with writer copy but no usable photos is a real failure, but it should be validated through the existing composition media/image assignment surface or a narrowly added non-authority media manifest field. It should not become a second content authority.

# Simpler Alternative

If synthesis wants a smaller first slice, ship only the `client-gallery` canonical bundle first: reference template, Local-Business Coverage Contract row, writer framing copy template, media-manifest validation, and fixtures. That avoids the URL-transform and canonical projection variant question. It is simpler, but it leaves the higher-value `service-area-grid` pain unresolved, so I do not recommend it as the main plan unless synthesis decides the dataSource/framing split needs a separate issue.

# Checklist

- [ ] Update the planning decision to define a "canonical section bundle" as reference template plus coverage contract plus composition binding plus writer copy plus verifier, not as a shared Astro component.
- [ ] Replace the stale sibling dependency wording with the live canonical data-source surfaces now present in `.claude/docs/canonical-data-sources.md`, `design-create-compositions`, and `dev-build-astro`.
- [ ] Resolve the composition representation for sections that combine writer framing copy with canonical inventory or media data.
- [ ] Keep `client-gallery` on writer-owned framing copy plus media assignment/manifest validation; do not make its media source mutually exclusive with writer copy.
- [ ] Add `service-area-grid` only after the `dataSource` variant vocabulary is represented in docs, validator rules, production projection resolution, and coverage verification.
- [ ] Limit section-catalog edits to schema-supported industries unless the picker schema and tests are intentionally expanded in this issue.
- [ ] Add the Local-Business Coverage Contract to `design-create-components/kit/contracts.md` and wire it through `analysis/gap-analysis.md`.
- [ ] Add executable fixtures and a verifier for local-business coverage, including negative and inert cases.
- [ ] Update the local-business blueprint Phase Contracts row to point at the real verifier evidence once the verifier exists.
- [ ] Preserve existing e-commerce coverage behavior and canonical data-source coverage behavior during verification.

## Rebuttal Addendum

Claude is right on the Phase Contracts posture: this issue should remain the runtime owner for the Local-Business Coverage Contract, and the local-business blueprint should not promote the cross-phase promise to blocking until the verifier and gate evidence exist. That fits the framework rule that cross-phase promises in a blueprint need a declared enforcement owner, not just planning prose (`.claude/docs/llm-context.md`).

The gap is that Claude's position only covers the Phase Contracts refresh lane. It does not resolve the main planning forks: what "canonical section" means inside per-project component extraction, how writer-authored framing copy coexists with canonical inventory data, whether `dataSource.variant` is a real validated production field or only planned vocabulary, and whether section-catalog edits should expand a picker schema that currently only accepts `hvac`, `plumbing`, `roofing`, and `electrical`. Synthesis should keep Claude's row-shape recommendation, but it should not treat that as sufficient planning for implementation.

I also disagree with the wording that implies the advisory row is already safely present. In this worktree, `.claude/workspaces/website/blueprints/local-business-website.md` has an empty Advisory table, while the planning brief says the row already exists. The plan should say the implementation must add or repair the advisory row first, then promote it to blocking in the same change that lands `.claude/skills/design-create-components/scripts/verify-local-business-coverage.ts` and its fixtures. A missing row is not merely optional housekeeping; it is a doc/code tension that synthesis should record before execution.

Finally, the runtime owner should be the component/composition verification surface, not the upkeep meta-skill. `meta-update-skill-subroutines` can remain the upkeep gate for subroutine/skill-shape changes, but the actual enforcement evidence has to live where the local-business section contract is checked: `design-create-components` coverage, `design-create-compositions` canonical-source/media validation, and downstream canonical data-source verification. Canonical navigation inventories render through composition `dataSource`, while editorial framing remains writer-owned (`.claude/docs/canonical-data-sources.md`). That split is the unresolved implementation contract, and the Phase Contracts row should point to the verifier only after that split is represented in live docs and validation code.

## Addendum Log

- 2026-05-20: Placeholder file created during issue creation.
- 2026-05-23: Codex independent planning position written from `planning/plan.md` and live framework surfaces, without reading the peer consultant file.
- 2026-05-23: Codex rebuttal addendum written against Claude's independent planning position only.
