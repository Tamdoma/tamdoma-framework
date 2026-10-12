# Coverage evidence rebuttal, Slot B

Disagreements only. Checked locally on 2026-10-12. No outside calls.

## 1. The merged evidence overstates current page availability

The first agreed line tags B on “RP has 145 live indexable HTML pages”. My notes explicitly describe an April snapshot and say the live October site was not checked (`coverage-evidence-B.md`, F4). The same applies to the merged `/specials/` “live” wording. These pages returned successful responses in the saved crawl, not in a current verification.

A fresh read-only count of `RP/seo/robertbpayne-com/crawls/2026.04.20.04.38.43/raw/internal_all.csv` confirms 145 distinct HTTP 200, indexable, self-canonical HTML rows. Their URL path depths are 1 root, 21 first-level, 117 second-level and 6 third-level. Thus 123 of these rows are dropped by today's first-level restriction. The manifest records April 20 start/end timestamps and `status: complete`.

Correct the evidence claim to “the April crawl recorded 145 eligible HTML pages”. The 117 second-level figure is accurate, but does not include the six third-level pages. No current availability check follows from this local replay.

## 2. The convergence omits a material unavailable state

The merge accepts agent assignments with unresolved pages, but only specifies `unavailable` when inventory is absent. My D2 also requires it for an incomplete crawl or unresolved classification that could change a cluster's result. Without that rule, an existing inventory can still produce an unsupported zero or exact count.

The current contract has no such uncertainty handling. `B/subroutines/analysis/service-page-coverage.md:130-132` makes unavailable a source-failure branch and otherwise derives states directly from the matched count. Its shape at `:59-68` also ties the unavailable reason to `source_used == "unavailable"`. A technical source can exist while its service-purpose assignments remain unresolved, so preserving the present shape without a paired change would lose that distinction.

Carry the proposed rule explicitly: finish the relevant inventory review before assigning exact count states. If missing source facts, crawl incompleteness or unresolved page purpose could change the result, report informational unavailable for that cluster with its reason. Retain confirmed URLs as evidence without presenting their count as the exact total. Zero remains “no confirmed match in the reviewed inventory”, and covered remains the two-or-more count bucket, not a content-adequacy judgment.

Pair this state and evidence distinction through coverage, consolidation, diff and both reports. `B/libraries/run-diff-contract.md:46-50` currently excludes unavailable, so merely retaining its enum in the detector does not deliver the converged behavior.

`RP = /home/ivan/Work/mutual/United Comfort Group/Robert B Payne`; `B = .claude/skills/test-audit-backlink-portfolio`.
