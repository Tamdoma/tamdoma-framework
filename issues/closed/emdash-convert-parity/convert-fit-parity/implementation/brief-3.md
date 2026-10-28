# Sub-brief U3: write-profile route map (convert-fit-parity, wave 1)

## 1. Goal

In `.claude/skills/dev-build-emdash/scripts/write-profile.ts` replace the `findJsonLdGraph` first-found paste with the per-route JSON-LD map, and make `extractLayoutMarkup` skip `application/ld+json` elements. Plan decisions: D1 (pinned contract), D4. Done-criteria covered: 1-5 on the producer side (served proofs are A's runs).

## 2. Numbered acceptance criteria

1. `findJsonLdGraph` is deleted; nothing in the file scans `src/`, `dist`, or `dist-static` for a first parseable JSON-LD.
2. A module function builds the route map from `staticDistDir(projectDir)` output: every `.html` file (from `listFilesRecursive`, sorted) contributes key `"/" + <rel-minus-.html>` with trailing `/index` removed, so `index.html`→`/`, `about.html`→`/about`, `locations/north-town.html`→`/locations/north-town`, `about/index.html`→`/about`; on a key collision the first file in sorted order wins. Value = each `script[type="application/ld+json"]` element's `innerHTML.trim()` in document order; a key is set only when the list is non-empty.
3. `extractLayoutMarkup`'s `collect` skips `script` elements whose `type` attribute equals `application/ld+json`, so blocks never enter `ANALYTICS_HEAD`/`ANALYTICS_BODY`.
4. The layout substitution replaces `'[JSON_LD_BY_ROUTE]'` (the pattern carries the quotes) with a serialized object literal: `{ "/": ["<block>", ...] }` where each block string is escaped through the existing `jsStringLiteral`; empty map serializes as `{}`.
5. The generated `src/layouts/BaseLayout.astro` holds the map inline (it is the only JSON-LD source; nothing else emits `application/ld+json`).

## 3. Read-first list

- `scripts/write-profile.ts` — `extractLayoutMarkup` (~lines 140-185), `findJsonLdGraph` (~lines 195-215), `jsStringLiteral`, the layout `.replace` chain in `main` (~line 390).
- `scripts/lib/convert-shared.ts` — `staticDistDir`, `listFilesRecursive`.
- `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-layout.astro` — sibling unit replaces `SITE_GRAPH` with `JSON_LD_BY_ROUTE` there; the pinned emitted form is `{jsonLdBlocks.map((block) => <script type="application/ld+json" set:html={block} />)}` with `const JSON_LD_BY_ROUTE: Record<string, string[]> = "[JSON_LD_BY_ROUTE]";`. You may read it but MUST NOT edit it.
- `node-html-parser` `parse`/`querySelectorAll` usage already in this file (`extractLayoutMarkup`) — reuse it for block capture; the attribute read is the element's `type` (`getAttribute`/`rawAttrs` as the parser exposes; the file's existing `collect` iterates `querySelectorAll("script,noscript")` — filter on `type` there and in your map builder with the same selector `script[type="application/ld+json"]` or equivalent).
- This skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

- Owns: `scripts/write-profile.ts` only.
- The serialization must produce text like `{ "/": ["{\"@type\":\"Organization\"...}"], "/404": [...] }` — build it by joining `[jsStringLiteral(key), blocks.map(jsStringLiteral).join(",")]` entries; the `</`-escaping inside `jsStringLiteral` is required because the map sits in Astro frontmatter.
- Keep `main`'s write order: map is computed from `staticDir`/`staticDistDir` after `extractLayoutMarkup(staticDir)`, before the layout `.replace` chain.
- Consumers (do not edit): `pattern-emdash-layout.astro` (placeholder, sibling), `scripts/lib/compare.ts` `jsonLdBlocks`/`normalizeJsonLd` (verifies verbatim `innerHTML` equality).
- No prerequisites; shares no paths or test resources with sibling units.

## 5. Do-not, reasons and exceptions

- Do NOT edit the pattern file, `convert-fit.ts`, quickref/README, or any test file — siblings and A own them.
- Do NOT re-serialize parsed JSON into the map — criterion proof compares `innerHTML` through `normalizeJsonLd`; verbatim strings keep identity.
- Do NOT keep `findJsonLdGraph` as a fallback for src-only JSON-LD — criterion 5 requires src-only blocks to be dropped entirely.
- Do NOT write or edit tests — a red planned test is a mismatch return.
- A conflicting requirement returns a mismatch with evidence; the exception is a revised brief from A.

Restated: mismatch-return instead of scope change; only an A-revised brief authorizes deviation.

## 6. Ordered steps

1. Add the map builder next to `findJsonLdGraph` (delete `findJsonLdGraph`), wired in `main` where `graph` was computed (~1 file).
2. Add the `ld+json` skip inside `extractLayoutMarkup`'s `collect`.
3. Update the layout `.replace` chain: drop `'[JSON_LD_GRAPH]'`, add `'[JSON_LD_BY_ROUTE]'` → serialized map.
4. Run section-7 commands.

Advisory size: 1 file, under ~10 turns.

## 7. Commands

```sh
akrogon run-check --name u3-layout-map -- bun test --isolate ./.claude/skills/dev-build-emdash/test/write-profile.test.ts -t "JSON-LD|route map"
```

Two of these tests exercise write-profile end-to-end (each runs `bun install` inside the scratch project; ~30-60 s each). All three must pass. Note: they were red at commit — the "kit layout contract text" test also depends on the sibling's pattern edit, so if only that case fails after your work, return a mismatch naming U1 rather than editing the pattern. `bun install --frozen-lockfile --backend=copyfile` first if `node_modules` is absent.

## 8. Done-when, evidence and report

Criteria green or sibling-caused red reported as mismatch, run-check cited, commit(s) containing only `scripts/write-profile.ts`, report lines filled:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
