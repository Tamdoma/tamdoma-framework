# Photos as supplied

## Question

Q1 (#857). A rendered-review `same_design` pair carries one reason per aspect, `imagery` included (`_shared/libraries/variety-findings.schema.json`; `rendered-review-verify.md` `## Network variety` step 5 merge), and the design request hands every reason to the designer, who is told to resolve each one (`site-design.md` `## Inputs`). The package can change only CSS and templates, so a repair answered "imagery reads alike" with `filter: grayscale(1) contrast(1.08)` on `figure img`, against the operator's photo instructions, and every check passed. Nothing in `site-design.ts` refuses a photo filter, and the design spec keys are a closed set with no photo instruction (`check-design-instructions.ts` `SITE_KEYS`). The only recorded photo direction is the optional generation plan's per-site `direction` (`dev-render-satellite/subroutines/phases/photo-gate.md` step 3, `photo-generate.ts` `promptFor`); operator-supplied photos carry none. How do the operator's photos reach the page looking as supplied?

- (a) The package rules refuse CSS that changes photo pixels (a `SITE_PACKAGE_*` rule in `site-design.ts`, printed to the designer through `SITE_PACKAGE_RULES`, so writer and checker share one rule).
- (b) Carry the operator's photo instructions into the design spec as a new field the designer reads.
- (c) Both.

Q2. What exactly does the rule refuse: which properties (`filter`, `mix-blend-mode`, `background-blend-mode`, `backdrop-filter`, `opacity`, overlays), and on which selectors (only selectors that can match a photo, or anywhere in `site.css`)?

Q3. What does the designer read about an `imagery` reason, so it resolves it by framing and layout rather than by changing the photo?

### Carries

- Intake: INTAKE.md `## Source: Tamdoma/tamdoma-framework#857`.
- Signposts (session, A's picks): forks/signposts.md. 1a one home per fact; 3a one executable contract every side imports; 5a a test exists only as a done-criterion's proof; 8a new walks only.
- Needs: N1 supplied; N5 observed denied.
- Operator instruction (2026-11-23, every chart): remove code and redundancies rather than add; systems view; no flaky or redundant tests.
- Opening map: issues/chart/merge-suite-truth/slots/map-merged.md G5. B: the designer reads the existing photo `direction` field. C: photo-altering filters are refused. A: operator photo instructions reach the designer.
- Related fork: forks/header-fit-at-save.md (#863).

## Findings

Blind notes slots/photo-A.md, -B.md, -C.md; merged slots/photo-merged.md; rebuttals -rebuttal-B.md, -rebuttal-C.md (2026-11-23, HEAD cd021adb3d). Tier: better-than-training (HEAD code); #857 is one agent report, its consumer repo is not on this host.

- Approval is recorded on bytes (`hasApprovedHomePhotos` sha256), so a CSS pixel change is invisible to every check (B). The only recorded photo direction is the optional generation plan's, for generated photos; operator instructions are recorded nowhere (A,B,C).
- The loop that produced the filter: `rendered-satellite-variety.md` Step 3 defines `imagery` as "the photo or graphic treatment"; `mergeVarietyFindings` copies every aspect reason into the design request; `site-design.md` `## Inputs` says resolve every reason; CSS is the designer's only lever (B,C). Photo subject already routes to the photo gate (verify step 4) (B).
- Photos reach a page three ways, all renderer-made: `figure.photo-hero img`, `figure.photo-inline img`, `section[data-section][style]` background (A,B,C). A filter on any ancestor changes all of them, so a selector-scoped rule has no one right answer (A,B,C).
- `checkPackageCssContent` already walks `site.css`, `<style>` blocks and `style` attributes; it unescapes property names but does not strip vendor prefixes (B C1).
- `site-logo` is not a reserved class: the designer writes chrome and templates, so a `.site-logo` carve-out can wrap the body (B). The logo renders as `<img class="site-logo" src=logo.svg>`, so CSS cannot recolour it for a dark scheme (B,C).
- `backdrop-filter` on an overlay applies its functions to the photo beneath (B,C).
- `gateNetworkText` runs from source in four callers (`check-site-design.ts --network`, `design-prep.ts`, `prepare-rendered-review.ts`, `render-sites.ts`) on every writable site, so a rule there migrates live networks (B). `validateSitePackage` is frozen into each renderer bundle, so a package holding a refused property halts at build when its site moves renderer version (B).
- 0 of 62 committed `site.css` files use `filter`, either blend mode or `backdrop-filter`; no recording embeds the rules text; `site-package-rules-context.test.ts` expects one printed copy (A,B,C).
- #857 "manifest coverage": a hand edit of `site.css` changes the unit outcome's `artifact_revision` (`unit-outcomes.ts`), so the design unit reads `pending` (C), and the capture manifest's `site_package_hash` stops matching, so the review goes stale (B). Both are byte bindings working as designed; no change.

## Taken

A's picks under full autopilot (signposts: A), 2026-11-23: 1a, 2a, 3a, 4a.

1a. Option (a). One package rule `SITE_PACKAGE_PHOTO_PIXELS` in `validateSitePackage`, over the three sources `checkPackageCssContent` already walks (one shared source list, not a second walk), with one line in `sitePackageRules`, printed once to both design units. Decided by signposts 1a (photo look has one home, the photo step) and 3a (writer and checker share one rule). Rejected: (b) carries a record that does not exist and makes the designer a second decider with no checker; (c) adds (b)'s parts and stops nothing more.

2a. Refused by property and value, anywhere in package CSS, property names unescaped, lowercased and stripped of `-webkit-`:
- `filter`: passes only `none` or a list of `drop-shadow()` (draws outside the element, never changes a pixel).
- `backdrop-filter`: passes only `none` or `blur()`.
- `mix-blend-mode`, `background-blend-mode`: pass only `normal`.
- `var()` in any of these refuses.
Proof: a break per property in each of the three sources refused, one `-webkit-` break refused, the passing values passing, existing site-design and rules-context tests green. Decided by 5a (one right answer, a script call). Rejected: a `.site-logo` carve-out (C; the class is not reserved and style attributes have no selector); no `drop-shadow()` (A's first position; it costs a clipped photo its shadow for no protection); `backdrop-filter` unrestricted (A's first position; an overlay reproduces #857). Refused legitimate designs, stated: dark-mode logo `invert()` (the logo is drawn to read on both schemes, or sits on a surface), hover `brightness()`, decorative `blur()` shapes, frosted-header `saturate()`, blended text bands.

3a. Fix the request at its source. Redefine `imagery` in `rendered-satellite-variety.md` Step 3 as how photos are framed and placed (crop, shape, size, position) plus the site's own artwork (logo, mark); photo subject, colour and tone are not part of it (subject keeps its Step 4 route). The rule line says photos render as supplied and the package frames them, never changes their pixels. No prose in `site-design.md` or `site-design-repair.md` (`check-design-instructions.ts` contract: rules are printed once from `SITE_PACKAGE_RULES`). The aspect key and schema stay; the three committed `variety-findings.json` stay valid. Decided by the operator's "fix where the problem is" and 1a. Rejected: rule line only (A's first position; the request still asks for treatment); design-unit prose (C's first position, withdrawn).

4a. Not in the `--network` gate. New saves, repairs and renders on a new renderer version meet the rule; live networks are not migrated (8a).

No final-shape check: every part of the pick is a position a slot held in the rebuttals; it adds no mechanism beyond them.

Stated gaps (unproven, the review model judges them): `opacity`, overlay tints and an overlay's `backdrop-filter: blur()` over a photo; the new `imagery` wording is a model's choice, proven only by a paid variety review, which N5 denies at charting.

Costs, stated in the leaf: a package saved earlier with a refused property halts `SITE_PACKAGE_INVALID` when its site moves to the next renderer version; a live package holding one cannot be fixed by hand without a paid re-review (the byte bindings above).

Standing consultant dissent: C on 2a (`.site-logo` carve-out for dark-mode logos).
