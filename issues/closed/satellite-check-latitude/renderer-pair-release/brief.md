# Brief: renderer-pair-release

## What

A new satellite renderer version stops halting `SEMANTIC_CONTRAST` when a declared surface x text-role colour pair is below 4.5:1. It still writes the same CSS and still halts on bad token input. Earlier frozen renderer versions stay byte-identical.

Today `templates/styles.ts` `schemeDecls` calls `scripts/tokens-css.ts` `assertSemanticCarrierPair` for every surface x role in every scheme, used or not. The code also lives in each frozen `renderers/<v>/render.js`, so the change ships as a new version frozen by `scripts/freeze-renderer.ts` (current source version: `RENDERER_VERSION` in `scripts/render-sites.ts`, `1.11.0` on main).

## Why

A model-written palette with one unused low pair stops the build before any page exists, although a visitor would never see that pair. The operator's rule (#389): "only fail when something real breaks". Rendered-page contrast stays judged by the audit's measured check.

## Done-criteria

1. A site pinned to the new renderer version, given a schema-valid palette with a declared surface x role pair below 4.5:1, renders its pages and CSS with no `SEMANTIC_CONTRAST` halt.
2. In the new version, an unresolved token reference and a palette value that is not `#rrggbb` still halt as they do in 1.11.0.
3. The new version is frozen under `renderers/<new version>/` with a module table declaring that version, so a site pinned to it loads its modules without `RENDERER_MODULES_MALFORMED` (B,C).
4. The new version is frozen under `renderers/<new version>/` by `freeze-renderer.ts`, with its recorded fixture expectations, and every earlier `renderers/<v>/` directory keeps its bytes.
