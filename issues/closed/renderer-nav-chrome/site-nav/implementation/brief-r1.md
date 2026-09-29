# Brief R1: repair review-B F1 + N5 (doc wording only, no behavior change)

## 1. Goal

Repair finding F1 from `review-B.md` (review doc misstates the scrolled rule
for static sites) and nit N5 (stale runner comment). Prose-only repair; the
implementation and tests are already correct.

## 2. Numbered acceptance criteria

1. `test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md`
   step 2 `scrolled` rule reads behaviour-aware: `pinned_visible` false fails
   only on pinned/pinned-bar sites; static sites expect `pinned_visible`
   false with `anchor_covered` false. Exact replacement text is in section 4.
2. `dev-render-satellite/test/site-nav-e2e-run.ts` comment above the
   `cap.overflow_x` assert describes the container-bound comparison (not the
   ul rect). Exact replacement text is in section 4.
3. No other file is touched (`git status` shows exactly these two paths).
4. Section 7 command passes.

## 3. Read-first list

- Finding F1 + N5 in `/home/ivan/Work/infra/tamdoma/framework/issues/open/renderer-nav-chrome/site-nav/review-B.md`
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md`
  (step 2 state-capture rules, ~line 74)
- `.claude/skills/dev-render-satellite/test/site-nav-e2e-run.ts` (comment above
  the `cap.overflow_x` assert, ~line 545)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Binding fact (do not re-derive): the implementation reports
  `pinned_visible: false` for static sites because no pinned element exists
  (`page-measure.mjs` `covered()`/`EXPR_SCROLLED_STATE`), and the e2e asserts
  `pinned_visible === (behaviour !== "static")`. The doc must match that.

## 4. Change list and needed interfaces

Files (owned paths; nothing else):

- EDIT `test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md`:
  old: `` `scrolled` (the longest page at 1440, measured `scrolled`): `pinned_visible` false or `anchor_covered` true. ``
  new: `` `scrolled` (the longest page at 1440, measured `scrolled`): `anchor_covered` true, or `pinned_visible` false on a pinned/pinned-bar site (static sites have no pinned surface, so they expect `pinned_visible` false). ``
- EDIT `dev-render-satellite/test/site-nav-e2e-run.ts`: replace the two-line
  comment starting `// Honest overflow: header_fit.overflow_px compares links
  to the ul's own` with:
  `// Honest overflow: header_fit.overflow_px compares link content rects to`
  `// the header container rect; the page-level scrollWidth delta on` (keep
  the following existing line(s) of that comment intact — read them first and
  preserve their meaning).

No interfaces. Chunks that must land first: none. Shared test resources: none.
Consumed output: none.

## 5. Do-not, reasons and exceptions

1. Do not change any code, test assertion, schema, or fixture; prose and one
   comment only. Reason: the implementation is already correct; any behavior
   delta would invalidate the reviewed head's green battery. Exception: none.
2. Do not reword beyond the replacements in section 4. Reason: minimal diff,
   exact reviewability. Exception: none.
3. Do not touch any other file. Reason: single-finding repair. Exception: none.
4. On any conflict between this brief and the live files, return a mismatch
   naming the requirement, the actual text, and the smallest brief correction
   instead of improvising. Exception: a revised brief from B authorizing the
   change.

Reasons restated: this repair is two wordings; anything wider is out of scope;
mismatches go back to B.

## 6. Ordered steps

1. Apply the doc replacement (criterion 1); re-read the sentence in place.
2. Apply the comment replacement (criterion 2); re-read it in place.
3. `git status --porcelain` shows exactly the two owned paths (criterion 3).
4. Section 7 command (criterion 4).

Advisory size: about 2 files, under 6 turns.

## 7. Commands

Only this changed-test command (base supplied):

```bash
export AKROGON_BASE=e159f17eb62d5208b2faabed85d9dc70744f4c13
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-4 hold. Paste `git status`, the two edited hunks
(`git diff --stat` + the sentence/comment text), and section 7 results.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
