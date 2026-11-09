# diversity-source — A notes (2026-11-08)

## Q1 · What per-network input steers directions apart?

Pick: **per-site draw seeded by network_id**. design-prep computes, for each site, a deterministic draw from `sha256(network_id)` over committed catalogs: a font shortlist per role (heading, body) sliced from one seeded permutation of a committed Fontsource snapshot, an accent hue band (12 bands of 30°) and a surface family (light/dark × warm/cool/neutral). One permutation per network slices disjoint shortlists and distinct bands per site, so sites inside a network also stay apart. The draw goes into each site spec and the network-plan spec. Reason: network_id already differs per network and per repo, so no shared state is needed (signpost 3a), and a catalog of hundreds of families makes two networks picking the same font a chance event instead of the model's default. Cost: a committed catalog snapshot (one file) and a shared draw module; collisions stay possible by chance; random shortlists can hold weaker faces, which the designer filters by choosing within the shortlist.

Rejected:
- Denylist of the measured fonts, hexes and keywords: the model moves to its next default (Fraunces, Newsreader); the list needs upkeep after every new network. Treats the case, not the class.
- Record used fonts and palettes in the existing team D1 hosting ledger and read it at prep: works across repos but adds new shared cross-repo state and a network dependency to design (signpost 3a forbids).
- Prompt-only nudge ("avoid common choices", a random seed string, verbalized sampling): nothing checks obedience; same outcome as today's advisory `overused-font`.
- Client identity (name, brand colours) as steering: correlates satellites with the client, which is the footprint the network must avoid; network-plan rule 3 already forbids naming the client.

Evidence:
- better-than-training · `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` (read 2026-11-08): `const industry = config.client?.industry ?? null;` is the only steering into `network-plan` spec (`emitPlanOnly`). network_id is already the prep's first argument.
- better-than-training · `subroutines/units/network-plan.md` rules 3-4: industry-derived ideas only; distinctness only inside one network.
- better-than-training · `_shared/libraries/frontend-design/SKILL.md` (vendored, retrieved 2026-10-26): asks for "typefaces ... not the default families you would reach for", and notes "Human creatives have memory and always try to do something new" — the writer has no memory across networks, so prose cannot fix it.
- better-than-training · free probe 2026-11-08: `curl https://api.fontsource.org/v1/fonts` → HTTP 200, 2103 families; 1966 Google, OFL/Apache, latin subset; 873 of those with ≥2 weights (sans 719, serif 353, display 476, handwriting 360 before the weight filter). Bodoni Moda is one OFL serif among them. Limits: proves the catalog endpoint and fields today, not that fetch-font can fetch every family in a snapshot.
- practitioner/research · "Interrogating Design Homogenization in Web Vibe Coding", arXiv 2603.13036 (2026) and Model Theory "every ai draws the same thing" (407 builds, 5 model families): independent model sessions converge on the same defaults; the most concrete practitioner fix is moving constraints into the repository where the model must obey them. No source found that tests seeded draws directly.
- practitioner · Tyler Hobbs on Fidenza (Lost Pixels code review; ArtNews): a hash-seeded PRNG picks from curated value sets per characteristic, reproducible per token. Same pattern: a stable id seeds a draw over curated sets.

Pitfalls and what removes them:
- Two sites in one network draw the same band or font: one seeded permutation per network, sliced per site (disjoint by construction).
- Draw changes on rerun: the draw is a pure function of network_id, site order from config and the committed catalog; a test pins the same draw for the same inputs.
- Catalog drift changes draws for existing networks: the snapshot is committed and versioned; a refreshed snapshot only changes draws for new specs (see Q3).
- A drawn family fetch-font refuses or cannot download: the snapshot keeps only families passing fetch-font's licence rule with a latin subset and ≥2 weights; shortlist size gives slack.

## Q2 · What does the checker verify?

Pick: **the site save check verifies the package obeys the draw**. `check-site-design.ts <site_root>` recomputes the draw from network_id and site_id through the same module design-prep uses and refuses (new SITE_PACKAGE_* rules) when a manifest font family is outside its role's shortlist, `brand.accent` of any scheme lies outside the drawn hue band, or `surface.base` lies outside the drawn surface family. The rule text lives once in `site-design.ts` (`sitePackageRules`) and reaches the writer through the existing rules block; the draw values travel on the spec. Reason: writer and checker share one rule definition (standing design), and the save check already loops the writer until exit 0. Cost: hue/lightness thresholds need exact definitions (achromatic accents, near-band edges).

Rejected:
- Check only that the spec carries a draw: the writer could ignore it and nothing would notice.
- Check direction text for drawn keywords: wording checks are format, not function; fonts and colours are what repeated.
- No check, steering only: same as today's advisory rule.

Pitfalls:
- An achromatic accent (grey/black) has no hue: the band rule defines a saturation floor below which the accent fails, or the draw allows a neutral band explicitly — open for the plan, decided before code.
- Checker and writer disagree on the draw: the checker recomputes from the shared module, never trusts a value copied into the package.

## Q3 · What happens to existing networks?

Pick: **the draw binds packages whose spec carries one; prep adds the draw at create and at operator redesign**, the same rollout as `SITE_PACKAGE_PINNING` ("a site root whose spec declares no pinning is not checked for it"). Existing live packages keep their look until the operator asks for a redesign through the existing route (signpost 4a). Cost: the 140 measured sites stay similar until redesigned; annarbor recovers only by an operator redesign.

Rejected: bind every site at the next design round — a renderer upgrade or unrelated repair would redesign live sites without the operator asking.

Pitfall: a repair for an unrelated violation adds the draw and forces a full redesign — the draw is written only at create and operator redesign, and a repair keeps its spec's existing draw state.

## Questions the fork does not ask

- Should fetch-font refuse a family outside the shortlist (hard stop at fetch time) in addition to the save check? Probably no: the save check already loops the writer.
- Does the network-plan direction text need the draw at all, or only the site-design unit? The direction names typography and mood; giving network-plan the draw keeps the direction from naming a font family outside the shortlist.
