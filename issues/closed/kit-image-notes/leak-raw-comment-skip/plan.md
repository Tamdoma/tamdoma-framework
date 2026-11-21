# Plan: leak-raw-comment-skip

Slot A, plan.synthesis, 2026-11-21. Worktree: `/home/ivan/.akrogon/worktrees/framework/leak-raw-comment-skip` (branch `leak-raw-comment-skip`, base `AKROGON_BASE` 0ad50a0d05).

Design wins over brief on no point; no conflicts found. No credentials named by the design; `akrogon status` shows `env_names: []` and no `Missing:` lines, so no operator blocker. No paid/live operations; no grants; zero model launches this pass, so no count lines.

## Read-first

- `.claude/skills/_shared/libraries/markdown-leak-walker/index.js` — all scanning lives here; `stripBlockedBlocks`, `scanTextSegments`, `scanAttributes`, `scanHtml`, `decodeEntities`, `lineColumn`, `collectPatternFindings`.
- `.claude/skills/_shared/libraries/markdown-leak-walker/markdown-leak-walker.md` — Contract to amend (criterion 6).
- `.claude/skills/_shared/libraries/markdown-leak-walker/raw-comments.test.js` — committed test file (HEAD).
- `.claude/skills/dev-build-astro/scripts/verify-markdown-leak.js`, `.claude/skills/dev-create-pitch/scripts/verify-markdown-leak.js` — the two gate wrappers; both pass the exported default `shouldStripBlock` and `writerContentAttributesPath` only.
- `.claude/skills/_shared/constants/writer-content-attributes.json` — `["alt","title","aria-label"]`.
- Fixtures: `dev-build-astro/scripts/fixtures/markdown-leak/{pass,fail,empty,missing}`, `dev-create-pitch/scripts/fixtures/markdown-leak/{pass,fail,empty,missing}`, `dev-build-astro/scripts/fixtures/verify-404/comment-only-noindex/dist/404.html`, `dev-cf-workers-deploy/test/fixtures/unchanged-output/20-commented-redirect/candidate/dist/offer-b/index.html`.
- `package.json` lines ~108-109, ~190 — script and `framework:verify:rest-b` token placement (locked by design D X2/D4).
- `docs/reference-index.md` (grounding.index); `learnings/LESSONS.md` — no lesson matches this mechanism; none cited.

## Needed interfaces (unchanged signatures)

`scanHtml(filePath, html, attributes, options)`, `scanDist(distPath, options)`, `shouldStripBlock(tagName, attributes)`, `MarkdownLeakDistError`, `formatFinding`. `options.shouldStripBlock` stays supported for both gate callers.

## Decisions

- **D1 — parse5 for skipped-span boundaries.** `parse5.parse(html, { sourceCodeLocationInfo: true })`; comment nodes and strip-block elements are located by `node.sourceCodeLocation` in the original source. Verified on all criterion inputs (abrupt `<!-->`/`<!--->`, `--!>`, unclosed-to-EOF, `<!--` inside `<script>`, `</pre>` inside comment, `<!--` inside attribute value). Rejected: hand-written pass — duplicates tokenizer rules parse5 already implements; parse5 7.3.0 is declared in `package.json` and installed with a CommonJS export.
- **D2 — keep the blanking architecture; match on original source spans through `decodeEntities` once.** `stripBlockedBlocks` is re-implemented to blank each parse5-located skipped span to spaces except `\n` (replaces every non-newline char with a space, preserving length and line numbers); `scanTextSegments`, `scanAttributes`, `collectPatternFindings` unchanged. Rejected: scanning parse5's decoded values — needs index translation to original offsets and invites double-decode (design B F4).
- **D3 — skipped span set.** Walk the document tree; a `#comment` node contributes its span; an element for which `blockPredicate(tagName, node.attrs)` is true contributes its whole-element span and is not descended into; all other elements are descended (plus `template.content`). Earliest-opener-wins and "an excluded element's end tag inside a comment does not end it" fall out of parse5's tokenization, verified.
- **D4 — predicate second argument becomes parse5 `attrs` (array of `{name, value, ...}`)**, replacing the raw attribute string. Only the exported default `shouldStripBlock` is passed by both callers; it ignores the argument, so no caller changes.
- **D5 — Contract wording (criterion 6).** Replace the current "Raw `<!-- -->` comments in dist source are skipped by the tag splitter" sentence with: "Raw `<!-- -->` comments and excluded elements are skipped whole, with boundaries as HTML tokenization sets them, so text inside them is never scanned; escaped comment text in visible text and writer-content attributes is still flagged. Every skipped span keeps its line breaks."
- **D6 — test/script layout per design D4.** `raw-comments.test.js` in the walker folder; `"test:markdown-leak-walker": "bun test --isolate ./.claude/skills/_shared/libraries/markdown-leak-walker/"` on the line directly after `test:sb-markdown-leak`; token `test:markdown-leak-walker` directly after `test:sb-markdown-leak` in `framework:verify:rest-b`. Committed at 6d573fbe4.

## Checklist / waves

