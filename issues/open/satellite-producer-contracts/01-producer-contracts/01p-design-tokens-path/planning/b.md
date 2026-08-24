# Position

Interview scan: material fuzz: none

Pin the satellite producer directly to the existing consumer path. The canonical token home is `seo/satellite-network/<network>/<site>/05-design-system/tokens.yaml`. Do not add promotion or copy behavior.

### C1 — Pin the satellite producer output

- Recommendation: Make `siteRoot/05-design-system/` the required satellite `output_path`.
- Evidence: `.claude/workspaces/seo/satellite-network/phase-input-map.json:per-site-image-bootstrap` and `:per-site-build` already declare `05-design-system/tokens.yaml`; `.claude/workspaces/seo/satellite-network/README.md:## Per-Site Folder Ownership` assigns `05-design-system/` to the per-site design system. `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts:phaseInputPaths` treats the map as phase-input resolution, not producer-output declaration.
- Smallest safe change: At the existing satellite producer handoff boundary, resolve `output_path` from the site root to `siteRoot/05-design-system/`, using the workspace-artifact path convention in `.claude/skills/design-pick-from-pool/SKILL.md:inputs.required.output_path`. Do not add the producer's own output to `phase-input-map.json` as a phase input.
- Verify: Rerun `per-site-design-system` and confirm `.claude/skills/design-create-design-system/SKILL.md:## Output` writes both `tokens.yaml` and `design-system.md` under the site's `05-design-system/` directory.

### C2 — Keep the change satellite-scoped

- Recommendation: Preserve general design-system output behavior while constraining only the satellite invocation.
- Evidence: `.claude/skills/design-create-design-system/SKILL.md:frontmatter` declares `output_scope: shared`, while `.claude/hooks/infrastructure/shared-promotion.ts:deriveSharedDeliverableRoots` supports only workspace-spec shared roots. `.claude/skills/design-create-design-system/subroutines/finalize/brand-tokens.md:outputs_written` is a separate shared-output precedent for canonical brand-token directories.
- Smallest safe change: Keep the generic `.claude/skills/design-create-design-system/SKILL.md:## Output` contract valid for non-satellite callers. Mark the satellite handoff workspace-owned at its invocation boundary so shared promotion does not intercept a site artifact path. Do not modify `.claude/hooks/infrastructure/shared-promotion.ts:promoteSharedDeliverableForHandoff`.
- Verify: Confirm a satellite run writes directly to `05-design-system/` with no promotion, while an existing non-satellite invocation retains its current resolved output path and shared behavior.

### C3 — Block path divergence before schema validation

- Recommendation: Make the satellite token gate validate both file identity and token schema.
- Evidence: `.claude/skills/design-create-design-system/scripts/verify-satellite-tokens.mjs:tokensPathFromArgs` accepts only the generated path; `.claude/skills/design-create-design-system/verification-gates.json:satellite-tokens-schema` passes `${deliverable_dir}/tokens.yaml`; `.claude/hooks/posttool/posttool-skill.ts:resolveTemplateValue` can pass handoff inputs to the current-phase gate.
- Smallest safe change: Pass the canonical `siteRoot/05-design-system/tokens.yaml` as a separate required verifier argument. In `verify-satellite-tokens.mjs:main`, reject differing resolved file identities before calling `.claude/workspaces/seo/satellite-network/lib/satellite-tokens.mjs:loadSatelliteTokens`.
- Verify: Cover matching paths, traversal-normalized mismatches, symlink aliases, missing files, and schema-invalid canonical files. Errors must identify both supplied paths, and `satellite-tokens-schema` must remain blocking.

### C4 — Declare one token home

- Recommendation: Treat `05-design-system/` as the only contractual satellite token home and any design-scratch/layout folder as working context.
- Evidence: `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts:buildDevBuildAstroHandoffInputs` and `:buildImageBootstrapHandoffInputs`, plus `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:requiredInputPaths`, all read `05-design-system/tokens.yaml`; `.claude/skills/design-bootstrap-image-slots/SKILL.md:inputs.required.design_tokens_path` consumes the YAML without defining another producer location.
- Smallest safe change: Document `05-design-system/` as the sole satellite token home in `.claude/workspaces/seo/satellite-network/README.md:## Per-Site Folder Ownership` and `.claude/skills/design-bootstrap-image-slots/SKILL.md:## Process`. State that design-scratch/layout is not a valid phase result or downstream token source.
- Verify: Inspect the producer, image-bootstrap, build, and audit contracts and confirm no contractual token read targets the alternate folder.

