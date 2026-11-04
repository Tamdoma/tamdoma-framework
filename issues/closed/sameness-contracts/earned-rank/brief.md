# Brief: earned-rank

## What

Review geographies rank the client where its evidence puts it, not necessarily first. Provider building, sitemap generation and dossier loading stop refusing a geography whose client is not strictly first; they keep the permutation, evidence and sorted-order checks and still refuse a client with no value for the criterion. Top-N ranked lists and comparison tables print a contiguous run of `ranking.order` from rank 1, numbered truly, length the writer's choice; on the planned top-N page the run reaches the client's rank and the client link sits in the client's own item. Assembly, the content contract and the link-payload audit check that shape instead of "client link in item 1".

## Why

#529: every review geography must rank the client strictly first, and every top-N page prints the whole 12-provider order with the client at 1. Cities sharing a pool give the same numbered list on every site, a footprint on every review site that blocks approval. The reporter expects no client-first requirement.

## Done-criteria

1. Provider building accepts a geography whose evidence ranks the client 3rd and writes that evidence order; a geography whose client has no value for the criterion still halts `CLIENT_NOT_RANKABLE`; a tie between the client and another provider no longer halts on its own.
2. Sitemap generation and the content dossier load accept that dossier; provider_review subjects stay the evidence prefix, and an existing dossier with the client first gives the same sitemap as before.
3. On the planned top-N page of that geography, a body whose ranked list prints ranks 1 through at least 3 in order, numbered 1.., with the client link in item 3, assembles; the client link in item 1, a list that skips or reorders a provider, a wrong number, or a run that stops before the client's rank each fails assembly with a finding naming the cause. On an unlinked top-N page of the same site, a list that skips or reorders a provider fails the same prefix finding. (A,B)
4. The link-payload audit, and the site-design save check that calls it, accept the rendered page with the client link in the client's item and report `position_mismatch` when it sits in another item.
5. No instruction in `write-satellite-content`, `write-satellite-batch`, `arch-discover-providers`, `arch-differentiate-satellite-anatomy` or `test-audit-satellite-network` says the client ranks first, that the client link belongs in item 1, or that the client page gives a reason for first place; the writer templates and repair lists describe the earned rank and the printed prefix, and the ranked-list heading keeps its "ranked list" ending. (A,B,D)
