# Homepage scope

## Question

"A homepage-only walk needs a scope that does not require volume for every offering." Today buildPhrases requires a volume row per office x offering record phrase (keyword-research.ts:916) and city phrase (:935), and ideas tasks and grouping scale with offerings. Options: a) a homepage route with no ideas tasks, no grouping and no service volume tasks or reads, services in record order; b) the same route keeping one city-phrase volume task to order the reads; c) optional volume rows on the full route.

## Findings

Findings: slots/merged/open-forks-notes-1.md (notes A, B; rebuttal open-forks-rebuttal-1). Standing dissent: none. Pitfalls: with no service volume the reads take the first read_services_per_office services in record order (settings.yaml:15-16), so featured cards can only come from those; a full run must rewrite, not merge, a homepage phrases.yaml (merge-office.ts, leaf checks); one plan.yaml field read in the few places that branch.

## Taken

A's pick, 2026-12-14: a. Two readings of the decision text: (1, taken) no volume at all for services; (2, named) one city-phrase volume task still orders the reads. A takes reading 1 as the literal text; reading 2 is named in the pass-end line. Read count stays `read_services_per_office` (no setting changes); the record's own order decides which services are read. Rejected: b is the requirement the decision removes; c is a silent skip of the only check that the volume step ran (keyword-research.ts:729-733).
