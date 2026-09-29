# Brief U2: sitemap gate head checks (canonical-gates)

## 1. Goal

Implement plan D2-D6 plus checklist items 3 and 5 (sitemap half): extend `scripts/verify-sitemap.js` with the origin-record reader, standalone expected-URL builder, per-page head check and dirty-loc check, with fixtures. All paths below are under `.claude/skills/dev-build-astro/` in your worktree.

## 2. Numbered acceptance criteria

AC-U2.1: Record read order is dist validation (existing `MISSING_DIST`/`EMPTY_DIST` passthrough), then `dist/.build-origin.json`, then sitemap shape, then head. Missing record emits `SITEMAP_ORIGIN_MISSING:<dist>/.build-origin.json -- see kit/README.md "Existing-site canonical repair"`. Unparseable JSON or empty site/base emits `SITEMAP_ORIGIN_MALFORMED:<detail>` with the same pointer. No ambient env read, no sitemap-host trust.
AC-U2.2: Expected URLs come from a standalone function that imports neither `pageUrl` nor `sitemap-slice.normalizePathname` (prove with grep). Rule: `pseudo = base === '/' ? '/' + rel : base + '/' + rel` from the posix rel path under `dist/`; `/index.html` maps to `/`, `base + '/index.html'` maps to `base + '/'`, else strip exactly one terminal `.html`; result is `new URL(pseudo, site).href`. Case and percent-encoding pass through.
AC-U2.3: Head check per page: indexable pages carry exactly one canonical, og:url and twitter:url, each equal to AC-U2.2; noindex pages carry none. Findings: `HEAD_TAG_MISSING:<route>:<tag>`, `HEAD_TAG_DUPLICATE:<route>:<tag>:<n>`, `HEAD_TAG_MISMATCH:<route>:<tag>:expected=<e>:actual=<a>`, `HEAD_NOINDEX_TAGGED:<route>:<tag>` with tag in `canonical`, `og:url`, `twitter:url`. `dist/404.html` is skipped. Indexability stays with `readBuiltRouteIndexability`; resolve each record's file via route candidates (`<route>.html`, `<route>/index.html`, `/` to `index.html`). All findings go to `console.error`. Keep the existing module exports.
AC-U2.4: Every sitemap `<loc>` must exactly equal one AC-U2.2 expected URL string, else `SITEMAP_DIRTY_LOC:<loc>`. Existing parity, duplicate, relative and mixed-host checks stay.
AC-U2.5: Parsing uses `node-html-parser` on the `head` element only: `link` with lowercased `rel === 'canonical'` reads `href`; `meta` with lowercased `property === 'og:url'` or `name === 'twitter:url'` reads `content`; values trimmed. Missing `head` yields zero tags.
AC-U2.6: Fixtures, all hand-written (no generator may import `pageUrl`; site `https://example.com`, base `/` except `head-wrong-base` which uses base `/docs`): `head-missing-tag` (MISSING; page also embeds a fake canonical string inside a `<script>` to pin AC-U2.5), `head-duplicate-tag` (DUPLICATE), `head-relative-url`, `head-wrong-host`, `head-wrong-base`, `head-query-hash`, `head-html-suffix`, `head-tag-disagree`, `head-cross-page-canonical` (each MISMATCH), `head-noindex-tagged` (NOINDEX_TAGGED), `sitemap-dirty-loc-tags-repeat` (DIRTY_LOC: loc `https://example.com/about.html` repeated by all three tags), `origin-missing` (ORIGIN_MISSING, otherwise valid). `pass` and `over-limit-multifile-pass` gain a record, correct tags on indexable pages, and exact-string locs. Every other pre-existing fixture except `missing` gains a valid record only, keeping its original finding. `bun run test:sitemap-shape` is green; every negative case asserts exit 1 plus its finding prefix.
AC-U2.7: Red first: register the new cases plus fixtures against the unmodified gate and show them failing open (unexpected pass or wrong finding); then implement and show green. Paste both runs.

## 3. Read-first list

- `.claude/skills/dev-build-astro/scripts/verify-sitemap.js`
- `.claude/skills/dev-build-astro/scripts/sitemap-slice.js` (reuse discovery and parity; do not reuse its normalizer for expected values)
- `.claude/skills/dev-build-astro/kit/pattern-sitemap-finalizer.cjs` (robots reader only; contract untouched)
- `.claude/skills/dev-build-astro/kit/pattern-page-url.test.ts` (frozen mapping to mirror independently)
- `.claude/skills/dev-build-astro/scripts/verify-schema-conformance.js` (the `node-html-parser` head-query pattern to copy)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Open the grounding index only on a gap in this list.

## 4. Change list and needed interfaces

- Prerequisite chunks: none. First-wave unit; the record shape (`{"site", "base"}` at `dist/.build-origin.json`) is plan-defined, so no code dependency on U1.
- Owned paths: `scripts/verify-sitemap.js`, `scripts/fixtures/sitemap/*`.
- Consumed interface: `readBuiltRouteIndexability(distPath)` records with `route` and `robots_content`.
- Shared test resource: none.

## 5. Do-not, reasons and exceptions

- Do not import `pageUrl` or `sitemap-slice.normalizePathname` into the expected builder, and do not generate fixtures with `pageUrl`. Reason: the brief requires independent expected values; sharing the helper would let a helper bug pass the gate.
- Do not touch `verify-404.js` or its fixtures. Reason: U3 owns them.
- Do not touch the finalizer, config template, docs, or the mpa fixture. Reason: other units own them.
- On a scope or interface conflict, return a mismatch with evidence instead of changing scope. The exception is a revised brief from B authorizing that change.
- Restated: reasons keep the gate independent and ownership single; the only exception path is a revised brief.

## 6. Ordered steps

1. Run `bun install` at the worktree root; confirm `bun run test:sitemap-shape` is green at base.
2. Write the D8 fixtures and register their cases in the self-test `cases` array; run for red evidence per AC-U2.7.
3. Implement the record reader (AC-U2.1), expected builder (AC-U2.2), head check (AC-U2.3, AC-U2.5) and dirty-loc check (AC-U2.4).
4. Add records to old fixtures and update `pass` plus `over-limit-multifile-pass` (AC-U2.6); run `bun run test:sitemap-shape` for green.
5. Run the section 7 commands; commit only owned paths.

Advisory size: about 16 small files, under 48 turns.

## 7. Commands

From the worktree root:

```bash
bun run test:sitemap-shape
AKROGON_BASE=17c2d82de9db17824adeaa42f7c846a21c4862bb : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Do not run the full suite.

## 8. Done-when, evidence and report

Done when AC-U2.1 through AC-U2.7 hold, section 7 is green, and only owned paths are committed. Paste the red and green `test:sitemap-shape` outputs, the independence grep, and the section 7 output. Full log to `/tmp/canonical-gates-u2.log`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
