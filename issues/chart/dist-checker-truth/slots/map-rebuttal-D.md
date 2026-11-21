# Rebuttal D: dist-checker-truth merged map

Slot D, 2026-11-21, main 2321ad03bc. Disagreements only. Paths relative to `.claude/skills/` unless they start with `issues/`. DBA = `dev-build-astro`. Every command below was run today on in-memory strings or tracked files. Scratch script deleted.

## Points where slots differ

### 1. #756: delete or DOM presence

My pick changes to delete (A, B).

- The origin leaf's design already decided this. `issues/chart/site-output-signal/forks/consent-ad-signals.md`: "With `ad_signals` absent or false that update grants no ad signal, and nothing more is required, so installed sites without a reject marker or restore call still pass (C, lock 5a)", and "Proof is behaviour, not source patterns". `issues/closed/consent-ad-signals/consent-ad-signals/design.md` rejects "literal prescribed snippet with static checks (E F4: behavioural proof needs no literal pin)".
- On an ads-off site nothing reads the reject marker. The only reader is `CONSENT_REJECT_EXPRESSION`, which runs under `adsOnConsent` only. My DOM line would ask a builder to add an attribute with no consumer on that site. That is the kind of repair #756 objects to.
- If `ad_signals` later turns true, the probe fails `SCRIPT_EXECUTION_CONSENT_REJECT_MISSING` at the moment the marker gains a reader.

One fact the merged O2.1 misses: deleting the function leaves four unused requires, not two. `grep -n "parseHtml\|isExecutableInlineScript"` on `DBA/scripts/verify-script-execution.js` shows `parseHtml` (line 9) and `isExecutableInlineScript` (line 13) used only inside `hasDataConsentReject`. The leaf removes them with the Babel pair.

### 2. Raw comments: comment-aware skip or doc-only

My pick changes to comment-aware skip (A, B), with one condition the merged map does not state (C3 below).

- My reason for doc-only was that the accident is the only detector of old OptimizedImage copies. I measured what that detector protects. A page with the kit note after each image, against the same page without: 12 images, raw +27,612 B, gzip +1,352 B, brotli +920 B. 30 images, gzip +1,727 B, brotli +991 B (`zlib` in node). About 1 KB per page on the wire. Not worth keeping a false finding for.
- B's `bold-leak:alt` fact holds and widens the class I described. `scanHtml` on `<!-- <img src="a.png" alt="**draft**"> -->` returns `html-comment-leak` plus two `bold-leak:alt`. Rules other than the comment rule fire on text no visitor sees.

### 3. Old-copy notice

My pick changes to none (A). It follows from point 2.

- With raw comments skipped, an old copy passes and ships about 1 KB per page (figures above). Nothing fails, so signpost 6a has no finding line to extend.
- B's hint needs a string match for one template's note text inside a shared walker. That is a special case kept for a state with no user harm. 4a.

### 4. #755 width

Two parts.

- Bracket runs: pick unchanged. B's side offers scope only, no counter-evidence. `(**) i (**)` gives two `bold-leak` and `[*] i [*]` gives `italic-leak` today (my map F1.5). Both render as `<strong>` and `<em>` shells in marked, so both have the same no-repair property as `(*)`. The rule is one replace either way.
- Flanking (O1.2): I withdraw it. The merged line "Misses no real leak by construction" is my claim and it is wrong. See C1.

Resulting pick for #755: bracket runs in `()` and `[]`, any run length, blanked at equal length. No flanking.

## Corrections to the merged map

### C1. F1 O1.2 does lose a real finding

- CommonMark example 352: `a*"foo"*` renders `a*&quot;foo&quot;*`. `marked.parseInline('a*"foo"*')` and `marked.parseInline('word*(aside)*')` both return the asterisks unrendered (marked 17.0.6).
- The walker reports `italic-leak` on both today (`scanHtml`: `italic-leak@1:5`, `italic-leak@1:8`). Under O1.2 both go quiet, because the opener is not left-flanking.
- These are emphasis a writer meant and the renderer left as visible asterisks. A visitor sees them. So O1.2 trades a real catch for an unreported false class. The text shape is the same as the trailing footnote pair (`dostava*, povrat*`): letter, asterisk, punctuation. Text cannot tell them apart.
- Record trailing footnote pairs as a known limit beside `5*4*3`. Land nothing until a report.

