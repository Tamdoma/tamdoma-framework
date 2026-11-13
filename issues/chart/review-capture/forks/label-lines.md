# Label lines

## Question

Q1. How is a label that takes more than one line measured?
- 1a (recommended) One Range walk over each control's visible text descendants, grouping the text fragments into visual lines by their top; the grouping tolerance is chosen by the plan and proven on fixtures with mixed fonts, inline icons and nested spans. The existing `broken_labels` per-word check reuses the same walk.
- 1b Control height divided by computed line-height.
- 1c A renderer `:where()` default `white-space: nowrap` on nav labels, so a label that does not fit overflows and `overflow_px` blocks it.

Q2. Which controls, at which widths?
- 2a (recommended) Every visible link, button and summary with text inside the chrome root (`JS_CHROME_ROOT`), minus the brand and minus content inside the closed or open menu panel, at the four header captures (360, 390, 1024, 1440). The menu toggle's own label counts. Reported per control by its text.
- 2b Only the existing nav item set at 1024 and 1440; the CTA only after a new renderer hook names it.
- 2c 2a plus the open phone menu links at 390.

Q3. Is a label on more than one line a reported fact or a blocking finding?
- 3a (recommended) A reported fact, `label_lines` in `header_fit`, plus one reviewer sentence in the rubric: an inline-bar or CTA label that breaks across lines fails P1 when the PNG shows it broken against the site's design direction, while a side-rail label wrapping between words passes. No code block. The reviewer sentence is a change to what blocks and goes to needs row N4.
- 3b A code block in `measuredStateFailures` on any label over one line.
- 3c The fact alone, no reviewer sentence.

Q4. What is the producer told?
- 4a (recommended) One sentence in the site-design unit: inline bar labels and the header CTA stay on one line at 1024 and wider. The design repair unit gets the reviewer's finding through the existing route.
- 4b Nothing new; repair each package on the reviewer's finding.

### Carries

- Signposts (forks/signposts.md, Taken): 1a fewer parts; 3a one shared part; 4a fix the producer first, keep intent judgment with the agent, every change to what blocks to the operator (N4); 6a forward path.
- Earlier decision: issues/closed/satellite-nav-contract/package-desktop-nav/brief.md, Done-criteria 5: "a rail label wrapping between words passes".
- Earlier decision: issues/closed/satellite-review-render/phone-chrome-fit design: the brand wraps by decision and stays out of label checks.
- [capture-settle](capture-settle.md) Taken: fonts are awaited before every layout read, so line counts are taken in the loaded font.

## Findings

Full returns: slots/map-A.md to map-D.md, slots/map-merged.md, slots/rebuttal-B.md to rebuttal-D.md.

