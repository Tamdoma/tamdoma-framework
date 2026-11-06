# Issue: composition-finalize-findings

- [price-cell-evidence](price-cell-evidence/brief.md): a table row is priced only with currency evidence
- [heading-only-ref](heading-only-ref/brief.md): one explicit heading-only ref form in the shared resolver
- [template-anchor-ids](template-anchor-ids/brief.md): template anchors from the ids of components each member mounts

## Architecture

In `candidate-binding.js`, price-cell-evidence owns only `PRICE_CELL` and `deriveRelations`, and heading-only-ref owns only `checkBinding`'s ref resolution and N:1 check. In `kit/contracts.md`, heading-only-ref owns the ref-grammar paragraph and template-anchor-ids owns the Fragment paragraph.
