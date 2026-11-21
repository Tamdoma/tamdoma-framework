# Brief: leak-raw-comment-skip

## What

The markdown leak walker (`.claude/skills/_shared/libraries/markdown-leak-walker/index.js`) skips each real HTML comment and each excluded element (`script`, `style`, `pre`, `code`) whole, with boundaries as HTML tokenization sets them, so text inside them is never scanned, while escaped comment text in visible text and writer-content attributes is still flagged. Every skipped span keeps its line breaks. `markdown-leak-walker.md` states the rule. A walker test file and the `test:markdown-leak-walker` package script prove it.

## Why

The walker's contract says raw comments are skipped, but its tag splitter ends a comment at the first `>` inside it and scans the rest as page text. That produced the `html-comment-leak` findings on the kit OptimizedImage notes (#764), and the same false class fires on tracked framework fixtures and turns example markup inside comments into fake `bold-leak` findings. Skipped blocks also lose their line breaks today, so later findings report the wrong line.

## Done-criteria

1. Direct `scanHtml` calls return no finding for: `<img src="a.jpg"><!--` + newline + `  USAGE NOTES: <OptimizedImage src={x} />` + newline + `-->`; `<!-- <img src="a.png" alt="**draft**"> -->`; and the files `.claude/skills/dev-build-astro/scripts/fixtures/verify-404/comment-only-noindex/dist/404.html` and `.claude/skills/dev-cf-workers-deploy/test/fixtures/unchanged-output/20-commented-redirect/candidate/dist/offer-b/index.html`. Red on main. Proof: the leaf's own test. (A,B,D)
2. Escaped comment text is still flagged: `<p>&lt;!-- note --&gt;</p>` gives `html-comment-leak`, and so does `&lt;!--` inside an `alt` attribute. Entities are decoded once: `<p>&amp;lt;!--</p>` and `<img alt="&amp;lt;!--">` give no finding, as on main. (B F4)
3. Boundaries follow HTML, each case asserting the real leak by rule name: `<!-- use <pre> for samples --><p>Our **24-hour** team</p><pre>x</pre>` gives `bold-leak`; `<script>var s="<!--";</script><p>**24-hour**</p><!-- end -->` gives `bold-leak`; `<div data-x="<!--"><b>*bad*</b><!-- real --></div>` gives `italic-leak`; `<pre><!-- </pre> -->*sample*</pre><p>*real*</p>` gives exactly one `italic-leak`, for `*real*`; `<!--><p>**a**</p><!-- x -->`, `<!---><p>**a**</p>` and `<!-- a --!><p>**a**</p>` each give `bold-leak`; (B F4) an unclosed `<!-- a <p>**a**</p>` gives no finding.
4. Source lines survive skips: for `<p>one</p>` newline `<script>` newline `ignored` newline `</script>` newline `<!-- a` newline `b -->` newline `<p>*real*</p>`, the `italic-leak` reports line 7.
5. Both leak gate wrappers keep their fixture verdicts: pass fixture exit 0, fail fixture exit 1 with its current findings, empty and missing dist exit 1. (B F2, D X1)
6. `markdown-leak-walker.md` Contract states that raw comments and excluded elements are skipped whole by HTML boundaries and that escaped comment text is flagged.
