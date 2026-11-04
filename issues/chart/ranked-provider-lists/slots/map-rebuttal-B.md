# Map rebuttal B
2026-11-04. Read only map-merged.md for this round.

- Q1: The merged note overstates B's agreement. My map left unsupported criterion forms open; I did not endorse halting every criterion without an identifier head or treating an explicit label equal to criterion as absent.
  Evidence: content-weaver-contract.ts/parseRanking currently preserves every present label trimmed. Changing that precedence is a distinct compatibility choice.
  Pick: keep explicit-label precedence unless inspected legacy examples prove this exact stored-value shape is a producer artifact requiring repair. Derive once in parseRanking; validation should permit supported legacy shapes, not implement a second derivation.

- Q2: I disagree that O2b's refusal set equals the defect set. assertMethodologyNote only checks prose.includes(label); a body containing both the readable label and the raw criterion passes this check.
  Evidence: content-weaver-contract.ts/assertMethodologyNote and runReviewPageChecks; assemble-page.ts/assemble applies methodology checks only to review page kinds. This is not a general raw-criterion detector.
  My O2a pick remains a narrow compatibility transform, not a global text replacement. It must leave URLs, source quotations and structured binding keys intact.
  What changes my pick: prove the existing content-review refusal/repair route handles the actual legacy bodies automatically and meets the accepted repair scope without another transform. If refusal is sufficient, use it.
  A newly derived label alone proves neither that the writer repair is dispatched nor that the old raw prose disappears.

- Q3: A non-1 start omits higher-ranked providers. The merged map cannot both reject omission of higher ranks and adopt that slice without distinguishing a disclosed excerpt from a full top-N list.
  My pick stays rank-1 prefixes plus free framing. A planned page whose client earned rank 1 still has to start at 1, so slicing cannot guarantee distinct openings for the reported shared-winner case.
  Evidence: build-providers.ts/rankWithOverride preserves the shared winner; assemble-page.ts/assemble requires the planned list to contain the client.
  Non-1 slices also require audit offset changes: link-payload-core.ts selects rankedListItems(root)[k-1] using the client's absolute rank; assemble-page.ts likewise indexes items[clientRank-1]. Changing only the start check is insufficient.
  What changes my pick: explicit acceptance of honestly labelled ranking excerpts, with a complete offset-aware assembly/audit design and no claim that this guarantees different planned-page heads.

- B's rebuild question remains unresolved. prepare-briefs.ts stores provider_context and assemble-page.ts/assemble reads a supplied sessionBody; neither inspected function establishes that network-build invokes reassembly.
  A real rebuild trace is needed before describing either O2a or O2b as repair-on-rebuild. If rebuild only renders saved Markdown, neither assembly transformation nor methodology refusal runs there.
