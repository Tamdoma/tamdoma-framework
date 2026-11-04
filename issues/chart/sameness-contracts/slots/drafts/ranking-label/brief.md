# Brief: ranking-label

## What

`parseRanking` in `write-satellite-content/scripts/content-weaver-contract.ts` stops using the raw criterion key as the writer-facing label. A dossier ranking without a `label` loads only when its criterion is `google_rating` or `google_review_count`, whose plain names stay fixed; any other label-less criterion halts the load with an error naming the dossier path, the geography and the missing label.

## Why

#528: a dossier frozen before #328 ranked by `hormone_peptide_therapies_listed` with no label. `parseRanking` handed writers the key as the ranking name, and it printed 20 times on public pages, sometimes in code spans. No gate caught it.

## Done-criteria

1. Loading a dossier whose ranking has a custom criterion and no `label` halts before any brief is written, naming the dossier path, the geography and the missing label.
2. The same dossier with a `label` loads, and the briefs and methodology-note check use that label.
3. Label-less `google_rating` and `google_review_count` rankings still load with "Google rating" and "number of Google reviews".
