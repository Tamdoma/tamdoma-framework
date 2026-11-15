# Review A: url-rule

Base `0c542f22e91c722e74d7af2186880db557153d1a`. Reviewed head `947f5ef32bc7c7e37d88988f33ca4deb57e0e7ed`. Verdict: **nits**.

## Evidence

- Proofs on the reviewed head (no code change since, so not rerun):
  - `check final-ur: 0 .../check-final-ur-1794627773891-1113930.log`, `url-rule.test.ts` 25 pass (criteria 1-6).
  - `check final-ki: 0 .../check-final-ki-1794627774055-1114009.log`, `keyword-intent.test.ts` 17 pass (criterion 7 plus keyword-intent 1 and 3).
  - `akrogon verify` green on `947f5ef32b`.
- Deliberate break: restoring an old depth line in process-local.md turned criterion 2 red (`check break-c2: 1 .../check-break-c2-1794627150841-1082967.log`, hit at process-local.md:188).
- Criterion 1: read the `## URL Rule` section. It states Q1-Q8 in order: count, scope, kept URLs with the Open question and Decisions marking, patterns per scope, kept prefixes, and three worked examples. The local example nests root services under the `/services` hub row. Kept-URL examples appear only in contracts.md (`grep -rn "summit-nj|Kept live URL"` finds only location slugs elsewhere).
- Criteria 2-4: read the diff of each instruction file against base.
  - The forbidden forms are gone, and click, taxonomy, content and nav text stay.
  - site-architecture-guide changes only URL spellings plus one pointer line. Site Depth rows and thresholds are untouched (Q7).
  - quickref and url-design say what the agent does and name no script.
- Criteria 5-7, read from the recorded IAs:
  - Local: the kept `/services/dry-needling/brookfield` is under its service row, and every kept URL is named in Decisions. New services are at root under `/services`, plus `/sports-injury-rehab/westlake`.
  - National: `/solutions/scheduling-route-optimization`, with articles at `/resources/<slug>`.
  - E-commerce: `/shop/<slug>` categories and `/products/<slug>`.
  - Each IA follows the rule as written.
- Grant count: 3 launches. Each has 1 `check-u5-*` log, 3 in total, and `issues/timings.jsonl` has the matching 3 start/end pairs (unit u5). Total USD 3.26 of 15, within bound N1. No retry. The child transcripts read no test or fixture (grep count 0 each), and every model field is `claude-opus-5-5`.
- Docs: the changed behavior is the arch-create-ia instruction text, which is the doc itself. No `AREA.md` is in the diff, and no other documented behavior changed.

## Fixes

None.

## Nits

- **N1** `subroutines/mapping/plb-locations.md` and `sab-service-areas.md`:
  - **Concern:** the new anti-pattern line "Do not nest a service URL under a category or under `/services/`" is rule prose outside contracts.md (Q1), and these files carry no pointer to the URL Rule. Read alone, it conflicts with two contracts.md allowances: a kept live `/services/<x>/<town>` URL, and a category hub's child at `/<category>/<child>`.
  - **Why deferred:** both routes also load contracts.md. The local recording kept `/services/dry-needling/brookfield` correctly, and the conflict only removes an optional hub-child placement. It never produces a route that breaks the rule.
  - **What would promote it:** a recording with `category_hub_pages = true` or a kept `/services/` URL where the IA drops or moves a page because of this line.
- **N2** Templates, site-tree-diagram, location-page-guide, ecommerce-ia-guide and process-ecommerce-addon:
  - **Concern:** these files stated old forms on base and now show concrete compliant routes with no pointer line. Criterion 2's pointer clause says "where the reader needs it". build-routes Q4 says copyable format fields keep concrete slugs and gain no rule prose, so I read these as compliant.
  - **What would promote it:** a run where the writer, reading only one of these files, invents a non-compliant pattern.
- **N3** `meta.json` `framework_revision`:
  - **Concern:** in the national and keyword-intent recordings it names worker commits (`ba52aaff7f`, `0827a241ce`) that are not on the lane. The report shows their trees are identical to lane commits `140a36426f` and `4e6fa40876`.
  - **Why deferred:** any rebase at merge renames lane SHAs anyway, and the replay checks only the 40-hex form.
  - **What would promote it:** a consumer that resolves the revision to check out sources.

## Outside this leaf

The keyword-intent session logged that `write-content/scripts/map-unit-types.ts` accepts SECONDARY rows only at `/contact`, `/privacy` and `/terms`, while the e-commerce IA also writes `/faq`, `/shipping` and `/returns`. The report records it. It is a seed-issue candidate, not a finding here.
