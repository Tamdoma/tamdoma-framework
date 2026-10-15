# Round 2 notes, Slot C: satellite-favicon catalog

Independent research only. Q5 and Q4 are the operator's to answer. Taken already: Q1 1a (same mark ignoring colour, recorded, byte backstop), Q2 2a (live sites keep recorded marks, newcomers get unused marks).

## 1. The real catalog, counted

Local logo system (origin/main): 8 families (`logo-templates/index.mjs:10-19`), 4 compositions, 2 temperaments, seeded per site (`generate-logo.mjs:8-17`, seed from `build-image-model.mjs:13`). There is no `family-styles.mjs` and no favShape mapping in this repo; each family module only renders a logo (`civic.mjs:7-9`). Monogram is `persona.brand_name.slice(0, 1).toUpperCase()` (`logo-model.mjs:15`).

Reference system (robert-b-payne @`901adf18`, fetched 2026-10-13): 6 container shapes (`favicon-marks/index.mjs`: roundel, rounded-square, hexagon, shield, diamond, chamfer), 4 accents (ring, dot, bar, tick, in `render-mark.mjs` `accentOverlay`), monogram derived the same way (`render-mark.mjs` `monogramOf`). The tie lives in their added `family-styles.mjs`: each of the 8 logo families maps to exactly one (shape, accent) pair - roundel/tick, hexagon/bar, shield/dot, diamond/dot, rounded-square/bar, chamfer/dot, roundel/dot, rounded-square/ring - and `favicon-model.mjs:11-38` derives the favicon from the same seeded logo-family pick, hashing `shape|accent|monogram`.

Marks available per network under each identity rule:

| Rule | Capacity | Binding limit |
|---|---|---|
| Tied to logo family (reference) | 8 per first letter | One (shape, accent) per logo family, so a letter has only the 8 family slots |
| Untied, shape+accent+letter | 24 per first letter (6 x 4) | Same letter on more than 24 sites |
| Untied, shape+accent, letter ignored | 24 per network | Network over 24 sites |
| Shape only | 6 per network | Network over 6 sites |

One structural fact matters more than the totals: under the tied rule the mark is not allocatable. It is a function of the site's seeded logo family (`favicon-model.mjs:14-16`), so Taken Q2 ("a new site is allocated a mark unused in its network") cannot be honoured when the newcomer's seed lands on a used family+letter, unless its logo family is also changed. Untied allocation is the only version where Q2's allocator has something to allocate.

## 2. Real network sizes and first letters

- The one real network reachable: robert-b-payne `fredericksburg-hvac-2026-q3`, 10 sites. Brand first letters (from each `01-persona/persona.json` `business_name` at `901adf18`): S, S, K, C, N, V, F, B, V, F. Three same-letter pairs (S, V, F), no letter over 2.
- Local fixture network: package size 5, 4 site folders (`.claude/workspaces/seo/satellite-network/test/fixture-network/control/satellite-network-config.json`, `sites/site-1..4`).
- Exhaustion frequency: shape-only (6) is already exhausted by the real 10-site network. Tied (8 per letter) never exhausts by count at these sizes, but collides by seed: each same-letter pair has a 1-in-8 chance of also sharing a logo family, so the real network's 3 pairs give roughly a 1-in-3 chance of at least one duplicate mark. Untied shape+accent+letter (24 per letter) and shape+accent (24 per network) do not exhaust at any observed size (4, 5, 10); they need a network roughly 2.5x the largest seen.
- Pigeonhole note: any network over 8 sites already repeats a logo family today, favicon or not.

## 3. Existing duplicates: not provable from committed artifacts

No current live v2 network stores its generated logos in git. The consumer sites' `06-images/` contains only `pages/` and `.gitkeep` at `901adf18`, their `05-design-system/` is empty, and no per-site favicon or image manifest is committed, so seeded picks cannot be recomputed (the seed needs the design-token name, `build-image-model.mjs:13`). The local fixture network is renderer 1.4.0 build fixtures, not a live network: its 4 dist logos show two wordmark-stacked compositions (sites 3 and 4, same 240x120 geometry, different colours and text), one roundel and one wordmark-inline, so composition repeats already occur in a 4-site fixture, but family identity cannot be read back from the SVG alone. The honest answer to "does a live duplicate already exist" is: unknown until the first recording pass runs, and statistically likely at family level in the 10-site network (section 2).

## 4. Q5 options

