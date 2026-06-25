# Position

The seed correctly identifies a real framework contract gap, and the grill sharpened it into something more precise than the seed's own framing. The decisive reframing: the content-extraction subroutine does not merely "override a known source" — it has **no documented source at all** for `meta.title`/`meta.description`. Steps 1–6 of `content-extraction.md` cover authority, navigation, canonical datasets, composition-driven section parsing, coverage, media, and team data, but never state where the two meta fields are populated from; the data template carries them as placeholders only (`.claude/skills/dev-build-astro/kit/pattern-page-data.template.json`). So the brand-name drift is not a bug in a working pipeline — it is the predictable result of an underspecified field being filled ad-hoc by the extraction agent. Introducing the meta-mapping as an authoritative source is the right shape of fix.

The single most important correction to the seed is scope: the seed's acceptance criteria stop at the subroutine, but the subroutine input is **inert** until the blueprint handoff passes it. All three website blueprints list "SEO meta mapping" as prose context to pass and "Title tags and meta descriptions from meta-mapping.md" in page assembly, yet none wires a structured `meta_mapping_path` into content-extraction (`.claude/workspaces/website/blueprints/local-business-website.md` lines 1083–1102, 781; same pattern in `national-brand-website.md` and `ecommerce-website.md`). A subroutine-only fix would type-check, read well, and change nothing in a real run. Wiring all three blueprints is what makes the fix live.

# Recommended Direction

Implement the fix as four workstreams, all in markdown subroutine/blueprint prose (no `.ts` is expected to change):

1. **Input + pre-pass in `content-extraction.md`.** Add `meta_mapping_path` (optional path) to both the frontmatter `inputs.optional` block and the `## Input` table. Add one pre-pass step in the existing single-writer window (after Step 2.6, before page-parallel Step 2) that parses the Quick Reference Table, normalizes route keys exactly as `verify/meta-content-coverage` does — lowercase, strip fragment, keep leading slash, trim trailing slash except `/` (`.claude/skills/test-verify/subroutines/verify/meta-content-coverage.md` lines 20–24) — and writes `src/data/shared/meta-lookup.json`. No-op + INFO when the input is absent.

2. **Absolute override in Step 2 + batch.** When a route entry exists, the mapping's title/description are used verbatim and win over both writer and mockup, with `WARN: META_PLAN_OVERRIDE:<route>` per overridden field. Update `batch/content-extraction-batch.md` so workers read `src/data/shared/meta-lookup.json` read-only — this respects the existing invariant that page workers must not rewrite shared artifacts (`.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` lines 172, 202).

3. **Blueprint wiring (all three).** Add `meta_mapping_path` as a structured handoff input on each blueprint's data-extraction handoff, sourced from the Phase 2c (local) / Phase 2b (national, ecommerce) `meta-mapping.md` deliverable. Re-confirm handoff-schema validation passes.

4. **Regression confirmation.** `verify/meta-content-coverage` stays untouched and remains the second layer; confirm the normalization stated in extraction matches verify's character-for-character so the two layers cannot disagree.

The reuse posture is strong: the fix slots the new lookup artifact into the same pre-pass→batch shared-artifact pattern already used for `navigation.json` and the canonical datasets, rather than introducing a parallel mechanism. No new abstraction type, no new placement convention.

# Risks

- **Normalization drift between the two layers.** Extraction mirrors verify's normalization as prose (chosen over a shared module, correctly, since both are agent instructions not code). If verify's rules later change, the two can silently diverge — extraction overrides to value X, verify still expects Y, and `META_PLAN_MISMATCH` fires on correct data. Mitigation: state the normalization verbatim and add a one-line cross-reference pointing at verify's parser section so a future editor sees the coupling.
- **`meta-lookup.json` as an unconsumed shipped artifact.** It lives in `src/data/shared/` but nothing reads it at runtime (meta is inlined per-page). That's consistent with the pre-pass convention and harmless, but a reviewer may flag it as dead data. Worth a one-line note in the subroutine that it is a build-time intermediate.
- **Blueprint-schema validation.** Adding a structured input to three handoffs touches `validate-handoff-schema` paths (`.claude/workspaces/website/blueprints/local-business-website.md` line 1183 et al.). If the schema enumerates allowed inputs, all three need the new key registered or validation fails. This is the highest-friction part of the change and must be verified, not assumed.
- **Absolute authority is genuinely absolute.** Choosing "mapping always wins for these two fields" means a stale or wrong meta-mapping now silently overrides good writer copy. Acceptable — the mapping is by-definition the SEO authority — but it shifts the trust boundary entirely onto the planning deliverable. The `WARN` is the only visibility; there is no HALT. That is the operator's chosen posture.

# Simpler Alternative

If blueprint-schema wiring proves heavier than expected, a viable reduced first cut is **Workstreams 1+2 plus local-business-website only**, with national/ecommerce wiring carried as an explicit fast-follow. This still makes the fix live on the blueprint where the incident actually occurred, and avoids touching two blueprints whose chain usage, while confirmed structurally, has never been exercised against this change. I do not recommend the subroutine-only variant — it is the one option that leaves the fix provably inert — but if scope must shrink, shrink the blueprint count, not the wiring itself.

# Checklist

