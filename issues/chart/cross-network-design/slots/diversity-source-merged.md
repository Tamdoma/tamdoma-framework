# diversity-source — merged notes (A, B) 2026-11-08

Sources: slots/diversity-source-A.md, slots/diversity-source-B.md.

## Q1 · Per-network input

- **Seed from `network_id` (+ `site_id`), deterministic draw over a committed catalog, resolved by one shared module (A,B).** No service, credential, shared history, new config field or paid call. network_id is already required by the config schema and is prep's first argument (A,B). Cost: one catalog file plus one module; collisions stay possible by chance; no promise of distinct-looking networks (A,B).
- Axes: **heading font, body font, accent hue (A,B)**. Separate hash domains per axis so the catalog never becomes a small list of whole recipes (B). Surface family as a third colour axis (A) — dropped: neutral surfaces stay free and existing contrast rules own lightness (B); A agrees, since the measured near-clones also differ once fonts and accent differ.
- Rejected (A,B): shared registry or the existing team D1 hosting ledger (signpost 3a); client identity as steering (footprint, rule 3 conflict); raw seed / "be different" prose (no enforced consequence); denylist of measured fonts and hexes (moves to the next default) (A) and seeded adjectives or prose checks (B); a catalog of complete named directions (finite recipe list, conflicts with the reference-catalog ban) (B).

## Q2 · What travels and what the checker verifies

- **Carry resolved values, not a seed (B; A agrees).** Prep writes each site's resolved constraint into the site spec and the network-plan spec (rule version, font assignment, hue interval and saturation floor). The network-plan writer builds each direction around its site's values (A,B).
- **The site save check recomputes from network_id/site_id through the same module and refuses a manifest font family outside the assignment or a `brand.accent`/`brand.accentHover` outside the hue interval, in every declared scheme (A,B).** It never trusts a spec or directions copy as authority (A,B). Rule text lives once and reaches the writer through the existing rules block (A) / generated constraint objects plus instructions pointing at the gate (B). A refusal names site, expected value, actual value and the unit to rerun; no waiver (B, signpost 6a).
- Hue rule (B): HSL hue within ±15° of a derived centre with 360° wrap, saturation ≥ 35%. Starting bounds, not measured aesthetic thresholds. Removes A's achromatic-accent question: a grey accent fails the saturation floor.
- Contract amendments needed (B): network-plan rule 3 ("only industry-derived") and site-design "steering inputs are industry, direction and kinds only" must name the constraint; `check-design-instructions.ts` spec-key allowlists extend.
- Rendered obedience (B R2): the manifest check proves the declared fonts only. Existing `verify-rendered-review` already expects measured profiles to name the manifest's role families (`site-design.ts` `packageDesignFamilies`, read 2026-11-08 by A), so rendered font use is covered by the existing owner. Accent: renderer tokens come from `brand.accent` (`sitePackageToTokensYaml`); CSS hard-coding another colour stays unproven.

## Points where slots differ

1. **Font assignment shape.** B: one required family per role from a bounded, reviewed catalog. A: a shortlist of a few families per role, disjoint across one network's sites, drawn from a committed Fontsource snapshot filtered mechanically (OFL/Apache, latin, Google, weights 400 and 700; heading serif/sans/display, body serif/sans). A's reason: the designer keeps a choice that fits the direction, the pool is large (free probe: 873 open latin families with ≥2 weights), and no human review is needed. B's reason: equality is the simplest check and the direction is built around a fixed pair.
2. **Directions file.** B: network-plan records the structured constraints beside each direction and `check-homepage-directions.ts` recomputes and compares. A: the directions file stores no copy; constraints are derived each prep and travel only on specs, so a stored copy cannot drift (systemic class 2), and `check-homepage-directions.ts` is unchanged.
3. **Existing networks.** A (first notes): bind only specs that carry a draw, written at create and operator redesign, as `SITE_PACKAGE_PINNING` was rolled out. B: no grandfathering; old files hit named violations and take the existing repair/redesign routes. A, after reading `design-prep.ts` (`affectedSiteIds`, the per-site loop): prep already skips built sites outside an open update cycle, so the rule can apply to every package checked with no mode, and live sites are redesigned only when a cycle, a repair or an operator redesign touches them. A now agrees with B's no-grandfathering, with this scoping as the reason it does not redesign live sites unasked.

## Pitfalls and what removes each

- Same-network collisions: one seeded permutation per network, sliced per site (A).
- Draw changes on rerun: pure function of network_id, site_id, rule version and committed catalog; free test of reruns, changed seeds, hue wrap, forged copies (A,B).
- Catalog edit shifts existing assignments: version the catalog with the rule; a version change is a changed design input handled by existing reruns (A,B).
- Unavailable family: catalog entries meet fetch-font's licence and subset rules before inclusion; a fetch failure halts with a named fix, never substitutes (A,B).
- Repair keeps a now-conflicting direction: repair instructions say the constraint wins over old direction prose for that site (B R4).
- "Distinct input" sold as "distinct-looking": the destination and leaf state compliance only; aesthetic success needs visual evidence and a paid run, outside this chart (A,B; map).

## Open questions

- Success = identical steering removed, not proven reduced resemblance (B Q1). A agrees; recorded as the stated limit.
- fetch-font refusing families outside the assignment (A): not needed, the save check already loops the writer.
