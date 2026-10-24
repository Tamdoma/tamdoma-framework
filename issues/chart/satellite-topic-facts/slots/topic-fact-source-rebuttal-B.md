# Topic fact source: Slot B rebuttal

Read 2026-10-23. This response uses only the merged notes and previously inspected evidence.

Placement and input-based invalidation: no remaining disagreement. Time-based refresh being outside this fork: no remaining disagreement.

## D1. Check excerpt-to-claim support before accepting a fact

I still disagree with freezing a claim as an accepted fact without judging whether its excerpt supports it. Checking that an excerpt occurs in captured text establishes passage presence, not support for the accompanying claim. Keeping the claim “close” to the excerpt does not establish that either. Content review can check the writer's use of evidence later, but it should not be the first point where the supplied fact itself is checked.

Evidence inspected 2026-10-23: `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts`, `resolveBinding` and `assertClaimBindings`, establish dossier reference/source identity and number coverage, not source meaning. `issues/chart/client-voice-writing/INTAKE.md`, R21, records the unsupported “oceanfront” addition despite a logged source. The fork's Q1 explicitly asks how each fact is proven before a writer sees it.

This needs no second model call or separate reviewer. The researching agent should judge support while reading and recording the source. The deterministic build then checks the recorded evidence's integrity. Cost is that semantic responsibility in the existing research pass, not an additional review pipeline.

What would change my mind: the supplied record contains only the verified source passage, with no separate purportedly accepted claim, and the downstream contract explicitly owns interpreting that passage. Alternatively, an explicit support judgment during extraction resolves this disagreement.

## D2. Permit additional subject sources without changing citations.json

I still disagree with restricting facts to the frozen citation set. Avoiding dilutor re-fit does not require this restriction when additional sources stay in the separate fact artifact. A printed count reveals missing evidence but does not supply an answer. Also, one accepted fact can be irrelevant to the title's actual question, so that count alone cannot establish useful coverage.

Evidence inspected 2026-10-23: `.claude/skills/arch-discover-providers/subroutines/discovery/search-pools-citations.md`, Procedure, uses broad industry/city citation queries. `subroutines/finalize/dilutor-fit.md`, The fit rule, judges title/URL relevance rather than answer support. Its Purpose and Procedure bind eligibility to frozen citations, explaining why changing that file has allocation consequences. This chart's `INTAKE.md`, Scope and Expected behavior, requires pages to answer their title questions. None of this establishes that the existing sources cover those answers.

What would change my mind: an explicit scope decision that unanswered planned questions may remain blocked when the closed source set lacks support, with that consequence accepted through fact-use Q3. Alternatively, subject-directed discovery before the citation pool freezes, coupled with judgment that the planned questions are answerable from captured passages, would remove the need for later sources. Merely widening a query template or counting pages with any fact would not establish that.
