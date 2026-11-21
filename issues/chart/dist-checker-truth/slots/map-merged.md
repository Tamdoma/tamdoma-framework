# Merged map: dist-checker-truth

Sources: slots/map-A.md, slots/map-B.md, slots/map-D.md (2026-11-21, framework main 2321ad03bc; the files below are unchanged since 1102819a59, D). Paths relative to `.claude/skills/`. DBA = `dev-build-astro`.

## System view

- Every false finding here sits where output text cannot carry the producer's intent: an escaped asterisk, a handler bound by any means, a comment's visibility (D S1). Two of three give the builder no repair, so they become residue at every finalize (A, D S2).
- The leak self-test compares exit codes only; a narrowing that kills a rule stays green (B F1, D F1.6). Every walker leaf must prove rules by reason name.

## F1 #755 literal asterisks

- Producer is correct: `mdInline()`/`md()` render through `marked`; `\*` renders `*`; unescaped `(*)…(*)` renders `(<em>)…(</em>)` (B, D F1.3, marked 17.0.6 and markdown-it 15.0.2 run 2026-11-21).
- CommonMark 0.31.2 §6.2 flanking makes `(*)` both left- and right-flanking, so flanking alone keeps the reported finding (A,B,D).
- Options:
  - O1.1 Bracket-run marker: an asterisk run that is the whole content of a `()` or `[]` pair is blanked with equal-length spaces before matching, for every rule (D; A for `(*)`/`[*]`; B for exact `(*)` only). Clears both Korvat lines, `[*]`, `(**)`. Misses only a source that used `(*)` as a delimiter; an unrendered escaped `(\*)` still reports (D verified).
  - O1.2 CommonMark flanking on `italic-leak`: opener left-flanking, closer right-flanking (D). Clears trailing footnote pairs `dostava*, povrat*`, `dostava*/povrat*`. Misses no real leak by construction: text a CommonMark renderer would not emphasize is not unrendered emphasis. Cost: Unicode punctuation classes with the `u` flag or a predicate per candidate. Not reported by Korvat; inside the seed's Expected behavior ("required-field or footnote marker").
  - Rejected (A,B,D): letter/digit inside both ends (misses `*"now"*`, `*(aside)*`); per-site sanction; producer entity encoding (`decodeEntities` erases it, the fail fixture already treats `&#42;&#42;` as a leak); a paired bold rule (loses cut-off `**24-hour`, D F1.8). Rejected (D): source-aware mapping (new mechanism, 4a).
- Where B and D differ: `(**)` (B keeps bold unchanged, Q1; D blanks it); O1.2 (B silent, D picks).
- Pitfalls: a marker must not consume a neighbouring real pair; fixture `(*) *stvarno* (*)` must report the real span by reason and position (B, D). Blanking by deletion shifts columns; use equal length (D R1.3). Pitch gate shares the walker; run `test:sb-pitch-markdown-leak` (B, D R1.2). Known residual limit `5*4*3` recorded in `markdown-leak-walker.md` (D R1.4).

## F2 #756 reject marker

- `hasDataConsentReject` (DBA/scripts/verify-script-execution.js) parses inline scripts with Babel and accepts only `StringLiteral === 'data-consent-reject'`; review-only stderr line; skipped under `--base-url` (A,B,D).
- It prints on the framework's own passing fixtures: all ten ads-on fixtures under DBA/test/consent-ad-signals/ and the emdash simple-banner fixture wire `closest('[data-consent-reject]')` (D F2.2). Already a recorded Judgment Nit: `learnings/history/2026-11-18-nonblocking-wiring-advisory-vs-runtime.md`, LESSONS.md line for 2026-11-18 (D). #756 is the promotion evidence it asked for.
- Origin: added in `issues/closed/consent-ad-signals/consent-ad-signals/implementation/brief-4.md`; that leaf's design rejected "literal prescribed snippet with static checks" and lock 5a lets an ads-off installed banner without a reject marker pass (A, B).
- Coverage: ads on, the probe clicks `[data-consent-reject]` and the reject and reject_saved cases fail a missing or dead control (A,B,D). Ads off, nothing looks at the reject control except this line (B, D F2.3).
- Unguarded Babel parse can throw before the gate writes its report (D F2.7, review-A N1). `babelParser`/`traverse` are used nowhere else in the file (B, D F2.8).
- Options:
  - O2.1 Delete the function, the print and the Babel imports (A,B). Gives up any signal of a missing reject control on ads-off pages.
  - O2.2 Replace with a DOM presence query: any built HTML file holds an element matching `[data-consent-reject]`, one selector constant shared with `CONSENT_REJECT_EXPRESSION`; line text unchanged and now literally true; exit codes unchanged (D O2.1; B named it as the variant if a missing-control advisory is wanted, Q2). Removes Babel and the crash path. Prints on fixtures and installed ads-off banners that truly lack the marker (D R2.1); the builder can repair those by adding the attribute.
  - Rejected (A,B,D): widen the literal form list (endless forms, D F2.4); click reject on ads-off (new blocker, against lock 5a). Deferred (D): move the check into verify-consent-lifecycle.js under its own code (edits delivered prose of recorded families).
