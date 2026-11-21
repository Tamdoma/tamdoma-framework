# Map D: dist-checker-truth

Slot D, 2026-11-21. Inspected on framework main at 2321ad03bc. The brief names 1102819a59; `git diff --stat 1102819a59 HEAD` over the walker, both leak scripts, `verify-script-execution.js`, the kit template, `consent-lifecycle.md` and `test/remote-image` is empty, so every line cited holds at both commits.

Paths are relative to `.claude/skills/` unless they start with `issues/` or `learnings/`. `DBA` = `dev-build-astro`.

Evidence tiers: operator, practitioner, better-than-training (I ran it or read it on this machine today), model-knowledge.

## Summary

Three leaves, no blocked-by between them, no re-record, no prose edit.

| Leaf | Seed | Pick | Files |
|---|---|---|---|
| L1 `literal-asterisk-markers` | #755 | Fix the false check. An asterisk run alone inside a bracket pair is a marker. An italic pair counts only where CommonMark flanking lets it open and close. | `_shared/libraries/markdown-leak-walker/index.js`, `markdown-leak-walker.md`, leak fixtures |
| L2 `reject-marker-selector` | #756 | Fix the false check. The static check asks the probe's own question: does an element match `[data-consent-reject]`. | `DBA/scripts/verify-script-execution.js`, one test |
| L3 `image-notes-astro-comment` | #764 | Lead agent's pick kept. Two delimiters change in the kit template. | `DBA/kit/pattern-optimized-image-template.astro`, `DBA/test/remote-image/run.js` |

What the system view adds:

- S1. All three checkers infer a producer's intent from output text. Each false finding sits where output text cannot carry the intent (an escaped asterisk, a handler bound by any means, a comment's visibility). The fixes that last are the ones that stop inferring, not the ones that add accepted forms.
- S2. Two of the three false findings give the builder no repair. `\*` already renders as `*`, and a working reject button has nothing to rewire. Those become residue at every finalize. #764 is the opposite: the finding is true and the repair is two characters.
- S3. The `markdown-leak-dist` self-test checks exit codes only. A narrowing that kills a rule entirely still passes it (F1.6). L1 must close that or the fix is unproven.

## 1. #755 literal asterisks (L1)

### Findings

- F1.1 The italic rule is `LEAK_PATTERNS[1]` in `_shared/libraries/markdown-leak-walker/index.js`: `/(?<!\*)\*[^\s*](?:[^*]*?[^\s*])?\*(?!\*)/g`. It needs a non-space after the first `*` and before the second. `collectPatternFindings` runs it on text that `scanTextSegments` cut at tags and `decodeEntities` decoded. An escaped source asterisk and a raw one are the same character by then. Tier: better-than-training, read today.
- F1.2 CommonMark does not separate `(*) text (*)` from emphasis. Spec 0.31.2 section 6.2: a left-flanking run is "(1) not followed by Unicode whitespace, and either (2a) not followed by a Unicode punctuation character, or (2b) followed by a Unicode punctuation character and preceded by Unicode whitespace or a Unicode punctuation character". Right-flanking mirrors it. In `(*)` the asterisk has `(` before and `)` after, so 2b holds both ways. It can open and it can close. Tier: better-than-training, spec fetched 2026-11-21.
- F1.3 Confirmed by two renderers in the framework's `node_modules` (markdown-it 15.0.2 commonmark preset, marked 17.0.6), run 2026-11-21:
  - `Datum narudžbe (*)/primitka (*)` renders `Datum narudžbe (<em>)/primitka (</em>)`.
  - The escaped form `(\*) da ... (\*)` renders `(*) da ... (*)`.
  - `Besplatna dostava*, povrat u 14 dana*` and `dostava*/povrat*` render unchanged. The first `*` follows a letter and precedes punctuation, so it is not left-flanking.
  - `5*4*3` renders `5<em>4</em>3`.
