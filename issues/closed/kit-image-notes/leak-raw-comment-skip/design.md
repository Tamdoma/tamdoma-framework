# Design: leak-raw-comment-skip

## Binding decisions, verbatim

### Signposts (forks/signposts.md; A's picks under full autopilot, not operator words)

Questions:
3. "Decisions (lead agent, delegated)" headings (#748 to #754, #757, #760, #764). 3a ordinary forks with the lead agent's pick as the starting recommendation, kept unless main, a lock or question 4 contradicts it. 3b treat them as locks. Steers extraction, composition, assembly and browser-gate charts.
4. Where fixes sit. 4a fix the producer of the wrong state or the false check itself; no new acceptance path, gate or fallback unless a lock names it or nothing else catches the failure. 4b add an acceptance path per false positive. Steers #772, #762 and every checker leaf.
5. Proof and split. 5a recordings and synthetic fixtures; recorded evidence stays tied to the inputs it captured and changed behavior is proven separately; a paid re-record only when a leaf changes a model-facing input, under an operator-approved grant, one re-record leaf per recording family when several leaves change its inputs; deterministic work split from re-record work; one leaf per independently checkable outcome; blocked-by only on consumed output. 5b fresh live runs, one leaf per seed. Steers grants, the needs sheet and leaf split.
6. Consumers. 6a consumer repos are evidence, never edited; no migration of deployed sites; a producer that changes a field makes its consumer fail loud with no old-shape fallback, and a kit-file change's finding line names the re-copy. 6b leaves carry migrations. Steers every producer and kit leaf.

A's picks under full autopilot (signposts: A), 2026-11-20, not operator words:
- 3a, bounded by 4a: a lead-agent pick that adds a check is kept only when nothing else catches that failure (D Q3 O2). Reason: removing over adding. Rejected 3b.
- 4a. Reason: removing over adding; #772 and #762 both have a producer-side fix (D P4, C P4). Rejected 4b.
- 5a, with re-records batched per recording family behind the leaves that change its inputs (D Q2 O2, C Q8 8a), and recorded evidence tied to its captured inputs (B Q1 O1). Reason: price and speed; six earlier charts already wait on paid grants. Rejected 5b.
- 6a. Reason: consumer repos are outside the destination; migrations are unasked scope. Rejected 6b.
Hard limits: no edit in any consumer repo; no live mutating outside call (Cloudflare, registrars, Lens, hosting ledger) without a grant on a throwaway target; no paid DataForSEO call; paid model runs only inside an operator-approved leaf grant; recordings are re-recorded, never hand-patched; no real client review text or reviewer names in fixtures.

### Chart fork: forks/contracts.md (A's picks under full autopilot, not operator words)

Question:

Round 1, presented in A's terminal 2026-11-21 under full autopilot.

1. When is a `*` in page text a real character and not leftover markdown? 1a (recommended) an asterisk run that is the whole content of a `()` or `[]` pair (`(*)`, `[*]`, `(**)`) is a literal marker, blanked at equal length for matching only. 1b exact `(*)` only plus CommonMark flanking on italic-leak.
2. What happens to the "lacks data-consent-reject marker" line? 2a (recommended) delete `hasDataConsentReject`, its print and its now-unused requires, and retire the 2026-11-18 lesson. 2b replace it with a static DOM presence query.
3. Should the leak walker skip real HTML comments? 3a (recommended) one left-to-right pass where the earliest opener (raw comment or strip-block tag) wins and the scan resumes after its own closer. 3b doc-only correction.
4. How does a site with the old OptimizedImage copy learn? 4a (recommended) no notice. 4b one nonblocking hint on the recognized old block.
5. How is the kit change proven? 5a (recommended) `test:remote-image` build, red-first on `USAGE NOTES`, then the real `verify-markdown-leak.js` CLI with the fixture wired to the kit build-origin integration. 5b `scanDist` directly.
6. Split? 6a (recommended) four leaves, three standalone issues, no blocked-by, no re-record.

Taken:

A's picks under full autopilot, 2026-11-21, not operator words: 1a 2a 3a 4a 5a 6a.

1. 1a. An asterisk run of any length that is the whole content of a `()` or `[]` pair is a literal marker: blanked with equal-length spaces in the text the emphasis rules match, while finding positions and snippets come from the unblanked decoded text. No flanking rule. Trailing footnote pairs (`dostava*, povrat*`) and `5*4*3` are recorded in `markdown-leak-walker.md` as known limits. Signpost: 4a (fix the false check). Rejected 1b: flanking silences real leaks (D C1). Standing dissent: B prefers flanking for trailing footnotes and keeping the reservation to italic `(*)`.
2. 2a. Delete `hasDataConsentReject`, the `CONSENT_LIFECYCLE_OPEN` print that calls it, and every require used only by it. The leaf retires the LESSONS.md 2026-11-18 line and appends `Applied` to its history file in the same diff (lesson rule Retire). Signpost: 4a (removing over adding; the probe already catches the failure where a reader exists). Rejected 2b: asks ad-free sites for an attribute nothing reads, against lock 5a. No standing dissent (D changed to 2a).
3. 3a. Raw comments are skipped whole by one left-to-right pass where the earliest opener among `<!--` and the strip-block open tags wins and scanning resumes after that opener's own closer; source line numbers after a skipped comment stay correct; escaped comment text in visible text and writer-content attributes stays flagged. `markdown-leak-walker.md` states the rule. Signpost: 4a. Rejected 3b: keeps false findings that block unrelated gates. No standing dissent (D changed to 3a).
4. 4a. No notice. Signpost 6a's re-copy line attaches to a finding; none remains, and the old notes are invisible bytes. Rejected 4b: one template's text matched inside a shared walker (4a). Standing dissent: B prefers 4b.
5. 5a. The lead agent's decision 1 is kept: the trailing USAGE NOTES delimiters become `{/*` and `*/}`, text inside unchanged. Proof in `dev-build-astro/test/remote-image/run.js`: after the existing build, the built HTML holds no `USAGE NOTES` (red first), and `verify-markdown-leak.js <site> --dist-root <dist>` reports no `html-comment-leak`, with the fixture site's config using `kit/pattern-build-origin.cjs` so the CLI accepts the build. Rejected 5b: does not run the command the Done when names. Signpost: 5a.
6. 6a. Issues and leaves: `leak-literal-markers/bracket-asterisk-markers` (#755); `consent-reject-pin/reject-literal-removal` (#756); `kit-image-notes/image-notes-astro-comment` and `kit-image-notes/leak-raw-comment-skip` (#764). No blocked-by: each walker leaf writes its own reason-name tests with direct `scanHtml` calls, which is test input, not machinery. No re-record; no leaf edits `consent-lifecycle.md`, `post-build-gate.md`, `component-build.md`, `prohibitions.md` or `build-verify.md`. Rejected: D's blocked-by of the comment leaf on the asterisk leaf (file overlap only, signpost 5a).

Correction 2026-11-21, A (slots/final-check-B.md, slots/final-check-D.md; restatements of picks 1, 3, 5 and 6 with the mechanisms made exact, no pick changed):

- Pick 1: blanking keeps each retained finding's existing reported location and uses the unblanked snippet (B F1). The leaf promises no new column accuracy for entity-encoded text or attributes; exact-column assertions use plain-text fixtures. Blanking sits in `collectPatternFindings`, so text and writer-content attributes share it (D).
- Pick 3: comment and excluded-element boundaries follow HTML tokenization, not byte search. A `<!--` inside a quoted attribute value or inside an excluded element opens nothing (B F2). A comment ends where the HTML tokenizer ends it: `-->`, the abrupt `<!-->` and `<!--->`, `--!>`; an unclosed comment runs to end of file (D D1). An excluded element's end tag inside a comment does not end it (B F2, `<pre><!-- </pre> -->`). `parse5` (declared in package.json) is available for this; the plan chooses. Every skipped span, comment or excluded element, keeps its line breaks, so findings after `script`, `style`, `pre`, `code` and comments report their source line (B F3, D D2).
- Pick 5: the proof runs the checkout's `verify-markdown-leak.js` resolved from `run.js`'s `sourceDir`, as `mpa-navigation/run.js` does through `scriptsDir`, with the temp site and dist as arguments, and asserts exit 0 after asserting the notes are absent (B F4, D D3). The fixture config imports `../../../kit/pattern-build-origin.cjs`; slot D built it 2026-11-21: wired and unedited, nine `html-comment-leak`, exit 1; with the two delimiters changed, `USAGE NOTES` count 0, `markdown-leak-dist: ok`, exit 0.
- Pick 6: each walker leaf adds its own distinctly named test file in `_shared/libraries/markdown-leak-walker/`, and both add the identical package script `test:markdown-leak-walker` (`bun test --isolate ./.claude/skills/_shared/libraries/markdown-leak-walker/`) beside `test:sb-markdown-leak` in `framework:verify:rest-b`, so the tests run and the two leaves stay unblocked (D D4).

### Seed #764 lead-agent decision (ordinary fork under signpost 3a, kept by contracts pick 5; not an operator decision)

## Decisions (lead agent, delegated by Ivan Juras, 2026-11-20)

1. **The kit template's usage notes become an Astro comment.** In `.claude/skills/dev-build-astro/kit/pattern-optimized-image-template.astro`, the trailing `<!-- USAGE NOTES ... -->` block (lines 232–295) is now `{/* ... */}`. Astro drops it at build, so it no longer ships in HTML. The `<!-- -->` lines inside the frontmatter JSDoc stay, because frontmatter never reaches the output.
2. **Projects that already copied the template** are repaired through the producer path. On Buffalo Exterminators, finalize repair handoff 87dc6407 carries the finding for `website/src/components/atoms/OptimizedImage.astro`.

Not in scope: a check that kit `.astro` templates contain no HTML comments in their template body.

Done when: a site built from the kit template has no `USAGE NOTES` comment in `dist/`, and `verify-markdown-leak.js` reports no `html-comment-leak` from it.

Exclusions: contracts picks 1, 2 and 5 belong to `bracket-asterisk-markers`, `reject-literal-removal` and `image-notes-astro-comment`. Pick 4: no stale-copy notice. The lead agent's decision 1 (the template edit) belongs to `image-notes-astro-comment`; decision 2 is consumer work (signpost 6a). The seed's `Not in scope:` line: this leaf adds no check that templates hold no comments; it stops scanning comment contents as text.

Standing design: /home/ivan/.akrogon/releases/ceb444fa08d15c8f39ccbbe1bcf5edea0bae2b40/skills/chart-issues/assets/standing-design.md

Interpretation: comment and element boundaries have one right answer, the HTML tokenizer's, so a script decides them; `parse5` is a declared dependency and the plan may use it. The cheapest sufficient test is direct `scanHtml` calls in a Bun test, with the two tracked framework fixtures as real inputs. Criterion 1 is red first on main; criteria 2 and 3 hold the escaped and boundary cases whose wrong handling would let a blocking gate pass a visible leak. Proof commands: the leaf's test via `bun run test:markdown-leak-walker`; criterion 5 via `bun run test:sb-markdown-leak` and `bun run test:sb-pitch-markdown-leak`. (B F2, D X1) No model stage, no recording, no machinery.

## Leaf architecture

- Owned: `_shared/libraries/markdown-leak-walker/index.js` (`stripBlockedBlocks`, `scanTextSegments`, `scanAttributes`, `scanHtml`), `_shared/libraries/markdown-leak-walker/markdown-leak-walker.md` (Contract), one new test file in that folder, `package.json` (`test:markdown-leak-walker`, `framework:verify:rest-b`).
- Interface: `scanHtml`, `scanDist`, `shouldStripBlock(tagName, attributes)` keep their signatures; callers that pass their own `shouldStripBlock` (`dev-build-astro/scripts/verify-markdown-leak.js`, `dev-create-pitch/scripts/verify-markdown-leak.js`) keep that option.
- State changed: which spans count as text, and the line positions of findings after skipped spans. Consumers: both gate scripts' `verifyDist` (exit code, printed `file:line:column`, criterion 5); `dev-build-astro/test/mpa-navigation/run.js` (gate on a real build, expects pass); no test asserts a leak line number today (slot D grep 2026-11-21).
- EmDash: `dev-build-emdash/verification-gates.json` registers `markdown-leak-dist` as blocking on the converted dist through the Astro CLI, and `dev-build-emdash/scripts/run-gates.ts` `runGate` reads its exit status; the shared walker change reaches it unchanged. (B F1)
- Open for the plan: `parse5` with source locations (7.3.0 installed, CommonJS export `dist/cjs/index.js`, declared in the framework's and consumer roots' dependencies, D X3) or a single hand-written pass following HTML comment tokenization; either must meet every criterion. With parse5, match on the original source spans through the existing `decodeEntities`, or on parse5's already-decoded values without decoding again, never both (B F4).
- Both walker leaves (`bracket-asterisk-markers`, `leak-raw-comment-skip`) add the identical package script `"test:markdown-leak-walker": "bun test --isolate ./.claude/skills/_shared/libraries/markdown-leak-walker/"` on the line directly after the `test:sb-markdown-leak` script line, and the token `test:markdown-leak-walker` directly after `test:sb-markdown-leak` in `framework:verify:rest-b`, so the second leaf's rebase finds identical edits at identical places; each adds its own distinctly named test file in the walker folder (`bracket-markers.test.js` and `raw-comments.test.js`). Nothing else runs a test in that folder, so the script is required for the tests to run. (D X2, D4)
- Exclusions: no change to `LEAK_PATTERNS` (owned by `bracket-asterisk-markers` for the emphasis rules); no flag on raw comments; no delivered prose edits, so no recording family is touched.
