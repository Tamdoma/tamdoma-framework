# Plan: annotation-leak-rules

Debate off (`debate: "no"`); synthesized directly from brief and design. Verified live: the walker is the shared library at `.claude/skills/_shared/libraries/markdown-leak-walker/index.js` — the brief's path prefix `dev-build-astro/scripts/markdown-leak-walker/` is stale, but its line refs still match (LEAK_PATTERNS at 5-12, text-stripping scan at ~106-115). Design wins on scope: the walker, its fixtures and doc. Two gate scripts consume the walker (`dev-build-astro`, `dev-create-pitch`), each with a `--self-test` fixture entry. Raw `<!-- -->` comments in dist source are skipped by the tag splitter (`scanTextSegments` treats `<...>` as a tag), so the comment rule can only fire on comment markers that surface as visible text — escaped (`&lt;!--`) or typographic (`<!—`) forms — which is exactly the observed production leak.

## Decisions

- D1: Add `{ name: 'html-comment-leak', pattern: /<!(?:-{2,}|[—–]+)|(?:-{2,}|[—–]+)>/g }` to `LEAK_PATTERNS` in `index.js`. It matches ASCII `<!--`/`-->` and typographic `<!—`/`—>`/`<!–`/`–>` delimiters in decoded text; entity-escaped source (`&lt;!--`, `&lt;!—`) is caught because `decodeEntities` runs before matching. Like every existing rule it runs on text segments and writer-content attributes. Raw `<!-- -->` comments in dist source stay invisible (skipped as tags) — the rule flags comment markers only when they render as visible text, matching the brief's "surviving in rendered body text".
- D2: New deny list `.claude/skills/_shared/constants/authoring-lexeme-denylist.json`, shape `{ "$schema": "authoring-lexeme-denylist-v1", "entries": [{ "term": string, "caseSensitive": boolean }] }`. Seed terms — case-insensitive: `citation nugget`, `schema guidance`, `schema markup notes`, `developer handoff`, `placeholder`, `lorem`, `draft note`, `draft-only`, `note to editor`, `component:`; case-sensitive: `TODO`, `FIXME`, `TBD`, `DRAFT`. The list covers both observed leaks (citation nugget, schema guidance, component/placeholder markers) plus the brief's examples. A separate file from `render-ready-prohibitions.json`: that list is source-field prefixes consumed by `test-content-quality`; this list is rendered-text terms consumed by the walker — different consumers, different semantics.
- D3: In `index.js`, load the deny list at module top via `require(path.join(__dirname, '..', '..', 'constants', 'authoring-lexeme-denylist.json'))` — walker-owned data resolved from `__dirname`, so both gate scripts pick it up with zero caller changes and it travels with the vendored `_shared` tree. Build one regex per entry: `new RegExp('(?<!\\w)' + escapeRegExp(term) + '(?!\\w)', entry.caseSensitive ? 'g' : 'gi')`, each tagged `name: 'authoring-lexeme-leak'`. `(?<!\w)`/`(?!\w)` lookarounds instead of `\b` so punctuation-ending terms like `component:` match. Concatenate `LEAK_PATTERNS` and the generated lexeme rules into the single array `collectPatternFindings` iterates — both new rules apply at the existing text-stripping/attribute scan step per done-criterion 1. Reuse the existing `escapeRegExp` helper.
- D4: Extend `dev-build-astro` fixtures only. Fail fixture `scripts/fixtures/markdown-leak/fail/dist/index.html` gains: `&lt;!-- section: intro --&gt;` (escaped ASCII comment), `&lt;!— citation-nugget —&gt;` (the observed em-dash production form), `<blockquote><strong>Citation Nugget:</strong> …</blockquote>` (the observed rendered-annotation form — valid HTML, only the lexeme rule catches it), and `<p>TODO: replace placeholder copy before launch.</p>`. Pass fixture gains a raw `<!-- footer nav -->` comment (proves in-source comments stay invisible) and a lowercase `draft` usage (proves case-sensitive `DRAFT` does not fire). No `dev-create-pitch` fixture changes — its pass fixture contains no deny terms and the same code path is already covered; its self-test must pass unchanged.
- D5: Update `markdown-leak-walker.md` contract: add both rules, name the deny-list path, and state that raw `<!-- -->` comments in dist source are skipped by the tag splitter so only visible/escaped comment text is flagged. Also update the `markdown-leak-dist` and `markdown-leak-dist-pitch` descriptions in both `verification-gates.json` files — they enumerate what the gate verifies and would otherwise go stale (sibling-doc-claim lesson).
- D6: No changes to either `verify-markdown-leak.js` gate script or `selfTest()` — the fail fixture already must exit non-zero and the new rules ride the same scan path. Verification greps fail-fixture stderr for the `html-comment-leak` and `authoring-lexeme-leak` reason names.

## Read-first