### C5 — Prove the boundary without changing the schema

- Recommendation: Test producer destination, gate identity, consumer resolution, and replay as one path contract.
- Evidence: `.claude/hooks/tests/test-satellite-network-orchestrator-wrapper.ts:buildDevBuildAstroHandoffInputs` and `:buildImageBootstrapHandoffInputs` already assert the consumer path; `.claude/workspaces/seo/satellite-network/lib/satellite-tokens.mjs:validateTokens` handles schema only; `.claude/workspaces/seo/satellite-network/schemas/satellite-tokens.schema.json` has no path field.
- Smallest safe change: Extend wrapper tests to assert the producer output binding, add verifier location cases, and retain existing schema assertions. Keep `phase-input-map.json` changes limited to consumer token entries owned by this leaf.
- Verify: Show that canonical-path sites resolve unchanged, a rerun replaces the consumed artifact, a mismatched destination blocks, and replay produces the same paths and inputs.

# Recommended Direction

Pin the satellite producer to `05-design-system/`, set that invocation to workspace ownership, and add a blocking identity check before the existing schema check.

# Simpler Alternative

Only add the blocking path comparison while leaving the producer destination generic. This detects the current mismatch but does not make reruns update the artifact consumers read, so it fails the core acceptance condition. Deterministic promotion is unnecessary because all known consumers already agree on `05-design-system/tokens.yaml`.

# Checklist

- [ ] Bind the satellite producer output to `siteRoot/05-design-system/`. Basis: C1.
- [ ] Preserve non-satellite design-system output and shared promotion behavior. Basis: C2.
- [ ] Pass canonical and emitted token paths to the blocking verifier. Basis: C3.
- [ ] Reject path identity mismatch before schema validation. Basis: C3.
- [ ] Document `05-design-system/` as the token home and the alternate folder as scratch context. Basis: C4.
- [ ] Add producer-path, mismatch, replay, and unchanged-site coverage. Basis: C5.

## Decision Table

| Fork | Decision | Choice | Why | Risk | Claims |
|---|---|---|---|---|---|
| F1 | Which folder owns satellite tokens | `05-design-system/` | Every live consumer and folder-ownership document already uses it | Documentation could leave scratch output appearing valid | C1, C4 |
| F2 | Reconciliation mechanism | Direct producer write | Meets rerun behavior without a copy step | A shared-ownership default could intercept the site path | C1, C2 |
| F3 | Scope of the output pin | Satellite invocation only | Avoids breaking general design-system callers | An implicit global default could remain ambiguous | C2 |
| F4 | Gate coverage | Location before schema | A valid file at the wrong path is still an invalid phase result | Weak path comparison could miss aliases or traversal | C3 |
| F5 | Consumer path | Retain established path | Build, image bootstrap, and audit already agree | An unscanned consumer could still reference scratch output | C4, C5 |
| F6 | Verification boundary | Producer, gate, consumer, and replay | Proves the contract rather than one implementation detail | Missing supported site-root cases could hide drift | C5 |

## Outside Frame

Per-site repairs, hand-authored promotion, image-bootstrap input-shape changes, persona or path-resolution work, schema changes in `.claude/workspaces/seo/satellite-network/schemas/satellite-tokens.schema.json`, and shared-promotion refactoring in `.claude/hooks/infrastructure/shared-promotion.ts` are outside this leaf. Changes to `.claude/workspaces/seo/satellite-network/phase-input-map.json` must remain limited to design-system token entries.

## Rebuttal Addendum

### Rebuttal Round 1

- `a-F1`, backed by `a-C2` and `a-C4`, amends `b-C3`: pin the direct producer destination first, then compare its resolved identity with the canonical path before schema validation.
- `a-F5`, backed by `a-C7`, narrows `b-C1`: retain consumers unchanged and make the producer write directly to their established `05-design-system/tokens.yaml` path.
- `a-F3`, backed by `a-C4` and `a-C5`, amends `b-C3`: extend the existing phase-scoped gate with an independently sourced canonical path, checking identity before schema.
- `a-F2` and `a-C3`: adopt the dispatch-only workspace ownership mechanism required by `b-C2`.
- `a-F4` and `a-C6`: adopt the explicit blocking phase contract, location failure code, and blueprint fixture coverage that amend `b-C5`.
- `a-C8`: adopt the absence of any reconciliation, copy, or promotion fallback as an acceptance constraint that amends `b-C2`.

## Addendum Log

- 2026-08-24: wrote the independent unified planning position for slot b.
