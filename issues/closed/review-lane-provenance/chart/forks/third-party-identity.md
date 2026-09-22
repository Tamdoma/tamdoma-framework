# Third-party identity

## Question
Q1 Is the `review_or_comparison` site type retired, or kept behind operator-verified provider data with all `Review`, `reviewRating` and reviewer `Person` markup removed?

### Carries
None.

## Findings
(A 2026-09-22) Code surfaces in INTAKE agent findings. Practitioner tier: no first-hand write-up found on running comparison satellites compliantly; the strongest source is Google's own policy (better-than-training), which forbids ratings not sourced from users and fake reviews in markup. Under the gate option, even verified provider names leave the review substance (verdict, pros and cons) fabricated; the gate fixes identity, not the review. Retiring removes the site type from `satellite-network-config.schema.json:941-948`, `page-mix-tables.json`, `generate-sitemap.ts:140`, the review templates, `provider-pools/`, `name-pools/reviewers/`, the writer's `provider_review`/`topn_list` subroutines and the `hvac` slug pools for those kinds; the audit and `info_or_blog`/`local_qa`/`partner_business` are untouched.

## Taken
Q1 (2026-09-22), operator verbatim: "find the best providers for that review satellite website. The client just needs to be promoted as the #1 option." Reason: the lane exists to rank the client first among real alternatives. Foreclosed: A retire the site type; B operator-verified pool with ratings dropped as the sole mechanism; C preflight on missing pool. Reshaped: the providers must be real businesses in the client's niche and geography, found rather than invented, with the client ranked first. Two new forks: [provider source](provider-source.md), [review markup](review-markup.md).
Q1 correction (2026-09-22), operator verbatim: "with verifiable data on why, of course. There must be a reason why the client should be mentioned as #1". Binding: the ranking rests on verifiable data, and the page states the reason. Reshapes review-markup.md (criteria are cited public data) and adds the question of what happens when the data does not rank the client first.

## Leaf review merge (2026-09-22)
B's D14 and D15 accepted: the blueprint's `per-site-ia` row invokes `arch-create-ia`, not the planner, so planner-provider-file owns that row, the enumeration test, the runbook row and an `ia-handoff-inputs` resolver; provider-review slugs stay `slugify(name)` with a collision halt. Held (A): the `03-ia/site-tree.json` map entries are renamed only if no consumer reads that file by name.
