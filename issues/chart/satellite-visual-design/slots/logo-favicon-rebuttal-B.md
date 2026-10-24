# Logo and favicon rebuttal B

## Disagreements

- **D1 — Option 1b does not inherently retain the duplicated name.** It could remove the separate HTML name when displaying a wordmark, or use an icon-only composition. My reason for rejecting it is retaining independent identity selection and artwork work, not that duplication cannot be fixed under it. `render-page.ts:221-222` establishes today's duplication mechanism only.
- **D2 — Same bytes and same artwork are different contracts.** A's “same recorded mark bytes as the favicon” constraint selects the existing PNG bytes. An SVG redrawn from its recipe may depict the same mark but cannot have the PNG's bytes. Pick literal PNG reuse for the header, or explicitly permit verified artwork equivalence. Do not leave both interpretations binding for the implementer.
- **D3 — The size evidence is misstated.** `catalog.ts:8` specifies a 96px source canvas. Displaying it at 2rem normally downsizes the raster at ordinary pixel density. The evidence does not prove an enlargement is safe or that the mark looks finished in a header. Keep the requested final-size visual inspection.

## Where slots differ

- **Q1 — Asset form:** keep 1a and choose the existing PNG bytes, with correct output/URL handling for prepare and preview. My underlying requirement was one recorded identity and preview/final parity. A recipe-derived SVG would need an explicit equivalence contract instead of a byte-identity claim.
