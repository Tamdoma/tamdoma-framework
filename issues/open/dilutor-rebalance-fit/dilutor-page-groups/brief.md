# Brief: dilutor-page-groups

## What

When an over-cap dilutor URL is cited by several pages of one site, `rebalance-dilutors.ts` and `predeploy-dilutor-swap.ts` open one `dilutor_refresh` idea per page group instead of one per (site, URL). One helper in `dilutor-opener.ts` forms the groups: in `dilutors.json` order each citing page joins the first earlier group whose candidate intersection with it stays non-empty, else starts a new group, over each page's eligibility after removing the URL being replaced, URLs already linked on that page, and URLs the site may not take under the overlap cap (a URL the site already carries stays takeable). Each idea carries `slugs`; its `candidate_urls` is the group's intersection; choice, brief, swap and verify steps act on that group. The overlap cap is unchanged.

## Why

On network ayang-pbn-2026-q4, after the citation refresh and a full fit re-judge (eligible links 905 to 11,757), `rebalance-dilutors.ts` still halted `REBALANCE_NO_CANDIDATES` on 13 (site, URL) pairs with `eligible_on_citing_pages=0`: each URL was cited by topically unrelated pages and the replacement had to fit every one of them (Tamdoma/tamdoma-framework#543). The operator repaired 38 pages by hand.

## Done-criteria

1. A site whose over-cap URL is cited by two pages with disjoint eligible sets gets two ideas, each with its own `slugs` and candidates, where the base halts `REBALANCE_NO_CANDIDATES`; the same holds in `predeploy-dilutor-swap.ts`, whose idea recording returns one idea per group.
2. Pages eligible {A}, {B}, {A} in that order form two groups and the selector assigns them without exhaustion; pages {A,B} and {A,C} where A is already linked on the first page group on what remains and do not exhaust; a site whose citing pages all share a candidate gets exactly one idea, as today; a site already carrying a URL at the cap is still offered it.
3. A group whose pages share no takeable candidate halts `REBALANCE_NO_CANDIDATES` naming site, URL, group slugs and the counts after fit, linked exclusion, capacity and same-run reservation.
4. Each group's choice unit, prepare brief and verify repair brief cover exactly its group (already-swapped members included); a null choice rejects only its group while a sibling group's applied swap lands; assembly checks each page only against the applied idea naming it; through the real finalize-then-verify path the site stays an over-cap carrier while any group of the URL is unresolved, and stops being one after every group applies.
5. A choice for an idea with `slugs` is valid only when its judged sources equal the group and each bound body is unchanged or swapped; a changed membership is judged again. An idea without `slugs` keeps today's validation and covers every citing page, and while it is pending a rerun opens no group idea for that URL on that site. A rerun while a group is pending adds no idea and no `REBALANCE_SAME_CANDIDATES`; a previously rejected idea for the same group and identical candidates halts `REBALANCE_SAME_CANDIDATES` before any ledger write. `idea_id` is stable for the same URL and first slug.
6. The ledger schema accepts a grouped idea's `slugs` and still accepts legacy ideas without it; the `dilutor-choice.md` unit, `repair-links.md` swap repair and the runbook `rebalance_dilutors` and `predeploy_dilutor_swap` entries describe the group rule the code applies, and the runbook recommends a fit refresh only for a page-level shortage.
