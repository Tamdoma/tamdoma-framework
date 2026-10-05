# Fork: fix scope (after the rewrite drop)

## Question
With the rewrite dropped, which contradictions, stale facts and wrong facts are fixed in this chart, and how are the fixes split into leaves?

## Carries
Locks: every contradiction found inside a skill is fixed, not kept (operator 2026-10-04). Decided K4 shape (forks/contradictions.md "Decided shape"): non-rewriter scan, evidence first, scored judge agent for no-evidence rows, count rule for real ties, one commit per row, tests change only under the two-direction red-green proof and no-shrink count check, no operator approval. C10 settled (contradictions.md round 4, 5a). Components verifier is its own code leaf (contradictions.md round 5, 3a), field still open (forks/components-verifier.md). Rewrite dropped (CHART.md Forks taken, "o1"). Only an actual dependency orders work (chart-issues Drain).

## Findings
Round 12, single slot (A), read 2026-10-05.
- better-than-training, CHART.md: the written row list is C1-C11, S1-S2, plus the wrong-by-math wcag fact (`design-create-design-system/libraries/wcag-contrast.md:34`, claims 4.5:1, computes to 3.30:1, contradictions.md findings). The map says C3, C4, C6, C7 and C9 may be look-alikes, not true rows.
- better-than-training, slots/contradictions-A.md A1-A2 and contradictions-C.md sample table: about 58 more rows were counted as true by model reading in five skills (write-content 22, test-audit-technical-seo 14, design-create-design-system 8, test-verify 6, arch-create-wireframe 8). Only a few were written down with locations (A2, C T1-T4). The rest exist only as counts, so a re-scan is needed to fix them. B rebuttal 6: these are model classifications, not confirmed totals.
- better-than-training, contradictions-merged.md N1, rebuttal outcomes: full-surface estimate 250-500 true rows, look-alikes about as common. Evidence for a side exists for about one in four on prose skills (A) to two thirds counting consumers (C). The rest are decided by the judge agent.
- better-than-training, slots/map-merged.md: no test runs a model, so no current test shows a contradiction causing a wrong output. A5: the C10 consumer is a model reading a table, nothing fails today.
- practitioner, Shihipar, claude.dev blog, 2026-07-24 (contradictions.md findings): Anthropic found contradictory instructions in its own transcripts, and the model must work harder to reconcile them. Supports fixing. Says nothing about how many to hunt for.
- better-than-training, contradictions.md decided shape: the scan was timed "before each rewrite" and look-alikes were to get a clarifying word in the rewrite. With no rewrite, the scan runs inside the fix leaf and look-alikes change nothing.

## Round 12 (2026-10-05)
Single slot. Questions 1-2 presented in plain language.

## Answer (round 12)
Operator 2026-10-05: "1a | 2a |"
- 1a: fix every written row (C1-C11, S1-S2, W1 wcag), and re-scan and fix the five sampled skills (write-content, test-audit-technical-seo, design-create-design-system, test-verify, arch-create-wireframe). About 70 rows. No scan of other skills. A row met later outside this set becomes a seed. Reason: honours "found is fixed" without a full hunt, which would repeat the cost the rewrite drop avoided.
- 2a: one issue, parallel leaves. L1 arch-create-ia (C1-C8, S2, S1 lines in arch-create-ia). L2 pageType across skills (C10). L3 arch-create-analytics-config (C9). L4 write-satellite-publish-cadence canned files (C11). L5 remaining S1 lines and W1. L6-L10 one per re-scanned skill. Components verifier leaf per its fork. Each leaf scans its own scope first (C3, C4, C6, C7, C9 re-classed there), look-alikes change nothing. No blocked-by from file overlap.
