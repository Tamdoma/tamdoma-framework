# Design: photos-render-as-supplied

## Binding decisions, verbatim

### Signposts (forks/signposts.md), heading `## Taken`

A's picks under full autopilot (signposts: A), 2026-11-23: 1a, 2a, 3a, 4a, 5a, 6a, 7a, 8a, 9a.

Reason: the operator asked for removal over addition, systems first, and no flaky or redundant tests. Each pick removes a copy, a second checker or a growth path. 1a and 3a remove the duplicate truths behind #860, #861 and #835. 4a removes misfiring hook layers. 5a adds the missing outflow to the test stock: tests flow in with every leaf and nothing flows out, so suite time and load-driven reds grow. 6a refuses to stack a fix on a cause another repo just removed. 7a keeps every commitment visible without changing what a run buys. 9a works the constraint every other leaf pays first.

Gives up: per-leaf full-suite feedback, migration of live networks, renewal-off safety by default, and fast handoff of merge-timeout fixes before HEAD is measured.

Drops A would make: none.

### photo-as-supplied (forks/photo-as-supplied.md), heading `## Taken`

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

Exclusions: header-fit-at-save owns the header measure; both leaves add one line to `sitePackageRules`.

### Standing design

/home/ivan/.akrogon/releases/14774a0ecf72de2e2b12c6bb0ae94e25f7b1098d/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: the #857 declaration is the proven bug (fails before) in the existing site-design tests; the per-source, prefix, escape and `var()` cases are deliberate breaks; the passing values are known-good cases. 0 of 62 committed `site.css` files use a refused property, so no fixture changes. No paid launch, no re-record.

## Held disagreements

- not a decision, the decision stands. Against 2a: allow `filter` on rules whose every selector targets `.site-logo`, so a dark-mode logo can be inverted. Raised by C (slots/photo-rebuttal-C.md); answered against by B (the class is not reserved, style attributes have no selector). State: unanswered by the operator.
- not a decision, the decision stands. Against criterion 6's proof by diff: an own test that `--network` ignores a refused property on an existing package. Raised by C (slots/leaves-review-C.md). A's answer: the test passes before the leaf, so under 5a it proves nothing about the change; the diff shows the gate keeps calling `checkPackageCssContent` alone. State: unanswered by the operator.

## Leaf architecture

- Unproven, stated: `opacity`, overlay tints and an overlay's `backdrop-filter: blur()` over a photo; the review model judges them (C).

- Owned surfaces: `_shared/libraries/site-design.ts` (`validateSitePackage`, the shared CSS source list, `sitePackageRules`); `test-audit-design-impeccable/subroutines/phases/rendered-satellite-variety.md` Step 3; tests beside the existing site-design tests.
- `validateSitePackage` is also frozen into each renderer bundle (`renderSitePackage`): a package holding a refused property halts `SITE_PACKAGE_INVALID` at build when its site moves to the next renderer version. This leaf builds no renderer version. Stated.
- `network-text/gate.ts` keeps calling `checkPackageCssContent` alone; the shared source list must not pull the photo rule into it.
- A live package edited by hand changes its unit outcome's `artifact_revision` and the capture manifest's `site_package_hash`, so the design unit reads `pending` and the review goes stale (the #857 "manifest coverage" line). Working as designed; stated, no change.
- `check-design-instructions.ts` contract: rules reach the designer once from `SITE_PACKAGE_RULES`; no prose goes into `site-design.md` or `site-design-repair.md`.
- Open for the plan: the value walk reuses `postcss-value-parser` as `contentValueOk` does; name how `drop-shadow()` lists and `blur()` are recognised and how `!important` is judged. `initial`, `unset` and `revert` refuse (Taken 2a) (B).
- Open for the plan: each source is parsed once; an unparseable source is reported once as `SITE_PACKAGE_CSS_CONTENT ... CSS cannot be parsed` and the photo rule neither repeats nor skips it silently, keeping the existing parse-failure tests green (B,C).
- Open for the plan: whether the `desktop-chrome` state's "Name the matching or differing artwork in the `imagery` reason" line needs any change after Step 3's redefinition.