- [ ] `meta_mapping_path` added to frontmatter + Input table in `content-extraction.md`.
- [ ] Pre-pass parse step added in the Step 2.6 window; writes `src/data/shared/meta-lookup.json`; INFO no-op when absent.
- [ ] Normalization stated verbatim and matched against `verify/meta-content-coverage` lines 20–24.
- [ ] Absolute-authority rule + `WARN: META_PLAN_OVERRIDE:<route>` stated in Step 2.
- [ ] `batch/content-extraction-batch.md` reads the lookup read-only.
- [ ] Three blueprint handoffs wire `meta_mapping_path` as a structured input.
- [ ] Handoff-schema validation re-confirmed for all three.
- [ ] `verify/meta-content-coverage` confirmed unchanged.
- [ ] No `.ts` change expected; if any, `bun run hooks:typecheck` clean.

## Rebuttal Addendum

Codex's independent position is largely additive and correct. The rebuttal concedes two real gaps it surfaced, corrects one factual error we both carried, confirms a contested decision on fresh live evidence, and sharpens one of its recommendations. No genuine disagreement remains.

1. **Concede — parent `dev-build-astro/SKILL.md` manifest gap (highest value).** Codex is right, and this is the most important correction to my position. My scope was three surfaces (subroutine + batch + three blueprints); the live manifest shows a missing fourth. `SKILL.md`'s `inputs.optional` block declares `analytics_config_path`, `composition_maps_path`, `media_path`, `team_data_path` but no `meta_mapping_path` (`.claude/skills/dev-build-astro/SKILL.md` lines 37–64), and the subroutine catalog row for `phases/content-extraction` enumerates only `component_map, mockup_path, writer_content_path, composition_maps_path` (`.claude/skills/dev-build-astro/SKILL.md` line 209). I sharpen Codex one step further: this is **two** edits in `SKILL.md` — the top-level `inputs.optional` manifest *and* the catalog input row — or the catalog row goes stale. The full live chain is blueprint *populates* → parent manifest *declares/accepts* → subroutine *consumes*; updating the manifest alone would be as inert as the subroutine-only fix I warned against. All three layers are required.

2. **Concede — phase-source factual error (correct the record for synthesis).** Codex's "Phase 2c for local and national, Phase 2b for ecommerce" is correct against the live blueprints; my independent position said national = 2b and `plan.md` Scope line 22 says "national/ecommerce off Phase 2b" — both wrong on national. Confirmed: national sources meta-mapping from Phase 2c (`.claude/workspaces/website/blueprints/national-brand-website.md` lines 570, 783); ecommerce swaps the order so SEO planning is Phase 2b (`.claude/workspaces/website/blueprints/ecommerce-website.md` lines 568, 781). **Synthesis must correct `plan.md` Scope and Workstream C to: local = 2c, national = 2c, ecommerce = 2b.**

3. **Incorporate — ecommerce handoff is structurally different.** Codex's caution is valid. Ecommerce wires development through Phase 5 / Phase 5a `development-data-extraction` (`.claude/workspaces/website/blueprints/ecommerce-website.md` lines 421, 769), not the local/national `Phase 5a/5b` shape. Workstream C must wire ecommerce's actual handoff rather than copy sibling wording.

4. **Agreement that strengthens the contested parser-DRY decision.** Codex surfaced that `write-content` prep already reads `meta_mapping_path` once into a lookup and projects `seo.title`/`seo.description` (`.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` lines 134, 284). That is a *second* prose-parse precedent alongside `verify/meta-content-coverage`, and the shared `meta-slice` library is HTML-only — it scans built `dist/**/*.html` and cannot parse `meta-mapping.md` (`.claude/skills/_shared/libraries/meta-slice/meta-slice.md` line 7). So there are now two existing prose parsers and zero shared code module for the mapping: the grill's "mirror the normalization prose inline" decision is confirmed on live code, not merely asserted. I also agree with Codex's rejection of sourcing content-extraction from writer specs — it would couple the data emitter to an upstream projection instead of the SEO-authoritative deliverable, which is exactly the dependency the issue exists to remove.

5. **Affirm — WARN granularity.** Codex asks whether the warning fires per field or per route; `plan.md` already specifies per overridden field. Keep that explicit in the subroutine so logs are predictable: `WARN: META_PLAN_OVERRIDE:<route>` emitted once per overridden field, run continues, no HALT.

Net: the rebuttal upgrades scope from three surfaces to four (adds parent `SKILL.md`, two edits), corrects the national phase-source fact in both consultant files and `plan.md`, and grounds the parser-DRY decision on live evidence. The phase is ready for synthesis once Codex's rebuttal addendum lands.

## Addendum Log

- Independent planning position written against the grill-sharpened `plan.md`. Anchored in `content-extraction.md`, `verify/meta-content-coverage.md`, `pattern-page-data.template.json`, and the three website blueprints.
- Rebuttal addendum written against Codex's independent position. Conceded the parent `SKILL.md` manifest gap (new fourth surface) and the national phase-source error (2c, not 2b); confirmed the parser-DRY decision against `extract-unit-specs.md` and the HTML-only `meta-slice` library. Grounded in `dev-build-astro/SKILL.md`, the national/ecommerce blueprints, `write-content/.../extract-unit-specs.md`, and `_shared/libraries/meta-slice/meta-slice.md`.
