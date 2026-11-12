# Brief: provider-ranking-contract

## What

The rule that says which providers of a geography need a ranking evidence entry, and in which order they stand, exists once. Three scripts call it: the producer's validator (`build-providers.ts` `validateProviders`), the sitemap generator (`generate-sitemap.ts` `loadProviderOrder`) and the content loader (`content-weaver-contract.ts` `loadProvidersDossier`, through `validateDossierGeography`). The rule is the producer's own, which becomes the one definition (A,B): which providers need an evidence entry under the ranking criterion and which must have none, every value a finite number, no duplicate and no missing entry, the listed order of the ranked providers equal to the ranking their values give (the value under the criterion's direction, then review count for equal ratings, then name), and the providers with no value kept after them in their existing order. The order in which the evidence entries are stored is not part of the rule.

After the change a dossier that the producer writes with an unrated competitor loads in all three scripts, and a ranked page whose window holds that competitor goes from the producer's output through prep, assembly, verification and render.

Not changed: how providers are searched and ranked, whether an unrated provider is listed at all, the wording a writer uses for one, and the two refusals named in criterion 6.

## Why

Open report Tamdoma/tamdoma-framework#584: the producer accepts a dossier with an unrated competitor and the content loader refuses the same file with `PROVIDERS_SCHEMA_INVALID: geography <city> missing evidence entry`. The producer and the loader each hold their own copy of the rule, and the sitemap generator holds a third. The checker refuses what the producer was built to write, and a network with one unrated competitor stops at content prep. One owner for the rule removes this whole class: the three cannot disagree again.

## Done-criteria

1. A dossier built by the real producer from observations in which one competitor has no value under the ranking criterion loads through the content loader and through the sitemap generator's provider load. Before this leaf the content loader refuses it. The unrated competitor stands after every ranked provider in all three scripts.
2. With that dossier, a ranked page whose assigned window contains the unrated competitor is prepared, assembled, verified and rendered by the real scripts. The page shows the competitor at its true position and prints no rating for it. The page body is hand-written test input.
3. Each of these is still refused, by all three scripts for the dossier cases: a provider that has a value under the criterion and no evidence entry, an evidence entry for a provider that has no value, a duplicate evidence entry, a value that is not a finite number, and a listed order that differs from the ranking the evidence values give. A dossier whose evidence entries are stored in another order and whose listed order is right is still accepted. (A,B)
4. A page that states a rating for the unrated competitor is still refused at assembly, and a client with no value under the criterion still stops the producer with `CLIENT_NOT_RANKABLE`.
5. The three scripts give the same verdict on the ranking rule for the same dossier, because each calls the one definition and none keeps its own copy. A deliberate change to the one definition changes the verdict of all three.
6. A saved dossier with a missing rating, counted reviews and no `maps_read` record keeps today's two verdicts: the producer's validator accepts it and the sitemap generator refuses it with `null google_rating under google_rating criterion`. Neither refusal is tightened or removed by this leaf.
7. Every dossier that all three scripts accept today is still accepted by all three, and the sitemap generator's own checks on drawable providers, pool size and slugs still refuse what they refuse today. (A,B)
