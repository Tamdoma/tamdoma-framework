# Opening map A: six framework seeds

Written before reading map-B.md. Inspected on main 8d9d17959.

## Current state

- #402 slugs. `generate-sitemap.ts:209` `slugify` maps every non-ASCII letter to `-`. Four more identical copies: `update-units.ts:112`, `prepare-briefs.ts:102`, `workspaces/seo/satellite-network/lib/pool-paths.ts:75`, and a variant in `dev-cf-domain-purchase/libraries/domain-purchase-core.ts:565`. Fit binds `pages_sha256` to a fresh redraw (`dilutor-contract.ts:117`); predeploy hashes disk sitemaps (`predeploy-dilutor-swap.ts:74-77`); `network-plan.ts:58` also imports `assertFitCurrent`.
- #404 repair staleness. `reviewFreshnessSync` (`satellite-review-records.ts:953-971`) marks a review stale when any compared peer's capture manifest changed; verify halts `PEER_REVIEW_STALE` or `SITE_REVIEW_STALE` (`verify-rendered-review.ts:829-884`); the repair lane re-reviews only repaired sites. Neighbor: all-kind-design-review criterion 4 says after a repair every capture and peer pair involving that site is stale and reviewed again before the network passes, for the 1.12.0 path.
- #416 header mark. `render-page.ts:229` emits `<img class="site-mark">` with no size; `styles.ts:190` sets `height: 2rem; width: auto`. Neighbor: renderer-package-cutover criterion 1 already requires the 1.12.0 header logo box sized from the logo `viewBox` "(#416 class)". Pooled 1.11.x bundles are frozen.
- #394 pruned-child replay. `recheck-completion.ts:318` passes the worker's own transcript to `deriveAgentTranscriptPath` (`hook-state-tracking.ts:59-61`), which appends `<session>/subagents` again. Children of a subagent worker sit beside the worker transcript.
- #395 data attributes. `mockup-dependencies.ts:53` attribute regex has no left boundary, so `data-action=` and similar match; same for `srcset` at `:56`. Five callers named in the seed.
- #401 gallery restyle. Publish round = highest scanned + 1; round >1 is a refine round staging only `final.html`; no re-publish of an existing round's gallery; `gallery_presentation` optional with silent defaults.

## Forks

- K1 #402 slug rule. O1 (pick) one shared `slugify` with NFKD normalization and mark removal, imported by every copy. O2 fix only generate-sitemap. O2 leaves copies disagreeing (brief slugs vs sitemap slugs).
- K2 #402 fit binding. O1 (pick) existing networks keep their stored slugs: the new slug rule applies to new draws only, and predeploy keeps comparing disk pages. Pitfall: an old network redrawn after the update produces new slugs and fit says stale. O2 bind fit to disk sitemaps whenever they exist. Removes the hand-rename class but changes what `--check` proves. Needs inspection of the call order (fit before or after sitemaps are written).
- K3 #404. O1 the repair lane adds every site that compared against a repaired site to the repair batch for re-review. O2 freshness ignores peer changes caused by a repair. O1 (pick) costs more review sessions but keeps the comparison honest. Overlap: all-kind-design-review criterion 4 states the same outcome for 1.12.0. Question: is #404 a partial match closed by that leaf, plus pooled networks stuck today on 1.11.x?
- K4 #416. O1 (pick) full match with renderer-package-cutover criterion 1; pooled 1.11.x stays as is (pooled versions serve built sites only). O2 also freeze a 1.11.3 with the size fix for networks still building on pooled renderers.
- K5 #401. O1 publish gains a gallery-only republish of an existing round that regenerates `index.html` with presentation and rewrites `publish.json` hashes, same round and link. O2 make `gallery_presentation` required (brand tokens from the design system) before round 1 publishes, so the default never ships. O3 both. Pick O3 if Lens accepts replacing one file in a round; else O2 only. Needs Lens API check.
- #394 and #395 have no material fork: direct single items.

## Practitioner and primary sources

- Unicode NFKD plus combining-mark removal is the standard transliteration step (Unicode UAX #15; same approach as common slug libraries). Letters without decomposition (ø, ß, ł) still need a small map or they drop.
- CLS: web.dev "Optimize CLS" says images need width and height or aspect-ratio.

## Pitfalls

- P1 changing slugify silently changes existing networks' redraws → new rule for new draws only, or fit binds to disk.
- P2 copies drift again → one shared function.
- P3 repair re-review cost grows with network size → re-review only sites whose P2 entries pin a recaptured peer.
- P4 overlapping a handed-off leaf → record #404 and #416 as partial or full matches, never rewrite emitted contracts.

## Split

- Chart satellite-slugs (#402), chart review-repair-peers (#404, if not fully owned), #416 recorded against renderer-package-cutover, chart mockup-data-attrs (#395) direct, chart pruned-child-path (#394) direct, chart lens-gallery-restyle (#401).
