# Design: label-lines

## Binding decisions, verbatim

From issues/chart/review-capture/forks/label-lines.md, "## Taken" (A's picks under full autopilot, 2026-11-12; the correction binds where it changes the earlier lines):

Q1: 1a. Reason: one walk reports what a visitor sees and reuses the Range machinery already in `EXPR_HEADER_FIT` (signposts 3a). Rejected: 1b breaks on padding, icons and `line-height: normal`; 1c (A's map pick, withdrawn) forbids the decided rail wrap, is overridden by any package rule and does not reach package CTA markup (B,C,D).

Q2: 2a. Reason: it reaches both reported cases, the 1024 bar and CTA and the phone CTA, with no new renderer or package hook, so built packages are covered on recapture (B,C,D). Rejected: 2b misses the phone CTA and needs a renderer and package change; 2c adds stacked menu links, which wrap normally and no report names (A,C,D). B's dissent, standing: include open phone menu labels as facts.

Q3: 3a. Reason: geometry cannot tell a deliberate rail wrap from a broken bar; intent stays with the reviewing agent (signposts 4a) while the fact makes the reviewer look. Rejected: 3b blocks the decided rail wrap; 3c repeats #612, where the reviewer passed a visible wrap. No presence check is added to `measuredStateFailures`: `measurementIdentity()` already forces fresh captures, which carry the field.

Q4: 4a. Reason: the producer prevents what it can (signposts 4a); the sentence names the inline bar and CTA only, so it does not contradict the rail decision (C,D). Rejected 4b: it repairs one package at a time and the next package repeats the defect. B's dissent, standing: prefer targeted package repair over a new instruction.

Binding decisions:
- `header_fit` gains `label_lines`: a list of `{ text, lines }` for each measured control whose label takes more than one line, empty when none; icon-only controls report nothing. Both the phone shape (360, 390) and the desktop shape (1024, 1440).
- One Range walk over visible text descendants per control, fragments grouped into lines by top; the tolerance is chosen and proven by the plan on fixtures (mixed fonts, inline icon, nested span, hyphenation, `<br>`).
- `broken_labels` keeps its meaning (mid-word split or viewport-edge straddle) and reuses the walk. Reading nested-span text widens it, so that part is in the N4 item below; on a no, `broken_labels` keeps reading direct text nodes only.
- Rubric (`rendered-satellite-review.md`): `broken_labels` is described by its code meaning; the "reviewer and checker run one rule" line is reworded so the measured fields are not the whole rule; the reviewer sentence of 3a is added only on an N4 yes.
- Site-design unit (`.claude/skills/design-satellite-homepage/subroutines/units/site-design.md`): one sentence that inline bar labels and the header CTA stay on one line at 1024 and wider.
- Fixtures are synthetic; N6 is not consumed.

N4 item (review-capture): (1) the rendered review rubric adds one P1 fail condition at header captures: an inline-bar or CTA label listed in `label_lines` fails when the PNG shows it broken against the site's design direction, a side-rail label wrapping between words passes; (2) `broken_labels` also reads text inside nested elements of a link. A no to (1) cuts the label-lines leaf's reviewer criterion and the #612 report stays open; a no to (2) keeps `broken_labels` on direct text nodes.

N4 answer, 2026-11-12 (operator, recorded in issues/chart/form-delivery/forks/signposts.md, Needs, "Operator answers" and "Resolved from those answers"): yes to (1) and (2). The reviewer sentence and the nested-element reading of `broken_labels` are in scope; every "on an N4 yes" and "on a no" clause above resolves to the yes branch.

Correction, 2026-11-12 (A, after the final-shape check):
- Control set: every visible `a[href]`, `button` and `summary` with text inside the chrome root (`JS_CHROME_ROOT`), plus the visible top-level items of the lists `EXPR_HEADER_FIT` already measures (which include a desktop inline nav rendered inside `details.site-menu ul`), deduplicated by element. Visible means `checkVisibility({ checkVisibilityCSS: true })` and a non-empty rect, so a closed phone menu panel and closed nav-group panels drop out by visibility, with no menu exclusion rule. A null chrome root with no visible list reports `label_lines: []`.
- Brand rule for this measure, separate from the phone-header brand rule in `EXPR_PHONE_HEADER`: an anchor that contains `img.site-logo` (the renderer's `{{{logo}}}` output) or whose resolved pathname is `/` is the brand and is not measured. Proven on fixtures: a logo-linked brand, a text-only wordmark linked to `/`, and a separate mark and wordmark beside a CTA.

Leaf-review correction, 2026-11-12 (A, slots/leaf-review-B.md to leaf-review-D.md): the pathname clause applies only to a same-origin anchor to `/` with no query and no hash that is not a top-level item of the measured lists, so a `#contact` CTA, an external-root CTA and a Home nav item stay measured (B,C,D); limit: a CTA outside the lists linking to plain `/` stays unmeasured (D). `broken_labels` keeps its current scope, the top-level nav-list items, so the wider control set never raises a blocking count (D).
- Shape files: `PHONE_HEADER_STUB` and the `header` entry of `STUB_STATE_MEASURE` in `satellite-site-capture.ts` gain `label_lines: []`; `page-measure.d.mts` gains the field; the rendered-review case builder `.claude/hooks/tests/fixtures/unit-outcome/rendered-review/build-review-cases.ts` carries it.
- Fonts: label-lines lists capture-settle in `blocked-by`, consuming its font wait before `measureHeaderFit` and `measurePhoneHeader` read layout, so line counts are taken in the loaded font on real sites. D's dissent, standing: no dependency, prove with local fonts and leave the font case to capture-settle.

From the session signposts (issues/chart/form-delivery/forks/signposts.md, A's picks): 3a, 4a (producer first, intent judgment with the agent, every change to what blocks to the operator: N4), 5a (model-judged proof recorded once, inside the paid budget row N1, with its run limit), 6a.

Exclusions: the settle step and every capture timing change belong to leaf capture-settle. No change to `measuredStateFailures` or `requireMeasuredJudged` in `verify-rendered-review.ts`: `label_lines` is not judged by code and its presence is not checked. No renderer CSS default and no new renderer hook.

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation for this leaf: criteria 1 to 6 are proven by real headless-browser runs through page-measure on synthetic fixture pages in `page-measure.test.ts` and the satellite-site-capture tests; criterion 1 and 5 are bug fixes shown red first. Criterion 7 is a model-judged check: the rubric is a model-facing input, so the reviewer stage is proven by recordings through the existing machinery `bun .claude/workflow/scripts/run-unit-outcome-proof.ts --kind rendered-review --case <case-dir>` (one real `claude -p` session per invocation), replayed by `.claude/workflow/scripts/check-unit-outcome-proof.test.ts`, whose "recording revisions pin the current rubric" test requires every rendered-review recording to be bound to the current rubric bytes. The known-unacceptable case is a new committed case with a wrapped inline bar; the known-acceptable cases are the existing `stub` and `distinct-15`, whose labels are on one line; each existing recording is either re-recorded or re-derived in place under the `re_derived` marker, and a re-derivation is allowed only where the leaf shows the changed rubric lines cannot change that recording's judgment. Order and route: the new case is recorded first; the existing `stub` and `distinct-15` recordings are re-derived where the leaf shows the changed rubric lines cannot change their judgment, otherwise re-recorded; recorder invocations run one at a time, because `run-unit-outcome-proof.ts` uses one mutable consumer at `.temp/proof-34b/consumer` (C,D,B). The new case may extend `.claude/hooks/tests/fixtures/unit-outcome/rendered-review/case-nav-labels.ts`, which supplies the cases' nav labels (D). What stays unproven: a rail-label wrap passing in a live reviewer session (no recorded case carries a rail). Criterion 8 is a text change to model instructions read by the design unit; its observable result is the instruction text the unit receives. Fixtures use synthetic labels, not the client labels quoted in #612 (N6 not consumed).

## Leaf architecture

Owned surfaces: `.claude/skills/_shared/libraries/page-measure.mjs` (`EXPR_HEADER_FIT`, `EXPR_PHONE_HEADER`, a shared label walk, and the list discovery of `EXPR_HEADER_FIT` made a shared snippet used by both expressions; the null-root early return of `EXPR_PHONE_HEADER` carries `label_lines: []`) (D), `page-measure.d.mts`, `page-measure.test.ts`; `.claude/skills/_shared/libraries/satellite-site-capture.ts` (stubs) and its test; `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md` (Step 2 state-capture `header` bullet and the "one rule" line); `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md` (one sentence); `.claude/hooks/tests/fixtures/unit-outcome/rendered-review/` (a new case, `build-review-cases.ts`, the re-recorded or re-derived recordings) and `.claude/workflow/scripts/check-unit-outcome-proof.test.ts` (its case-set expectation, which names the case directories).

Literal interface: `header_fit.label_lines: Array<{ text: string; lines: number }>` on every header capture JSON, phone and desktop shape.

States this change alters and their consumers:
- `header_fit` JSON shape. Consumers: `verify-rendered-review.ts` `measuredStateFailures` (reads named fields only; unchanged); the reviewer rubric (reads the new field); `test-audit-design-impeccable/subroutines/phases/rendered-satellite-variety.md` (`desktop-chrome` state compares PNGs, lists header_fit fields; Open for the plan: whether it should name `label_lines`, without making it judged there).
- `broken_labels` count on labels with nested text: may rise from 0 on existing packages, which `measuredStateFailures` blocks (the N4 (2) part).
- Rubric bytes: every rendered-review recording must be re-bound (see Standing design).
- `measurementIdentity()`: changes with page-measure.mjs and satellite-site-capture.ts, so built networks recapture on rerun and carry the field.

Dependencies: `blocked-by: capture-settle`, for the font wait before header layout reads.
