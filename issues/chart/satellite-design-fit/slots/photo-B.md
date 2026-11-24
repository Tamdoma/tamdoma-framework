# photo-as-supplied, slot B

Read 2026-11-23 at HEAD `cd021adb3d`. `FW/` = `.claude/skills/`, `LIB/` = `FW/_shared/libraries/`. Tier is `practitioner` (code read at HEAD) unless marked.

## Who decides how a photo looks

| Step | Decides | Recorded in | Can a later step change it |
|---|---|---|---|
| Operator | which photos, and how they should look | photo files under `06-images/pages/<slug>/`. Spoken instructions are recorded nowhere (`operator`, #857) | yes |
| Generation plan (optional) | light, framing, palette, mood | `00-network/photo-generation-plan.json` `direction` (`photo-gate.md` `## Procedure`) | yes |
| Placement agent | placement, target, alt | `06-images/photos.json` (`PhotoEntry`, `photo-image.ts`) | yes |
| Renderer | markup and resize | dist | yes |
| Designer | everything CSS can do to that markup | `site.css` | last writer, runs after approval |
| Variety review | whether two sites look alike | `variety-findings.json` | sends reasons back to the designer |

- F1. Approval is recorded on bytes. `hasApprovedHomePhotos` (`verify-rendered-review.ts`) calls a home photo approved when its sha256 equals the deployed snapshot's file. A CSS filter changes the look and leaves the bytes equal, so the approval check cannot see it.
- F2. Photos reach a page three ways, all renderer-made: `<figure class="photo-hero"><img>` (`heroFigures`, both hero placements), `<figure class="photo-inline"><img>` and `<section data-section style="background-image: url(...)"><div class="bg-surface-card">` (`bodyWithPhotos`, `render-page.ts`). A package holds no photo of its own. Its files are templates, chrome, `site.css`, `logo.svg`, `mark.svg` and fonts.
- F3. The review asks for the change. `rendered-satellite-variety.md` Step 3 defines the aspect as "`imagery`: the photo or graphic treatment". `mergeVarietyFindings` copies all four aspect reasons of a same-design pair into the request as `<aspect>: <text>`. `site-design.md` `## Inputs` says the package "resolves every listed reason". The designer can change only CSS. The #857 repair did what the three files together asked.
- F4. Photo subject already has its own route. Step 4 of the same unit makes the home-photo call, and verify step 4 halts `PHOTO_REPAIR_REQUIRED` with the route to the photo gate. Only the look has no owner.

## Q1. Pick (a)

Pick: one package rule, in `validateSitePackage` beside `checkPackageCssContent`, with one line in `sitePackageRules`. The context builder prints that text once to both design units (`context-build.ts`, `## Rule: site package`), so writer and checker share it.

Reason: F1. The operator approved bytes. The rule makes "approved bytes" mean "approved look" by taking pixel changes out of the designer's reach. How a photo looks then has one home, the photo step (1a). An operator who wants monochrome photos supplies them, or the generation plan's `direction` asks for them.

Cost: no network can treat photos through CSS. A duotone or monochrome design direction must be met with treated photos.

Rejected:

- (b) Carry the instructions into the spec. They are recorded nowhere today, so (b) adds a record at the photo step, a spec key (`SITE_KEYS`, `check-design-instructions.ts`) and prose the designer reads. It makes the designer a second decider of photo look, with free text and no checker. An operator who said nothing still approved the bytes, and (b) gives them no protection.
- (c) Both. It adds (b)'s three parts and stops nothing that (a) does not already stop.
- The designer reads the existing photo `direction` (opening map G5, B). That field exists only in the optional generation plan, so a network with operator-supplied photos has none. It also shares its name with the spec's design `direction`. It fails the same way as (b).

Pitfalls:

- P1. `validateSitePackage` also runs in the renderer (`renderSitePackage`, halt `SITE_PACKAGE_INVALID`), so the rule is frozen into the next renderer bundle. A package saved earlier that uses a refused property halts at build once its site moves to that version. Leaf done-criterion names this. 8a already gives up migration.
- P2. A live network meets the rule at its next repair round. A repair for an unrelated reason must then also remove an old frosted-header `saturate()`. Stated in the leaf, not removed.
- P3. Do not add the rule to the `--network` gate (`network-text/gate.ts` calls `checkPackageCssContent` again). That pass would file repair requests against sites nobody touched.

Leaf: `photos-render-as-supplied`. No dependency. It shares only file overlap with `header-fit-at-save`.

## Q2. Four properties, anywhere in the package CSS, by value

A refusal has one right answer only when it reads the CSS text and nothing else. "Selectors that can match a photo" does not. A filter on `main`, `body` or `.band > *` changes every photo below it, and deciding the match needs the rendered DOM, pseudo-classes and media queries. So the rule is by property and value, over the three sources `checkPackageCssContent` already walks (stylesheet, `<style>` blocks, style attributes).

| Property (vendor prefix stripped) | Passes | Refuses |
|---|---|---|
| `filter` | `none`, `drop-shadow()` | every other function, `url()`, `var()` |
| `backdrop-filter` | `none`, `blur()` | every colour function, `url()`, `var()` |
| `mix-blend-mode` | `normal` | every other value, `var()` |
| `background-blend-mode` | `normal` | every other value, `var()` |

The value walk is the one `contentValueOk` already uses (`postcss-value-parser`, a function allowlist). `var()` refuses as every function outside the allowlist does in the content rule (`contentNodeOk`).

Legitimate designs it refuses:

- R1. A dark-mode logo inverted with `filter: invert(1)`. The logo needs to work on both schemes as drawn.
- R2. Hover states made with `filter: brightness()`. A colour change does the same.
- R3. Blurred decorative shapes made with `filter: blur()`.
- R4. A frosted header that adds `saturate()` to its `backdrop-filter`. The blur stays legal.
- R5. Text or shapes blended into a coloured band.

Not refused, and why:

- `opacity`. It is everywhere in honest CSS (hover, disabled, fades). No value rule separates a dimmed photo from a dimmed button.
- Overlays and scrims. A tinted `::after` over a figure is ordinary positioned CSS.
- `object-fit`, `object-position`, `aspect-ratio`, `border-radius`, `clip-path`, `mask`, `transform`. These are framing, the designer's job.

So the rule closes four named properties, not the class. A designer still pushed to change photo look can reach for `opacity` or an overlay. Q3 removes the push. The leaf states that opacity and overlay tints are unproven.

Rejected:

- Selector-scoped rule. No one right answer (above).
- Refuse `backdrop-filter` outright. It would refuse every frosted sticky header, a common design the `pinning: sticky` spec invites.
- Refuse `opacity` on `img` selectors. `.photo-hero > *` or `figure *` passes it, so it is a text proxy.

Evidence:

- 0 of 62 committed `site.css` files use any of the four properties (grep, 2026-11-23). The committed packages are stubs of at most 191 bytes.
- No test builds a package with these properties (grep of the save-check, renderer and design tests). The only hit, `run-fixtures.ts`, is the contrast measure's "unsupported compositing mix-blend-mode" case, not a package.
- No committed recording embeds the rules text (grep for the `SITE_PACKAGE_CSS_CONTENT` line found only `site-design.ts`).

Stale recordings: none found. No paid re-record.

Pitfall:

- P4. Two tests count the rules text (`site-package-rules-context.test.ts` expects exactly one occurrence). A new line inside `sitePackageRules` keeps that true. A second printed copy would break it.

Leaf: same leaf.

## Q3. Fix the aspect at its source, and let the rule line tell the designer what is legal

Pick, two parts:

1. In `FW/test-audit-design-impeccable/subroutines/phases/rendered-satellite-variety.md` Step 3, define `imagery` as how photos are framed and placed (crop, shape, size, position) plus the site's own artwork (logo, mark, graphics). Photo subject, colour and tone are not part of it. Subject goes to the Step 4 home-photo call, which already exists.
2. The Q1 rule line says it in the designer's words: photos render as supplied, the package frames them (size, crop, shape, position) and never changes their pixels.

Reason: F3. The word "treatment" is where the request for a pixel change starts. After the edit, a same-design reason about photos names something the designer owns. "Both use rounded photos" is answered by shape and crop. "Both show bright treatment rooms" is a subject and has its route (F4).

Cost: two photos that differ only in tone no longer produce a design reason. Nothing else senses that, and I think nothing should, since the operator chose them.

Rejected:

- Drop the `imagery` aspect from the request in `mergeVarietyFindings`. The `desktop-chrome` state uses that reason for logos and favicons ("Name the matching or differing artwork in the `imagery` reason"), which the designer does own.
- A new sentence in `site-design.md` and `site-design-repair.md`. It would be a second home for the rule line, and the two files already repeat each other.
- Remove "resolves every listed reason". It is right for the other three aspects.

Pitfalls:

- P5. The aspect wording is a model's choice. It is proven only by a paid variety review, which N5 denies. The leaf states it as unproven. The reviewing seat reads it on the next real walk.
- P6. Three committed `variety-findings.json` files under `homepage-chain/review/` carry `imagery` reasons. They stay schema-valid, because the schema keeps the key. No re-record.

Leaf: same leaf. The two edits express one decision, that photo look is decided at the photo step.

## Questions the fork does not ask

- Q4. Should an operator be able to allow CSS photo treatment for one network? I say no. A switch brings back the second decider.
- Q5. Operator photo instructions are recorded nowhere, not even for the placement agent or the generation plan. Is a record wanted at the photo step? It is outside this chart's destination.
- Q6. #857 says removing the filter by hand "broke manifest coverage (site-1 went pending)" (`operator`). I did not trace that mechanism. Should a refused property be removable without a full redesign cycle? With the rule in place the repair unit removes it, so I propose no change.

## Summary

- A1. One leaf, `photos-render-as-supplied`, no dependency.
- A2. A value rule on `filter`, `backdrop-filter`, `mix-blend-mode` and `background-blend-mode`, anywhere in package CSS, inside `validateSitePackage`.
- A3. Redefine `imagery` in the variety unit as framing and artwork. This removes the request that produced the filter.
- A4. Stated gaps: `opacity` and overlay tints have no one-right-answer rule, and the aspect wording is unproven without a paid review.
