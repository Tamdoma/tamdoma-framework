# Intake: layout-plan-contract

## Scope
Two reports about one artifact. #34: the only producer of `layout-plan.json` runs in no blueprint, and two ban-list inputs have no producer. #38: nothing in `per-site-build` consumes `layout-plan.json`. One destination: the layout plan is a real contract or it is gone; the ban lists get a source.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#34
- GitHub: Tamdoma/tamdoma-framework#38

## Source: Tamdoma/tamdoma-framework#34
# satellite-network: layout-plan producer design-pick-from-pool is wired into no blueprint, blocking content-weave in every niche

Source: Tamdoma/tamdoma-framework#34
URL: https://github.com/Tamdoma/tamdoma-framework/issues/34

Unverified intake.

## Observation

Running the `satellite-network` blueprint, the `per-site-content-weave` phase could not be dispatched. The `write-satellite-content` skill declares nine required inputs; three of them are produced by no blueprint phase:

- `layout_plan_path`
- `banned_token_path`
- `universal_voice_bans_path`

The gap surfaced only while assembling the phase handoff, eight phases into a ten-site run. The operator had to approve hand-made substitutes to continue.

While investigating the layout-plan input, the following was observed in the shipped framework:

**1. The sole producer is in no blueprint.** `design-pick-from-pool` is the only skill that produces `layout-plan.json`. Two blueprint-run skills consume it: `write-satellite-content` (as a `required` input) and `test-audit-satellite-network`. The picker appears in no blueprint's phase list, and `git log -S design-pick-from-pool` against `.claude/workspaces/seo/blueprints/satellite-network.md` returns empty — it was never wired in, rather than added and later removed. This makes the gap independent of the niche or industry being run.

**2. The section-catalog industry enum gates no distinct content.** `.claude/skills/design-pick-from-pool/schemas/section-catalog.schema.json` restricts `industry` to `hvac`, `plumbing`, `roofing`, `electrical`. The four shipped catalogs under `.claude/shared/section-catalogs/` are mechanically identical: the same 85 sections, three variants each, every section declaring `compatible_page_kinds: ["*"]`. Normalizing the industry string and diffing them leaves only the industry word interpolated into each section's free-text `description`:

```
<   "description": "hvac AboutHero section variants"
>   "description": "plumbing AboutHero section variants"
```

**3. The layout engine already covers the site types that failed.** `.claude/skills/design-pick-from-pool/data/page-kind-layout-rules.json` contains rules for `info_or_blog/{home,article,topic_hub,about}` and `local_qa/{home,question_detail,topic_cluster,geo_cluster,about}` — exactly the page kinds of the run that could not dispatch. The shipped catalogs carry the matching sections (`ArticleHero`, `ArticleBody`, `TopicHero`, `TopicGrid`, `QABody`, `AnswerCard`, `RelatedQuestions`, `GeoQuestionList`, `TopicQuestionList`, `EditorialPolicy`, `MethodologyBlock`, `AuthorBio`).

**4. The network config already carries every picker field.** The `satellite-network-config.json` produced for the run contains `picker_seed`, `pool_exhaustion_strategy`, `layout_variance_seed_offset`, `layout_variance_floor_pct` and `layout_variance_retry_budget` — all picker settings, present and populated, for a phase the blueprint never runs.

The genuinely absent prerequisite for the picker is the design-system pool under `.claude/shared/design-systems/<industry>/`, which ships empty.

Separately, the two ban-list inputs (`banned_token_path`, `universal_voice_bans_path`) have no producing skill and no documented default location.

Note on consequence: the picker is the only component that enforces a layout variance floor (`LAYOUT_VARIANCE_FLOOR_NOT_MET`). With no layout-plan producer, an operator-authored substitute bypasses that gate, and hand-written minimal plans produce structurally identical pages across a network — a footprint property for this blueprint's use case, not a cosmetic one.

## Location

Tamdoma framework, `satellite-network` blueprint. Surfaces observed:

- `.claude/workspaces/seo/blueprints/satellite-network.md` (phase list)
- `.claude/workspaces/seo/satellite-network/phase-input-map.json`
- `.claude/skills/design-pick-from-pool/` (SKILL.md, `schemas/section-catalog.schema.json`, `schemas/layout-plan.schema.json`, `data/page-kind-layout-rules.json`, `scripts/generate-layout-plan.mjs`)
- `.claude/skills/write-satellite-content/SKILL.md` (required inputs)
- `.claude/skills/test-audit-satellite-network/SKILL.md` (layout-plan consumer)
- `.claude/shared/section-catalogs/{hvac,plumbing,roofing,electrical}/sections.json`
- `.claude/shared/design-systems/` (empty)

