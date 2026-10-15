# Brief U1: service-page-coverage.ts counting rule

Worktree: /home/ivan/.akrogon/worktrees/framework/coverage-page-inventory-u1
Leaf: coverage-page-inventory. Plan decisions D1-D6, D10.

## 1. Goal

Extend `scripts/service-page-coverage.ts` from the all-`unavailable` stub into the fixed counting rule that reads `page_inventory` from the verified shared technical pack. Criteria 1-5 and 7 of the leaf brief are proven by `test/coverage-inventory.test.ts` (already committed, currently 6/6 red).

## 2. Acceptance criteria

- Given a verified pack whose `findings.json` carries `page_inventory`, the entry emits one `CoverageFinding` per `cluster.csv` row with deterministic counts, statuses, seeds and `crawl_date`.
- Given no pack binding, a refused/missing/unparseable pack, or a pack without `page_inventory`, the entry emits today's byte-compatible all-`unavailable` rows (no new keys).
- The planned test file passes green; `test/coverage-unavailable.test.ts` stays green (byte-compat guard).

## 3. Read-first

- `scripts/service-page-coverage.ts` — the file being extended (guards, cluster CSV reader, `writeJsonAtomic`, `verifyPack` wiring).
- `scripts/select-technical-pack.ts` — `verifyPack`, `RunnerHalt`, `normalizeHost`.
- `scripts/lib/pull-rebuild.ts` — `resolveClusterTaxonomy`, `DEFAULT_CLUSTER_TAXONOMY`, `normalizeLabel`, `TargetSiteTokens`.
- `../test-audit-technical-seo/scripts/build-page-inventory.ts` — writer of the `page_inventory` schema consumed.
- `test/coverage-inventory.test.ts` — the pinned contract; read every assertion.
- `test/coverage-unavailable.test.ts` — the no-inventory contract that must not regress.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and interfaces

Owns:
- `.claude/skills/test-audit-backlink-portfolio/scripts/service-page-coverage.ts`
- `.claude/skills/test-audit-backlink-portfolio/scripts/lib/pull-rebuild.ts` — add `export` to `normalizeLabel` and `DEFAULT_CLUSTER_TAXONOMY` only.

`page_inventory` shape (from build-page-inventory.ts, merged upstream):
```typescript
{
  crawl_root: string; site: string; crawl_date: string;
  manifest_status: string;          // "complete" expected
  rooted_at_site_root: boolean;
  source_file: string;
  pages: Array<{
    address: string | null;
    status_code: number | null;
    content_type: string | null;
    indexability: string | null;    // "Indexable" / "Non-Indexable"
    canonical: { state: "none"|"self"|"other"|"conflicting"; target: string|null };
    title: string|null; h1: string|null;
    incomplete: string[];           // e.g. ["title","h1"], or ["canonical"] when conflicting
  }>;
}
```

Rule, verbatim from plan D2-D6 plus the plan's dated Implementation notes (read them — they correct D3's veto math):

- **Pack resolution**: unchanged. `manifest.technical_pack` binding wins; `--shared-pack-root` must resolve to it (`PACK_MISMATCH`); `verifyPack(root, target_host, sha)` before reading; `RunnerHalt` -> `shared-pack-refused:<CODE>: <message>`. No binding + no flag -> `shared-pack-none`. Flag without binding -> verify against `normalizeHost(manifest.target_url host)`. Then read `findings.json`: missing/unparseable -> `shared-pack-missing-findings`; no `page_inventory` key -> `shared-pack-no-page-inventory`. With `page_inventory` present, run the counting rule. (The `page-inventory-not-implemented` reason disappears.)
- **Excluded sections**: a page is excluded when any lowercased path segment equals one of `blog blogs news tag tags category categories author authors feed feeds rss sitemap robots` (whole segment, any depth). Excluded pages enter no set.
- **Cluster phrases**: `resolveClusterTaxonomy(manifest.target_site_tokens)` — export it already exists; gives analyst mapping or `DEFAULT_CLUSTER_TAXONOMY` or `null` (empty mapping; then no clusters exist anyway). A `cluster.csv` `normalized_label` matching no taxonomy entry via `normalizeLabel(taxonomyKey) === normalized_label` yields `coverage_status: "unavailable"`, reason `cluster-not-in-taxonomy:<label>` (still with `crawl_date` and `source_used: "technical-seo-audit"`).
- **Segment match**: split each lowercased path segment on `-` and `_`; strip one trailing `s` from tokens and phrase words (length > 1); a phrase (taxonomy keyword) matches a segment when its normalized words occur consecutively in the segment's tokens. A page matches a cluster when any phrase matches any segment of its URL pathname. One page may match several clusters.
- **Sets per cluster** (matched pages only):
  - `unresolved`: `incomplete.length > 0` (includes `canonical.state === "conflicting"` — the mapper marks canonical in `incomplete`). Listed as `unresolved_pages: [{url, missing: incomplete}]`.
  - `canonical.state === "other"`: dropped from every set (resolved duplicate).
  - `not_live`: otherwise, when `status_code !== 200` or `indexability !== "Indexable"` or content_type not starting `text/html`. Listed as `not_live_pages: [{url, status_code, indexability, seed: "fix-this-page"}]`.
  - `counted`: otherwise — 200 + Indexable + text/html + canonical none|self + no incomplete. `service_page_urls` = sorted counted addresses; `service_page_count` = length.
  - Precedence: unresolved > canonical-other > not_live > counted.
