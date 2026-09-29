# Brief 2: pool schemas plus build-pools.ts

## 1. Goal

Add the pool observations plus citations plus frozen-pool schemas and the deterministic `build-pools.ts` that validates and freezes them. Implements plan D1, D3, D4, D8 plus Implementation notes 2 and 3. Brief 1 helpers are landed; import them.

## 2. Numbered acceptance criteria

1. `schemas/pool-observations.schema.json` accepts `network_id` plus the seven arrays from D1 and rejects a citation without `source_url` and a question record missing `slug` or `group`.
2. `schemas/citations.schema.json` (`1.0.0`) plus `schemas/frozen-pools.schema.json` (`$defs` per frozen file, versions per note 3) accept the D3 shapes and reject a missing `sources` array.
3. `scripts/build-pools.ts` builds every D3 file from a valid observations input: stable JSON, plain consumer arrays unchanged, file `sources` non-empty, per-item source tables on neighborhoods plus geo scopes plus citations.
4. Needs are pool-free: cells come from `assignPersonaCell` on D2 inputs with bogus pool paths, counts from `requiredPoolCounts`, no persona file generated, no name pool read. Proven with `/nonexistent` pool paths and no persona on disk.
5. Every D4 rule halts typed (`POOLS_SCHEMA_INVALID`, `POOL_COUNT_INSUFFICIENT` naming kind plus route plus have plus need) and writes nothing on halt: output dir holds zero new bytes after each halt.
6. `--check` preflight: full pass exits 0 with no writes, partial exits 1 `FROZEN_POOLS_INVALID` naming file plus rule, empty exits 3 `EMPTY`. CLI usage errors exit 2.
7. No import of any Anthropic SDK or API adapter in the script. Section 7 command passes.

## 3. Read-first list

- `.claude/skills/arch-discover-providers/scripts/build-providers.ts` (copy: `HaltError`, `main` exit 0/1/2, Ajv compile at load, `stableJsonForHash` write)
- `.claude/skills/arch-discover-providers/schemas/provider-observations.schema.json` (copy: sourced-value shape, no `_schema_version`)
- `.claude/workspaces/seo/satellite-network/lib/pool-paths.ts` (plus brief-1 `siteRegion`/`siteGeography`)
- `.claude/skills/arch-define-entity/scripts/generate-persona.ts` (`assignPersonaCell`, `personaId`, `BRAND_ARCHETYPES`, `HandoffInputs`)
- `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts` (`requiredPoolCounts`, `seedDigest`, `needsFromCounts`, how `buildPages` uses pool slug strings)
- `.claude/workspaces/seo/satellite-network/lib/satellite-vocabulary.ts` (`PAGE_KINDS`)
- `.claude/workspaces/seo/satellite-network/test/fixture-network/phases/boundary-test.ts` (copy: `bogusPoolPaths` pattern)
- `.claude/hooks/infrastructure/hash-canonical.ts` (`stableJsonForHash`)
- Leaf `plan.md` D1 to D4, D7, D8 plus Implementation notes (registered checkout, read only)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Open the repo index only for a gap in this list.

## 4. Change list and needed interfaces

New files under `.claude/skills/arch-discover-providers/`:

- `schemas/pool-observations.schema.json`: `{network_id, name_topics[], slug_pools[], qa_questions[], qa_topics[], neighborhoods[], qa_geo_scopes[], citations[]}`. Every entry carries `source_url` (https) plus `observed_at` (`YYYY-MM-DD`). Slug entries add `page_kind` plus `route_key`. Neighborhood and scope entries add `geo_key`. Questions add `question` plus `slug` plus `group`. Citations add `url` plus `title` plus optional `publisher`. No `_schema_version`.
- `schemas/citations.schema.json`: `{_schema_version: 1.0.0, citations: [{url, title, publisher?, source_url, observed_at}], sources[]}`.
- `schemas/frozen-pools.schema.json`: `$defs` for name-topics (`1.0.0`), slug-pool (`0.1.0`), qa-questions (`2.0.0`, reuse `QuestionPool` shape plus `sources`), qa-topics (`0.1.0`), neighborhoods (`0.1.0`), qa-geo-scopes (`0.1.0`). Consumer keys keep exact current names. Every def requires non-empty `sources`. Neighborhoods, scopes, citations defs add a per-item source table keyed by value.
- `scripts/build-pools.ts`: CLI `--network-config`, `--observations`, `--output-dir` (the `00-network` dir), `--check`. Flow: parse config (needs `network_id`, `client.industry`, `geography`, `sites[{site_id, site_type, target_city, region?}]`), validate observations schema, compute per-site cells with `assignPersonaCell` using `niche=client.industry`, `geography=\`${target_city} ${region}\``, `seed=\`${network_id}:${site_id}\``, blacklist accumulated in config order, bogus `pool_paths`, then `requiredPoolCounts` per site with `geography={city, region, country}` from brief-1 helpers and bogus paths for fields the function never reads (verify by reading, never assume). Expected files are the union of needs through `networkPoolPaths(outputDir-parent, geo)`. Checks run in D4 order before any write. Writes go to temp files then rename. Slug plus question-slug values must match `^[a-z0-9]+(-[a-z0-9]+)*$` and be unique case-insensitively within each file. Site `site_type` outside `SITE_TYPES` halts `POOLS_SCHEMA_INVALID`.

## 5. Do-not, reasons and exceptions

- Do not copy any plan input-hash formula. Reason: plan-script owns it (D10); this leaf proves file sha256 sensitivity only.
- Do not freeze topic pools. Reason: no producer consumes them; locked exclusion.
- Do not add a second count or path rule. Reason: fixture-network owners are the single source; import them.
- Do not assume which `GenerateInput` fields `requiredPoolCounts` reads. Reason: wrong bogus fields silently change counts; verify by reading `seedDigest` plus `needsFromCounts`.
- Do not write under `issues/` in the worktree. Reason: lifecycle gates reject it.
- Return a mismatch with evidence instead of changing scope or an interface. Exception: a revised brief from B authorizing that change.
- Restated: reuse owners, verify reads, freeze only listed pools, scope changes come back as a mismatch unless B revises this brief.

## 6. Ordered steps

1. Read `buildPages` slug use plus `seedDigest` fields and record which `GenerateInput` fields are read. (Criterion 4)
2. Write the three schema files. Self-check each against one good plus one bad inline JSON via a scratch script. (Criteria 1, 2)
3. Write `build-pools.ts` per section 4. (Criteria 3 to 6)
4. Scratch CLI proof in a temp dir (deleted after): one good build covering two geos plus two route keys, one count halt proving zero new bytes, one `--check` trio (pass, missing file, empty). Paste outputs. (Criteria 3 to 6)
5. Grep the script for `anthropic` plus `@anthropic` plus `ANTHROPIC` proving no match, run section 7 command. (Criterion 7)

The full `build-pools.test.ts` matrix lands in brief 4; this brief leaves the section 7 result plus pasted scratch proof. Advisory size: 4 files, under 20 turns. Work clearly beyond it returns a mismatch with evidence.

## 7. Commands

Run from the worktree root `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/research-pools`:

```bash
export AKROGON_BASE=409eb0264bed608b81e73869399b78ee3724aa9e
bun run hooks:parity && bun run contracts:verify
```

Scratch CLI runs in section 6 are steps, not substitutes for this command.

## 8. Done-when, evidence and report

Done when criteria 1 to 7 hold with pasted scratch CLI outputs plus the grep result plus the section 7 result. Name the exact `--check` exit codes shipped. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