- `.claude/skills/_shared/libraries/markdown-leak-walker/index.js` (LEAK_PATTERNS 5-12, `escapeRegExp`, `decodeEntities`, `collectPatternFindings`, `scanTextSegments` ~106-115, `scanAttributes`)
- `.claude/skills/_shared/libraries/markdown-leak-walker/markdown-leak-walker.md` (contract doc to extend)
- `.claude/skills/dev-build-astro/scripts/verify-markdown-leak.js` (gate + `selfTest` fixture entry)
- `.claude/skills/dev-build-astro/scripts/fixtures/markdown-leak/{pass,fail}/dist/index.html` (fixtures to extend)
- `.claude/skills/dev-create-pitch/scripts/verify-markdown-leak.js` + `scripts/fixtures/markdown-leak/` (second consumer; must pass unchanged)
- `.claude/skills/_shared/constants/writer-content-attributes.json` (scanned attributes: `alt`, `title`, `aria-label`) and `render-ready-prohibitions.json` (constants-file conventions)
- `.claude/skills/dev-build-astro/verification-gates.json` and `.claude/skills/dev-create-pitch/verification-gates.json` (gate descriptions, ~lines 47 and 10)

## Interfaces

- `LEAK_PATTERNS`: `[{ name: string, pattern: RegExp }]` with global-flag patterns; `collectPatternFindings` resets `rule.pattern.lastIndex = 0` per rule before exec.
- `scanDist(distPath, { writerContentAttributesPath, shouldStripBlock })` → `[{ file, line, column, reason, snippet }]`; `reason` is `<rule-name>` for text segments and `<rule-name>:<attr>` for attribute hits.
- `formatFinding(finding)` → `file:line:column reason: <name>: <snippet>` on stderr.
- `decodeEntities` maps `&lt;` `&gt;` `&amp;` `&quot;` `&apos;` and numeric/hex entities before matching — escaped comment markers reach rules as literal `<`/`>`.
- Deny list: `{ "$schema": "authoring-lexeme-denylist-v1", "entries": [{ "term": string, "caseSensitive": boolean }] }`, loaded via `require` from `__dirname`-relative `../../constants/`.

## Ordered checklist

1. Add `.claude/skills/_shared/constants/authoring-lexeme-denylist.json` per D2.
2. Edit `index.js` per D1+D3 → `node -e "const w=require('./.claude/skills/_shared/libraries/markdown-leak-walker'); console.log(w.scanHtml('f','<p>&lt;!— x —&gt;</p><p>Citation Nugget: y</p>',[],{}).map(f=>f.reason))"` prints `html-comment-leak` and `authoring-lexeme-leak`.
3. Update fail/pass fixtures per D4 → `bun .claude/skills/dev-build-astro/scripts/verify-markdown-leak.js .claude/skills/dev-build-astro/scripts/fixtures/markdown-leak/fail` exits 1 with both new reason names on stderr; same command on `pass` exits 0.
4. Update `markdown-leak-walker.md` and both `verification-gates.json` descriptions per D5.
5. Run the full verification block below.

## Acceptance criteria

1. `LEAK_PATTERNS` gains `html-comment-leak`; `authoring-lexeme-leak` rules generated from `_shared/constants/authoring-lexeme-denylist.json` run in the same `collectPatternFindings` pass over stripped text and writer-content attributes.
2. The fail fixture trips both new rules (stderr contains `html-comment-leak` and `authoring-lexeme-leak`); the pass fixture exits 0 while containing a raw `<!-- -->` comment.
3. `markdown-leak-walker.md` documents both rules and the deny-list location.
4. `verify-markdown-leak.js --self-test` exits 0 for both `dev-build-astro` and `dev-create-pitch`.
5. `bun run hooks:parity` and `bun run contracts:verify` exit 0.

## Verification

```text
bun .claude/skills/dev-build-astro/scripts/verify-markdown-leak.js .claude/skills/dev-build-astro/scripts/fixtures/markdown-leak/fail
bun .claude/skills/dev-build-astro/scripts/verify-markdown-leak.js .claude/skills/dev-build-astro/scripts/fixtures/markdown-leak/pass
bun .claude/skills/dev-build-astro/scripts/verify-markdown-leak.js --self-test
bun .claude/skills/dev-create-pitch/scripts/verify-markdown-leak.js --self-test
bun run hooks:parity
bun run contracts:verify
```

Expected: the fail-fixture run exits 1 with `html-comment-leak` and `authoring-lexeme-leak` findings on stderr; the pass run and both self-tests exit 0.

## Open limitation

Raw `<!-- -->` comments embedded in shipped dist HTML are invisible to the walker — the tag splitter skips them, so their contents are never scanned by any rule including the lexeme deny list. The gate catches comment markers only when they surface as visible text. Whether developer annotations may legitimately ship as real HTML comments in dist source is a convention question outside this leaf (design scopes to the walker, fixtures, doc). The deny list is fixed and shared, not per-consumer configurable; tuning means editing the constants file.

## Dependencies

None — `blocked-by` is empty and the leaf is self-contained.
