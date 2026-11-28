# Brief: assembly-brief-recorded

## What

`assemble-page.ts` records the brief it assembled with in the page's evidence, as a path relative to the site's `04-content`. Every schema the field reaches accepts it: `page-evidence.schema.json`, and `weave-manifest.schema.json` when the field sits in `generation`. One exported function returns the file now at the recorded path, else the page brief `briefs/<slug>.json`. Three callers use it: the satellite review lane (`write-review-copy/subroutines/lanes/satellite.md`), the assemble commands `finalize-network.ts` prints, and `body-binding.ts` `pageUpdate`.

## Why

A swap repair assembles with `briefs/repairs/<slug>.json`. The review lane and the body binding reassemble with the page brief, so a swap-repaired page (published body, no link sentinel) gets an assembly finding the reviewer cannot clear, or a false binding result. A re-review after every repair (the review-after-rewrite issue, #868) would make that common.

## Done-criteria

1. Take a page swap-repaired through its repair brief, then a body edit that keeps its link targets. It reassembles to `ASSEMBLY_OK` through the brief the function returns and `assertBodyBindings` passes it (B: the satellite `check` reads no brief). Proof: one deterministic test on a synthetic network, red first: the page brief gives an assembly finding.
2. Every page `assemble-page.ts` assembles records its brief relative to `04-content`, and its evidence and `weave-manifest.json` row pass schema validation. Evidence without the field makes the function return the page brief. Proof: the same test.
