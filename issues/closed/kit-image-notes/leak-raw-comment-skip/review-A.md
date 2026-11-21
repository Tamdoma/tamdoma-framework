# Review A: leak-raw-comment-skip

Slot A, check.review, 2026-11-21 (blind; B's review not read).

Base: `0ad50a0d057b61d2c7ca1663b407873dfd9bf058`. Reviewed head: `fd32b1571d5e845a710e39bd8b4a4daa790a93f0` (`6d573fbe4` tests + `fd32b1571` implementation/doc).

## Verified

- Criterion coverage: all 6 done-criteria have planned proofs; report cites green `raw-comments-green` (6/6), `sb-markdown-leak-after` (19 findings, baseline), `sb-pitch-markdown-leak-after` (11), criterion-6 grep, `mpa-navigation-after` (markdown-leak=pass on a real build), and `akrogon verify` green receipt on the head. Order rule kept (tests committed at `6d573fbe4` before product code at `fd32b1571`). `src/test-files.ts` does not exist in this repo, so the trailer rule binds nothing; no existing test file changed anyway.
- Boundary spot-checks on head (own probe, not recorded proof): `<!-- <!-- --> -->` → `html-comment-leak@1:15` correct; `<!--c-->*i*<!--d--><b>**b**</b>` → `italic-leak`,`bold-leak` correct; CRLF `<pre>` skip keeps line count (`bold-leak@4:4`).
- Doc page for the changed behavior is `markdown-leak-walker.md`; read it live and verified each new claim except the one named under Fix 1. No `AREA.md` in the diff; no AREA/doc pointer names the walker's skip behavior (`grep markdown-leak` in `.claude/skills/AREA.md`, `docs/reference-index.md` → none).
- Equivalences checked vs base: `<textarea>`, `<xmp>`, `<plaintext>` content and `<img>` inside them unchanged in outcome; manufactured nodes (no `sourceCodeLocation`) are descended, matching the old regex which only saw real tags; `escapeRegExp` still used by `LEXEME_RULES`/`scanAttributes`.

## Findings

### Fix 1 — unclosed `script`/`style` at EOF is not skipped; its content is scanned and falsely flagged

- Actual realistic source: a malformed dist page where a template emits `<script>` (e.g. `<script type="application/ld+json">` or inline JS) or `<style>` with no closing tag before EOF — a writer template bug class identical in kind to the `<!--` boundary bugs this leaf fixes (#764 source class: authored markup the tokenizer reads one way and a byte/regex scan reads another).
- Mechanism: parse5 gives an EOF-unclosed raw-text element a degenerate `sourceCodeLocation` of `[startOffset, startOffset]` (verified: `<script>x **a**` → `[0,0]`, `pre<script>x **a**` → `[3,3]`; non-rawtext unclosed elements like `<pre>` get the full span to EOF). The new `stripBlockedBlocks` pushes that zero-length span, so none of the script content is blanked.
- Consequence today on head: `scanHtml` on `<script type="application/ld+json">{"a":"**b**"}` (unclosed) reports `bold-leak` ×2 — a false positive of exactly the class this leaf exists to stop; `<style>.a{content:"**"}` unclosed reports `bold-leak`. The pass fixture's green verdict relies on `**` inside `ld+json` scripts not being scanned.
- Criterion hit: criterion 6 — the delivered Contract claim "excluded elements are skipped whole, with boundaries as HTML tokenization sets them, so text inside them is never scanned" is false for this input class (design: comment and element boundaries follow HTML tokenization; at tokenizer level the unclosed raw-text element swallows the rest of the file).
- Direction (advisory): when `blockPredicate` matches an element whose `sourceCodeLocation` is degenerate (`startOffset === endOffset`), parse5's marker for an unclosed raw-text element, skip from `startOffset` to end of file rather than the empty span.

### Nits

- Nit 1: `shouldStripBlock`'s second argument changed shape (raw attribute string → parse5 `attrs` array) while the doc still says `attributes`. No caller today passes a custom predicate (only the exported default, which ignores the argument), and the design names the predicate signature only. Deferred because there is no concrete consumer harmed today; promoted to a Fix if any future caller passes a predicate that reads the second argument as a string.
- Nit 2: `stripBlockedBlocks`' local `const document` shadows the conventional DOM global name; cosmetic only, no consequence.

## Verdict

`fix` — one Fix (unclosed raw-text element at EOF contradicts the criterion-6 claim), two Nits.
