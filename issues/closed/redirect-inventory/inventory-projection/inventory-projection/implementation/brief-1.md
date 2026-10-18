# Unit 1: redirect-inventory projection rewrite (D1–D8, D11)

Worktree: `/home/ivan/.akrogon/worktrees/framework/inventory-projection-u1` (detached at leaf HEAD `2d275e1c8`; run `bun install --frozen-lockfile --backend=copyfile` there before tests). You own exactly one file: `.claude/skills/test-audit-technical-seo/scripts/build-redirect-inventory.ts`. Nothing else may be edited.

## 1. Goal

Make the inventory projection the redirect-coverage sensor: parse the recorded Screaming Frog CSV through the shared parser, keep only eligible 200 HTML/PDF server paths, coalesce ordinary anchors, exclude hashbangs, fail on query-variant collisions and canonical disagreement, and emit a balancing classification summary on the CLI JSON line. Plan decisions D1–D8, D11.

## 2. Acceptance criteria (planned tests, already committed — never edit them)

In `.claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts` these must go green in your worktree:

- `recorded real crawl projects six HTML entries with balanced summary` — 6 entries, `%C3%A9` serialization in `original_url`/`source`/`final_canonical_url`, query kept in `original_url`, summary counts balance, `buildProposedMap` accepts the written file.
- `eligible projection excludes asset media types and keeps PDF rows` — `text/css`×2 and blank grouped under `media-type`, 404 under `status`, `application/pdf` kept.
- `missing Content Type column fails naming file and headings`.
- `anchor rows coalesce …` and `anchor rows with disagreeing canonicals …`.
- `hashbang rows are excluded and listed while the bare path stays`.
- `distinct HTML and PDF query variants on one path fail naming path and URLs` — message names the path and raw URLs.
- `CLI prints the classification summary` — subprocess runs the real CLI with `--crawl-root`.
- Changed expectations: `query-bearing crawl URLs` expects `"distinct query variants"`; `redirect inventory invokes the old-origin crawl` reads `report.inventory` (return type is now `{ inventory, summary }`).