- O5a. Tied (reference design): favicon shape, accent and font follow the site's logo family; identity is `shape|accent|monogram`. Breaks later: allocation under Q2 is impossible without also moving the logo (section 1); duplicates arrive by seed at roughly 1-in-3 for a 10-site network and every duplicate becomes a Q4 repair; adding a logo family is now also a favicon-catalog change.
- O5b. Untied allocation, identity `shape|accent|monogram`: the allocator picks any unused combination; colours and the monogram font still come from the site's tokens and logo family (the reference renderer already colours from tokens, `render-mark.mjs` `markColors`). Breaks later: favicon and logo mark can be unrelated shapes on the same site, a visible brand mismatch a client may notice; the recorded assignment (Taken Q2) becomes a real allocation table someone must keep correct.
- O5c. Untied, shape-only identity: letter and accent are decoration. Breaks later: 6 marks total, already exhausted by the real network (section 2); dead on arrival unless the shape catalog grows several-fold first.

Recommendation: O5b. It is the only option where Q2's "allocate an unused mark" is mechanically possible, it keeps 24 slots per letter against observed networks of at most 10 sites and 2 per letter, and brand coherence is mostly carried by colour and letter, which stay site-derived. O5a's coherence buys a guaranteed stream of seed collisions.

## 5. Q4 options

Duplicates that predate recording:

- O4a. One-time repair may change a live mark: when the first recording pass finds two live sites sharing a mark, the operator picks which site changes (default: the one deployed later), it is reallocated an unused mark, redeployed once, and recorded. After that pass, Taken Q2 applies with no exceptions. Breaks later: one visible favicon change and redeploy per duplicate pair, and "deployed later" needs deploy evidence per site.
- O4b. Grandfather duplicates as recorded exceptions; the audit passes listed pairs. Breaks later: the footprint the chart exists to remove stays live forever, and the exception list becomes a permanent audit input that every future reader must honour.
- O4c. Change neither live site; instead change the shared mark's definition (for example add accent to identity) so the pair stops counting as duplicates. Breaks later: this is redefining Q1 1a to dodge its first real finding, and it silently shrinks the rule for every future network.

Exhaustion:

- O4d. Halt and ask for new artwork (grow shapes or accents). Under O5b this needs over 24 same-letter sites, so in practice it should never fire; it is a cheap guard. Breaks later: a growing network blocks on design work.
- O4e. On exhaustion, allow reuse with a recorded exception (same failure shape as O4b), or allow recolour as distinct, which directly contradicts Taken Q1 1a. Neither is defensible as a silent default.

Recommendation: O4a plus O4d. Pre-record duplicates cannot be fixed without changing one live mark - the sites have no recorded mark to keep yet, so Q2's promise starts at the recording pass, not retroactively. Exhaustion under O5b is theoretical, so halting for artwork costs nothing now and keeps Q1 and Q2 absolute.

## 6. Other questions an implementer would guess

- Q8. First-letter derivation edge cases: brands starting with "The", a digit, a quote or a non-ASCII letter all go through `slice(0, 1).toUpperCase()` (`logo-model.mjs:15`). "The ..." brands would flood the T slot. Is the monogram letter ever operator-chosen?
- Q9. What is the accent set for allocation: the 4 named accents only, or also "none" (the reference `accentOverlay` returns empty for anything else)? That is 24 versus 30 slots per letter.
- Q10. Repeated property rows in identity: if a brand is renamed, the monogram letter changes. Does the recorded mark follow the rename (new letter, same shape+accent) or stay frozen under Q2?
- Q11. Catalog versioning: the reference has `favicon-marks/version.json`. When shapes are added later, recorded assignments keep old shape IDs - who owns the catalog version bump and the bootstrap stamp so existing sites are not regenerated into new marks (`site-dist.ts:466-471`)?
- Q12. Allocation scope: do draft or undeployed sites in a network config reserve marks, or only deployed ones? A reserved-but-never-shipped site can exhaust a letter for nothing.
- Q13. Mixed renderer versions during rollout: Taken Q1 fails a site with a missing record, so auditing a network where some sites were built by a frozen pre-favicon renderer fails every pair touching them. Is that the intended pressure to upgrade, or does the audit report them as a separate gap (interacts with the migration fork, Q3)?

Most important: under the tied reference design the allocator Taken in Q2 cannot exist, because the mark is a function of the seeded logo family. Untie the allocation (O5b), keep colours and font site-derived, allow one recorded repair pass for pre-existing duplicates (O4a), and halt on exhaustion (O4d).
