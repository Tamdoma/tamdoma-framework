# Merged notes: logo-favicon

Sources: [map-A](map-A.md), [B](logo-favicon-B.md), [C](logo-favicon-C.md).

## Q1
- 1a reopen in one direction: header identity = recorded favicon mark plus the business name once as HTML text in the profile heading font; favicon assignment, recipe, bytes, catalog, records unchanged (A,B,C). B and C moved from their map position because this derives the header from the favicon, not the favicon from a logo (B,C).
- 1b rejected (A,B,C): keeps two identity systems and the duplicated name; shared colour reads as no answer (C).
- Cost: every header is mark plus text; header distinctness rides on mark shape, heading font and header_nav (C). Old pins keep template logos under Q16; upgrade note names the header change (C).

## Evidence
- `render-page.ts:221-222` logo image beside the name string (A,B,C). `catalog.ts:8` 96px canvas vs 2rem header: enlarging a small-size mark is the safe direction (C). `favicon-assign.ts:257-315` redraw-verified records (B,C). `site-dist.ts:783-796` preview favicon null, final `/favicon.png` (B,C).

## Pitfalls
- Asset form (B,C): reuse `/favicon.png` (must exist in every render mode, including prepare and preview) or a hashed SVG redrawn from the recipe (draw code and font enter the freeze). A's proposal: binding constraint only: the header mark is the same recorded mark bytes as the favicon, emitted in every render mode that writes pages, from the existing assignment or plan, no second allocator, no fallback to the old logo; the plan picks the form.
- Scope (B,C): header only; inventory `logo.svg` consumers (prepare preview, schema, og-card) and keep what is still consumed (B).
- `theme_mode: both`: mark colours vs header surface in each scheme; checked in profile captures or a surface chip (C).
- Favicon must never change as a side effect: header reads assignment, never reassigns (B).

## Where slots differ
- None on the pick. Asset form left to the plan under A's constraint, B and C asked it be answered.