In your worktree exactly one test stays red, and it is sibling-owned: `coverage basis names eligible crawled HTML and PDF server paths` (the surface string lives in another unit's file). Any other red is yours to repair; a planned test whose expectation is wrong is a mismatch return, not an edit.

## 3. Read-first

- `.claude/skills/test-audit-technical-seo/scripts/build-redirect-inventory.ts` (the file you rewrite)
- `.claude/skills/test-audit-technical-seo/scripts/lib/parse-csv.ts` (shared parser; strips the UTF-8 BOM from the first header cell at its `:56`)
- `.claude/skills/test-audit-technical-seo/schemas/existing-url-inventory.schema.json` (unchanged contract; `format: uri` needs serialized URLs)
- `.claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts` (the contract you must satisfy — read the new tests and the changed call sites)
- `integrations/tests/fixtures/seo-spider/sd-controlled/internal_all.csv` (real recorded crawl: BOM, CRLF, quoted full-width rows)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

All inside `build-redirect-inventory.ts`:

1. Delete the private `parseCsv` and its `CsvState` helpers (`:39-93`); `import { parseCsv } from "./lib/parse-csv";`.
2. `resolveColumns`: require `Address`, `Status Code`, `Content Type`; `Canonical Link Element 1` stays optional (index may be `-1`). Missing required column throws an error naming the internal path and the file's headings (JSON with `internalPath` and `headings`, as today).
3. Classify each data row in order: `status` (non-200 → excluded under group key = raw status value, blank included) → `media-type` (media type = text before `;` on the `Content Type` cell, trimmed, lowercased; not `text/html`/`application/pdf` → excluded under group key = that normalized value, blank included; missing cell counts as blank) → parse `new URL(address)`, keep the existing `not HTTP(S)` protocol throw → `hashbang` (`url.hash.startsWith("#!")` → excluded, append the **raw** address to `hashbang_urls`) → existing credentials and outside-origin throws for kept rows.
4. Per kept row: `pageUrl` = parsed URL with `hash` cleared. `original_url` = `new URL(address).href` **with the fragment kept** (so `/page#top` stays `/page#top`; `/about?x=1&y=two` keeps its query; `café` serializes to `%C3%A9`). `source`/`normalized_path` = `url.pathname`. Canonical = trimmed `Canonical Link Element 1` cell, or the fragment-free `pageUrl.href` when blank; parse it, keep the existing not-HTTP(S) and credentials throws, clear its hash, and serialize `final_canonical_url` with `.href`.
5. Group kept rows by `source`. Per group: distinct page URLs > 1 → throw naming the path and **every raw original URL** (message must contain the literal phrase `distinct query variants`, e.g. `Crawl export contains distinct query variants for one path: ${JSON.stringify({ path, urls })}`); distinct canonicals > 1 → throw naming the path and every raw URL (phrase containing `disagree`, e.g. `… disagree on canonical: …`); otherwise coalesce into one entry, `original_url` from the fragment-free row when one exists else the first row, `coalesced_rows += groupSize - 1`.
6. Summary shape (exact key names): `{ raw_rows, excluded: { status: Record<string, number>, "media-type": Record<string, number>, hashbang: number }, coalesced_rows, emitted_entries, hashbang_urls: string[] }`; `raw_rows` = data-row count; invariant `raw_rows === excludedTotal + coalesced_rows + emitted_entries`.
7. Exported surface: `projectInventory` returns `{ entries, summary }`; new `buildInventoryReport(siteRoot, schemaPath): { inventory, summary }`; `buildInventory` keeps returning `Inventory` (wrapper). `createRedirectInventory` returns `Promise<{ inventory, summary }>`, writes **only** `inventory` to the output file (the summary must not appear in it), and `RedirectInventoryOptions` gains `crawlRoot?: string` — when set, skip `runCrawl` and read that crawl directory directly (manifest + `raw/internal_all.csv`), bypassing `latest.json`/`resolveSiteRoot`. Keep everything schema-validating via `validateInventory` exactly as today, and keep the `sort` by `source`.
8. CLI: accept `--crawl-root <dir>`; print one JSON line `{ outputPath, summary }` (summary exactly as above).

Prerequisites: none. Shared test resource: none (you run the committed fixtures file; a sibling unit edits other files in parallel — never touch them).

## 5. Do-not

- Do not edit the fixtures file, the schema, the inventory entry shape, or any `.md` file — the sibling unit owns them; a stale doc is not your problem.
- Do not change `latest.json`/manifest/raw resolution semantics or `runSeoSpiderCrawl`/`resolveCrawlSiteRoot`; run-binding is a held leaf.
- Do not add flags, fallbacks, or options beyond `--crawl-root`.
- Do not remove the credentials/outside-origin/non-HTTP throws; only the fragment clause moves from throw to classification.
- Do not serialize diagnostics: failure messages and `hashbang_urls` carry the raw CSV strings.
- Scope or interface trouble → return a mismatch with evidence; the exception is a revised brief from A. These exclusions exist to keep the leaf inside its locked design; a real conflict returns to A, never a workaround.

## 6. Ordered steps

1. Read the file and the new fixture tests end to end. Run the fixture command once to see current reds.
2. Rewrite the projection per section 4 (steps 1–6) and the exports/CLI (steps 7–8).
3. Run `akrogon run-check --name u1-fixtures -- bun .claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts` and the tsc line in section 7; repair until only the sibling-owned test is red.
4. Commit on the detached HEAD: `feat(inventory-projection): restrict inventory to eligible HTML and PDF paths`.

Advisory size: 1 file, under 15 turns.

## 7. Commands

```bash
akrogon run-check --name u1-fixtures -- bun .claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts
bun run test:redirect-continuity:tsc
```

## 8. Done-when, evidence and report

Every listed test green except the sibling-owned `coverage basis` one; tsc clean; commit ID reported. Keep command output only via `akrogon run-check` and cite its `check <label>: <exit> <path>` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
