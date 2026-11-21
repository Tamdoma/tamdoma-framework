# Slot B final check, round 1

**Pick 1 — F1. Distinguish a decoded match position from the source column.** Equal-length blanking preserves the former. It cannot repair the latter. On main, `scanHtml` reports the genuine italic at column 8 in `<p>(&#42;) *leak*</p>`; its opening star is at column 12. In `<p title="(*) *leak*">ok</p>` it also reports column 8; the opening star is at 15. In `_shared/libraries/markdown-leak-walker/index.js`, `collectPatternFindings` adds a decoded index to a raw offset, and `scanAttributes` supplies the start of the attribute name. Smallest correction: specify that blanking preserves the existing diagnostic location for a retained match and uses the unblanked snippet. Use a plain-text fixture for an exact source-column assertion. Do not promise accurate raw-file columns for encoded text or attributes as a result of this change.

**Pick 2 — no defect.**

**Pick 3 — F2. The earliest byte opener can erase visible content.** In `<div data-x="<!--"><b>*bad*</b><!-- real --></div>`, the first opener belongs to the quoted attribute. Taking it through the next closer erases the real italic leak. Main's `scanHtml` currently finds it at column 23. The repo's `parse5.parseFragment` identifies a `div` with attribute value `<!--`, a `b` containing `*bad*`, and one subsequent comment. A similar closer error occurs inside `<pre><!-- </pre> -->*sample*</pre><p>*real*</p>`: `stripBlockedBlocks` stops inside the comment and the walker reports the sample at column 21 as well as the genuine leak at 38. Smallest correction: apply the earliest-opener rule to HTML tokens in their parsing context; skip entire comment nodes and entire excluded elements. Assert that only the visible emphasis survives both cases.

**Pick 3 — F3. Preserve source lines through both kinds of skip.** Main's `stripBlockedBlocks` replaces newlines in a skipped block with spaces. For `<p>one</p>\n<script>\nignored\n</script>\n<!-- a\nb -->\n<p>*real*</p>` (`\n` denotes a newline), `scanHtml` reports line 5; the leak is on line 7. Preserving only the new comment's newlines still fails the pick's line guarantee. Use the original source for locations or preserve newline characters in both skipped ranges. Use that combined case for proof.

**Pick 4 — no defect.**

**Pick 5 — F4. Require the real CLI to finish successfully.** A failed command also “reports no html-comment-leak.” `test/remote-image/run.js` calls `createFixtureRoot` on the dev-build-astro skill alone. The copied script resolves `../../_shared/libraries/markdown-leak-walker` outside that copied skill, where the helper staged nothing. Smallest correction: invoke the checkout CLI resolved from the runner's `sourceDir`, passing the scratch `siteDir` and `distDir`. Assert exit 0 after asserting the emitted notes are absent. The fixture config can import `../../../kit/pattern-build-origin.cjs` from its own location.

**Pick 6 — no defect.**
