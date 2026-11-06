# Parser output may retain whitespace beside removed comments

## Case

On 2026-11-05, check.review B for pinning-postcss-reader found that plan D6 assumed PostCSS declaration values exclude trailing comments in a form suitable for exact keyword comparison. PostCSS removes the comment but leaves a preceding space in `header { position: sticky /* header */; }`, yielding `"sticky "`. The new comparison therefore misses the pin.

## Evidence

Reviewed head: `8b7c83995586c8be20ce199107898ec885076114`.

- `check review-b-parser-boundary: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/pinning-css-parse/pinning-postcss-reader/implementation/check-review-b-parser-boundary-1793875081010-4178925.log` records the installed parser's declaration values.
- `check review-b-inline-comment: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/pinning-css-parse/pinning-postcss-reader/implementation/check-review-b-inline-comment-1793875117036-4186001.log` records the real library's reversed sticky/static outcomes on a scratch package carrying that CSS. Scratch files were cleaned.

Review N1 stays nonblocking because the input is handcrafted, no actual package using the form was established, and that exact scenario is not named in the done-criteria. No test or issue was added.

## Learning

Judge parser normalization from the installed implementation and representative values before using exact keyword comparisons. Removing a comment does not guarantee removal of neighboring whitespace. This is a judgment lesson, not a mechanically detectable fixed-pattern violation. A real package reaching the check with this form would justify a blocking finding.
