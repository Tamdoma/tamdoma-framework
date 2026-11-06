# Brief: category-total-credit

## What

The satellite claim check (`assertClaimBindings` in `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts`) stops treating the ranking's category total as a provider figure. The total is every N the ranking criterion or label writes as "of N". In page prose, such an N needs no binding when it lies inside a verbatim occurrence of the criterion text or label, or when it is printed "of N" / "of the N" and neither its sentence nor any heading whose section encloses it names a provider whose dossier figures include N. Every other figure keeps today's rules. The write-satellite-content Writing brief states the same rule for writers. The proof replays real recorded pages of network apollo-house-nyc-2026-q4 captured read-only from MDConsultingNY/apollo-house at commit dcd1aaac3156c0f7cee59f942e2a82b885a561d4.

## Why

Tamdoma/tamdoma-framework#566: Apollo House's own count (15) equals the category total (15), so every sentence printing the total borrows the client's website binding and fails CLAIM_BINDING_WRONG_PROVIDER unless apollohousenyc.com is in that sentence. Pages cannot drop page-level `Source:` lines (#554 outcome), and content-verify fails untouched pages without an Apollo `Source:` line.

## Done-criteria

1. For every sentence printing 15 in the recorded site-5 testosterone-clinics-new-york-reviewed, site-5 apollo-house and site-7 prp-or-microneedling-renewal pages, an excerpt holding that sentence under its enclosing headings, with `Source:` lines removed, gives through `runReviewPageChecks` the outcome the fixture lists for it (no claim finding, or the named finding and figure): category-total occurrences the rule admits pass, while provider figures and occurrences caught by the owner guard keep failing. Each recorded page as committed (with `Source:` lines) gives the same claim result as before the change unless that result was a category-total finding.
2. The claim check still refuses: a provider's own figure equal to the total printed without its source in the sentence ("Apollo House offers 15 categories." and "Apollo House scores a total of 15."); "of 15" inside a sentence naming Apollo House without apollohousenyc.com; "One of the 15 categories" in a section nested under a heading naming Apollo House (for example `## Apollo House` then `### Methodology`), while the same sentence under a lone `## Methodology` passes; an unrelated figure equal to the total in a provider-named sentence; a binding that does not resolve against the dossier on a page whose printed totals are all exempt; a provider-owned 15 with no supplied binding.
3. A ranking whose criterion and label contain no "of N" exempts nothing: the same pages and figures give today's findings.
4. assemble-page `assemble` and verify-network `checkPage` each reach the new rule: a recorded total-only excerpt passes through each, and the "Apollo House offers 15 categories." negative fails through each.
5. The write-satellite-content kit/quickref.md "## Writing brief" section states the rule in writer terms: the total may always appear inside the quoted label or criterion; otherwise only as "of N" / "of the N"; in a sentence or under a heading that names a provider whose own figure equals N, that number needs the provider's source named in the sentence.
