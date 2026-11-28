# Variety pair carry (#918)

## Question

1. What lets an unchanged pair keep its variety verdict across rounds?
   - 1a (recommended) Carry a pair verdict when both sites' design key is unchanged since the findings that judged it. Design key per package site: site_package_hash, sha256 of 04-content/chrome.json, the build record's renderer version, and the site's photo placement layout (each photos.json entry's page, placement and target, never file bytes or alt). Sites without a package are always judged. homepage_photos is always judged.
   - 1b Same, with pooled sites keyed on build record and dist, and homepage_photos carried when home photo entries and bytes are unchanged.
   - 1c Package hash only.
   - 1d No carry; the judge is told to keep prior verdicts.

### Carries

Signposts 1a, 4a (a carry expiring once re-judges live networks on their next round: stated cost), 6a. Operator words on reducing lines.

## Findings

Research: better-than-training · prepare-rendered-review.ts:340-352 (variety unit carry_path null), verify-rendered-review.ts:1059-1090 (findings bound to capture hashes; same_design pair becomes a design request), homepage-design.ts:16 (1 repair per site), satellite-review-records.ts:562-648 (photo carry pattern), 1416 (writeVarietyFindings, the single writer), site-dist.ts:275-282 (chrome.json is a render input outside site-design), rendered-satellite-variety.md Step 2 and :70 (imagery judges photo framing and placement, not subject), read 2026-11-28 · capture hashes change on every photo swap, so a capture-keyed carry cannot help #918 · decided the key is design identity.

- 1a/1c key on design identity (A,B,C). C showed chrome.json and placement layout change what the judge sees without touching site-design (map-rebuttal-C.md F3); B showed the renderer version can change layout with the same package (map-B.md K3). The package mark covers a package site's favicon (B R8), so no favicon leg.
- Pooled sites: their design inputs are not one hashed package; C notes a pooled flip blocks at once (zero allowance, verify-rendered-review.ts:697-698). A build+dist key changes on every photo swap, so it would not carry in the #918 case either; always judging keeps no stale carry (B).
- homepage_photos: depends on photos and routes to a halt record, not the design repair cap #918 is about; carrying it adds a short-circuit path (C) for a saving the report does not ask for.
- Mechanism (B,C): prep writes 08-review/variety-carry.json listing carried pair verdicts and pairs to judge; the variety unit's carry_path names it; the judge writes verdicts only for listed pairs; writeVarietyFindings merges carried verdicts, stamps current capture hashes (so VARIETY_FINDINGS_STALE stays satisfied, C pitfall 5) and records each site's design key for the next round.
- Order: the leaf edits prepare-rendered-review.ts, inside the measurement hash; landing before peer-capture-freshness would trigger #924 on every scoped cycle (B), so it is blocked by that leaf.

## Taken

A's pick under full autopilot, not operator words: 1a.

- Reason: signposts 1a and 6a. Carries exactly the pairs whose judged design is unchanged; a photo swap with the same placement carries, a chrome, package, renderer or placement change re-judges.
- Rejected 1b: a pooled key that never carries in the reported case, plus a judge-skip path. Rejected 1c: stale carry after a chrome or renderer change. Rejected 1d: the judge cannot see what changed.
- Standing dissent: C wanted pooled sites and homepage_photos carried (map-rebuttal-C.md F3).
- Binding: the first round after the leaf carries nothing (no stored design keys); stated in the leaf.