## Reproduction

1. Initialize a `satellite-network` network and run the blueprint from `foundation-init`.
2. Complete phases through `per-site-image-bootstrap-impeccable-audit`.
3. Assemble the handoff for `per-site-content-weave`.
4. Observe that `layout_plan_path`, `banned_token_path` and `universal_voice_bans_path` resolve to no file and no earlier phase produced them.

Frequency: deterministic. Observed on a ten-site run in the `medical_aesthetics` niche, but per observation 1 the layout-plan half reproduces for any niche, including the four with shipped section catalogs, because no blueprint runs the producer.

Supporting checks:

```
grep -rn "design-pick-from-pool" .claude/workspaces/*/blueprints/     # no matches
git log -S "design-pick-from-pool" -- <blueprint path>                # empty
diff <(sed 's/hvac/X/g' .claude/shared/section-catalogs/hvac/sections.json) \
     <(sed 's/plumbing/X/g' .claude/shared/section-catalogs/plumbing/sections.json)
```

## Expected behavior

Every required input of every blueprint phase resolves to a producer that the blueprint runs, to a shipped framework default, or to an operator-supplied artifact collected at network setup. A run whose inputs cannot be produced is rejected at setup or preflight with the missing prerequisite named, not at the content-weave phase after eight phases of work.

A skill whose output is a `required` input of a blueprint-run skill is itself run by some blueprint. A schema enum either admits every value the framework allows a network to declare, or the values behind it differ in substance.

## Urgency

Blocking for the `satellite-network` blueprint: the run cannot proceed past content-weave without operator-authored substitutes for framework-owned artifacts. Per observation 1 this affects every niche, not only unshipped ones.

Known workaround, applied by the reporting operator: add the niche to the section-catalog `industry` enum; create the niche's section catalog from an existing one (they are identical apart from the industry string); seed the design-system pool from the per-site design systems that the blueprint's existing design phase already produced; then run the picker's `regenerate-layout-only` path to generate the layout plans. This restored full structural variance (from 4 distinct page shapes network-wide to 180 of 180) but required editing framework-owned files, which are upstream-preferred on merge and so are expected to be overwritten by the next framework update.

The ban-list inputs have no equivalent workaround beyond hand-authoring them and reusing an unrelated skill's data file for the universal bans.

## Source: Tamdoma/tamdoma-framework#38
# satellite-network: design-pick-from-pool layout plans are produced and audited but never consumed by per-site-build

Source: Tamdoma/tamdoma-framework#38
URL: https://github.com/Tamdoma/tamdoma-framework/issues/38

Unverified intake.

## Observation

In the `satellite-network` blueprint, `design-pick-from-pool` (phase `per-site-layout-plan`) emits `<site>/05-design-system/layout-plan.json`, containing a per-page `section_sequence` (`{section_id, variant, source}`) plus a `structural_variance_hash` per page and a `network_structural_variance_hash` per site. Its stated purpose is to give each satellite a distinct page structure.

Reported finding: nothing in the build consumes it.

- `grep -rln 'layout-plan|layout_plan|section_sequence'` over `.claude/skills/dev-build-astro/` returns nothing — SKILL.md, all 27 subroutines, kit, libraries and scripts.
- The only consumers anywhere under `.claude/skills/` are `design-pick-from-pool` (the producer) and `test-audit-satellite-network` (which audits structural variance).
- `composition_maps_path` is not a bridge: it is read as the `design-create-compositions` output shape (`custom/<slug>.json`, `templates/<type>.json`, `_navigation-spec.json`), which is a different schema, and no converter exists. The reporter states no composition maps exist anywhere in the affected network — `_navigation-spec.json` returned 0 hits across all ten sites.
- `component_map` is not a bridge: it is `phases/mockup-analysis` output derived from mockup HTML, and satellite sites have no mockup.
- The blueprint's own `phase-input-map.json` declares `per-site-build` inputs as exactly `["04-content/pages", "05-design-system/tokens.yaml", "06-images"]`. `layout-plan.json` is never passed to the phase.

