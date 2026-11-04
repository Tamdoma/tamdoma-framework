# Ranking label and order (#528, #529)

## Question

Q1 (#528): A dossier ranking with a custom criterion and no `label` reaches writers as the raw key (`content-weaver-contract.ts` `parseRanking` falls back to `label = ranking.criterion`). Where is the plain-words label guaranteed: required at the dossier boundary (`build-providers.ts`) with the fallback deleted, derived from the key, or both? What happens to dossiers already frozen without a label?

Q2 (#529): Every review geography must rank the client strictly first (`build-providers.ts` `validateProviders`/`rankGeography`), and every topn_list prints the whole `ranking.order` numbered with the client at 1 under a heading ending "ranked list" (`page-kind-topn_list.md`). Cities sharing one pool give identical lists on every site. What changes: keep strictly-first admission (lock below) and vary only what each site prints, drop client-first and print evidence order with the client at its earned place, or something else? Which consumers assume the client is `order[0]` (`generate-sitemap.ts` `loadProviderOrder`, link placement) and what must they read instead?

Q3: Per-site variation of the printed list (membership, length, heading): from what source, without printing an unsupported rank?

### Carries

- Split: issues/chart/fixture-clock/forks/split.md Taken (this chart; label and ranking-order are independently landable leaves, B rebuttal F2).
- Lock under review: issues/chart/archetype-templates/forks/archetype-templates.md Taken Q1 (2026-10-29, A under autopilot, not operator words): keep strictly-first admission; a review geography is built only where the client is strictly best under its sourced criterion; `operator_ranking` chooses a different criterion. #529 is new intake against that pick.
- Lock: issues/chart/archetype-templates/forks/heading-repeats.md Taken: the "ranked list" heading ending stays (`ranked-list.ts` locator).
- Related: #328 (issues/chart/satellite-name-checks), #348 (issues/chart/satellite-page-structure).
- Opening map: issues/chart/fixture-clock/slots/map-merged.md "5 ranking-contract" and rebuttal-B.md F1/F2, rebuttal-D.md point 2.
- Operator words: INTAKE.md "Source: operator door pane wA:pMT 2026-11-02T18:26:29Z".

## Findings

- Exchange: blind notes slots/notes-B.md, notes-C.md, notes-D.md; merged slots/notes-merged.md; rebuttals slots/rebuttal-B.md, rebuttal-C.md, rebuttal-D.md (2026-11-02). Corrections X1-X3 in the merged file.

- better-than-training, 2026-11-02: `write-satellite-content/scripts/content-weaver-contract.ts` `parseRanking`: google_rating -> "Google rating", google_review_count -> "number of Google reviews", any other label-less criterion -> raw key. `arch-discover-providers/schemas/providers.schema.json` label optional; builder default writes a label; `--operator-ranking` requires one (A,B,C,D).
- Client-first is enforced in `arch-discover-providers/scripts/build-providers.ts` `validateProviders`, `rankGeography`, `rankWithOverride`; `arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts` `loadProviderOrder` (provider_review subjects `order.slice(0,count)`, topn pages carry the full order); `content-weaver-contract.ts` `validateDossierGeography` and `assertPageLinks` (client link only in rank item 1); `assemble-page.ts` `ranked_list_first_item_not_client`; `_shared/libraries/ranked-list.ts` `firstRankedListItem`; `test-audit-satellite-network/scripts/link-payload-core.ts` `evaluateClientLinkPlan` rank branch; prose in `page-kind-topn_list.md`, `page-kind-provider_review.md` ("reason for first place"), `repair-links.md`, `test-audit-satellite-network/subroutines/validation/check-link-payload.md` (B,C,D).
- Rebuttals B F2, D 2 (adopted): comparison slugs come from page records, not `order[0]`.
- Rebuttal D 3 (adopted): `provider_context` carries no client field and `evaluateClientLinkPlan` gets only plan, sitemap and HTML; the client's rank must reach each consumer from data it already has or one explicit field.
- Rebuttal C 3, 4 (not adopted): keep client-first and ask the operator; plan-drawn printed length K for verifiability.
- Lock under review: archetype-templates Taken Q1 (A's autopilot pick 2026-10-29). #529's expected behavior is the operator's review finding at the human gate (INTAKE.md), newer than that pick.

## Taken

A's pick under autopilot, 2026-11-02 (not operator words): 1a 2a 3a.

- Q1 · 1a: delete the raw-key fallthrough in `parseRanking`; a label-less ranking loads only for google_rating and google_review_count (their fixed names stay); any other label-less criterion halts naming the dossier path and geography. Frozen dossiers are fixed as data by adding `label`; printed bodies stay frozen. Rejected: humanize the key (B,C), require label for every criterion and drop the Google names (B; halts working pre-#328 networks with no visible defect).
- Q2 · 2a: drop client-first. The client sits at its evidence-earned rank; delete the order[0]/strictly-best refusals in `build-providers.ts` (all three functions), `generate-sitemap.ts` `loadProviderOrder` and `content-weaver-contract.ts` `validateDossierGeography`, keeping permutation, evidence and monotonic-order checks and the refusal for a client with no value for the criterion. The planned client link sits in the client's own ranked item (rank k = position of the dossier client in `ranking.order`), replacing the item-1 rule in `assertPageLinks`, `assemble-page.ts`, `ranked-list.ts` and `evaluateClientLinkPlan`. provider_review subjects stay the evidence prefix with no client guarantee. Prose updated: topn_list, provider_review ("reason for first place"), repair-links, check-link-payload. This supersedes archetype-templates Taken Q1. Reason: the reporter's expected behavior; removes three refusals and the client-first footprint. Rejected: 2b keep the lock (C), rank rotation or criterion shopping (A,B,C,D).
- Q3 · 3a: topn_list ranked lists and comparison tables print a contiguous run of `ranking.order` from rank 1, numbered truly, length the writer's choice; on the planned top-N page the run reaches the client's rank. Assembly verifies the printed items are that prefix and the client's item holds the link, replacing the item-1 check. Heading keeps the "ranked list" ending (lock). Rejected: plan-drawn K (C; new plan and brief field for cosmetic variety; the prefix check gives verifiability), seeded subsets (A,B,C).
- Standing dissent: C on Q2 (keep the lock, operator business call) and Q3 (plan-drawn K); B on Q1 (one label authority).
