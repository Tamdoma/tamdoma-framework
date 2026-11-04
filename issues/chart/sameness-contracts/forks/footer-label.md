# Footer client-link label (#527)

## Question

Q1: How does the design lane stop designer-written text next to `{{{client_link}}}` in `chrome.html` from stating a relation between publisher and client ("Greenwich location: See Beyond Beauty")? Options include: the slot is the only content of its element (checked at save by the site-design checker), the renderer binds the content lane's audited `chrome.json` `footer_line` in place of designer text, or a label wording check.

Q2: What happens to existing footer sites already carrying such a label (frozen `chrome.html`): repaired on the next design run, refused at the next check, or left?

### Carries

- Split: issues/chart/fixture-clock/forks/split.md Taken (this chart; leaves per surface; D's standing dissent pairs #527 with #531).
- Opening map: issues/chart/fixture-clock/slots/map-merged.md "4 sameness-contracts" Fork Q3 and rebuttal-D.md point 3 (`footer_line` never bound).
- Related: issues/chart/satellite-design-lane (#436, footer slot presence).
- Operator words: INTAKE.md "Source: operator door pane wA:pMT 2026-11-02T18:26:29Z".

## Findings

- Exchange: blind notes slots/notes-B.md, notes-C.md, notes-D.md; merged slots/notes-merged.md; rebuttals slots/rebuttal-B.md, rebuttal-C.md, rebuttal-D.md (2026-11-02). Corrections X1-X3 in the merged file.

- better-than-training, 2026-11-02: `dev-render-satellite/scripts/site-package-render.ts` binds `client_link` only (`packageClientLinkHtml`); `chrome.json` `footer_line` is audited (`_shared/libraries/chrome-copy.ts`, `verify-network.ts` `chromeRepeatFindings`) but never bound in package renderers (A,B,C,D).
- `_shared/scripts/check-site-design.ts` runs package validation (`_shared/libraries/site-design.ts` `validateSitePackage`/`checkPackageRender`) and `evaluateClientLinkPlan` (`test-audit-satellite-network/scripts/link-payload-core.ts`), which check anchor count, position, text and target, never surrounding text (A,B,C,D).
- `SITE_PACKAGE_CLIENT_LINK` lives in `site-design.ts` `SITE_PACKAGE_RULES`, copied verbatim into `design-satellite-homepage/subroutines/units/site-design.md` and `subroutines/repairs/site-design-repair.md`, enforced by `design-satellite-homepage/scripts/check-design-instructions.ts` (D; A confirmed).
- Rebuttal D 1 (adopted): the boundary is the slot's own block: no text outside the slot and no non-inline child elements, so a slot placed loose in `<footer>` beside other blocks fails instead of passing on the footer's whole text.

## Taken

A's pick under autopilot, 2026-11-02 (not operator words): 1a 2a.

- Q1 · 1a: in `chrome.html` the `{{{client_link}}}` slot sits in its own block: its nearest non-inline ancestor holds no text other than the slot and no non-inline child elements (inline wrappers such as span, small, strong, em allowed). Enforced in the site-design package validation that `check-site-design.ts` runs at save; `SITE_PACKAGE_CLIENT_LINK` states the rule, synced verbatim into both design docs. Reason: removes the place a label can live, no wording list. Rejected: attribution-word regex (D; misses "Greenwich location:"), binding `footer_line` around the link (A,B,C,D).
- Q2 · 2a: no migration; frozen packages change only when the check runs on the next design save or repair.
- Off route: the unbound `chrome.json` `footer_line` (C, D) is a separate defect with no report.
