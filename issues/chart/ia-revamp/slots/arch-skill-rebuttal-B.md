# Arch-skill rebuttal: B

1. Q3 misattributes “offices in one city share one city page” to B. My recommendation was one shared **city-service page** by default, while retaining required per-office GBP landing pages and sending any same-city keyword conflict to the locations fork. Evidence: `.claude/skills/arch-create-ia/subroutines/mapping/plb-locations.md`, PLB-1, distinguishes individual locations; the page-plan Taken decision requires a GBP landing role for each branch.

2. Q1 says B would never target “near me” and would always use the record name when all volumes are null. I proposed considering “near me” where people actually use it and selecting the clearest supported local phrase when all volumes are unreported. BrightLocal's [research](https://www.brightlocal.com/research/should-you-optimize-for-near-me/) says literal optimization is unnecessary, not that the phrase can never be a target.

3. Q2 misstates B as requiring a city-qualified keyword in every case. I recommended it when volume and intent support it; my Q1 pick selects the highest-volume candidate that represents the page's intent. `.claude/skills/arch-create-ia/kit/contracts.md`, Keyword Ownership, requires a distinct primary query, not a fixed city suffix.

4. Q4 attributes a specific `agent:` skill field, Tier 4 exception, and output folder beside the IA deliverable to B. I did not prescribe those. `.claude/hooks/pretool/pretool-personal-browser.ts`, `main`, currently denies every agent; `.claude/hooks/infrastructure/hook-logger.ts`, `agentType`, normalizes a supplied type but does not prove its value or authorize an exception. The worker identity and output lane need an actual dispatch proof.

5. A's “one metro equals one search space” is not established by the cited case. Joy Hawkins's [same-city case study](https://www.sterlingsky.ca/expand-in-a-large-city-without-hurting-seo/) does not show that all offices in a wider metro share a SERP. Evaluate actual office locations and local intent.
