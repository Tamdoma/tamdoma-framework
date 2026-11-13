# review-A: label-lines

Base b0af6392815c5a48566cdb238d8aacf0ceddc851. Reviewed head f928b45f8ce3e6411a70f023f6557efcfddbff43.

## Scope read

- Product diff: `page-measure.mjs` (JS_HEADER_LISTS, JS_LABEL_LINES, both header evals), `page-measure.d.mts`, `satellite-site-capture.ts` stubs, rubric `rendered-satellite-review.md` (header bullet and line 77), `site-design.md` sentence.
- Proof diff: page-measure.test.ts label-lines block and shape updates, package-desktop-nav and satellite-site-capture shape updates, design-instructions C8 test, check-unit-outcome-proof case set and nav-wrap test, nav-wrap builder branch and case, stub and distinct-15 re-derivation, nav-wrap recording.
- Contracts: `verify-rendered-review.ts` reads `broken_labels`, `brand_clipped`, `overflow_x_px` and other named fields only (lines 227–289). It does not read or require `label_lines`, as design line 37 requires. `rendered-satellite-variety.md` is unchanged (plan D12, design line 50 left it open).

## Verification

- `akrogon verify` on f928b45f8c: `verify leaf f928b45f8ce3e6411a70f023f6557efcfddbff43: green` (report.md, Verify).
- C1–C6: 64 pass, 0 fail on 4b15e22926. C8: 20 pass on 4b15e22926. Later commits touch only rendered-review fixtures and the builder, which are not inputs of those tests. C7: 38 pass on the f928b45f8c tree. Log paths are in report.md.
- At planning, deliberate violation edits V1b, V2–V7, V9 and V10 each turned the criterion tests red (implementation/ logs).
- C7 recording: `site-review.json` fails only `/` 1024 `header`, with one `design` finding naming all four wrapped labels. Stub and distinct-15 keep `pass` under replay.

## Criterion trace

1. Desktop list (nested span) and the all-fit `[]`: `labelLineList` over the chrome-root controls plus list items. The tests cover it.
2. Phone CTA: EXPR_PHONE_HEADER computes `label_lines` before the null-root return. Both shapes carry it.
3. Brand rule: `isBrand`. A logo anchor, or a same-origin `/` with no query or hash that is not a list item, is the brand. `#contact`, an external root and a Home list item stay listed. Closed panels drop out through `shown`.
4. Icon-only (empty text) is skipped. `<br>` adds a space, and line count comes from rects. U+00AD is stripped. Mixed sizes share a line through the centre rule.
5. `broken_labels` keeps its list-item scope (`links`) and reads nested text through `labelLines().words`. A between-word wrap leaves every word on one line.
6. Both stubs carry `label_lines: []`.
7. Nav-wrap recorded fail with a design finding. The existing cases were re-derived (D10) and keep their results.
8. The site-design sentence is present, and the C8 test checks the rendered instructions.

## Paid-run audit

Grant: at most 4 recorder invocations. Count line in report.md: 1 of 4. The leaf folder has one `check-rec-*` log (rec-nav-wrap-1). `issues/timings.jsonl` has one check_start/check_end pair for run 9165e748, exit 0, 82230 ms. The counts match, and no paid activity is unexplained.

## Docs

The affected agent docs are the rubric and the site-design unit, and both changed. The diff changes no AREA.md. No human doc names `header_fit` fields.

## Findings

No Fix.

Nits:
- N1. The nav-wrap `build-record` keeps the stub `dist_tree_hash` (report, Known limitations). No consumer reads it for the nav-wrap case today. A consumer that compares it against the real dist would promote it to a Fix.
- N2. Distinct-15 measures `form: none` at 1024 on every site, yet its recording passes those entries. This predates the leaf and does not come from its diff. A follow-up issue with the recorded entries would act on it. It stays outside this leaf.

## Verdict

ready
