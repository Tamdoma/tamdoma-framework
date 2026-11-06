# Brief: derived-criterion-label

## What

A providers dossier whose custom ranking criterion has no `label`, or whose label is byte-equal to its own criterion string, loads with a readable label derived from the criterion's leading snake_case identifier (`treatment_menu_breadth: number of 20 fixed ...` gives "treatment menu breadth"). One derivation function in `content-weaver-contract.ts` serves `validateDossierRanking` and `parseRanking`. Any other explicit label and the two Google labels are kept; a criterion with no identifier head still halts; `buildProviders` keeps requiring `label` for new operator rankings.

## Why

Network sun-aesthetic-2026-q4 was frozen before #528 with a custom criterion and no label. Since #528, `assemble-page.ts` refuses every ranked page with `PROVIDERS_SCHEMA_INVALID ... requires a label`, no phase can add the label, and 14 already-built pages print the raw criterion (Tamdoma/tamdoma-framework#539). Fixing the frozen dossier by hand is a client data edit; the reader can derive the label instead.

## Done-criteria

1. The reported dossier shape (custom criterion `treatment_menu_breadth: number of 20 fixed med spa treatment categories ...`, no label) loads through the real dossier loader and the page assembly entry, and a ranked page whose methodology note names "treatment menu breadth" assembles; the same dossier failed on the base.
2. A brief whose stored `provider_context` label equals its criterion string assembles with the derived label.
3. An explicit label different from the criterion, and the Google rating and review-count labels, are used unchanged; a custom criterion with no leading identifier still halts `PROVIDERS_SCHEMA_INVALID`; `buildProviders` still refuses an operator ranking without a label.
4. Through the real content-verify entry on a framework fixture with valid generation hashes, workflow state and bound verdict, a topn_list or comparison body containing the raw criterion without the derived label emits a review repair and a repair brief carrying the derived label; a corrected repair draft assembles and re-verifies without `methodology_note_missing`, with no client dossier edit; provider_review pages stay outside the methodology requirement. The content-review lane instructions name `content-review` as the re-entry for such networks. (B)
