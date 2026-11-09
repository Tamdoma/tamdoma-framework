# raster-rule: disagreement-only rebuttal B

2026-11-08. Read only raster-rule-merged.md for this exchange, using evidence retained from the blind notes.

## Misstatement of B

none.

## Remaining disagreement with O-dist-allow

**R7. An assets-directory prefix is not evidence of Astro emission.** The proposed predicate accepts a raster because its URL falls under the configured build assets directory. That proves location, not that Astro processed the file. This is an inference from the proposed predicate, not a newly reproduced build result. The option needs to specify the evidence that distinguishes an emitted asset from an unchanged public asset occupying that URL namespace. Otherwise it replaces one unproved enforcement claim with another.

Remove this by proving the producer boundary: either establish that the consumer build prevents unprocessed public rasters from occupying the accepted assets namespace, or use actual build-output provenance. A regression must put an unprocessed public raster in the accepted namespace and show that the real verifier rejects it. Do not add a manifest or another checker before checking whether the existing build already establishes this invariant.

Evidence: the merged O-dist-allow expressly substitutes “build assets dir” for “Astro-emitted asset.” Retained source evidence from scripts/site-media-publisher.ts shows a different, concrete provenance mechanism for the publisher lane: explicit planned URLs and published files. The merged note supplies no equivalent producer evidence for the Astro-directory lane. Tier: better-than-training for inspected publisher source, design inference for the proposed prefix predicate. Date: 2026-11-08.

## Parts accepted

- **Source versus dist:** none remaining, provided the documentation explicitly replaces the authoring prohibition with the output requirement. Raw markup referencing a valid published raster would then be allowed. Calling that rule “no raw img” would be false. The wrapper pass-through finding justifies this change of position because a source-tag ban alone does not close the reported output failure class.
- **Dimensions:** none remaining if the blocking claim is narrowed explicitly. The report concerns bypassed local-raster processing. Retained wrapper evidence already shows the candidate-free string branch does not require dimensions, so do not claim the wrapper universally enforces them. A dimension gate can remain outside this fork.