A dangling reference does exist: `write-satellite-content` writes `layout_plan_path` into every page's front matter, so the pointer reaches `dev-build-astro` via `writer_content_path`. No code reads that key, and there is no mapping from `section_id`/`variant` to a component.

Reported consequence: built section order comes from the writer's `##` heading order and the component set from `page_kind`. The engineered structural variance does not reach the DOM.

Reported scope note: the reporter states this is not a phase-14 audit blocker, because `dom_structural_similarity` is computed as a set Jaccard over whole-page SHA-256 digests of the tag sequence, so pages intersect only on byte-identical tag sequences. In the pilot site, 13 pages produced 13 distinct digests. They describe the gap as a product-quality issue rather than a gating failure.

## Location

Tamdoma framework, `satellite-network` blueprint.

- Producer: `.claude/skills/design-pick-from-pool/` → `<site>/05-design-system/layout-plan.json`
- Non-consumer: `.claude/skills/dev-build-astro/` (blueprint phase `per-site-build`)
- Auditor: `.claude/skills/test-audit-satellite-network/`
- Phase wiring: `.claude/workspaces/seo/satellite-network/phase-input-map.json`

Related prior report: the same producer/consumer wiring family as issue #34 (`design-pick-from-pool` wired into no blueprint).

## Reproduction

Run the `satellite-network` blueprint through `per-site-layout-plan` and then `per-site-build`. Inspect the built HTML against the `section_sequence` declared in `05-design-system/layout-plan.json` for the same page. Reported as reproducing on every site; observed on a pilot build of one site (12 IA routes, 13 HTML pages emitted).

Supporting command reported:

```
grep -rln 'layout-plan\|layout_plan\|section_sequence' .claude/skills/
```

## Expected behavior

Either `per-site-build` consumes `layout-plan.json` and orders sections from `section_sequence` — which would require a manifest input key plus a resolver from `section_id`/`variant` to components against the relevant section catalog (e.g. `.claude/shared/section-catalogs/<industry>/sections.json`) — or the blueprint should not produce and audit a structural variance artifact that no build step can honour.

## Urgency

Reported as non-blocking: builds succeed and the phase-14 structural check passes. The reported impact is that per-site structural differentiation is weaker than the pipeline implies, which matters for the blueprint's stated purpose.

No workaround applied. The reporter explicitly declined to hand-write composition maps to bridge the gap, on the grounds that it would fabricate a contract that does not exist. The layout plans remain on disk for a future wiring step.

## Agent findings
(A, verified 2026-09-22) `grep design-pick-from-pool .claude/workspaces/*/blueprints/`: 0 hits; the blueprint phase list (satellite-network.md:9-90) has no layout-plan phase and `phase-input-map.json` never names `05-design-system/layout-plan.json`. `write-satellite-content/SKILL.md:31,41,44` requires `layout_plan_path`, `banned_token_path`, `universal_voice_bans_path`; `phase-input-map.json` gives `per-site-content-weave` only schema, dilutors and link-plan. `dev-build-astro` has no reference to layout-plan, layout_plan or section_sequence (grep over the whole skill: 0); build inputs are `04-content/pages`, `tokens.yaml`, `06-images`. `.claude/shared/design-systems/` does not exist; the four section catalogs differ only by the industry word (`diff` after normalizing: empty). `section-catalog.schema.json:10` enum is the four trades. Nothing under `.claude/workspaces/seo` or `.claude/workflow` names the picker or `chosen-ds.json`. The blueprint already has `per-site-design-system` (`design-create-design-system` route `satellite`, `finalize/satellite-tokens` writes `05-design-system/`), so a pool pick would write `chosen-ds.json` beside a generated design system: two owners of one folder. `test-audit-satellite-network` names `layout-plan.json` only as a `check-lighthouse` input (SKILL.md:45); `dom_structural_similarity` is a Jaccard over whole-page tag-sequence digests (`audit-core.ts:642,1299-1301`), so it does not measure section-order variance. Ban lists: `arch-define-entity/data/voice-pools/universal-bans.json` (phrases list, already read by the persona step) and `arch-differentiate-satellite-anatomy/data/llm-tic-bans.json` ship; no producer writes either input for the weaver. `per-site-dispatch.ts:72` copies `layout_plan_path` into every page's front matter and `page-frontmatter.schema.json:13` requires it.