Serial-solo: one unit (U1); single wave of one. Per implement-issue's rule, A implements this plan directly with no workers.

- **U1** owns: `.claude/skills/_shared/libraries/markdown-leak-walker/index.js` (re-implement `stripBlockedBlocks` on D1–D3, remove now-unused `escapeRegExp` use for close-pattern if dead), `.claude/skills/_shared/libraries/markdown-leak-walker/markdown-leak-walker.md` (D5 sentence). No shared test resource; no prerequisite units. Committed already (test commit 6d573fbe4): `raw-comments.test.js`, `package.json` script + rest-b token.

Docs: one human/agent doc affected — `.claude/skills/_shared/libraries/markdown-leak-walker/markdown-leak-walker.md` (criterion 6). No SKILL.md changes.

## Verification

| Criterion | Proof command | Size | Rerun trigger |
|---|---|---|---|
| 1, 2, 3, 4 | `bun run test:markdown-leak-walker` | seconds | any edit to `index.js` or the test file |
| 5 | `bun run test:sb-markdown-leak` and `bun run test:sb-pitch-markdown-leak` | seconds | the implementation commit; compare fail-fixture finding count/exit to baseline (19 and 11 findings, exit 1; pass exit 0; missing/empty exit 1) |
| 6 | `grep -F "skipped whole, with boundaries as HTML tokenization sets them" .claude/skills/_shared/libraries/markdown-leak-walker/markdown-leak-walker.md` | seconds | the doc edit |

`bun test` exists at base (`bun test --isolate` throughout `package.json`); the `test:markdown-leak-walker` alias is test-side wiring in the test commit per design D X2 — equivalent direct form `bun test --isolate ./.claude/skills/_shared/libraries/markdown-leak-walker/`. No new proof machinery, no model stage, no recording.

Observed on base 0ad50a0d05 (before product code):

- `check raw-comments-red-main2: 1` — criterion 1 red: 4 expected-empty inputs report `html-comment-leak` (+ `bold-leak:alt` ×2 on `c1b`); boundary test red on the `<!-- use <pre>` case (`['html-comment-leak']`, `bold-leak` missing — the openingPattern's `<pre>` inside the comment blanked through `</pre>`); line test red (5 vs 7). Log: `implementation/check-raw-comments-red-main2-1795264183875-4034141.log`.
- `check sb-markdown-leak-baseline: 0`, `check sb-pitch-markdown-leak-baseline: 0` — criterion 5 baselines green on base.
- The red run also recorded green on main for: escaped-comment flagging (c2a/b), decode-once (c2c/d), and the comment-as-tag boundary holds (c3b script-`<!--`, c3c `data-x="<!--"`, c3e/f/g abrupt/`--!>` closers) — these are regression holds, shown catchable below.

## Condition trace (decisions vs done-criterion conditions)

- **"Escaped comment text still flagged" (criterion 2)** — reachable by D1/D2: parse5 decoding or a double-decode would break it. Case: `escaped comment text` test. Red demo T1a (`decodeEntities` → identity, discarded): test failed; `check raw-comments-red-T1a: 1`, log `implementation/check-raw-comments-red-T1a-1795264187362-4035731.log`.
- **"Entities decoded once" (criterion 2)** — same reach. Case: `entities decode once` test. Red demo T1b (`decodeEntities` applied twice, discarded): test failed; `check raw-comments-red-T1b: 1`, log `implementation/check-raw-comments-red-T1b-1795264193920-4039512.log`.
- **"Comments skipped whole by HTML boundaries" (criteria 1, 3)** — reachable by D3. Case: boundary + c1 tests. Red demo T2 (`scanTextSegments` tagPattern excludes `<!--`, discarded): boundary test failed `['html-comment-leak']` vs `['bold-leak']`; `check raw-comments-red-T2: 1`, log `implementation/check-raw-comments-red-T2-1795264199899-4042191.log`.
- **"Skipped spans keep line breaks" (criterion 4)** — natural red on main (5 vs 7) in `raw-comments-red-main2`; blank-except-newline is the D2 mechanism.
- **Criterion 5 cannot be reached by the decisions**: both callers pass the exported default predicate only (D4), `scanDist`/`MarkdownLeakDistError` are untouched, and the fail fixtures contain no comments, so span changes cannot alter their verdicts; baseline green recorded above. Rerun after the implementation commit stands as the proof command.
- **Criterion 6** is a doc claim; grep proof above.

Temporary edits T1a/T1b/T2 were made on `.claude/skills/_shared/libraries/markdown-leak-walker/index.js`, captured, then fully reverted (working tree diff is empty; the file at HEAD is untouched).

## Record of test commit

`6d573fbe4 test(markdown-leak-walker): raw comment and excluded-element skip cases` — new file plus `package.json`; committed before any product code. New test file, so no `Test-Change` trailer applies.

## Implementation notes

- 2026-11-21, slot B: Handle the EOF source-span case for excluded raw-text elements. The brief's What and design contract pick 3 require whole-element skipping at HTML tokenizer boundaries. Astro build evidence is in `implementation/check-repair-b-astro-eof-1795264665278-264545.log`.
