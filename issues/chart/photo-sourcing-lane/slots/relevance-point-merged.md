# relevance-point, merged notes (A, B) — 2026-11-08

Sources: slots/relevance-point-A.md, slots/relevance-point-B.md.

## Q1 Where is each placed photo judged?

- O1 Rendered review judges every entry of the current `06-images/photos.json` from its source file and page markdown, not from sampled captures; the review record carries one verdict per entry; verify refuses incomplete coverage; freshness is the existing review freshness (build record + dist tree hash, which contain photo bytes and page text). (A) Reason: independent judge, existing finding/halt, no new freshness mechanism. Cost: a miss is caught after build (re-place, rebuild, re-review); each review rerun re-judges every photo of the site.
- O2 Placement lane judges every entry before the gate accepts `done` or `keep`; verdicts in a new site-local `06-images/photo-relevance.json` bound to image SHA-256, a canonical page-context hash (full markdown + sitemap row + supplied site inputs), placement/target/decorative and a rule version; enforced at the gate's `buildPhotosDoc`, at build entry in both render lanes, and at rendered-review verify; rendered review stays sampled for visible crop problems. (B) Reason: every entry and original bytes are at hand, catch before build, direct `network-build` re-entry covered. Cost: new record + schema, hash projection, three enforcement points, first judgment for old placements.
- Rejected by both: review on sampled captures only (`capturePageSet` omits same-kind pages, B probe: `/filler/` dropped); placement prose alone (already exists, canned placements bypass it); filename/alt/prompt/provenance as judge.
- Rejected by B: full independent rejudgment every review (O4, recurring duplicate work). Rejected by A: placement verdict record (self-grading by the agent that sourced and placed, the #576 path; new freshness logic; `keep` today refreshes `_content_hashes` without viewing images).

## Q2 What counts as on topic?

- One page-kind-aware semantic rule, defined once, stated by both writer (placement lane) and judge. (A,B)
- Service/treatment page: shows that treatment, its equipment, setting or result; a generic wellness association fails; the four reported cases fail. (A,B) A setting photo passes only in an identified setting/location section, not as the treatment illustration. (B)
- Home page: credible spa/business setting. (A,B) Never implies stock is the actual clinic or staff where the page presents it so. (B)
- Location/landmark page: the named place; identity must be supported by what is visible plus page/provenance context, a generic bridge does not establish Tower Bridge. (B) Landmarks pass. (A,B)
- Different treatment or implied medical result the page does not claim fails. (A)
- Judged from bytes; alt text or prompt is never evidence of content. (A,B)

## Q3 Coverage and proof

- Deterministic tests prove coverage, routing and invalidation with controlled verdict fixtures. (A,B)
- Off-topic routes through existing `photo` finding and `PHOTO_REPAIR_REQUIRED`; a photo fail fails the owning result; no new repair queue. (A,B) The halt names the re-place route (photo-gate `--reply done --placements`, rebuild, rendered review). (A)
- Catch rate: A — unproven, stated, no paid run under 3a. B — require a real image-viewing exercise on a known-acceptable / known-unacceptable pair at real source size; bytes not found in chart artifacts, so the proof is open.

## Open questions

- (B) Imagery authored directly into a site-design package outside `photos.json`: out of this coverage boundary unless its catalog is named.
- (A) Consumer bytes for the #576 pair are not on this machine (`Younger You Aesthetics` checkout holds no network workspace or `photo-sources.tsv`, checked 2026-11-08).

## Points where slots differ

1. Judge point and record: A review-time per-entry verdicts in the site review; B placement-time `photo-relevance.json` with three enforcement points.
2. Recurring cost: A re-judges each site's photos on every review rerun; B judges once per binding and reuses.
3. Catch-rate proof: A cut and stated; B a real image exercise required before promising semantic proof.