- F1.4 The producer is correct. Writer markdown renders through `marked` in `md()` and `mdInline()` (`DBA/subroutines/phases/content-rendering-helpers.md`, "Required: Add `mdInline()`"). `marked` turns `\*` into `*`. Korvat escaped its source and got the right page.
- F1.5 The current walker on a 20-line corpus, run 2026-11-21 through `scanHtml`:
  - False findings: both Korvat lines, `[*] ... [*]`, `(**) ... (**)` (two `bold-leak`), `dostava*, povrat*`, `dostava*/povrat*`, `Cijena** uključuje PDV` (`bold-leak`), `5*4*3`.
  - True findings kept: `*italic*`, `*really fast*`, `(*very fast*)`, `*"now"*`, `*really?*`, `*čista*`, `(*) je *obvezno*`, `**24-hour**`, a cut-off `**24-hour team is`, and an unrendered `(\*) da (\*)`.
- F1.6 `selfTest` in `DBA/scripts/verify-markdown-leak.js` runs four cases and compares exit codes only: `[['pass', 0], ['fail', 1], ['missing', 1], ['empty', 1]]`. The fail fixture holds 19 findings of many rules in one file. Removing the italic rule outright would still exit 1. The pitch copy (`dev-create-pitch/scripts/verify-markdown-leak.js`) has the same shape.
- F1.7 Callers of the walker: `DBA/scripts/verify-markdown-leak.js` (gate `markdown-leak-dist`, blocking, routes default, build-verify, page-assembly-finalize in `DBA/verification-gates.json`), `dev-create-pitch/scripts/verify-markdown-leak.js` (gate `markdown-leak-dist-pitch`), `dev-build-emdash/verification-gates.json` (reuses the DBA script), `DBA/test/mpa-navigation/run.js` (runs the gate on a real build). Package scripts `test:sb-markdown-leak` and `test:sb-pitch-markdown-leak`. `scanHtml` is exported and no caller uses it. No unit test sits beside the library.
- F1.8 `bold-leak` (`/\*\*[^\s*]|[^\s*]\*\*/g`) fires on one side only. That is deliberate value: it catches a bold span cut by an excerpt. It also fires on a single `**` footnote marker.

### Fork: what separates a literal asterisk from leaked emphasis

- O1.1 (pick, part 1) Marker rule. Before matching, blank any asterisk run that is the whole content of a parenthesis or square-bracket pair: `(*)`, `[*]`, `(**)`. Replace the asterisks with spaces of equal length inside `collectPatternFindings` so line and column stay right. One right answer per input. No count.
  - Clears: both Korvat lines, `[*]`, `(**)` for both rules.
  - Real leaks missed: only a source that used `(*)` itself as an emphasis delimiter. No writer shape does that. An unrendered escaped source shows `(\*)`, which is not blanked and still reports (verified).
  - Cost: one replace, one doc line, fixture lines.
- O1.2 (pick, part 2) Flanking rule for `italic-leak`. The opening `*` must be left-flanking and the closing `*` right-flanking, per F1.2.
  - Clears: every pair whose first asterisk is a trailing footnote marker (`word*,` `word*/`). Verified on the corpus.
  - Real leaks missed: none by construction. The producer is a CommonMark renderer. Text it would not treat as emphasis is not unrendered emphasis. All eight italic leaks in F1.5 still report under O1.1 plus O1.2.
  - Cost: Unicode classes `\p{P}\p{S}` with the `u` flag, or a small predicate on each candidate match. A pure-regex form exists; I ran one on the corpus.
  - Scope note: Korvat reported only the bracket lines. The seed's Expected behavior names "the `(*)` required-field or footnote marker". Trailing markers are the common footnote form on price pages. A may drop O1.2 as unreported. I keep it because the builder has no repair for that class either.
