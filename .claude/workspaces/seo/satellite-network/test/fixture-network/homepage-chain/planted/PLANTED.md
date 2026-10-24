# planted look-alike

Plan D6/U1. The homepage-chain case needs site-2 to render a homepage that
reads as its own design while the underlying composition is provably site-1's.
That is the planted look-alike: the source design is copied verbatim and only
the palette changes, so every byte-level check on the copy still holds and the
two rendered pages differ only where the palette reaches.

## Inputs

- A source design dir holding site-1's accepted homepage design:
  `home.html`, `home.css`, `fonts/`, the licence files, and
  `manifest.json`.
- A palette override. The committed `palette.json` beside this document is
  that override: a `HomepageDesignManifest.palette` shape picked to read
  distinct from a generated palette. That shape is the full
  `satellite-tokens.schema.json` object (`meta`, `primitive.colors.brand`
  scales, `semantic.colors.<scheme>.surface` and `.surface_foreground`),
  because `site-dist.ts` writes `tokens.yaml` as `dumpYaml(manifest.palette)`
  and stamps it against the contrast contract — a flat token map HALTs the
  build, and the renderer's image bootstrap validates the same schema, whose
  `semantic.colors` requires a `light` scheme, so a dark-only override HALTs
  the bootstrap. The palette therefore declares `theme_mode: both` with full
  light and dark schemes (`lib-homepage-lookalike.test.ts` asserts the stamp
  and the schema both pass). It is authored, never derived from the source
  palette; derivation would couple the two designs.
- Target site facts for site-2. The caller resolves them; the precondition
  below is what makes the copy renderable.

## Precondition

The planted copy must resolve against site-2's facts with NO binding repair
wave: the repair contract writes `repairs_used: 1`, which spends the one
variety-review allowance `mergeVarietyFindings` picks on, and verify would
then emit the request for site-1 instead of site-2.

Two fixture rules keep that true:

1. Copy groups. Site-2's home body carries the same copy-group ids as
   site-1's (`opening` + `services-summary`, `about-this-site`,
   `local-proof`, `next-step`, `footer`), so the copied `copy.*` bindings
   resolve. `instantiatePlantedLookalike` enforces this against the
   destination site's `loadDesignFacts` output and fails before writing
   when the sets differ.
2. Nav and route ids. `planted/bindings.json` maps every site-1-only
   `nav.<id>` and `route.<slug>` token to its site-2 counterpart; the rule
   rewrites those tokens inside the planted `home.html` copy. Site-2's
   `{{contact}}` and display bindings resolve unconditionally.

The rule also refuses `photo.*` bindings (the seed's photos stay empty) and
`display.line.<n>` beyond site-2's line count. Any planted binding that
still cannot resolve fails the run at plant time, never through a repair
wave.

## The rule

`instantiatePlantedLookalike` in
`.claude/workflow/scripts/lib/homepage-lookalike.ts` copies `home.html`,
`home.css`, every file under `fonts/` and every `licence*` entry
byte-identical into the destination design dir, then writes a rewritten
`manifest.json`: the source manifest with `palette` replaced by the
override, `revision` set to the caller's value, `repairs_used` 0 and
`acceptance` null. Font paths and their sha256 entries survive untouched,
so verifyDesignFonts accepts the planted copy.

## Guards

The rule throws before writing anything when the palette override equals the
source palette (a copy that keeps the palette is a duplicate, not a
look-alike), when the source lacks `home.html`, `home.css` or
`manifest.json`, when the destination already holds a `manifest.json`, or
when a binding token cannot resolve under the destination precondition.
