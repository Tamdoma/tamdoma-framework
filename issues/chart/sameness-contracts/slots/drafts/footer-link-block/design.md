# Design: footer-link-block

## Binding decisions, verbatim

From issues/chart/sameness-contracts/forks/footer-label.md, Taken. A's pick under autopilot 2026-11-02 (not operator words): 1a 2a.

- Q1 · 1a: in `chrome.html` the `{{{client_link}}}` slot sits in its own block: its nearest non-inline ancestor holds no text other than the slot and no non-inline child elements (inline wrappers such as span, small, strong, em allowed). Enforced in the site-design package validation that `check-site-design.ts` runs at save; `SITE_PACKAGE_CLIENT_LINK` states the rule, synced verbatim into both design docs. Reason: removes the place a label can live, no wording list. Rejected: attribution-word regex (D; misses "Greenwich location:"), binding `footer_line` around the link (A,B,C,D).
- Q2 · 2a: no migration; frozen packages change only when the check runs on the next design save or repair.
- Off route: the unbound `chrome.json` `footer_line` (C, D) is a separate defect with no report.

Exclusions: writer templates (writer-part-lists) and ranked-list links (earned-rank) are not this leaf's. The rendered-HTML audit `evaluateClientLinkPlan` keeps its count, position, text and target rules unchanged.

## Standing design

Installed path: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md.

Interpretation: a bug fix with a red-first reproduction. Criterion 1's labelled chrome passes the save check on main and fails after; criteria 2 and 3 pin the boundary both ways. Proofs live in the existing `_shared/scripts/check-site-design.test.ts` package fixtures (test setup, not machinery). Criterion 4 is the existing `design-satellite-homepage/scripts/check-design-instructions.ts` agreement check, which already compares the docs to `SITE_PACKAGE_RULES`. No model or outside call.

## Leaf architecture

Owned surfaces:
- `.claude/skills/_shared/libraries/site-design.ts`: `SITE_PACKAGE_RULES` `SITE_PACKAGE_CLIENT_LINK` text, and the chrome check in the package validation path (`validateSitePackage` / `checkPackageRender`, which already parses `chrome.html` for binding placement) gains the own-block rule for every `{{{client_link}}}` in the `chrome.html` template source, where the slot is visible. Inline wrappers are a, span, small, strong, em, b and i. (A,B,C,D)
- The rule is unconditional, so the check needs no placement and no caller or signature changes: `check-site-design.ts` passes only the package dir and neither function sees `link-plan.json` (B F4, D). On rank and home sites the slot renders empty, and a labelled empty slot is the same defect shape as #527, so the rule holds there too. (A,C)
- `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md` and `subroutines/repairs/site-design-repair.md`: the synced rule block.
- `.claude/skills/_shared/scripts/check-site-design.test.ts`: the criterion cases.

Consumers of changed state:
- `check-site-design.ts` exit and its `rule: detail` lines: the designer's save loop already repairs until clean; a new violation detail is enough.
- `dev-render-satellite/scripts/site-package-render.ts` `packageClientLinkHtml`: unchanged.
- `site-package-render.ts` `checkPackagePagesRender` → `evaluateClientLinkPlan`: still reports the rendered-link `SITE_PACKAGE_CLIENT_LINK` violations (count, position, text, target) per placement; unchanged. (A,D)

Excluded: binding `footer_line`, wording lists, migrating frozen packages.