- O1.3 (rejected) Flanking alone. It does not clear the reported lines (F1.2, F1.3).
- O1.4 (rejected) Require a letter or digit just inside both asterisks. Loses `*"now"*`, `*(aside)*`, `*really?*`.
- O1.5 (rejected) Producer change: have `mdInline()` emit escaped asterisks in a form the walker can tell apart. The fail fixture already treats `&#42;&#42;` as a leak, so entities are taken. A wrapper element is site code written for a checker, the same thing #756 calls a workaround.
- O1.6 (rejected) Source-aware check that maps dist text back to writer fields. It would remove the whole class including `5*4*3`. It is a new mechanism with source mapping for one rule. 4a.
- O1.7 (rejected) Per-site sanction. That is the residue the seed reports.
- O1.8 (rejected) Make `bold-leak` need a pair. Loses the cut-off bold span (F1.8).

Pick: O1.1 plus O1.2 in one leaf. Both are the false check itself (4a). No new acceptance path.

### Pitfalls

- R1.1 A narrowing silently disables a rule and the self-test stays green (F1.6). Removed by: L1's proof asserts reason names, not exit codes. Each rule that fires on the fail fixture today must still fire.
- R1.2 The pitch gate shares the walker and has its own fixtures. Removed by: `test:sb-pitch-markdown-leak` in L1's proof, and the same literal lines in the pitch pass fixture.
- R1.3 Blanking shifts columns if done by deletion. Removed by: equal-length replacement.
- R1.4 Residual false class after the fix: an escaped pair that CommonMark would read as emphasis and that is not a bracket marker, such as `5*4*3`, and an unbracketed `word**`. No report exists. Record it in `markdown-leak-walker.md` as a known limit. Only O1.6 removes it.
- R1.5 The `markdown-leak-dist` description in `DBA/verification-gates.json` lists `\*\*` and not single asterisks. Do not edit it in this leaf. `gate-route-binding-replay.test.ts` reads that file.

### Proof for L1

- Red first: add the two Korvat lines, a `[*]` line and a `(**)` line to `DBA/scripts/fixtures/markdown-leak/pass/dist/index.html`. `bun run test:sb-markdown-leak` fails today.
- Green: the pass fixture exits 0.
- Kept leaks: the fail side reports `italic-leak` for `*obvezno*` on a line that also holds `(*)`, `italic-leak` for `(\*) ... (\*)`, and every reason name the fail fixture reports today.
- If O1.2 lands: `dostava*, povrat*` in the pass fixture.
- `bun run test:sb-pitch-markdown-leak`, then `bun run hooks:verify`.

## 2. #756 reject marker (L2)

### Findings

- F2.1 `hasDataConsentReject` in `DBA/scripts/verify-script-execution.js` parses every executable inline script with Babel and looks for a `StringLiteral` whose value equals `data-consent-reject`. Its comment says "A [data-consent-reject] literal must appear". The probe constant `CONSENT_REJECT_EXPRESSION` uses `document.querySelector('[data-consent-reject]')`. The check and the probe use different definitions.
- F2.2 The line prints on the framework's own passing fixtures. All ten ads-on fixtures under `DBA/test/consent-ad-signals/` and `dev-build-emdash/test/fixture-simple-banner/` wire reject with `target.closest('[data-consent-reject]')`. Already recorded as a judgment nit: `learnings/history/2026-11-18-nonblocking-wiring-advisory-vs-runtime.md` and `issues/closed/consent-ad-signals/consent-ad-signals/review-B.md` N1. That learning asked for "evidence of a blocking consumer or incorrect repair driven by the warning" before promotion. #756 is that evidence: Korvat's operator explains the line at every finalize and the stated workaround is dead code. Tier: practitioner, 2026-11-18 and 2026-11-20.
- F2.3 What catches an unwired reject today:
  - `ad_signals: true`: the probe. It clicks `[data-consent-reject]`, fails `SCRIPT_EXECUTION_CONSENT_REJECT_MISSING` when no element matches, and `assertConsentCase('reject', ...)` needs the banner hidden, so a button with no handler fails. The static check adds nothing here.
  - `ad_signals` absent or false: nothing. The probe never queries the reject control (plan D8 in `issues/closed/consent-ad-signals/consent-ad-signals/plan.md`: "ads-off flow never queries `[data-consent-reject]`"). The static line is the only look at the marker, and it is non-blocking.
