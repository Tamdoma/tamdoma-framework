# Remote images rebuttal, slot C

I change position on both differences. The merged facts I had missed decide them.

## D1: I withdraw the offline static gate (O3)

Two facts in the merged notes remove its justification. First, coverage: my case for a static gate assumed review judgment would sample pages and miss most, but finished-site review already renders *every* route and records measurements for all of them (F2/F4 and `finished-site-review.md` Step 2, verified last round). The gate's only remaining advantage would be failing earlier and cheaper — real, but thin. Second, and decisive against my own "no valid variation" claim for an unbounded URL: an original that is itself slot-sized (an 800px-wide upload shown at 400 CSS px is exactly the 2x rendition we want) is delivered optimally by the bare URL, and no static reader of HTML can distinguish it from the 4000px original without fetching it — which O5 rejects for good reasons. My gate would therefore block a class of *correct* deliveries unless authors add redundant parameters to satisfy its form, which is precisely a form-only block under the operator's sorting rule. The pattern (O1) plus measured review (O2) covers the defect: new work uses the component, and the review measurement catches the hand-written remainder on the actual rendered page. What I keep from my position: the static scan's *findings* (an unbounded remote URL in built HTML) are worth feeding to the review as a derived flag alongside the measurements — zero extra cost, same pass over dist — but as evidence for the judge, not as a block. That is a change to O3's disposition (delete it as a gate), not to its detection list.

## D2: I accept A's formulation

Flag above 2x after pixel-ratio correction, as a pointer for the agent, never a verdict. F5 settles the technical half I was unsure of: `naturalWidth` is density-corrected (MDN, read today in merged), so the ratio as A states it already accounts for the retina case without my extra tolerance fudge, and the remaining variance (cover crops needing headroom, DPR distributions across real devices) is genuinely judgment. My threshold survives only as the flag's trigger value, which is where A puts it. No change wanted beyond recording my earlier "report-only ratio check" as this same thing under its clearer name.

## One correction to my own earlier evidence, for the record

My notes claimed the review capture "can see remote images at all" as an open question; F4 settles it (ordinary headless Chrome, no offline flag, `page-measure.mjs:423-428`). The remaining unknown B names — first-view evidence must be taken before the JavaScript-disabled reload (`page-measure.mjs:717-720`) — is an implementation order point inside O2, not a fork-level difference, and I hold nothing against it.
