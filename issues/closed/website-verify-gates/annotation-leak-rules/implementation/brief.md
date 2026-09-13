# Implementation brief: annotation-leak-rules

## 1. Goal

Add `html-comment-leak` and `authoring-lexeme-leak` rules to the shared markdown-leak walker so draft annotations (escaped/typographic HTML comments and authoring words) can no longer ship to production pages undetected. Implements plan decisions D1-D6 in `issues/open/website-verify-gates/annotation-leak-rules/plan.md`.

## 2. Acceptance criteria

1. `LEAK_PATTERNS` in `.claude/skills/_shared/libraries/markdown-leak-walker/index.js` gains `html-comment-leak`; `authoring-lexeme-leak` rules generated from `.claude/skills/_shared/constants/authoring-lexeme-denylist.json` run in the same `collectPatternFindings` pass over stripped text and writer-content attributes.
2. The `dev-build-astro` fail fixture trips both new rules (stderr contains `html-comment-leak` and `authoring-lexeme-leak`); the pass fixture exits 0 while containing a raw `<!-- -->` comment.
3. `markdown-leak-walker.md` documents both rules and the deny-list location.
4. `verify-markdown-leak.js --self-test` exits 0 for both `dev-build-astro` and `dev-create-pitch`.
5. `bun run hooks:parity` and `bun run contracts:verify` exit 0.

## 3. Read-first

- `.claude/skills/_shared/libraries/markdown-leak-walker/index.js` (LEAK_PATTERNS lines 5-12, `escapeRegExp`, `decodeEntities`, `collectPatternFindings`, `scanTextSegments` ~106-115, `scanAttributes`)
- `.claude/skills/_shared/libraries/markdown-leak-walker/markdown-leak-walker.md`
- `.claude/skills/dev-build-astro/scripts/verify-markdown-leak.js` (gate + `selfTest`)
- `.claude/skills/dev-build-astro/scripts/fixtures/markdown-leak/{pass,fail}/dist/index.html`
- `.claude/skills/_shared/constants/writer-content-attributes.json` and `render-ready-prohibitions.json` (constants-file conventions to copy)
- `.claude/skills/dev-build-astro/verification-gates.json` (~line 47) and `.claude/skills/dev-create-pitch/verification-gates.json` (~line 10)
- This skill folder's `ponytail.md`

## 4. Change list and needed interfaces

- NEW `.claude/skills/_shared/constants/authoring-lexeme-denylist.json`: `{ "$schema": "authoring-lexeme-denylist-v1", "entries": [{ "term": string, "caseSensitive": boolean }] }`. Case-insensitive terms: `citation nugget`, `schema guidance`, `schema markup notes`, `developer handoff`, `placeholder`, `lorem`, `draft note`, `draft-only`, `note to editor`, `component:`. Case-sensitive terms: `TODO`, `FIXME`, `TBD`, `DRAFT`.
- EDIT `index.js`: (a) add `{ name: 'html-comment-leak', pattern: /<!(?:-{2,}|[—–]+)|(?:-{2,}|[—–]+)>/g }` to `LEAK_PATTERNS`; (b) at module top, `require` the deny list via `path.join(__dirname, '..', '..', 'constants', 'authoring-lexeme-denylist.json')` and build one regex per entry `new RegExp('(?<!\\w)' + escapeRegExp(term) + '(?!\\w)', entry.caseSensitive ? 'g' : 'gi')` each tagged `name: 'authoring-lexeme-leak'`; (c) make `collectPatternFindings` iterate `LEAK_PATTERNS.concat(lexemeRules)` (or an equivalent single combined array). Reuse existing `escapeRegExp`.
- EDIT `fail/dist/index.html`: add `&lt;!-- section: intro --&gt;`, `&lt;!— citation-nugget —&gt;` (em-dash U+2014, the observed production form), `<blockquote><strong>Citation Nugget:</strong> A tankless water heater heats water on demand.</blockquote>`, and `<p>TODO: replace placeholder copy before launch.</p>`.
- EDIT `pass/dist/index.html`: add a raw `<!-- footer nav -->` comment inside `<body>` and a lowercase `draft` usage (e.g. `<p>Our first draft of the season schedule is out.</p>`).
- EDIT `markdown-leak-walker.md`: document both rules, name the deny-list path, state that raw `<!-- -->` comments in dist source are skipped by the tag splitter so only visible/escaped comment text is flagged.
- EDIT both `verification-gates.json`: extend the `markdown-leak-dist` / `markdown-leak-dist-pitch` descriptions to cover comment markers and authoring lexemes.

Interfaces: `LEAK_PATTERNS` is `[{ name, pattern }]` with global-flag regexes; `collectPatternFindings` resets `rule.pattern.lastIndex = 0` per rule. `decodeEntities` maps `&lt;`/`&gt;`/`&amp;`/numeric entities before matching, so `&lt;!--` reaches rules as `<!--`. `scanDist(distPath, { writerContentAttributesPath, shouldStripBlock })` returns findings `{ file, line, column, reason, snippet }`; `reason` is `<rule-name>` in text, `<rule-name>:<attr>` in attributes.

## 5. Do-not, reasons and exceptions

- Do not edit either `verify-markdown-leak.js` gate script or `selfTest()` — the deny list loads inside the walker so callers need no changes; the fail fixture already must exit non-zero.
- Do not add `dev-create-pitch` fixtures — its pass fixture contains no deny terms and the same code path is covered; its self-test must pass unchanged.
- Do not touch `render-ready-prohibitions.json` — it is source-field prefixes for `test-content-quality`, a different consumer and semantics.
- Do not add per-consumer configurability, new dependencies, or exports — fixed shared list, YAGNI.
- Do not weaken existing rules or fixtures.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change. These exclusions exist to keep the diff inside the leaf's owned surface (walker, fixtures, doc); the only exception is a revised brief.

## 6. Ordered steps

1. Write the deny-list JSON and update both fixtures (criterion 1, 2). Run `bun .claude/skills/dev-build-astro/scripts/verify-markdown-leak.js .claude/skills/dev-build-astro/scripts/fixtures/markdown-leak/fail` — expect exit 0 (red: new leaks undetected, proving the hole).
2. Edit `index.js` (criterion 1). Rerun the fail fixture — expect exit 1 with `html-comment-leak` and `authoring-lexeme-leak` on stderr (green). Run the pass fixture — expect exit 0.
3. Update `markdown-leak-walker.md` and both `verification-gates.json` descriptions (criterion 3).
4. Run `bun .claude/skills/dev-build-astro/scripts/verify-markdown-leak.js --self-test` and `bun .claude/skills/dev-create-pitch/scripts/verify-markdown-leak.js --self-test` — both exit 0 (criterion 4).

Advisory size: about 6 files, under 24 turns.

## 7. Commands

```text
AKROGON_BASE=6ede1eae4652d6fe0bb2b01e897bc7af886b00bf
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

All five acceptance criteria verified with pasted command output: the red run (step 1), the green fail-fixture run showing both reason names, the pass-fixture exit 0, both `--self-test` exits 0, and the section-7 command exits 0.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
