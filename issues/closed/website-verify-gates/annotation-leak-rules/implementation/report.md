# Implementation report: annotation-leak-rules

## Changed files and reasons

- `.claude/skills/_shared/constants/authoring-lexeme-denylist.json` (new): fixed deny list — 10 case-insensitive terms (`citation nugget`, `schema guidance`, `schema markup notes`, `developer handoff`, `placeholder`, `lorem`, `draft note`, `draft-only`, `note to editor`, `component:`) and 4 case-sensitive (`TODO`, `FIXME`, `TBD`, `DRAFT`).
- `.claude/skills/_shared/libraries/markdown-leak-walker/index.js`: `html-comment-leak` added to `LEAK_PATTERNS`; deny list loaded at module top via `fs.readFileSync`/`JSON.parse` from `__dirname/../../constants/`; one `(?<!\w)…(?!\w)` regex per entry tagged `authoring-lexeme-leak`; `collectPatternFindings` iterates the concatenated `LEAK_RULES`. Repair round 1 tightened the comment pattern to `/<!-{2,}|-{2,}>|<![—–]/g` — ASCII `<!--`/`-->` and typographic openers `<!—`/`<!–` match; bare `—>`/`–>` do not (F1: prose-arrow false positive).
- `.claude/skills/dev-build-astro/scripts/fixtures/markdown-leak/fail/dist/index.html`: escaped `<!-- -->`, em-dash `&lt;!— citation-nugget —&gt;`, `Citation Nugget:` blockquote, `TODO:`/`placeholder` line.
- `.claude/skills/dev-build-astro/scripts/fixtures/markdown-leak/pass/dist/index.html`: raw `<!-- footer nav -->` comment, lowercase `draft`, `—&gt;`/`–&gt;` prose arrows (F1 regression).
- `.claude/skills/_shared/libraries/markdown-leak-walker/markdown-leak-walker.md`: both rules documented, deny-list path named, raw-comment skip and bare-typographic-closer behavior stated.
- `.claude/skills/dev-build-astro/verification-gates.json`, `.claude/skills/dev-create-pitch/verification-gates.json`: gate descriptions extended to cover comment markers and authoring lexemes.

## Tests run

- Fail fixture: exit 1, stderr contains `html-comment-leak` and `authoring-lexeme-leak` (6 new-rule findings after repair).
- Pass fixture: exit 0 (`markdown-leak-dist: ok`) with raw comment, lowercase `draft`, and `—>`/`–>` arrows present.
- `verify-markdown-leak.js --self-test`: exit 0 for `dev-build-astro` and `dev-create-pitch`.
- `AKROGON_BASE=6ede1eae… bun run hooks:parity` → 36/36 pass; `bun run contracts:verify` → ok (pre-existing warnings in `test-audit-backlink-portfolio`); `bun run hooks:selftest` → 1507 pass, 0 fail.
- F1 red/green: pass fixture with arrow line failed under the old pattern (2 `html-comment-leak` findings), passes under the repaired pattern.

## Known limitations

- Raw `<!-- -->` comments in dist source are skipped by the tag splitter; their contents are never scanned (documented in walker doc and plan open limitation).
- Double-escaped entities (`&amp;lt;!--`) decode once and are not flagged — matches the existing single-pass decode contract.
- `authoring-lexeme-leak` also scans `alt`/`title`/`aria-label` values — consistent with all other rules, broader than the brief's literal "text-stripping step" wording (review N1).
- Deny list is fixed and shared, not per-consumer configurable.

## Unverified criteria

None — all five acceptance criteria verified on the repaired head.

## Commits

- `2a311aa4` feat(annotation-leak-rules): html-comment and authoring-lexeme leak rules
- `d37bcfed` chore(annotation-leak-rules): drop issue artifacts from leaf branch
- Repair round 1 (F1): committed below as fix commit
