# Brief: criterion-label

## What

`ranking` in providers.json gains a reader `label` beside the machine `criterion`. build-providers writes it, an operator ranking must supply it, and one parse function gives every ranking a label (stored, or for a pre-fix dossier derived from known keys, else the criterion as written). The methodology check on topn_list and comparison pages requires that label instead of the raw criterion, and writer and repair text tell the writer to name the label.

## Why

The methodology check requires `ranking.criterion` verbatim, and the criterion is a machine key (`google_rating` by default, `google_review_count` or free text by operator override), so every ranked page has to print a database field name as public text (#328). An operator criterion written as `treatment_menu_breadth: number of ...` puts its key prefix on the page too (#318).

## Done-criteria

1. build-providers on the default path writes `ranking.label` "Google rating"; an `operator_ranking` with a nonblank `label` has it copied into the dossier; an `operator_ranking` without a nonblank `label` halts `PROVIDERS_SCHEMA_INVALID` at the input boundary, before any inactive-dossier return, and writes no providers.json. (B,C)
2. A dossier with `ranking.label` and a pre-fix dossier without it both load through every validating providers.json reader: content-weaver-contract.ts `loadProvidersDossier`, generate-sitemap.ts, and validation against both providers.schema.json copies; a stored label that is blank after trimming is rejected by all of them. (B,C)
3. `loadProvidersDossier` applies the ranking parse function, which returns the stored label when present; for a label-less ranking it returns "Google rating" for `google_rating`, "number of Google reviews" for `google_review_count`, and the criterion unchanged for any other value.
4. A topn_list or comparison body whose methodology note names the label in plain prose and never prints the raw criterion passes assembly (`assemble-page.ts`) and content verify (`verify-network.ts`), both for a labeled dossier and for a label-less `google_review_count` dossier and its pre-fix brief, for labels whose names already pass the current proper-noun allowlist (labels such as `GLP-1, IV` are sourced-name-allowlist's criterion 3); a body that names only the raw key `google_rating` (or a case-changed label) fails `methodology_note_missing`, and the failure message names the expected label. (B)
5. A brief prepared after this change from a label-less `google_review_count` dossier carries "number of Google reviews" in `provider_context.ranking.label`, and a repair brief that verify builds from a pre-fix prep brief carries the parsed geography, label included, in `provider_context`. (B,C)
6. A claim binding whose `dossier_ref.key` equals `ranking.criterion` still resolves, and evidence selection by criterion in build-providers and generate-sitemap is unchanged.
7. No writer or repair instruction under write-satellite-content or write-satellite-batch tells the writer to print `ranking.criterion`; page-kind-topn_list.md, page-kind-comparison.md and page-kind-provider_review.md name `ranking.label` in their methodology or verdict step and list `label` in their `ranking` input enumeration, and repair-links.md, repair-paragraphs.md and repair-review.md name the label for `methodology_note_missing`. (C)
8. The recorded operator rankings that workflow replays pass to build-providers (`operator-ranking.json` under `.claude/workspaces/seo/satellite-network/test/fixture-network*/00-network/`) carry a nonblank `label`, so `run-satellite-live-replay.ts`, `run-satellite-update-replay.ts` and `run-satellite-cadence-capture.ts` build providers.json without the new halt. (B,C)