- F2.4 A reference in script text cannot define "wired". Valid wiring forms with no such literal: binding by id or class on a button that carries the marker, an inline `onclick` attribute (the framework's own fixture does this for accept: `DBA/test/lead-trigger/projects/shared-gtm/src/components/Analytics.astro`, `onclick="window.__injectGtm()"`), `dataset.consentReject`, a Svelte island handler. Forms that do carry it: `'[data-consent-reject]'`, a compound selector, a template literal, `hasAttribute('data-consent-reject')`. The list of valid forms has no end.
- F2.5 `verify-consent-lifecycle.js` does not share the literal match. `hasConsentAcceptMarker` is a DOM query, `root.querySelector('[data-consent-accept]')`, reported as review finding `CONSENT_ACCEPT_MARKER_MISSING`. `consent-lifecycle.md` section "5. Verifier detection shape" states it: "The `data-consent-accept` marker is checked as a DOM attribute". Its two AST checks (`hasConsentUpdateCall`, `referencesAnalyticsConsent`) match an operation and a storage key, not a marker.
- F2.6 No other checker carries the reject literal. A grep of `skills`, `hooks` and `workflow` for `data-consent-reject` finds only the script, `consent-lifecycle.md` (the `simple_banner` row), fixtures and the emdash test.
- F2.7 The Babel parse in `hasDataConsentReject` is unguarded. An inline script Babel rejects makes the gate throw before it writes its report (`issues/closed/consent-ad-signals/consent-ad-signals/review-A.md` N1). An advisory can crash a blocking gate.
- F2.8 `babelParser` and `traverse` are used nowhere else in `verify-script-execution.js`.
- F2.9 The line reuses the token `CONSENT_LIFECYCLE_OPEN`. Elsewhere that token is blocking (`verify-consent-lifecycle.js`) and a HALT name (`consent-lifecycle.md`, HALT Conditions). On a passing gate it reads as a halt.

### Fork: what the static check asks

- O2.1 (pick) Marker presence by the probe's selector. The static check becomes: does any built HTML file hold an element matching `[data-consent-reject]`. One constant holds the selector and both `CONSENT_REJECT_EXPRESSION` and the static query read it. The line text "simple_banner lacks data-consent-reject marker" becomes literally true. The comment is rewritten to match. Babel leaves this file.
  - Catches: an ads-off site with no reject marker, which the `simple_banner` row of `consent-lifecycle.md` requires. The builder can repair it by adding the attribute. One right answer.
  - Gives up: the claim to detect a marked button with no handler on ads-off sites. F2.4 shows the check never could make that claim truthfully.
  - Removes F2.7 and the two requires in F2.8.
  - Cost: one function body, one constant, one comment, test lines. Code only.
- O2.2 (rejected) Widen the literal: any string or template part containing the marker name, plus `dataset.consentReject`. It satisfies the seed's sentence and keeps a hint for "marked but unreferenced". It stays a form list (F2.4), keeps the crash path (F2.7), and flags a button bound by id. The next valid form is the next seed.
- O2.3 (rejected) Delete the static check. Correct for ads-on (F2.3). On ads-off it leaves a missing marker unseen by anything.
- O2.4 (rejected) Click reject on ads-off sites too. That is the exact test for wiring. It turns an advisory into a blocker for installed ads-off banners with no marker, which plan D8 protected on purpose. Not this seed. See Q4.
- O2.5 (rejected for now) Move the check beside `hasConsentAcceptMarker` in `verify-consent-lifecycle.js` under a new `CONSENT_REJECT_MARKER_MISSING`. Cleaner home and it fixes F2.9. It needs prose edits in `consent-lifecycle.md` and `post-build-gate.md`, which are delivered prompts of recorded families (section 5). Keep as a later option.

Pick: O2.1. It is the false check itself. It adds no path and removes code.

### Pitfalls

- R2.1 Under O2.1 the line starts printing only where it is true. Fixtures with no reject marker will show it: `DBA/scripts/fixtures/script-execution-gate/banner-*`, `DBA/test/consent-ad-signals/adsoff-*`. No test asserts stderr is free of it (grep for "lacks data-consent-reject" finds no test). Exit codes do not change.
- R2.2 A banner built by script at runtime has no marker in static HTML, so the line would print. `hasConsentAcceptMarker` and `dev-build-emdash/scripts/write-profile.ts` already read the accept marker from static HTML, so a static banner is the framework's standing shape. No new limit.
- R2.3 F2.9 stays. The token keeps its HALT-like name. Removing it is O2.5. Ask Q3.
- R2.4 In `--base-url` mode `htmlFiles` is never read and the static check is skipped. Unchanged.

### Proof for L2

- Red first: in `DBA/test/consent-ad-signals.test.ts`, assert that the `accept-pass` run's stderr does not contain "lacks data-consent-reject marker". It contains it today (F2.2).
- Green after the fix. Add: the `adsoff-pass` run's stderr contains the line and exits 0.
- `bun run test:script-execution-gate`, `bun run test:consent-ad-signals`, the emdash `simple-banner.test.ts`, then `bun run hooks:verify`. The last two launch a local browser. No paid call.

## 3. #764 kit OptimizedImage notes (L3)

### Findings

- F3.1 `DBA/kit/pattern-optimized-image-template.astro` body: the conditional markup block, then `<!-- USAGE NOTES ... -->` on lines 232 to 295. The seed's Decision 1 says the block "is now" an Astro comment. On main it is still `<!--`. `git log -S'{/*'` on the file is empty. The decision was applied only in the consumer.
- F3.2 The comment ships. `@astrojs/compiler-rs` 0.4.1 (Astro 7.3.3 in the framework's `node_modules`) keeps the block in the compiled render template with `compact` true and false. Run 2026-11-21. Tier: better-than-training.
- F3.3 `{/* ... */}` is safe for this text. With lines 232 and 295 changed to `{/*` and `*/}` the same compiler returns no diagnostics and output equal to the notes-deleted variant apart from one blank line. The block holds `{`, `}`, `<OptimizedImage ... />`, quotes and an apostrophe ("entry's url"). It holds no `*/` and no backtick. A `*/` inside does break the compile ("Unterminated regular expression"), probed the same day.
- F3.4 Practitioner proof: Buffalo commit `61909e327` (2026-11-20) changed only the two delimiter lines of `website/src/components/atoms/OptimizedImage.astro`. Its `dist` built after that has zero `<!--` in 134 HTML files. Astro 7.3.3, `compressHTML: true`.
- F3.5 Why the gate fired. `scanTextSegments` splits tags with `/<[^>]*>/g`. A raw comment with no `>` in its body is one "tag" and is skipped. The notes hold eight `>`. The splitter ends the "tag" at the first one, the rest becomes text, and `html-comment-leak` (`-{2,}>`) matches the closer. I ran `scanHtml` on `<img>` plus the kit block: one finding, on the closer. One per image, which fits the seed's four.
- F3.6 Who sends builders to the template: `DBA/libraries/prohibitions.md` ("**Reference:** `kit/pattern-optimized-image-template.astro`"), `DBA/subroutines/phases/component-build.md` Step 5 item 5 (line 138, the seed says 139), `DBA/kit/README.md` ("1. Read this file 2. Write to `./src/components/shared/OptimizedImage.astro`"), `DBA/libraries/performance-checklist.md`. The file is not injected. `DBA/SKILL.md` declares only `kit.quickref`.
- F3.7 The site copy is not a byte copy and its path varies. Buffalo's copy sits in `atoms/`, not `shared/`, and two note lines were reworded at component-build time.
- F3.8 Record only, per the seed's Not in scope. Other kit template bodies with HTML comments: `pattern-layout-template.astro` 19, `pattern-page-template.astro` 8, `emdash/pattern-emdash-layout.astro` 10, `pattern-island-component-template.svelte` 3. Those with `>` in the body would each report one `html-comment-leak` if copied unchanged: layout 64-75, 76-79, 102-119, 121-145 and page 60-65, 86, 89. Buffalo's `BaseLayout.astro` holds zero `<!--`, so builders rewrite layouts. OptimizedImage is the one template copied near-verbatim.

### Fork: where the notes go

- O3.1 (pick, lead agent) Change the two delimiters. Text inside stays byte-identical, so the earlier chart reference to "usage comment item 6" (`issues/chart/photo-display-size/forks/cover-sizes-rule.md`) still holds and builder guidance does not move.
- O3.2 (rejected) Merge the notes into the frontmatter JSDoc. It removes the body comment but rewrites kit text. Same `*/` hazard. No gain over O3.1.
- O3.3 (rejected) Move the notes into `component-build.md`. Edits a delivered prompt of recorded families.
- O3.4 (rejected) Convert every kit template-body comment now. Same class, but out of the seed's scope and unreported. Recorded in F3.8 as a candidate seed.

Main, the locks and 4a do not contradict the lead agent's pick. Keep it.

### Fork: how an old copy learns

- O3.5 (pick) No new line. The existing `html-comment-leak` finding already fires on every old copy (F3.5), names the dist file, line and column, and the comment at that spot names itself and `<OptimizedImage`. The repair is two delimiters in the site component. Buffalo's repair handoff 87dc6407 did it that way the same day with no extra guidance.
- O3.6 (rejected) A byte-compare line as in `issues/chart/browser-gate-cost/forks/recopy-line.md` (Taken, and its correction of 2026-11-20). That precedent fits a helper that is copied verbatim to a fixed path. Here the copy is adapted and its path varies (F3.7). The line would print on every site forever.
- O3.7 (rejected) A remedy row in `post-build-gate.md`. True for the whole class, but it edits a delivered prompt of gate-route-binding `build-verify` and would add a blocked-by to the held `gate-route-binding-rerecord`. Not needed while O3.5 works.
- O3.8 (rejected) "Re-copy the kit file" as the remedy text. It would erase the site's local wording (F3.7). The true remedy is the delimiter change.

Signpost 6a asks that the finding line name the re-copy. O3.5 meets its purpose with the finding that already exists. This depends on section 4's pick: if raw comments were skipped properly, old copies would pass silently.

### Pitfalls

- R3.1 A later note edit adds `*/` and breaks the build of every site that copies the template (F3.3). Removed by: `bun run test:remote-image` builds a site that imports the kit file directly (`DBA/test/remote-image/site/src/pages/index.astro`), and it runs in `framework:verify:rest-d`.
- R3.2 The four `<!-- -->` lines inside the frontmatter JSDoc stay. They never reach output. Verified in the compiled code.
- R3.3 Buffalo's own framework copy of the kit still has the old form until N10 (`framework:update --overwrite`). Operator step, not a leaf.

### Proof for L3 without a live run

- `DBA/test/remote-image/run.js` already runs `bunx astro build` on a site that imports the kit template and reads `dist/index.html`. It uses a local recording proxy and makes no network call unless `REMOTE_IMAGE_LIVE=1`.
- Red first: add two checks there. `dist/index.html` has no `USAGE NOTES`. `verify-markdown-leak.js <site> --dist-root <dist>` prints no `html-comment-leak`. Both fail today (F3.2, F3.5).
- Green after the delimiter change. That is the seed's Done when, word for word.
- `bun run test:remote-image`, then `bun run hooks:verify`.

## 4. html-comment-leak against real dist

### Findings

- F4.1 `markdown-leak-walker.md` says "Raw `<!-- -->` comments in dist source are skipped by the tag splitter, so only visible or entity-escaped comment text is flagged". The code skips a raw comment only when its body has no `>` (F3.5). #764 is the counter-example.
- F4.2 Run through the current walker, 2026-11-21:
  - No finding: `<!-- footer nav -->`, Svelte markers `<!--[-->` `<!--]-->` `<!---->` `<!--[!-->`, `<!--astro:end-->`, `<!--[if lt IE 9]>...<![endif]-->`, the downlevel-revealed form, `<!--[if astro]>server-island-start<![endif]-->`, both GTM comments.
  - One finding each: `<!-- a -> b -->`, `<!-- <div>old</div> -->`.
  - A raw `<!-- TODO: ... -->` with no `>` gives no finding, not even the lexeme rule.
- F4.3 Buffalo's real dist has zero comments in 134 files, so it shows no Astro-emitted comment at all.

So the gate has one false class beyond the kit template: a raw comment whose body holds `>`. Every case I found is an author's comment in a template. The builder can repair each one with `{/* */}` or by deleting it. I found no framework-emitted comment that trips it.

### Fork

- O4.1 (pick) No code change. Correct the doc sentence in `markdown-leak-walker.md` to what the code does, inside L1 (same file, no model reads it, section 5).
- O4.2 (rejected) Make the splitter comment-aware so raw comments are always skipped. It makes the doc true. It also silences the only detector of old OptimizedImage copies (O3.5) and of kit layout notes that ship. No seed asks for it.
- O4.3 (rejected) Flag every raw comment. A new check. It would fire on Svelte and Astro markers. The seed excludes it.

### Pitfall

- R4.1 A third-party embed pasted with a comment that holds `>` reports a finding. The builder can delete the comment. If one appears that cannot be removed, that is the report that reopens O4.2.

## 5. Recording families

No leaf here owes a re-record, on one condition: no leaf edits `consent-lifecycle.md`, `post-build-gate.md`, `component-build.md`, `prohibitions.md` or `build-verify.md`. None needs to.

- F5.1 Walker files (`index.js`, `markdown-leak-walker.md`): in no recording, in no skill context declaration. Only the two gate scripts require them.
- F5.2 `verify-script-execution.js`: recordings hold its name only, as a command, a listing or gate JSON. `gate-route-binding-replay.test.ts` compares the recorded `verify-*` command list to `verification-gates.json`. L2 changes neither.
- F5.3 Kit template text: in no recording. Two body strings ("remote src requires explicit width", "sizes: follow libraries/performance-checklist.md") have zero hits under `.claude/hooks/tests/fixtures/**/recordings/`. Recordings hold its path only, through delivered `prohibitions.md` text and an `ls` listing. The template is a live model-facing input (builders read it by path), but L3 keeps the note text byte-identical.
- F5.4 `consent-lifecycle.md` is a delivered subroutine on routes `page-assembly-prep` and `analytics`. Its full text sits in one recording, internal-gate-function `pre-page`, which is already stale against today's `simple_banner` row. This is why O2.5 is deferred.
- F5.5 `issues/chart/assembly-finalize/forks/contracts.md` line 40 expects #755 to edit `post-build-gate.md` and #764 to edit `build-verify.md` and `component-build.md`. Line 53 of the same file says the seeds only cite them. Line 53 is right under these picks. The held re-record drafts gain no blocked-by from this chart.

Tier: better-than-training, greps and test reads 2026-11-21. Low confidence on five families read from test headers only (client-voice-spine, ia-spine, image-slot-assignment, mockup-bundle, mockup-video). None of them touches the three files.

## 6. Overlap with open and handed work

No consumed-output dependency. No file overlap either.

- F6.1 Under `issues/open/`, outside `*.log`, one file names any of the three: `first-paint-budget/first-paint-parallel-pairs/review-B.md` cites a kit template line as evidence.
- F6.2 Open leaves that edit `post-build-gate.md` (`forms-script-declaration/form-declarations-gate`, `lighthouse-family-sample`, `planned-status-routes/status-page-schema-graph`, `form-link-truth/built-fragment-targets`) do not meet this chart, because no leaf here edits that file.
- F6.3 `batch-kit-contracts/kit-contracts` adds `contracts: kit/contracts.md` to `DBA/SKILL.md`. Different file. The OptimizedImage template stays un-injected.
- F6.4 This session's earlier charts (composition-contracts, extraction-lane, assembly-finalize, browser-gate-cost, render-coverage-truth, repair-loop-closure) hold no fork or draft naming the walker, `verify-script-execution.js` or the kit image template (grep outside `slots/`).

## 7. Split

One leaf per independently checkable outcome. Each completes its own seed.

- L1 `literal-asterisk-markers`: #755. Blocked by nothing.
- L2 `reject-marker-selector`: #756. Blocked by nothing.
- L3 `image-notes-astro-comment`: #764. Blocked by nothing.

L1 and L3 both concern `markdown-leak-dist` but share no file and consume nothing from each other. L3's proof calls the gate script, and L1 does not change `html-comment-leak`. They can run in parallel. No re-record leaf. No needs row beyond those on file. N8 (Korvat) is not needed: the two reported lines are quoted in the seed and reproduce from text.

## 8. Questions the brief's list misses

- Q1 Does O1.2 (flanking) land with #755 or wait for a report? My pick: land it. Same rule, same fixture, and the builder has no repair for a trailing marker either.
- Q2 Should L1's proof change the self-test to assert reason names, or add a table test on `scanHtml`? Either closes F1.6. The planner picks. The done-criterion is "each rule is proven to fire by name".
- Q3 Should the reject line keep the token `CONSENT_LIFECYCLE_OPEN` (F2.9)? My pick: keep it in this leaf. Renaming belongs with O2.5 and its prose cost.
- Q4 Does the operator want a non-working reject button on an ads-off site to fail the gate? Nothing catches it today (F2.3). That is O2.4, a new blocking condition for installed sites. Outside #756. File as a seed if wanted.
- Q5 Should the kit layout and page template notes (F3.8) get the same delimiter change? Outside #764. One report from a site that copied a layout unchanged would make it a seed.
- Q6 Seed #764 states Decision 1 as done ("is now"). It is done only in Buffalo (F3.1). The chart should word it as work to do on main.

## Read and not read

- Read in full: the brief, INTAKE.md, forks/signposts.md, the walker and its doc, both leak scripts, all four leak fixtures, the kit template, `consent-lifecycle.md` sections 3 to Notes, `verify-consent-lifecycle.js` from `findConsentDefaultBlocks` to the simple_banner branch, `simple-banner.test.ts`, the 2026-11-18 learning.
- Read by section: `verify-script-execution.js` (constants, `hasDataConsentReject`, the consent setup, the ads-on reject block), `test/remote-image/run.js` (build and dist read).
- Through two Haiku fact passes with cited lines, spot-checked where a pick depends on them: the kit comment survey, the Buffalo copy and dist, recording families and replay tests, open-leaf overlap.
- Not read: any other `map-*.md`, `slots/` of other charts, Korvat (not on this machine), `*.log` under `issues/open/`.
- Not run: any Astro build, any browser test, any paid call. I ran the two leak self-tests (both pass), the walker on in-memory strings, two markdown renderers and the Astro compiler on in-memory text. Scratch files are deleted.
