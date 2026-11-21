# Final-shape check D: dist-checker-truth round 1

Slot D, 2026-11-21, main 2321ad03bc. Checked `forks/contracts.md` section Taken, picks 1 to 6. Paths relative to `.claude/skills/`. DBA = `dev-build-astro`. Every result below is from a command run today. Builds ran in a temp fixture root. No repo file changed. Scratch scripts deleted.

Four defects, all in wording a builder would follow. No pick conflicts with another pick, a signpost or the #764 Not in scope line.

| Pick | Result |
|---|---|
| 1 bracket-run blanking | no defect |
| 2 delete and lesson retirement | no defect |
| 3 single-pass comment skip | D1, D2 |
| 4 no notice | no defect |
| 5 remote-image proof | mechanism holds, D3 |
| 6 split, no blocked-by | D4 |

## Pick 1: no defect

Prototype of the rule as written (blank `(\*+)` and `[\*+]` at equal length for `bold-leak` and `italic-leak` only, snippet from the unblanked string):

- Clean: both Korvat lines, `(**) i (**)`, `[*] a [*]`.
- Still reported with the right index and an unblanked snippet: `(*) *stvarno* (*)` (italic at the real span), `Polje (*) je *obvezno*`, `(\*) da (\*)`, `*(*) obvezno*`, `cijena (*) i **24-hour** tim (*)` (two bold).
- A mismatched pair `(*] a [*)` is not blanked and still reports.

`collectPatternFindings` in `_shared/libraries/markdown-leak-walker/index.js` serves both `scanTextSegments` and `scanAttributes`. Blanking there covers `alt` and `title` with no second edit.

## Pick 2: no defect

- "Every require used only by it" is four: `parseHtml`, `babelParser`, `traverse`, `isExecutableInlineScript`. Each appears only at its require line and inside `hasDataConsentReject` in `DBA/scripts/verify-script-execution.js`.
- Retirement fits the lesson rule's Retire clause (`/home/ivan/.claude/skills/chart-issues/lesson-rule.md`): the line names one mechanism, "the reject-marker scanner", and the leaf removes it. The other `StringLiteral` match in the consent checkers, `referencesAnalyticsConsent` in `DBA/scripts/verify-consent-lifecycle.js`, is a blocking check on a storage key, not a marker advisory. The pattern is not reachable elsewhere.
- The line is at HEAD (`learnings/LESSONS.md:271`). The uncommitted edits on main add three lines after 276 and do not touch it. Precedent for a retire commit: 5d7f27a31b.

## Pick 3: two defects

### D1. "That opener's own closer" is not defined, and the obvious reading passes a visible leak

- parse5 on `<!--><p>**a**</p><!-- x -->` returns visible text `**a**`. Same for `<!--->` and for `<!-- a --!>`. The HTML parser closes a comment at `<!-->`, at `<!--->` and at `--!>`.
- The walker reports that leak today: `scanHtml` gives `bold-leak@1:9`.
- A build that searches for `-->` after the four opener characters skips from `<!-->` to the later `-->` and reports nothing. A blocking gate then passes with visible asterisks.
- parse5 on an unclosed `<!-- a <p>**a**</p>` returns empty text. The browser hides the rest of the file.

Smallest correction, one sentence in pick 3: the closer is the first `-->` found from two characters into the opener, or `--!>`. A comment with no closer runs to end of file. Three fixture lines prove it: `<!-->` and `--!>` each followed by a leak that must report, and an unclosed comment that reports nothing.

### D2. "Source line numbers after a skipped comment stay correct" cannot be met with the blanking the walker has

- `stripBlockedBlocks` replaces a block with `' '.repeat(length)`. Line breaks inside the block are lost.
- Run today: a leak on source line 5 after a three-line `<script>` block reports `bold-leak@2:8`. Same after a three-line `<pre>`. The control with plain lines reports `@5:8`.
- The kit note is 64 lines. A single pass that reuses this blanking for comments shifts every later finding on the page by 63 lines per note.

Smallest correction: the pass blanks each skipped span and keeps its line breaks. One blanking serves comments and strip blocks, so lines after `script`, `style`, `pre` and `code` blocks become correct too. No test asserts a leak line number today (`italic-leak`, `bold-leak` and `html-comment-leak` appear only in the walker's two files), so nothing else moves.

Checked and clear: the fail fixtures carry their comment case as escaped text (`&lt;!-- section: intro --&gt;`), and the one raw comment in a pass fixture has no `>`. Pick 3 changes no fixture verdict.

## Pick 4: no defect

## Pick 5: the mechanism holds, one defect in how the command is named

I built the fixture in a temp root made by `createFixtureRoot`, with `astro.config.mjs` loading `../../../kit/pattern-build-origin.cjs` and listing it under `integrations`.

| Step | Build | Result |
|---|---|---|
| Config as on main | exit 0 | CLI exit 1, `DIST_ROOT_FOREIGN_BUILD`. `USAGE NOTES` count in `dist/index.html`: 9 |
| Kit build-origin wired | exit 0 | Both records written. CLI exit 1, nine `html-comment-leak`, no other reason |
| Plus the two delimiters (lines 232, 295) | exit 0 | `USAGE NOTES` count 0. CLI exit 0, `markdown-leak-dist: ok` |

Both checks are red today and green after the edit. The `createRequire` form of the kit config template and a plain ESM import both build. The repo's site folder gained no file, because the records land in the temp copy.

### D3. The CLI must be the source-tree script, not the fixture copy

- `createFixtureRoot` copies only the `dev-build-astro` folder. `DBA/scripts/verify-markdown-leak.js` requires `../../_shared/libraries/markdown-leak-walker` and reads `_shared/constants/writer-content-attributes.json`.
- Run today: the copy at `<fixture root>/scripts/verify-markdown-leak.js` crashes on the require. `run.js` takes every other path from `fx.fixtureDir`, so a builder will reach for that copy first.

Smallest correction: pick 5 names the script path as resolved from `sourceDir` (`../../scripts/verify-markdown-leak.js`), with the temp site and dist as arguments. `DBA/test/mpa-navigation/run.js` calls its gates the same way through `scriptsDir`.

Optional tightening, not a defect: the second check can assert exit 0, since the built page has no other finding.

## Pick 6: one defect

### D4. "Direct `scanHtml` tests" have no runner

- No package script runs a test under `_shared/libraries/markdown-leak-walker/`. `package.json` lines 105 and 123 run the two `--self-test` commands only, and no script takes `./.claude/skills/_shared/libraries/` as a directory.
- A test file a leaf adds there is run by nothing in `framework:verify`. The reason-name proof would exist and never execute.

Smallest correction that keeps "no blocked-by":

- Each leaf adds its own test file with a distinct name in the walker folder.
- Both leaves add the same script line, a directory-level run of that folder, and the same entry beside `test:sb-markdown-leak` in `framework:verify:rest-b`.
- Identical edits from two leaves merge without conflict, and the second leaf's file is picked up by the directory run.

Supporting fact for the no blocked-by pick: the two leaves edit different functions. Pick 1 lands in `collectPatternFindings`. Pick 3 lands in `stripBlockedBlocks` and `scanHtml`.