- better-than-training, inspected code at HEAD be597f3f52: `EXPR_HEADER_FIT` groups link tops into `rows` and counts mid-word splits and edge straddles in `broken_labels`; a between-word wrap inside one link changes neither; reproduced locally at 1024 with `wrapped:false, rows:1, broken_labels:0` (A,B,C,D).
- `broken_labels` reads only direct text-node children, so a label inside a `<span>` is skipped, although package-desktop-nav's plan promised a fallback (B,D).
- A header CTA inside a nav list is measured as a nav item; a CTA outside the lists, and every phone header control, has no label measure (A,B,C,D; B's correction).
- The rubric's P1 lists are closed ("P1 fails that page at that width on any of:", "fail their P1 entry on:" in `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md`), so a reviewer sentence that fails wrapped labels is a change to what blocks even without code (A,B,C,D).
- The rubric describes `broken_labels` as "clipped or ellipsized", which matches neither the code nor a wrap, and "reviewer and checker run one rule" steers the reviewer to trust the numbers over the PNG (A,B,D).
- better-than-training, CSSOM View (https://drafts.csswg.org/cssom-view/#dom-range-getclientrects, read 2026-11-12): Range rects are text-fragment boxes from font metrics, not line boxes, so fragments are grouped by top, never counted, and the tolerance needs fixture proof (B,C,D).
- No package rule mentions nowrap; the renderer supplies no label styling (`site-design.md` Constraints) (A,B,D).
- Slots differed: nowrap default (A) against measure plus fact (B,C,D); whole chrome root (B,C,D) against nav items plus a hook (C, withdrawn); open phone menu links in (B) or out (A,C,D); producer sentence (A,C,D) or package repair only (B).

## Taken

A's picks, 2026-11-12, under full autopilot. Not operator words.

Q1: 1a. Reason: one walk reports what a visitor sees and reuses the Range machinery already in `EXPR_HEADER_FIT` (signposts 3a). Rejected: 1b breaks on padding, icons and `line-height: normal`; 1c (A's map pick, withdrawn) forbids the decided rail wrap, is overridden by any package rule and does not reach package CTA markup (B,C,D).

Q2: 2a. Reason: it reaches both reported cases, the 1024 bar and CTA and the phone CTA, with no new renderer or package hook, so built packages are covered on recapture (B,C,D). Rejected: 2b misses the phone CTA and needs a renderer and package change; 2c adds stacked menu links, which wrap normally and no report names (A,C,D). B's dissent, standing: include open phone menu labels as facts.

Q3: 3a. Reason: geometry cannot tell a deliberate rail wrap from a broken bar; intent stays with the reviewing agent (signposts 4a) while the fact makes the reviewer look. Rejected: 3b blocks the decided rail wrap; 3c repeats #612, where the reviewer passed a visible wrap. No presence check is added to `measuredStateFailures`: `measurementIdentity()` already forces fresh captures, which carry the field.

Q4: 4a. Reason: the producer prevents what it can (signposts 4a); the sentence names the inline bar and CTA only, so it does not contradict the rail decision (C,D). Rejected 4b: it repairs one package at a time and the next package repeats the defect. B's dissent, standing: prefer targeted package repair over a new instruction.

Binding decisions:
- `header_fit` gains `label_lines`: a list of `{ text, lines }` for each measured control whose label takes more than one line, empty when none; icon-only controls report nothing. Both the phone shape (360, 390) and the desktop shape (1024, 1440).
- Controls: visible `a[href]`, `button` and `summary` with text inside the chrome root, minus the brand, minus anything inside the `details.site-menu` panel other than its summary, minus nav-group panel content.
- One Range walk over visible text descendants per control, fragments grouped into lines by top; the tolerance is chosen and proven by the plan on fixtures (mixed fonts, inline icon, nested span, hyphenation, `<br>`).
- `broken_labels` keeps its meaning (mid-word split or viewport-edge straddle) and reuses the walk. Reading nested-span text widens it, so that part is in the N4 item below; on a no, `broken_labels` keeps reading direct text nodes only.
- Rubric (`rendered-satellite-review.md`): `broken_labels` is described by its code meaning; the "reviewer and checker run one rule" line is reworded so the measured fields are not the whole rule; the reviewer sentence of 3a is added only on an N4 yes.
- Site-design unit (`.claude/skills/design-satellite-homepage/subroutines/units/site-design.md`): one sentence that inline bar labels and the header CTA stay on one line at 1024 and wider.
- Fixtures are synthetic; N6 is not consumed.

N4 item (review-capture), pending, written to the signposts original: (1) the rendered review rubric adds one P1 fail condition at header captures: an inline-bar or CTA label listed in `label_lines` fails when the PNG shows it broken against the site's design direction, a side-rail label wrapping between words passes; (2) `broken_labels` also reads text inside nested elements of a link. A no to (1) cuts the label-lines leaf's reviewer criterion and the #612 report stays open; a no to (2) keeps `broken_labels` on direct text nodes.

Pitfalls avoided: fragment counting errors removed by grouping by top with a fixture-proven tolerance; late fonts removed by capture-settle's font wait; the rail decision kept by scoping the reviewer sentence and the producer sentence to the inline bar and CTA; brand straplines kept out by excluding the brand.

Drawing kept for 2a:

```text
+-- chrome root -------------------------------+
| [brand: out]  Link  Link  [Group v]  [CTA]   |
|               ^in   ^in   ^summary   ^in     |
| [Menu toggle summary: in]  panel links: out  |
+----------------------------------------------+
```

Correction, 2026-11-12 (A, after the final-shape check, slots/final-check-B.md to final-check-D.md; supersedes the control-set, brand and dependency lines above where they differ):
- Control set: every visible `a[href]`, `button` and `summary` with text inside the chrome root (`JS_CHROME_ROOT`), plus the visible top-level items of the lists `EXPR_HEADER_FIT` already measures (which include a desktop inline nav rendered inside `details.site-menu ul`), deduplicated by element. Visible means `checkVisibility({ checkVisibilityCSS: true })` and a non-empty rect, so a closed phone menu panel and closed nav-group panels drop out by visibility, with no menu exclusion rule (B FC1, D L2). A null chrome root with no visible list reports `label_lines: []` (C, D).
- Brand rule for this measure, separate from the phone-header brand rule in `EXPR_PHONE_HEADER`: an anchor that contains `img.site-logo` (the renderer's `{{{logo}}}` output) or whose resolved pathname is `/` is the brand and is not measured. Proven on fixtures: a logo-linked brand, a text-only wordmark linked to `/`, and a separate mark and wordmark beside a CTA (B, C, D).
- Shape files: `PHONE_HEADER_STUB` and the `header` entry of `STUB_STATE_MEASURE` in `satellite-site-capture.ts` gain `label_lines: []`; `page-measure.d.mts` gains the field; the rendered-review case builder `.claude/hooks/tests/fixtures/unit-outcome/rendered-review/build-review-cases.ts` carries it (C, D).
- Fonts: label-lines lists capture-settle in `blocked-by`, consuming its font wait before `measureHeaderFit` and `measurePhoneHeader` read layout, so line counts are taken in the loaded font on real sites (B FC2, C). D's dissent, standing: no dependency, prove with local fonts and leave the font case to capture-settle.
These are checked in the leaf-review exchange.

## Charting proof

- 2026-11-12, slot A, same probe run as capture-settle.md "Charting proof" (repo be597f3f52, bun 1.4.4, page-measure's managed Chromium, synthetic page served by `serveStatic`). Inputs at 1024x800: a `.site-header` with a logo-linked brand anchor to `/` holding `img.site-logo`, three 70 px wide nav links ("Weight Loss Stages", "Aftercare Stages" inside a `<span>`, "Short"), a 70 px CTA "Share Your Stage" outside the nav list, a closed `details.site-menu`. Result: `measureHeaderFit` returned `{"form":"both","wrapped":false,"broken_labels":0,"overflow_px":0,"links":3,"rows":1}` (the #612 blind spot, nested span included); the line walk of the Taken correction (visible `a[href]`, `button`, `summary` in the chrome root, brand rule, text fragments grouped by top within 4 px) returned `[{"text":"Weight Loss Stages","lines":3},{"text":"Aftercare Stages","lines":2},{"text":"Share Your Stage","lines":3}]`; the brand and the one-line "Short" and "Menu" were not listed. Cleanup: probe files deleted, runtime removed by `closeBrowser`. Limits: 4 px tolerance not tested against mixed fonts, inline icons, hyphenation or `<br>`; phone widths and the visible-list union not exercised; `form: both` is a fixture artifact (toggle visible beside the list).

N4 answer, 2026-11-12 (operator, signposts Needs "Operator answers"): yes to (1) and (2). The leaf brief carries both; criterion 7 and the nested-element clause of criterion 5 are in scope.
