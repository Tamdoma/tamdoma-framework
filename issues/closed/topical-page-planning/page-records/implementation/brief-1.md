# Brief U1: record lib, pool paths, schemas, smell extractor

## 1. Goal

Land the shared foundation for page records: plan D1, D2, D3, D6 (type, reserved set, value check, `page_records_path`) plus the observation/frozen schemas and the pool-smell extractor coverage (C2 groundwork).

## 2. Numbered acceptance criteria

1. `lib/page-records.ts` exports `PageRecord`, `PageRecordObservation`, `RESERVED_SLUGS`, `assertValidPageRecord`; the new unit test proves one accept plus five rejections (empty subject, empty title, bad slug, reserved slug, smell-banned title, smell-banned slug counts as the fifth pair: title and slug each checked).
2. `PoolPaths` has required `page_records_path`; `networkPoolPaths` and `skillPoolPaths` return it; every existing `PoolPaths` literal in the repo still typechecks and its suite passes.
3. Observation schema accepts a valid `page_records` array and rejects a missing key; frozen schema validates the new `page-records` file shape.
4. `poolCopyGroupsFromData` emits `title` and `slug` groups from `{records:[...]}`; the CLI scan covers the page-records file with the same single ban list.

## 3. Read-first list

- `.claude/workspaces/seo/satellite-network/lib/pool-paths.ts`
- `.claude/skills/_shared/scripts/pool-smell.ts`
- `.claude/skills/arch-discover-providers/schemas/pool-observations.schema.json`
- `.claude/skills/arch-discover-providers/schemas/frozen-pools.schema.json`
- `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts` lines 160-170 (reserved list source)
- Copy pattern: `QuestionRecord` handling in `pool-paths.ts` plus `pool-smell.ts` questions branch
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns: `lib/page-records.ts` (new), `lib/pool-paths.ts`, both provider schemas, `_shared/scripts/pool-smell.ts`, `_shared/scripts/pool-smell.test.ts` (literal fix), `arch-define-entity/scripts/generate-persona.ts` (validator literal only), `arch-differentiate-satellite-anatomy/test/acceptance.test.ts` (literal only), `arch-differentiate-satellite-anatomy/test/question-records.test.ts` (literal only), `arch-discover-providers/scripts/build-pools.ts` (bogus literal only), `seo/satellite-network/test/fixture-network/phases/boundary-test.ts` (bogus literal only), new `seo/satellite-network/test/page-records.test.ts`, two minimal fixture `page-records.json` files. Prerequisites: none. No shared test resource.

Binding interfaces (copy, do not redesign):

```ts
interface PageRecord { record_id: string; subject: string; title: string; slug: string; group: string; page_kind: 'article'|'topic_hub'|'topn_list'|'comparison'; route_key: string }
type PageRecordObservation = PageRecord & { source_url: string; observed_at: string };
const RESERVED_SLUGS: ReadonlySet<string> = new Set(['home','index','admin','wp-admin','api','sitemap','robots','feed','rss']);
function assertValidPageRecord(record: PageRecord, bans: BanFile): void; // throws PageRecordError{code,detail}
interface BanFile { banned_tokens: string[]; phrase_patterns: string[]; phrase_repetition_threshold: number }
```

- Check order: trimmed subject/title non-empty, slug matches `^[a-z0-9]+(-[a-z0-9]+)*$`, slug not in `RESERVED_SLUGS`, `smellPoolValues([title],bans)` empty, `smellPoolValues([slug],bans)` empty. Import the smell types/value via relative path from lib to `_shared/scripts/pool-smell.ts` (same direction `build-pools.ts` already uses).
- `networkPoolPaths`: `page_records_path: join(networkRoot,'00-network','pools','page-records.json')` where networkRoot is the existing `dirname` logic already in that function (read it, extend it).
- `skillPoolPaths`: `page_records_path: join(sitemapSkillData,'page-records',niche+'.json')` reusing the existing `sitemapSkillData` const.
- Observation schema: add required `page_records` array; item requires `subject,title,slug,group,page_kind,route_key,source_url,observed_at`, all strings minLength 1, `additionalProperties:false`, https pattern plus date format on provenance like siblings.
- Frozen schema: add `$defs['page-records']` with const `_schema_version:'1.0.0'`, `records` array of `{record_id,subject,title,slug,group,page_kind,route_key}` minLength 1, plus `sources` list; add a `$defs/record` object like `$defs/question`.
- Extractor: in `poolCopyGroupsFromData`, when `record.records` is an array of objects, push `{field:'title',values:titles}` and `{field:'slug',values:slugs}`; in `derivePoolFiles` push `{pool:'page-records',filePath:poolPaths.page_records_path}`.
- Literal fixes: add `page_records_path` pointing at a real file: qa fixtures use new `<qaDir>/page-records.json` (`{_schema_version:'1.0.0',records:[],sources:['https://example.com/seed']}`); bogus literals use `/nonexistent/page-records.json`; `pool-smell.test.ts` literal uses a new minimal file next to its other fixtures (inspect that test first); persona validator reads the string through and passes it back (existence checks stay as they are).

## 5. Do-not, reasons and exceptions

- Do not touch `generate-sitemap.ts` logic, `build-pools.ts` logic, `network-plan.ts`, `prepare-briefs.ts`, or any doc: other units own them; touching them causes cherry-pick conflicts.
- Do not change the reserved word list: it must stay byte-identical to the sitemap source.
- Do not invent a second ban list or second reserved list: single-source is the point of D2/D3.
- Do not commit anything under `issues/`: the phase gate refuses it.
- On any conflict between this brief and the plan, return a mismatch with file, line, and smallest fix instead of changing scope or an interface; the exception is a revised brief from B authorizing the change.
- Restated: other units' files stay untouched because parallel waves share the lane; lists stay single-sourced because duplication is the defect class; `issues/` stays out of the branch because the gate rejects it; mismatches return to B because only B revises the contract.

## 6. Ordered steps

1. Write `seo/satellite-network/test/page-records.test.ts` first (bun:test, 1 accept plus 5 rejections) and watch it fail on missing module (criterion 1).
2. Write `lib/page-records.ts` to green the test (criterion 1). About 5 files, under 20 turns; beyond that return a mismatch with evidence.
3. Extend `lib/pool-paths.ts` plus every literal listed in section 4 (criterion 2).
4. Extend both schemas (criterion 3).
5. Extend the extractor plus `derivePoolFiles` (criterion 4).
6. Run section 7 commands; repair only this unit's files.

## 7. Commands

From the worktree root, after `bun install`:

```sh
export AKROGON_BASE=ce0e1b6550c7b1f96a034209234c829cf349d4f5
bun test ./claude/workspaces/seo/satellite-network/test/page-records.test.ts
bun test ./claude/skills/_shared/scripts/pool-smell.test.ts
bun test ./claude/skills/arch-differentiate-satellite-anatomy/test/question-records.test.ts
bun test ./claude/skills/arch-discover-providers/test/build-pools.test.ts
bun run hooks:parity && bun run contracts:verify
```

Run only these, never the full suite.

## 8. Done-when, evidence and report

Done when criteria 1-4 hold with the section 7 commands pasted green. Grep `qa_geo_scopes_path` for any missed literal and report the count.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
