# Brief 1: vocabulary + pool-path modules (plan checklist 1-2)

## 1. Goal

Create the two single-producer modules later units import: the satellite vocabulary owners (plan D3)
and the pool-path module (plan D5). No consumers change in this unit.

## 2. Numbered acceptance criteria

1. `.claude/workspaces/seo/satellite-network/lib/satellite-vocabulary.ts` exists and exports `SiteType`,
   `PageKind`, `pageRoute`, `distRoute`, `isConfigSiteId`, `configSiteId` with the section 4 semantics.
2. `.claude/workspaces/seo/satellite-network/lib/pool-paths.ts` exists and exports exactly the section 4
   interface; `skillPoolPaths('hvac', {city:'Phoenix',region:'AZ',country:'USA'})` points at files that
   exist on disk; `networkPoolPaths('<root>', {city:'Tucson',region:'AZ',country:'USA'})` returns the
   section 4 layout; `geoKey` returns `phoenix-az` and `tucson-az`.
3. A temp check script fails before the change (imports missing) and passes after; it is deleted afterwards.
4. The section 7 changed-test command is green.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- Leaf plan D3/D5: `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-network-simplify/satellite-foundation/fixture-network/plan.md`.
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` lines 8-23
  (`CANONICAL_PAGE_KINDS`, the 14 values to copy verbatim).
- `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts` lines 200-245
  (`slugify`, `geoKey`, `poolPath`, pool data paths to replicate).
- `.claude/workspaces/seo/satellite-network/lib/site-state.ts` (pattern to copy: small pure module,
  exported types plus functions, zero dependencies).
- Open the grounding index only on a gap in this list.

## 4. Change list and needed interfaces

New files only (2 files, both under `.claude/workspaces/seo/satellite-network/lib/`):

```ts
// satellite-vocabulary.ts
export type SiteType = 'partner_business' | 'review_or_comparison' | 'info_or_blog' | 'local_qa';
export type PageKind = 'home' | 'service' | 'service_city' | 'about' | 'contact' | 'blog_post'
  | 'topn_list' | 'provider_review' | 'comparison' | 'article' | 'topic_hub'
  | 'question_detail' | 'topic_cluster' | 'geo_cluster';
export function pageRoute(page: { url_path: string }): string; // returns url_path; throws on empty or non-/-prefixed
export function distRoute(distDir: string, filePath: string): string; // 'a/b/index.html'->'/a/b', 'index.html'->'/', 'x.html'->'/x'
export function isConfigSiteId(id: string): boolean; // /^site-\d+$/
export function configSiteId(index: number): string; // 1-based: configSiteId(1) === 'site-1'
```

`distRoute` strips the `distDir` prefix, normalizes `\` to `/`, drops a trailing `/index.html` or `.html`
suffix, and returns `'/'` for the empty remainder, else `'/' + remainder`.

```ts
// pool-paths.ts (design verbatim)
export interface SiteGeography { city: string; region: string; country: string }
export type NameTopicSource =
  | { kind: 'archetype_pool' }
  | { kind: 'network'; name_topics_path: string };
export interface PoolPaths {
  name_pool_dir: string; slug_pool_dir: string; name_topics: NameTopicSource;
  qa_questions_path: string; qa_topics_path: string;
  neighborhoods_path: string; qa_geo_scopes_path: string;
}
export interface NameTopics { _schema_version: '1.0.0'; topics: string[] }
export interface QuestionRecord { question: string; slug: string; group: string }
export interface QuestionPool { _schema_version: '2.0.0'; questions: QuestionRecord[] }
export type PoolKind = 'name_topics' | 'slug' | 'qa_questions' | 'qa_topics' | 'neighborhoods' | 'qa_geo_scopes';
export interface PoolNeed { pool: PoolKind; page_kind: PageKind | null; route_key: string | null; count: number }
export function geoKey(geography: SiteGeography): string;
export function skillPoolPaths(niche: string, geography: SiteGeography): PoolPaths;
export function networkPoolPaths(networkRoot: string, geography: SiteGeography): PoolPaths;
```

`PoolNeed.page_kind` imports `PageKind` from `./satellite-vocabulary`. Resolve the repo root from
`import.meta.url` (this file sits six levels below the root); never use `process.cwd()`, because the
fixture runner executes under a temp project root while skill data stays in the real repo.
`skillPoolPaths` layout: `slug_pool_dir` = `<sitemap-skill>/data/slug-pools/<niche>`,
`qa_questions_path` = `.../data/qa-questions/<niche>/default.json`,
`qa_topics_path` = `.../data/qa-topics/<niche>/default.json`,
`neighborhoods_path` = `.../data/neighborhoods/<geoKey>.json`,
`qa_geo_scopes_path` = `.../data/qa-geo-scopes/<geoKey>.json`,
`name_pool_dir` = `<persona-skill>/data/name-pools`, `name_topics = { kind: 'archetype_pool' }`.
`networkPoolPaths` layout: `<networkRoot>/00-network/pools/` holding `name-topics.json`, `slug-pools/`,
`qa-questions.json`, `qa-topics.json`, `neighborhoods/<geoKey>.json`, `qa-geo-scopes/<geoKey>.json`;
`name_pool_dir` is the same skill dir; `name_topics = { kind: 'network', name_topics_path }`.
`geoKey` = `${slugify(city)}-${region.toLowerCase()}`; copy `slugify` from generate-sitemap.ts.

## 5. Do-not, reasons and exceptions

- Do not touch consumers (scripts, schemas, skill docs). Reason: later units own those files and this
  unit must land without breaking them. Exception: none.
- Do not add defaults, fallbacks, or extra helpers beyond section 4. Reason: the plan fixes this
  interface as the cross-leaf contract; extras become drift. Exception: none.
- Do not change scope or an interface; return a mismatch with evidence to B instead. Reason: the plan
  is the contract and silent deviation breaks later units. Exception: a revised brief from B.
- Do not write under `issues/` in the worktree. Reason: lifecycle artifacts live only in the registered
  checkout; the branch must stay code-only. Exception: none.
- Do not open or write `.env` files. Reason: credentials are out of scope for this leaf. Exception: none.

Restated reasons: later units own their files, the interface is a fixed cross-leaf contract, the plan is
the contract, the branch stays code-only, credentials are out of scope. Exceptions: a revised brief from
B for scope/interface conflicts; nothing else has an exception.

## 6. Ordered steps

1. Write `satellite-vocabulary.ts` per section 4 (criterion 1).
2. Write `pool-paths.ts` per section 4 (criterion 2).
3. Write temp check `/tmp/brief1-check.ts` (bun): import both modules, assert every export, assert each
   `skillPoolPaths('hvac', Phoenix)` path exists on disk, assert the `networkPoolPaths` layout strings,
   assert `geoKey` values and `distRoute` cases. Run it with the two new files temporarily moved away
   (red: import failure), restore them (green), then delete the temp file (criterion 3).
4. Run the section 7 changed-test command (criterion 4).

Advisory size: 2 files, under 8 turns.

## 7. Commands

Changed-test (required, from the worktree root):

```sh
export AKROGON_BASE=c537b316dc603a61bf259a506c3009df3b5bb916
bun run hooks:parity && bun run contracts:verify
```

Targeted: `bun /tmp/brief1-check.ts` (temp red/green only). Do not run the full suite; B runs it after
the last unit. Note: `bun test <path>` needs a `./` prefix to match a file.

## 8. Done-when, evidence and report

Done when criteria 1-4 hold: both modules exist with exact exports, temp check showed red then green and
is deleted, changed-test output is pasted and green. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
