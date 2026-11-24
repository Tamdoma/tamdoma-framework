# photo-as-supplied: merged notes (A, B, C), 2026-11-23, HEAD cd021adb3d

## Loop (A,B,C)

The operator decides a photo's look by choosing the bytes (approval is recorded on bytes: `hasApprovedHomePhotos` compares sha256, B F1). Spoken photo instructions are recorded nowhere; only the optional generation plan's per-site `direction` exists, for generated photos. The designer writes `site.css` last, after approval. The variety review defines `imagery` as "the photo or graphic treatment" (`rendered-satellite-variety.md` Step 3, B F3), `mergeVarietyFindings` copies every aspect reason into the design request, and `site-design.md` `## Inputs` says resolve every reason. With CSS as the only lever, a pixel filter is the answer the loop asks for, and nothing senses it. Photos reach a page three ways, all renderer-made: `figure.photo-hero img`, `figure.photo-inline img`, and `section[data-section][style]` background (A,B,C). Photo subject already routes to the photo gate (verify step 4 `PHOTO_REPAIR_REQUIRED`, B F4).

## Q1

- (a) one package rule in `validateSitePackage` beside `checkPackageCssContent`, over the three sources that walk already reads (`site.css`, `<style>` blocks, `style` attributes), with one line in `sitePackageRules` printed once to both design units (A,B,C). C extracts a shared source collector used by both rules.
- (b) rejected (A,B,C): no operator instruction is recorded to carry; a new `SITE_KEYS` key copies a fact or invents one; it makes the designer a second decider with free text and no checker. (c) rejected: adds (b)'s parts, stops nothing (a) does not.
- Pitfalls: `validateSitePackage` is frozen into each renderer bundle, so a package saved earlier with a refused property halts `SITE_PACKAGE_INVALID` at build once its site moves to the next renderer version (B P1); C reads 8a as covering it (live save imports source). A live network meets the rule at its next repair round (B P2). `--network` gate (`network-text/gate.ts`): B says do not add it there (it would file requests against untouched sites); C asks the question.

## Q2. What is refused (all three: by property and value, anywhere in package CSS, never by selector, since a filter on any ancestor changes every photo below it)

| Property | A | B | C |
|---|---|---|---|
| `filter` (and `-webkit-`) | refuse any non-`none` | pass `none`, `drop-shadow()` | refuse any non-`none` except rules whose every selector targets `.site-logo` |
| `mix-blend-mode` | refuse non-`normal` | refuse non-`normal` | refuse non-`normal` |
| `background-blend-mode` | refuse non-`normal` | refuse non-`normal` | refuse non-`normal` |
| `backdrop-filter` (and `-webkit-`) | allowed | pass `none`, `blur()` only | pass `blur()` only |
| `var()` in these values | not said | refuses (content rule's allowlist) | refuses |
| `opacity`, overlays, framing | allowed, stated gap | allowed, stated gap | allowed, stated gap |

- Evidence: 0 of 62 committed `site.css` files use any of these properties (A,B,C); no recording embeds the rules text (B); `site-package-rules-context.test.ts` expects one printed copy, kept by adding inside `sitePackageRules` (B P4). Escapes and prefixes handled by `cssUnescape(...).toLowerCase()` (C).
- Legitimate designs refused: logo `invert()` for dark mode (B refuses, C keeps via `.site-logo`), hover `brightness()`, decorative `blur()` shapes, frosted header `saturate()`, blended text bands (B,C).

## Q3. What the designer reads about an `imagery` reason

- A: the one rule line says photos render as supplied; an imagery reason is answered by framing, crop, size, shape, placement and surroundings; new photos route through the photo gate.
- B: fix the request at its source. Redefine `imagery` in `rendered-satellite-variety.md` Step 3 as framing and placement plus the site's own artwork (logo, mark), excluding subject, colour and tone; plus the rule line. Keep the aspect (the `desktop-chrome` state uses it for logos). Wording is a model choice, unproven without a paid review; the three committed `variety-findings.json` stay schema-valid.
- C: a prose paragraph in `site-design.md` `## Inputs` plus a cross-reference in `site-design-repair.md`, alongside the rule line; asks (not picks) B's variety-unit edit.

## Where slots differ

1. `filter` carve-outs: none (A), `drop-shadow()` (B), `.site-logo` selectors (C).
2. `backdrop-filter`: allowed (A), `blur()` only (B,C).
3. Q3 home: rule line only (A), rule line plus variety-unit redefinition (B), rule line plus design-unit prose (C).
4. `--network` gate: excluded (B), open (C), not said (A).

## Unresolved, raised by B

- #857 says removing the filter by hand "broke manifest coverage (site-1 went pending)". Nobody traced it.
- No operator switch to allow CSS photo treatment (B Q4, no).

## Leaves (A,B,C)

One leaf, no dependency; overlaps `header-fit-at-save` only in `site-design.ts`. 0 stale fixtures, 0 paid launches. Proof: deliberate breaks refused in each of the three sources, `none`/`normal` passing, existing site-design and rules-context tests green.
