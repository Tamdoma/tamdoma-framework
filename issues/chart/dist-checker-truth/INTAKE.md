# Intake: dist-checker-truth

## Scope

Chart 9 of 14 in the 2026-11-20 full-autopilot session (signposts Taken 1 in forks/signposts.md, original in issues/chart/verify-red-tests). Seeds #755, #756, #764: built-output checker truth (markdown-leak-dist on literal `(*)` markers, script-execution consent marker selector form, kit OptimizedImage trailing HTML comment). #764 carries lead-agent decisions (signpost 3a, bounded by 4a).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#755
- GitHub: Tamdoma/tamdoma-framework#756
- GitHub: Tamdoma/tamdoma-framework#764
- Operator: door message 2026-11-20 (A's terminal t1xr, /chart-issues args)

## Source: Tamdoma/tamdoma-framework#755

# markdown-leak-dist reports italic-leak on literal '(*)' required-field markers when two appear on one line (statutory withdrawal form text)

Source: Tamdoma/tamdoma-framework#755
URL: https://github.com/Tamdoma/tamdoma-framework/issues/755

Origin repo: Tamdoma/korvat

Unverified intake.

## Observation

`markdown-leak-dist` (verify-markdown-leak) fails with 3 `italic-leak` findings on a withdrawal form page whose text contains literal required-field markers `(*)`. When a line holds two markers, the text between them is read as a markdown italic span. Rendered lines from `website/dist/povrat/index.html` (Korvat, 2026-11-20, Linux):

- line 136: `<li>Ovime izjavljujem/izjavljujemo (*) da jednostrano raskidam/raskidamo (*) ugovor ...</li>`
- line 137: `<li>Datum narudžbe (*)/primitka (*)</li>`

The source text escapes the asterisks and the page renders them correctly as literal characters. The wording is the statutory withdrawal-form text (EU model form), so it cannot be changed to satisfy the check.

## Location

- `.claude/skills/_shared/libraries/markdown-leak-walker/index.js:8`: `{ name: 'italic-leak', pattern: /(?<!\*)\*[^\s*](?:[^*]*?[^\s*])?\*(?!\*)/g }`
- Gate `markdown-leak-dist` in `dev-build-astro` post-build-gate.

## Reproduction

Build a page whose rendered text has two literal `(*)` markers on one line, such as `Datum narudžbe (*)/primitka (*)`, then run the gate. Deterministic.

## Expected behavior

Literal asterisks that are rendered as text, such as the `(*)` required-field or footnote marker, are not reported as markdown leaks.

## Urgency

The blocking gate fails on any site with a legal withdrawal form or footnote markers. That blocks `development-page-assembly-finalize` until the operator accepts the finding as residue. No source-side workaround exists without changing the statutory wording.

## Suspected cause

Agent view. The pattern requires a non-space after the opening `*` and before the closing `*`. In `(*) da ... (*)`, the opening `*` is followed by `)` and the closing `*` is preceded by `(`, so the span matches. The walker scans decoded text between tags, where escaped and literal asterisks look the same.
Files read: the installed copy `.claude/skills/_shared/libraries/markdown-leak-walker/index.js:8,13-30,66-101` in the consumer repo (not the destination source), and `website/dist/povrat/index.html:136-143`.
Not inspected: the framework source repo copy, and whether other leak rules share the boundary logic.
Related reports: none found (Tamdoma/tamdoma-framework, "italic-leak markdown-leak", all states, limit 8).

## Source: Tamdoma/tamdoma-framework#756

# script-execution reports CONSENT_LIFECYCLE_OPEN 'lacks data-consent-reject marker' when the inline script references the button as '[data-consent-reject]', the selector form its own comment and probe use

Source: Tamdoma/tamdoma-framework#756
URL: https://github.com/Tamdoma/tamdoma-framework/issues/756

Origin repo: Tamdoma/korvat

Unverified intake.

## Observation

`script-execution` prints `CONSENT_LIFECYCLE_OPEN: <analytics-config>: simple_banner lacks data-consent-reject marker` on a site whose consent banner has a working reject button. Korvat, 2026-11-20, Linux. The button is `<button type="button" class="btn btn-ghost" data-consent-reject>` (`website/src/components/ConsentBanner.astro:20`). The inline script wires it with `target.closest('[data-consent-reject]')` (`ConsentBanner.astro:47`). The gate's own reject probe uses the same selector and clicks the button.

## Location

`.claude/skills/dev-build-astro/scripts/verify-script-execution.js`:
- `:194-196`: the comment says "A [data-consent-reject] literal must appear in an executable inline script".
- `:205-207`: `hasDataConsentReject` accepts only `StringLiteral` with `node.value === 'data-consent-reject'`.
- `:438-440`: prints `CONSENT_LIFECYCLE_OPEN`.
- `:70`: `CONSENT_REJECT_EXPRESSION` uses `querySelector('[data-consent-reject]')`.

## Reproduction

Use a simple_banner consent setup whose inline script refers to the reject button only through the selector string `'[data-consent-reject]'`, then run the gate. Deterministic.

## Expected behavior

A reject marker referenced as a selector (`'[data-consent-reject]'`, the form the code comment names and the gate itself uses) counts as wired.

## Urgency

This is a false review line, not an exit failure. The operator has to explain it at every finalize. Workaround: add a bare `'data-consent-reject'` string to the script, but that is code written only to satisfy the check.

## Suspected cause

Agent view. The literal comparison is exact, while the comment and the gate's own probe use the bracketed selector form. So the most common wiring, `closest('[data-consent-reject]')` or `querySelector('[data-consent-reject]')`, never matches.
Files read: the installed copy of `verify-script-execution.js:70,190-212,432-440` in the consumer repo (not the destination source), and `website/src/components/ConsentBanner.astro:20,25-60`.
Not inspected: whether `verify-consent-lifecycle` has the same literal match.
Related reports: none found (Tamdoma/tamdoma-framework, "hasDataConsentReject", all states, limit 8).

## Source: Tamdoma/tamdoma-framework#764

# Kit OptimizedImage template ends with an HTML comment in its template body, so every page that renders an image fails markdown-leak-dist html-comment-leak

Source: Tamdoma/tamdoma-framework#764
URL: https://github.com/Tamdoma/tamdoma-framework/issues/764

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Decisions (lead agent, delegated by Ivan Juras, 2026-11-20)

1. **The kit template's usage notes become an Astro comment.** In `.claude/skills/dev-build-astro/kit/pattern-optimized-image-template.astro`, the trailing `<!-- USAGE NOTES ... -->` block (lines 232–295) is now `{/* ... */}`. Astro drops it at build, so it no longer ships in HTML. The `<!-- -->` lines inside the frontmatter JSDoc stay, because frontmatter never reaches the output.
2. **Projects that already copied the template** are repaired through the producer path. On Buffalo Exterminators, finalize repair handoff 87dc6407 carries the finding for `website/src/components/atoms/OptimizedImage.astro`.

Not in scope: a check that kit `.astro` templates contain no HTML comments in their template body.

Done when: a site built from the kit template has no `USAGE NOTES` comment in `dist/`, and `verify-markdown-leak.js` reports no `html-comment-leak` from it.

## Observation

On 2026-11-20, local-business-website `development-page-assembly-finalize` (dev-build-astro route page-assembly-finalize, handoff fdd621f8) failed `markdown-leak-dist`. Four of its findings were `html-comment-leak` on `/`. Each image rendered through `OptimizedImage.astro` emits `<!--\n  USAGE NOTES:\n\n  1. Local images from src/assets: ALWAYS import as modules...` right after its `<img>`/`<picture>`, so the comment repeats once per image.

## Location

- `.claude/skills/dev-build-astro/kit/pattern-optimized-image-template.astro:232` (template-body HTML comment)
- Project copy: `website/src/components/atoms/OptimizedImage.astro:232`
- Gate: `markdown-leak-dist` (`scripts/verify-markdown-leak.js`), routes default, build-verify, page-assembly-finalize

## Reproduction

Build any site whose `OptimizedImage.astro` was copied from the kit template, then run `node .claude/skills/dev-build-astro/scripts/verify-markdown-leak.js <project> --dist-root <dist>`. Every page with an image reports `html-comment-leak`. Frequency: every project that uses the template.

## Expected behavior

Kit templates ship no developer notes in rendered HTML, and the leak gate passes on a template copied unchanged.

## Urgency

Blocks finalize on every website build that uses the template. The workaround is to edit the project copy. Comments also add bytes to every page.

## Suspected cause

Agent view. Astro passes HTML comments in a component's template body through to the output. Only `{/* */}` comments and frontmatter comments are dropped. The template put its usage notes after the markup as an HTML comment, and `component-build.md:139` and `libraries/prohibitions.md:39` point builders at the template, so the comment spreads to every project.

Files read: the kit template, the project copy (diverges slightly inside the notes, so it is not a byte copy), `dist/index.html` comment positions, finalize log fdd621f8.

Not inspected: whether other kit `.astro` templates carry template-body HTML comments.

Related reports: none found (searched Tamdoma/tamdoma-framework for "html-comment-leak" and "OptimizedImage comment", all states, limit 5).

## Source: operator door message 2026-11-20 (A's terminal t1xr, /chart-issues args)

I need you to take a look at all the pulled issues.I need you to consolidate them and categorize them into their own charts. You will use the following consultants to resolve them: codex astra 6.2 high, agy neon high and claude code fable 5.2 high  You and the consultants will take a look at every issue from the systems perspective. Figure out how to resolve every problem without adding additional complexity by making everything elegant and smooth. Look at all the stock and flow analysis flows, all of the reinforcing and balancing loops in the system, and see where something is stuck. Anticipate potential breakages so nothing breaks. Full autopilot mode Even the signposts. The solutions that I marked as complete in the consumer repos should go like that, unless you find a mistake. Then you can fix it yourself in the chart. When you're done with every individual chart, nudge the w-framework to start the new "akrogon next".
