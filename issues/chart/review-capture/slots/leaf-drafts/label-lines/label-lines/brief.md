# Brief: label-lines

## What

- `.claude/skills/_shared/libraries/page-measure.mjs`: `header_fit` gains `label_lines`, a list of `{ text, lines }` for each measured control whose label takes more than one line, empty when none, in both the phone shape (`measurePhoneHeader`, 360 and 390) and the desktop shape (`measureHeaderFit`, 1024 and 1440). Measured controls: every visible `a[href]`, `button` and `summary` with text inside the chrome root (`JS_CHROME_ROOT`), plus the visible top-level items of the lists `EXPR_HEADER_FIT` already measures, deduplicated by element, minus the brand: an anchor containing `img.site-logo`, or a same-origin anchor to `/` with no query and no hash that is not a top-level item of the measured lists (B,C,D). Visible means `checkVisibility({ checkVisibilityCSS: true })` and a non-empty rect. `text` is the whitespace-collapsed text of the control's visible text descendants (D). Lines come from one Range walk over those descendants, fragments grouped into lines by top. `broken_labels` keeps its meaning (a word split across lines or straddling the viewport edge) and its scope (the top-level nav-list items only), reuses the same walk, and, on an N4 item (2) yes, also reads text inside nested elements (C,D).
- `satellite-site-capture.ts` stubs (`PHONE_HEADER_STUB`, the `header` entry of `STUB_STATE_MEASURE`) and `page-measure.d.mts` carry the field.
- Rubric `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md`: `broken_labels` is described by its code meaning; the "reviewer and checker run one rule" line is reworded so the measured fields are not the whole rule; on an N4 item (1) yes, one P1 fail condition at header captures: an inline-bar or CTA label listed in `label_lines` fails when the PNG shows it broken against the site's design direction, while a side-rail label wrapping between words passes (C,D).
- Site-design unit `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md`: one sentence that inline bar labels and the header CTA stay on one line at 1024 and wider.

This leaf consumes leaf capture-settle's settle step (issue capture-settle): `measureHeaderFit` and `measurePhoneHeader` read layout only after `document.fonts.ready`, so line counts are taken in the loaded font.

## Why

Report #612: a satellite's desktop header rendered every nav label and the CTA on two lines, and the rendered review passed it with zero findings because `header_fit` read `wrapped: false, rows: 1, broken_labels: 0`. The measure has no field for lines per label, skips text inside nested spans, and measures no CTA outside the nav lists and no phone header control. The rubric describes `broken_labels` wrongly and tells the reviewer the measured fields are the rule, so the reviewer trusted the numbers over the PNG. A side-rail label wrapping between words passes by an earlier decision (issues/closed/satellite-nav-contract/package-desktop-nav/brief.md, criterion 5), so the judgment stays with the reviewer.

## Done-criteria

1. A header whose inline nav labels and CTA each wrap between words at 1024 reports each of them in `label_lines` with its text and a line count above 1, including a label inside a nested `<span>`; the same header with room for every label reports `label_lines: []`.
2. At 360 and 390 a header CTA whose label wraps is listed in the phone `header_fit.label_lines`, and a one-line CTA is not.
3. The brand is never listed, for a logo-linked brand, a text-only wordmark linked to `/`, and a separate mark and wordmark beside a CTA; when wrapped, a CTA linking to `#contact`, a CTA linking to an external site's root and a Home nav-list item linking to `/` beside a brand are listed (B,C,D); closed phone-menu panel links and closed nav-group panel links are never listed; a desktop inline nav rendered inside `details.site-menu ul` is listed when its labels wrap; a page with no chrome root and no visible list reports `label_lines: []`.
4. An icon-only control is not listed; a label broken by `<br>` or by hyphenation reports its real line count; a one-line label holding an inline icon or mixed font sizes is not listed.
5. `broken_labels` still counts the existing mid-word and edge-straddle cases, while a between-word wrap and a mid-word split in a CTA outside the lists do not raise it (D); on an N4 item (2) yes, it also counts a mid-word split inside a nested `<span>` (C,D).
6. Stub captures (`SATELLITE_REVIEW_CAPTURE_STUB`) of the phone and desktop header shapes carry `label_lines: []`.
7. On an N4 item (1) yes (C,D): on a committed rendered-review case whose reviewed site's inline bar labels wrap between words, one recorded real reviewer session fails the home `header` P1 entry at 1024 with a design finding naming the wrapped labels; on the existing cases, whose labels are on one line, the recordings re-recorded or re-derived under the new rubric keep their recorded results.
8. A site-design unit run's instructions state that inline bar labels and the header CTA stay on one line at 1024 and wider.

N4 outcome: a no to item (1) removes the rubric P1 sentence and criterion 7, and the #612 report stays open; a no to item (2) removes the nested-element reading of `broken_labels` and its clause in criterion 5. The door rewrites this brief to the recorded answer before handoff (C,D).
