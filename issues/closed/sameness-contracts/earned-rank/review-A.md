# Review A — earned-rank

Base reviewed: `09e80803763418b4852c06ad7fbd353df3fb4a66`
Head reviewed: `f362052f7a35614abc8323845d8768d564013512`
Diff: 33 files, +529/-160 (product: build-providers, generate-sitemap, ranked-list, link-payload-core, audit-core, content-weaver-contract, assemble-page, prepare-briefs, verify-network, page-brief.schema.json; tests and prose per plan).

## Verification evidence

- `check build-providers: 0` — 37/37
- `check sitemap-provider-pipeline: 0` — acceptance script pass line
- `check weaver-contract: 0` — 63/63
- `check assemble-page: 0` — 88/88
- `check verify-network: 0` — 112/112
- `check prepare-briefs: 0` — 41/41
- `check audit-client-link: 0` — client-link fixtures pass
- `check check-site-design: 0` — 17/17
- `akrogon verify` green on `f362052f7a`

All proof commands run on the committed head; `framework:verify` (the printed `checks` command) passed end to end.

## Judgment against plan

- D1/D2: `build-providers.ts`, `generate-sitemap.ts`, `validateDossierGeography` diffs are pure deletions of `order[0]`-client and strictly-best checks; permutation, duplicate, evidence-set and sorted-order checks intact; `CLIENT_NOT_RANKABLE` retained only for missing/null client value and missing override evidence. Matches plan.
- D4: `rankedListItems` returns all `<li>`s, `[]` when absent; all callers renamed; no `firstRankedListItem` references remain (grep clean).
- D5: `assertPageLinks` allows the client URL only at `item === clientRank` on the planned top-N page; `clientName` absent → `clientRank = 0` exempts nothing. Matches plan.
- D7: `client_name` emitted iff `provider_context` non-null; schema closed with optional `client_name`; verify passes `inputs.dossier.client.name` (`inputs.dossier` is non-nullable in `verify-network.ts:333`). Matches plan.
- D8: audit rank keyed on `rank_topn_slug` row's `providers` + `anchor_text`; absent → `position_mismatch` (`no-providers` fixture). Matches plan.
- Docs: prose rewritten across the seven writer/repair/audit pages and the five skill docs; greps for `order[0]`/`strictly first`/`item 1` wording clean; heading-lock sentence kept verbatim.
- No `AREA.md` files in the diff; no `reference-index` entries added or invalidated.

## Fix findings

### F1 — `ranked_list_section_missing` and `ranked_list_stops_before_client` gated on `effectiveLink`, but plan D6 defines them as list-content findings unconditional on the link

`assemble-page.ts` ~line 540 and ~line 557: `ranked_list_section_missing` fires only `if (effectiveLink !== undefined)`; `ranked_list_stops_before_client` fires only `if (effectiveLink !== undefined && items.length < clientRank)`.

Realistic source: a writer's `topn_list` draft on a non-planned top-N page (no `client_link` in brief → `effectiveLink` always `undefined`) that omits the ranked-list section, or a planned-page draft whose client link was refused (`clientLinkRefused`/`injectionRefusal` → `effectiveLink === undefined`) that prints a list stopping before the client's rank. Both are normal repair-loop inputs, not crafted.

Consequence today: the page assembles clean and ships without the ranked list the criterion-3 contract requires on every top-N page (first case), or the planned page ships a run that never lists the client (second case). Nothing downstream rechecks it — verify does not rerun the D6 block (plan L3) and the audit only checks client-link position on rank sites.

Criterion hit: done-criterion 3 / plan D6, which apply the prefix, numbering and stops checks to every `topn_list` page with `provider_context` and make `stops_before_client` a list-content finding about reaching the client's rank, not about the link. The old code gated `section_missing` on `effectiveLink` too, but the plan's whole point was widening these checks to content findings; the implemented gate carries the old under-application into the new rule.

Suggested repair: drop the `effectiveLink !== undefined` condition on `ranked_list_section_missing` and on `ranked_list_stops_before_client` (keep `slug === brief.planned_topn_slug` for the latter and keep `injectionRefusal === null` only on `ranked_list_client_link_wrong_item`, which is about the link).

## Nit findings

- N1 — `runReviewPageChecks` and assemble's block default absent `client_name` to `order[0]` (worker limitation L1) instead of the plan's `k = 0` closed default. Deferred: `client_name` absent means a pre-change brief/context, which embeds a client-first `provider_context`, so the default is the faithful old invariant; production callers (verify from dossier, assemble from prep-written briefs) always supply the name. Would promote to a Fix if a caller appeared that passes a `provider_context` whose order did not come from the same dossier as the omitted name.
- N2 — `ranked_list_item_wrong_provider` skips the name check for the client item whenever the item links to the client, so a linked client item whose anchor omits the client's name passes. Deferred: `effectiveClientAnchor` produces branded text today, and `wrong_item` already guarantees the link target; would promote if a non-branded `client_anchor_text` path reached assembly.
- N3 — `stops_before_client` cannot fire when `client_name` is absent (`clientRank = 0`), same root as N1; covered by N1's reasoning.

## Verdict

`fix` — F1 blocks on done-criterion 3 / plan D6.
