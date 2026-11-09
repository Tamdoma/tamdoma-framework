# diversity-source

## Question

What network-specific input steers directions apart without shared state, and what does the checker verify?

### Carries

- Signposts: forks/signposts.md (A's picks).
- Opening map: issues/chart/ended-child-launches/slots/map-merged.md, section cross-network-design.

## Findings

Merged notes with A/B attribution: slots/diversity-source-merged.md (A notes slots/diversity-source-A.md, B notes slots/diversity-source-B.md, B rebuttal slots/diversity-source-rebuttal-B.md).

- better-than-training · `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` `emitPlanOnly` (2026-11-08): `industry` is the only network-level steering; network_id is prep's first argument and required by the config schema (A,B).
- better-than-training · `design-prep.ts` per-site loop and `affectedSiteIds` (2026-11-08): built sites outside an open update cycle are skipped unless a home rebind applies, so a new save-check rule reaches only sites a cycle, repair or operator redesign touches (A).
- better-than-training · `_shared/libraries/site-design.ts` `packageDesignFamilies` (2026-11-08): verify-rendered-review already expects measured profiles to name the manifest role families, so rendered font use has an existing owner (A). Accent reaches CSS through `sitePackageToTokensYaml` from `brand.accent`; a hard-coded CSS colour stays unproven (A,B).
- better-than-training · `check-homepage-directions.ts` DIRECTION_SPREAD_RULE + `check-design-instructions.ts`: existing one-definition pattern for writer/checker rule text (A); spec-key allowlists must extend (B).
- Free probe P1 (A) 2026-11-08: `curl -sS https://api.fontsource.org/v1/fonts`, no identity (public), HTTP 200; 2103 families; 1966 google + OFL-1.1/Apache-2.0 + latin subset; 873 of those with >=2 weights; record shape id,family,subsets,weights,styles,defSubset,variable,lastModified,category,license,type; bodoni-moda present (serif, OFL-1.1). Cleanup: scratch file only, deleted. Limits: proves the catalog endpoint and fields today; not that fetch-font downloads every family, not typographic suitability.
- Free probe P2 (A) 2026-11-08: same GET, filtered type google, license OFL-1.1|Apache-2.0, subsets has latin, weights has 400 and 700: HTTP 200; 803 pass; heading pool (serif, sans-serif, display) 724; body pool (serif, sans-serif) 628; all 803 defSubset latin. Cleanup: scratch file deleted. Limits: pool size and defSubset today only; not fetch-font download of every family, not typographic suitability.
- practitioner · arXiv 2603.13036 "Interrogating Design Homogenization in Web Vibe Coding" (2026) and Model Theory "every ai draws the same thing" (407 builds): independent sessions converge on shared defaults; constraints in the repo are the concrete fix; no source tests seeded draws directly (A).
- practitioner · Tyler Hobbs, Fidenza (Lost Pixels code review; ArtNews): hash-seeded PRNG over curated value sets, reproducible per id (A).
- Rebuttal B adopted: shortlist quality claim withdrawn (metadata filter does not judge typography); allocation must be site-local stable, not a slice of a whole-network permutation.

## Taken

A's pick under full autopilot (operator words "Full autopilot mode (signposts autopilot, too)", door pane t3k 2026-11-08), not operator words: **1a 2a 3a 4a** (2026-11-08).

1a. Per-site deterministic draw keyed on `network_id` + `site_id` + rule version over a catalog committed in the framework, axes heading font, body font and accent hue, separate hash domains per axis, each site drawn independently so adding or reordering sites never changes another site's draw. Reason: removes the identical-input cause with no shared state or paid call (signposts 2a, 3a). Rejected: denylist (moves to next default), team D1 ledger (new shared state, 3a), client identity (footprint, rule 3), prose-only nudge (unchecked), whole-recipe catalog (finite, conflicts with reference-catalog ban), surface-colour axis (neutral surfaces stay free; contrast rules own lightness). Cost: chance collisions across and inside networks remain.
2a. Shortlist of 4 families per role from a committed Fontsource snapshot filtered by fetch-font's licence (OFL-1.1, Apache-2.0) and default latin subset rules plus weights 400 and 700 present; heading categories serif, sans-serif, display; body serif, sans-serif. The designer chooses within the shortlist; the filter judges metadata, not typography. Rejected: 2b one required family from a hand-reviewed catalog (human curation, smaller pool). Standing dissent B: prefers 2b for the simpler equality check.
3a. Resolved values travel on the site spec and network-plan spec only, rebuilt each prep from one shared module; the network-plan writer builds each direction around its sites' values; `check-site-design.ts` recomputes from network_id/site_id and refuses a manifest font outside the role shortlist, or `brand.accent`/`brand.accentHover` in any declared scheme outside hue centre ±15° (360° wrap) or below 35% HSL saturation, naming site, expected, actual and the unit to rerun; no waiver. Writer instructions and checker share one rule definition; network-plan rule 3 and site-design "steering inputs" text amended; spec-key allowlists extended. The directions file stores no copy and `check-homepage-directions.ts` is unchanged. Rejected: 3b stored copy compared by the directions gate (derived-copy drift, signpost 5a). Standing dissent B: prefers a self-describing directions file.
4a. No exemption: the rule applies to every package the save check validates; existing prep scoping decides which sites are designed; live sites change only through a cycle, repair or operator redesign (signposts 4a, 6a). Rejected: 4b spec-presence exemption (extra mode; old networks stay alike).

Stated limit: the outcome is constraint compliance and removed identical steering, not proven distinct looks; aesthetic proof needs a paid visual run and is outside this chart.

Correction 2026-11-08 (A, autopilot; adopted from final-shape check slots/diversity-source-final-check-B.md F1, F2; restates the 3a check and instructions without a new mechanism):
- 3a: the save check first requires exactly the roles heading and body, each with a family and at least one declared font face, refusing an empty `fonts`, a missing role or an unsupported role, before shortlist membership; `packageDesignFamilies`' substitution of a missing role no longer passes.
- 3a/4a: create, repair and operator-redesign instructions state that the resolved constraint overrides conflicting font or colour wording in an existing direction or kind idea; the directions file and its gate stay unchanged.
