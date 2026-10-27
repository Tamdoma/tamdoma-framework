# Opening map merged: six framework seeds

Sources: map-A.md, map-B.md. Tags name the slots whose own map holds the line.

## Current state (confirmed on main)

- #402: `generate-sitemap.ts:209` `slugify` turns non-ASCII letters into `-`; fit binds preview pages (`dilutor-contract.ts:117`), predeploy hashes disk pages (`predeploy-dilutor-swap.ts:68-77`). (A,B) Identical copies in `update-units.ts:112`, `prepare-briefs.ts:102`, `pool-paths.ts:75` (A); `prepare-briefs.ts:505` uses its copy for repair IDs and domain purchase for domain candidates, so do not normalize unrelated helpers (B).
- #404: peer capture hash check in `satellite-review-records.ts` freshness; repair lane units come only from repair entries (`_shared/scripts/batch-lane.ts:463,503`). (A,B) all-kind-design-review criterion 4 already requires re-review of every pair involving a repaired site. (A,B)
- #416: `render-page.ts:229` img without size; renderer-package-cutover criterion 1 covers the #416 class on 1.12.0 using the logo viewBox. (A,B)
- #394: worker transcript passed to a main-transcript helper; children are siblings of the worker transcript. (A,B)
- #395: attribute regex has no left boundary at `mockup-dependencies.ts:53` and `:56`. (A,B) `stage-publish-set.ts:42` gallery scanner has the same suffix issue. (B)
- #401: publish always increments the round; round >1 stages `final.html`; defaults are silent. (A,B) The review link is reused for a matching start URL (`ensure-review-link.ts:45`), so no new link. Lens overwrites object keys and revalidates HTML, so no Lens change. (B)

## Forks

- K1 #402 slug rule: NFKD plus mark removal in the sitemap slug path and its coupled copies. (A,B) A: one shared function for all copies. B: only coupled identity paths (`pool-paths.ts`), not repair IDs or domains.
- K2 #402 fit authority. A: new rule for new draws only; existing networks keep stored slugs. B: preview stays authoritative, check exposes disk divergence once sitemaps exist, never weaken the refusal, never silently rename deployed URLs.
- K3 #404: attach to all-kind-design-review; no new owner. (A,B) A also asked about pooled 1.11.x networks stuck today.
- K4 #416: full match with renderer-package-cutover; no 1.11.3 freeze. (A,B)
- K5 #401. A: gallery republish of an existing round plus required brand tokens before round 1. B: supported restyle of the current completed round only (full serving set staged, presentation persisted, hashes updated after verified upload, refused once a newer round is active); requiring branding up front leaves existing rounds stranded.
- #394, #395: direct items, no fork. (A,B) #394: derive the sibling path from the worker transcript, no directory search fallback. (B)

## Sources

- Unicode UAX #15: decomposition, not universal transliteration; letters like ø, ß, ł do not decompose. (A,B)
- web.dev Optimize CLS: intrinsic size or aspect ratio. (A,B)
- HTML Standard data-* attributes are private application data. (B)

## Where slots differ

- K1 scope of the shared function. K2 rule for existing networks. K5 whether branding becomes required before round 1.