### C2. F3 Proof names no path that proves the Done when

Both facts in the merged line are true and together they leave a gap.

- `DBA/test/mpa-navigation/` does not render the kit template. `grep -rln "OptimizedImage\|optimized-image"` over its `.astro`, `.js`, `.mjs` and `.json` files outside `dist` returns nothing. A gate run on that build says nothing about #764.
- `DBA/test/remote-image/site/` holds `astro.config.mjs`, `bun.lock`, `package.json` and `src` only. No build record. `assertDistRoot` in `DBA/scripts/lib/dist-dir.js` returns `DIST_ROOT_FOREIGN_BUILD` when either record is absent. So the CLI step in my own map (L3 proof) fails there. I was wrong on that step.
- Working proof: in `DBA/test/remote-image/run.js`, after the build, assert the built `index.html` has no `USAGE NOTES`, and call `scanDist` from `_shared/libraries/markdown-leak-walker` on the dist directory. `scanDist` takes a path and the attributes manifest and checks no build id.
- Interaction with F4: once raw comments are skipped, "no `html-comment-leak`" is true for the old template as well. The red-first check for #764 must be the `USAGE NOTES` string. Otherwise the leaf cannot go red if the comment leaf merges first.

### C3. F4 O4.1 needs a stated scan order, or it turns a failing run into a silent pass

`scanHtml` runs `stripBlockedBlocks` first, then the tag splitter. Comments and strip blocks can each hold the other's opener.

- Comment holds a strip-tag opener. `<!-- use <pre> for samples -->`, then `<p>Our **24-hour** team</p>`, then a real `<pre>x</pre>`. Today: `html-comment-leak@1:1` only. The `bold-leak` is gone, because `stripBlockedBlocks` blanks from the commented `<pre>` to the real `</pre>`. Control without the comment: two `bold-leak`. Same with a commented `<script src>` before an `*italic*` line.
- If the leaf skips comments after block stripping, that case has an opener with no closer left. Skipping to end of file makes the run pass with a real leak in it.
- Strip block holds a comment opener. `<script>var s="<!--";</script>`, a `**24-hour**` line, then a real `<!-- end -->`. Today: two `bold-leak`, correct. If the leaf blanks comments before block stripping, the string opens a comment that runs to the real `-->` and the leak is swallowed.
- So neither order of two regex passes is right. The rule with one right answer is a single left-to-right pass where the earliest opener wins, either `<!--` or a strip-block open tag, and the scan resumes after its own closer.
- B's pitfall covers the second case. The first is missing. The leaf needs both as fixtures, each asserting the real leak by reason name and line.

A wrong order here is worse than today's false finding: a blocking gate that passes with a visible leak.

### C4. F7 "No blocked-by" does not hold between the two walker leaves

- The System view says every walker leaf proves rules by reason name. `selfTest` in `DBA/scripts/verify-markdown-leak.js` compares exit codes only, so that proof form does not exist yet.
- The asterisk leaf and the comment leaf both need it, both edit `collectPatternFindings` or `scanTextSegments` in `_shared/libraries/markdown-leak-walker/index.js`, and both add lines to the same pass and fail fixtures.
- The second to land writes its proof against the first one's reason-name check. That is consumed output. Put the reason-name check in the asterisk leaf (#755 has the seed and is first by report) and block the comment leaf on it.
- The comment leaf is its own outcome, as B says. It is not needed for #764's Done when (C2), so it should not sit under #764 as a done-criterion.

## Net position after rebuttal

| Point | Pick now |
|---|---|
| #755 | Bracket runs in `()` and `[]`, any length. No flanking. Reason-name proof lands here. |
| #756 | Delete the function, the print and four requires. |
| #764 | Two delimiters. Proof in `remote-image/run.js` through `scanDist`, red on `USAGE NOTES`. |
| Raw comments | Skip whole, single pass, earliest opener wins. Blocked by the #755 leaf. |
| Old copies | No notice. |