- **Marks**: read `<run_root>/analysis/coverage-unclear-marks.json` when it exists; bare array of `{page: string, cluster_id: string}`. Malformed JSON or wrong-shaped entries -> refuse `MALFORMED_UNCLEAR_MARKS` naming the file. `page` is a URL or path; match marks to pages by URL pathname (a mark's `page` parses to a pathname; an inventory `address` parses to a pathname). Marks scope per `cluster_id` (the finding `cluster_id` = `normalized_label`). A mark whose page is not in the inventory still counts toward that cluster's upward veto edge. `unclear_pages: [{url, cluster_id}]` lists the cluster's marks (url = the mark's `page` value).
- **Status**: `zero` (0 counted), `one` (1), `covered` (>=2). Veto -> `unavailable` when a boundary could move: upward `counted <= 1 AND (unresolved + marksOnNotCounted) >= 1`; downward `(counted - marksOnCounted) <= 0` when counted == 1, or `<= 1` when counted >= 2 — i.e. veto when `counted >= 1 AND counted - mRem <= 0`, or `counted >= 2 AND counted - mRem <= 1`. Compose reasons `unresolved-candidate:<n> page(s) could move the count` and `unclear-mark:<page>` (`;`-joined, deterministic order: unresolved-candidate first, then one `unclear-mark:<page>` per mark sorted). Vetoed rows keep the real `counted` values, `service_page_urls`, `crawl_date`, `source_used: "technical-seo-audit"`, plus `unavailable_reason`.
- **Seed**: `zero` gets `recommendation_seed` `add-service-page-small-cluster` (link_count <3) / `-medium-` (3-10) / `-large-` (>10) and `severity` `low`/`medium`/`high` on the same bands ONLY when `page_inventory.manifest_status === "complete"` AND `rooted_at_site_root === true` AND `manifest.cluster_taxonomy_source === "analyst"` (absent flag = default = no seed) AND `not_live` empty AND not vetoed. `one` and `covered` emit neither seed nor severity.
- **Finding shape**: inventory-backed rows gain `crawl_date` (verbatim `page_inventory.crawl_date`), `not_live_pages`, `unresolved_pages`, `unclear_pages`, `source_used: "technical-seo-audit"`. Rows sorted by `cluster_signature` as today.
- `CoverageFinding` type widens: `coverage_status: "zero"|"one"|"covered"|"unavailable"`, optional `severity`, `recommendation_seed`, `unavailable_reason`, `crawl_date`, `not_live_pages`, `unresolved_pages`, `unclear_pages`.

## 5. Do-not

- Do not edit tests, fixtures, package.json, or any file outside the owned list; a planned test that stays red once your code is correct is a mismatch, not a test fix.
- Do not change CLI args, refusal codes already emitted, or `verifyPack` call order.
- Do not emit `severity`/`recommendation_seed` on `unavailable`, `one`, or `covered`; never emit `expand-thin-coverage-*` seeds.
- Do not write prose sentences into the script's output; seeds stay seed names.
- Do not add fallbacks for malformed `page_inventory`: trust the mapper's schema, but a `pages` entry that is not an object with the declared fields is `MALFORMED` evidence — refusal `MALFORMED_PAGE_INVENTORY` naming the findings path is the documented behavior (no silent skip).

## 6. Ordered steps (~2 files, ~10 turns)

1. Export `normalizeLabel` and `DEFAULT_CLUSTER_TAXONOMY` from `lib/pull-rebuild.ts` (add `export` keyword only).
2. Extend `service-page-coverage.ts`: `PageInventory` types, inventory reader, matcher (tokenize/normalize/consecutive), per-cluster set classification, marks reader + `MALFORMED_UNCLEAR_MARKS`, veto, seeds/severity, extended finding emit. Keep the unavailable path byte-identical.
3. Run `bun test ./.claude/skills/test-audit-backlink-portfolio/test/coverage-inventory.test.ts` — expect 6/6 green.
4. Run `bun test ./.claude/skills/test-audit-backlink-portfolio/test/coverage-unavailable.test.ts` — stays green.
5. Commit with `feat(backlink): ...` naming the leaf.

## 7. Commands

- `bun test ./.claude/skills/test-audit-backlink-portfolio/test/coverage-inventory.test.ts`
- `bun test ./.claude/skills/test-audit-backlink-portfolio/test/coverage-unavailable.test.ts`
- `bun run skills:typecheck` (only to confirm your file still typechecks — it is already in the file list? no: run `bunx tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --types bun .claude/skills/test-audit-backlink-portfolio/scripts/service-page-coverage.ts .claude/skills/test-audit-backlink-portfolio/scripts/lib/pull-rebuild.ts`)
- Run `bun install --frozen-lockfile --backend=copyfile` first if `node_modules` is absent.

## 8. Done-when, evidence and report

All criteria above green with pasted outputs. Commit id returned. Fill:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
