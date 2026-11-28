# Brief: word-split-judged

## What

A header word broken mid-word (#863 site 4: "Circulatio / n Notes" at 360px, no overflow, no clip) is refused at design save and at rendered review through the one judge that already decides header fit.

- `page-measure.mjs`: one count helper inside `JS_LABEL_LINES` counts shown header texts with a word whose fragments form more than one line or straddle the right viewport edge (the rule `EXPR_HEADER_FIT` already applies to nav items). Counted texts are the brand (the node set `EXPR_PHONE_HEADER` already builds for `brand_clipped`: the pooled chrome's first anchor, or the package chrome's text outside the site menu) plus every shown chrome control from `labelLineList`'s set and its `shown` and size filters. `EXPR_PHONE_HEADER` returns the count as `broken_labels`; `EXPR_HEADER_FIT` returns the same helper's count as `broken_labels`, its own loop removed.
- `measured-state-failures.ts`: `broken_labels` judged zero at every header width (the line leaves the desktop branch).
- `rendered-satellite-review.md` `header` entry and the `SITE_PACKAGE_HEADER_FIT` line of `SITE_PACKAGE_RULES` (`site-design.ts`) state the rule in the checker's words: a shown header text, brand included, never splits a word across lines at any measured width; the brand inherits `overflow-wrap: anywhere` from its text role and the package's own header CSS resets it; a soft hyphen, `<wbr>` or `hyphens: auto` split counts; a logo-only brand has no text to split; a between-word wrap is not a split.
- The four committed rendered-review cases (`.claude/hooks/tests/fixtures/unit-outcome/rendered-review/{stub,nav-wrap,photo-carry,distinct-15}`) re-capture their committed dist trees through `captureSite`, asserting `broken_labels` zero on every capture before anything is copied; `"stub": true` peer captures, which have no dist tree, gain `broken_labels: 0` as authored stubs (A,C); each case's `recording/files/` mirror, `seeded-files.json` sha256 and bytes, `evidence.json` `re_derived` reason and `rubric_blob` follow. No model call.
- Hand-written phone `header_fit` inputs in `run-fixtures.ts` gain `broken_labels` so each case still reaches the gate it names. (C)

## Why

#863: the save check measures the header since header-fit-at-save, but has no word-split field at phone width, so a mid-word brand break passed save and was found only by the paid rendered review, after build and capture, then repaired one round at a time (the repair allowance spent, `design-blocked` fallout). The break has one right answer a script can read (a word's glyph boxes on two lines), and the desktop measure already reads it for nav items. One count at every width closes the loop at save with the review's own judge.

## Done-criteria

1. A package whose brand breaks mid-word at 360 with no overflow and no clip is refused by the unstubbed save check, exit 1, with a `SITE_PACKAGE_HEADER_FIT` line naming 360 and `broken_labels`; the same package passes the save check before the change. Proof: own test on real prepare output in the `test:homepage-design` lane.
2. The committed fitting package still passes the unstubbed save check. Proof: existing test in `check-site-design-header-fit.test.ts` green.
3. The phone and desktop header measures count word splits with one helper over the brand and shown controls: a mid-word split in the brand or in a shown control (the closed menu's toggle label) counts at a phone width; a between-word wrap, a link inside the closed menu and a logo-only brand do not; the desktop's existing broken nav-item cases still count. Proof: own tests on rendered pages in `page-measure.test.ts`, one deliberate break turning red.
4. The judge refuses `broken_labels` over 0 at every header width and halts a header capture missing `broken_labels` as a recapture at every width. Proof: judge cases on measured JSON in `verify-rendered-review.test.ts`.
5. Every committed rendered-review header capture measured from a dist tree carries a `broken_labels` of 0 from a real `captureSite` run, never a typed value; every capture marked `"stub": true` (a peer with no dist tree) carries `broken_labels: 0` authored the way its other fields are, still marked `"stub": true`; the committed phone-chrome capture contract names `broken_labels` among the fields every judge and peer phone header capture carries; and the recordings replay with their `re_derived` reasons and current `rubric_blob`. Proof: `bun test ./.claude/workflow/scripts/check-unit-outcome-proof.test.ts` green (it is red at b401e29b9c, see design) and `satellite-review-spine.test.ts` green. (A,C)
6. The rubric's `header` entry and the package rules text each state the word-split rule once. Proof: existing rules-context tests green and the diff.
