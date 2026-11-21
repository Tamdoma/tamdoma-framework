# Brief: bracket-asterisk-markers

## What

In `.claude/skills/_shared/libraries/markdown-leak-walker/index.js`, an asterisk run of any length that is the whole content of a `()` or `[]` pair (`(*)`, `[*]`, `(**)`) is a literal marker: it is blanked with equal-length spaces in the text the emphasis rules match, while each retained finding keeps its current reported location and an unblanked snippet. `markdown-leak-walker.md` states the rule and records the known limits. A walker test file and the `test:markdown-leak-walker` package script prove it.

## Why

`markdown-leak-dist` blocks finalize on a correct page whose statutory withdrawal form shows two `(*)` required-field markers on one line (#755): the italic rule reads the text between them as unrendered emphasis. CommonMark itself would treat the pair as emphasis, so only a marker rule removes the false finding, and the builder has no source-side repair.

## Done-criteria

1. Direct `scanHtml` calls return no finding for `<li>Ovime izjavljujem/izjavljujemo (*) da jednostrano raskidam/raskidamo (*) ugovor</li>`, `<li>Datum narudžbe (*)/primitka (*)</li>`, `<p>[*] a [*]</p>` and `<p>(**) i (**)</p>`, for the same lines with the star written `&#42;`, and for `(*) a (*)` inside an `alt` attribute listed in `_shared/constants/writer-content-attributes.json`. Red on main. Proof: the leaf's own test. (A,B,D)
2. Real leaks still report by rule name: `<p>(*) *stvarno* (*)</p>` gives exactly one `italic-leak`, at line 1 column 8 (the opening star of `*stvarno*`), whose snippet shows the literal markers unblanked, `(*) *stvarno* (*)`; (B F3) `<p>Polje (*) je *obvezno*</p>` gives `italic-leak`; `<p>(\*) da (\*)</p>` gives `italic-leak`; `<p>cijena (*) i **24-hour** tim (*)</p>` gives `bold-leak` and no `italic-leak`; `<p>(*] a [*)</p>` gives `italic-leak`; `<p>[*](/info)</p>` gives `markdown-link-leak`. On a plain-text line, a retained finding's line and column equal main's for the same input. Proof: same test; removing the blanking turns criterion 1 red and dropping the italic rule turns this criterion red.
3. Both leak gate wrappers keep their fixture verdicts: pass fixture exit 0, fail fixture exit 1 with its current findings, empty and missing dist exit 1. (B F2, D X1)
4. `markdown-leak-walker.md` Contract states the bracket-marker rule and names as known limits trailing footnote pairs such as `dostava*, povrat*` and arithmetic such as `5*4*3`, which still report.