- Pitfall: the token `CONSENT_LIFECYCLE_OPEN` reads like a halt on a passing gate (D F2.9); renaming needs prose edits, keep it (D Q3).

## F3 #764 kit notes

- Kit template still has `<!--` on main; Decision 1 was applied only in Buffalo (`61909e327`, two delimiter lines; its 134 dist files hold no comment) (B, D F3.1, F3.4).
- `{/* */}` is safe: braces, JSX-like examples and an apostrophe, no `*/`, no backtick; `@astrojs/compiler-rs` (Astro 7.3.3) compiles the edit with no diagnostics and drops the notes (B, D F3.3). A future `*/` would break every copying build; `test:remote-image` builds the real kit file and catches it (D R3.1).
- Keep the lead agent's pick unchanged (A,B,D).
- Proof: `test:remote-image` (DBA/test/remote-image/run.js) builds a fixture page importing the kit file. The gate CLI's `lib/dist-dir.js` `assertDistRoot` requires matching `.build-origin.json` and published build ids, which the remote-image site lacks; mpa-navigation's site carries a build-origin integration and runs the gate on its build (B; A checked `assertDistRoot` and mpa-navigation/run.js).
- Record only: other kit bodies with HTML comments, `pattern-layout-template.astro` 19, `pattern-page-template.astro` 8, `emdash/pattern-emdash-layout.astro` 10, `pattern-island-component-template.svelte` 3 (A,B,D). Builders rewrite layouts; OptimizedImage is the one near-verbatim copy (D F3.8).

## F4 raw comments in the walker

- `markdown-leak-walker.md` Contract says raw comments are skipped by the tag splitter; `/<[^>]*>/` ends a raw comment at its first inner `>`, so the rest is scanned as text (A,B,D). Further false findings from two tracked fixtures: `DBA/scripts/fixtures/verify-404/comment-only-noindex/dist/404.html` and `dev-cf-workers-deploy/test/fixtures/unchanged-output/20-commented-redirect/candidate/dist/offer-b/index.html`, and a fake `bold-leak:alt` from an example image inside a comment (B). Astro and Svelte markers pass today (B, D F4.2).
- Options:
  - O4.1 Comment-aware scanning: a raw `<!-- … -->` is markup and skipped whole, as the contract states; escaped `&lt;!--` in visible text and attributes stays flagged; source lines preserved (A,B). Old OptimizedImage copies then pass silently.
  - O4.2 No code change; correct the doc sentence to what the code does (D). Keeps the accidental `>` detection as the only signal of old OptimizedImage copies and shipped kit layout notes.
  - Rejected (A,B,D): flag every raw comment (new check, seed Not in scope).
- Pitfalls: a literal `<!--` inside a quoted attribute or script must not swallow later content (B); scripts/style/pre/code stay excluded; a real leak right after a multiline comment keeps its line (B). Don't whitelist Astro marker strings (B).

## F5 old copies (depends on F4)

- Under O4.1 no finding remains on an old copy. Options: no notice (A); a nonblocking hint printed once when the emitted comment is positively the old USAGE NOTES block (B); rely on the existing finding (D, only under O4.2). D: a byte-compare line as in browser-gate-cost recopy-line does not fit an adapted copy at a varying path (F3.7); "re-copy" text would erase local wording (O3.8).

## F6 Recording families

No re-record (A,B,D), provided no leaf edits delivered prose: `consent-lifecycle.md`, `post-build-gate.md`, `component-build.md`, `prohibitions.md`, `build-verify.md` (D). Walker files and the kit note text appear in no recording; gate-route-binding records gate commands only (B, D F5).

## F7 Overlap and split

- No consumed-output dependency or file overlap with open work (A,B,D).
- Outcomes: #755 walker markers; #756 reject check; #764 kit notes; F4 walker comments (B: own outcome; A: under #764; D: none). No blocked-by (A,B,D).

## Points where slots differ

1. #756: delete (A,B) or DOM presence (D).
2. Raw comments: comment-aware skip (A,B) or doc-only (D).
3. Old-copy notice: none (A), hint (B), existing finding (D).
4. #755 width: `(*)` only (B), bracket runs incl. `(**)` and `[*]` (A for single, D), plus flanking (D).
