# Brief 1 — renderer JSON-LD slot fill + freeze 1.13.2 (U1)

Worktree: `/home/ivan/.akrogon/worktrees/framework/jsonld-slot-fill-u1` (detached at the leaf HEAD). Install with `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` first.

## 1. Goal

Before render, the satellite renderer resolves every `{"$ref":"content-weaver:<slot>"}` marker in a package site's `02-schema/schema.json` payload: fill it from page data, or remove the node carrying it, and halt on anything uncovered. Then bump `RENDERER_VERSION` to `1.13.2` and freeze. Plan decisions D1, D2, D3, D4, D6.

## 2. Acceptance criteria

- `bun test ./.claude/skills/dev-render-satellite/test/jsonld-slot-fill.test.ts` — the committed criterion file — passes whole. It is red on this base for exactly the missing feature. Workers never edit it; a wrong expectation inside it returns a mismatch.
- `bun test ./.claude/skills/dev-render-satellite/test/render-page.test.ts ./.claude/skills/dev-render-satellite/test/site-dist-frontmatter.test.ts ./.claude/skills/dev-render-satellite/test/site-package-render.test.ts ./.claude/skills/dev-render-satellite/test/package-freeze.test.ts` — neighbors of the edited files — stay green.
- `bun test ./.claude/skills/write-satellite-content/test/review-page-contracts.test.ts` — criterion 7 — stays green after the enum/slots.md edits.
- `bun run hooks:typecheck` green.
- After freeze: `.claude/skills/dev-render-satellite/renderers/1.13.2/` exists with `render.js`, `closure.json`, `runtimes.json`, `modules.json`, `assets/`; `.claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.13.2.json` exists (written by the freeze script's `record-expectations` spawn — never hand-edited); `git status` shows them as new untracked files to commit.

## 3. Read-first list

- `.claude/skills/dev-render-satellite/scripts/site-dist.ts` — `SitemapPage` (~96), `SiteRenderHalt` (77), `collectSources` (~335: sitemap-order loop over `inputs.sitemapPages`, `page.fm`/`page.body` from `byPath`, `schemaEntry.payload` → `PageSource.schemaGraph`), `SiteInputs.siteUrl`.
- `.claude/skills/dev-render-satellite/scripts/render-page.ts` — `PageSource` (29), `createMarkdown` (60), `parseBodyBlocks` (127). `pageKind` is frontmatter `kind`; sitemap `page_kind` on the sitemap page object.
- `./shared/html-entities.ts` — `export function decodeHtml(raw)` at repo root `shared/` (already vendored into frozen bundles).
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` — `RENDERER_VERSION` (81), `PACKAGE_MIN_RENDERER` (84).
- `.claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` — run it; it self-spawns `test/record-expectations.ts --record`.
- `.claude/skills/arch-discover-page-schema/` — `schema.schema.json` `$defs.contentWeaverRef` enum (~lines 74–94), `slots.md`, `process.md` (Downstream Contracts section), `templates/*.json` (the actual marker placements — grep `content-weaver` there).
- `.claude/skills/dev-render-satellite/test/fixture-ctx.ts`, `test/jsonld-slot-fill.test.ts` — the spec you must satisfy; read it fully first.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- Frozen-bundle mirror precedent: the bundle is `render-bundle-entry.ts` + imports; whatever `site-dist.ts`/`render-page.ts` import gets bundled — `decodeHtml` from `shared/html-entities.ts` is safe (existing bundles contain it).

## 4. Change list and interfaces

### site-dist.ts

- `SitemapPage` gains `providers?: string[]`.
- New internal `fillSchemaPayload(siteId, slug, payload, sitemapPages, metaDescription, bodyMarkdown, siteUrl): unknown[]` called inside `collectSources` per page; result assigned to `schemaGraph`. Inputs available there: `route` (SitemapPage), `page.fm` (PageFrontmatter: `meta_description`), `page.body`, `inputs.sitemapPages`, `inputs.siteUrl`, `siteId`, `page.fm.slug`.
- Marker = plain object with `$ref: "content-weaver:<slot>"`. Walk each payload node recursively; keyed by the parent property:

| Property | Slots | Fill |
|---|---|---|
| `description` | `page_description`, `about_body`, `contact_body`, `service_description`, `service_city_description`, `expert_bio` | `metaDescription` |
| `articleBody` | `article_body`, `blog_post_body` | `bodyPlainText(bodyMarkdown)` |
| `text` | `answer_body` (incl. nested `acceptedAnswer.text`) | `bodyPlainText(bodyMarkdown)` |
| `itemListElement` | `topic_hub_articles` | sitemap children of the page (`parent_url_path === page.url_path`) with `page_kind === "article"`, sitemap order |
| `itemListElement` | `topic_question_list`, `geo_question_list` | children with `page_kind === "question_detail"`, sitemap order |
| `itemListElement` | `topn_list_items` | the page's own `providers` array order |

- List element shape: `{"@type":"ListItem","position":n,"name":child.display_title,"url":siteUrl+child.url_path}` for sitemap children; for `topn_list_items` `name` = provider string, `url` only when a sitemap `provider_review` page's `provider_name` equals it (`siteUrl` already ends without trailing slash — check; `url_path` starts with `/`).
- Removal: marker under `itemListElement` with slot `comparison_table`, or under `mainEntity` with slot `faq_pairs`, or any `itemListElement` fill resolving to an empty member list → remove the nearest enclosing object with an `@type` (or the top-level array element if none). After all removals, strip every `{"@id": <removed node @id>}` property value anywhere in the remaining payload (the object value is deleted from its parent object).
- Any marker left unresolved after one full pass → `SiteRenderHalt("SCHEMA_SLOT_UNRESOLVED", siteId, "<siteId> <slug>: marker content-weaver:<slot> at <JSON path> has no fill rule")`; the message must contain siteId, slug and the parent property name (test asserts `site-1`, `home`, `aggregateRating` for a marker injected at `payload[0].aggregateRating`). Use dotted paths like `payload[0].aggregateRating`.
- `schemaEntry.payload` is `unknown[]`; treat node values as `Record<string, unknown>` via a local `isRecord`. Do not mutate the input payload in place; build the resolved graph (cheap: marker objects are rare; structural sharing acceptable for untouched values).
- Anything not a `content-weaver:` marker passes through unchanged.

### render-page.ts

- `export function bodyPlainText(body: string): string` beside `parseBodyBlocks`: reuse `createMarkdown()` tokens. For each block-level token group (same grouping approach or simpler: walk `md.parse` tokens, take `inline` tokens' `children` text — token type `text` plus `code_inline`; `softbreak`/`hardbreak` → space; `image` children alt text excluded? — the test's independent `expectedPlain` drops `![..](..)` entirely: images contribute nothing), join inline text per block, collapse internal whitespace to single spaces, join blocks with `\n` — **except** the committed test's `expectedPlain` joins blocks with a single space and strips image tokens entirely. Match that: produce per-block text, collapse whitespace, filter empty, `join(" ")`? — resolve this once against `expectedPlain` in the test file (lines ~165): its blocks split on `\n{2,}`, collapse `\s+`→` `, join `" "`. The safest contract: `bodyPlainText` = decodeHtml(text of each block's inline content with images removed, whitespace collapsed), blocks joined with `" "`. If the test's `not.toMatch(/[#*_\[\]<>`]/)` or `toBe(expectedPlain(body))` fails on a real fixture only because of a definitional gap in `expectedPlain` (e.g. a `&` entity, list ordering), run the focused case, capture the diff, and return a mismatch — do not edit the test.

### render-sites.ts

- `RENDERER_VERSION = "1.13.2"`. `PACKAGE_MIN_RENDERER` stays `"1.12.0"`.

### schema.schema.json

- Remove `content-weaver:aggregate_rating_value`, `aggregate_rating_count`, `review_body`, `question_text` from the enum in `$defs.contentWeaverRef.$ref.enum`.

### slots.md, process.md, SKILL.md (docs — agent-facing)

- `slots.md`: one row per remaining template slot stating where it sits (parent property) and its rule: filled from `meta_description` / body plain text / sitemap children / `providers`, or node removed at render. The four removed slots named once in a trailing note **without** the `` `content-weaver:<name>` `` code formatting (the criterion-7 test greps that exact pattern).
- `process.md` Downstream Contracts: the renderer (`dev-render-satellite`) resolves every `content-weaver:` marker at page-input assembly — fill, remove, or halt `SCHEMA_SLOT_UNRESOLVED`; the network audit refuses built pages still carrying `content-weaver:` on package sites, naming the repin.
- `.claude/skills/dev-render-satellite/SKILL.md`: the `1.13.1` line → `1.13.2`; add one line that the renderer resolves `content-weaver:` JSON-LD markers before render.
- `.claude/skills/arch-discover-page-schema/SKILL.md` line ~74 "content-weaver `$ref` markers": append "resolved by the renderer at build" or equivalent minimal true edit.

### Freeze

- `bun .claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` (cwd = worktree root). It writes `renderers/1.13.2/` and `test/fixtures/renderer-expectations/1.13.2.json`. Commit all of it.

## 5. Do-not, reasons and exceptions

- Do not touch `schema-mapper.ts`, `network-plan.ts`, templates, stored `schema.json`, `checkPackagePagesRender` signatures, or pooled-path code — design locks the fill inside the package renderer only. Exception: none.
- Do not edit `test/jsonld-slot-fill.test.ts` or `test/renderer-pair-release.test.ts` or `record-expectations.ts` — workers edit no tests; a red expectation returns a mismatch with the failing output. Exception: none.
- Do not hand-create `renderers/1.13.2/` or the expectations file — the freeze script is the only writer. Exception: none.
- Do not add fallbacks: missing `meta_description`, `providers`, or children are not errors unless a marker demands them and resolves empty → node removal per the table (empty lists drop silently by design).
- Do not halt on `itemListElement` markers whose member list is empty — they remove the node, not halt.
- Restating: marker resolution is total — every marker is filled, removed with its node, or halts. Scope changes or test edits come back to A as a mismatch.

## 6. Ordered steps

1. Read the test file and the template marker placements. (criterion: correct slot table)
2. `bodyPlainText` in `render-page.ts`. Run `bun test .claude/skills/dev-render-satellite/test/render-page.test.ts`.
3. `SitemapPage.providers` + `fillSchemaPayload` + `collectSources` wiring in `site-dist.ts`.
4. `RENDERER_VERSION` bump; enum/slots.md/process.md/SKILL.md docs.
5. `bun test .claude/skills/dev-render-satellite/test/jsonld-slot-fill.test.ts` — iterate until green. Keep each run's output.
6. `bun .claude/skills/dev-render-satellite/scripts/freeze-renderer.ts`.
7. Re-run the test file (the `runBundle(FILL_VERSION)` cases now exercise the real bundle) + neighbor tests + `review-page-contracts.test.ts` + `hooks:typecheck`.
8. Commit everything as one commit (or split product vs freeze artifacts if cleaner — both land on this branch).

Advisory size: ~6 source/doc files + freeze outputs, under 60 turns.

## 7. Commands

- `akrogon run-check --name jsonld-fill -- bun test --timeout=120000 ./.claude/skills/dev-render-satellite/test/jsonld-slot-fill.test.ts`
- `akrogon run-check --name render-neighbors -- bun test --timeout=120000 ./.claude/skills/dev-render-satellite/test/render-page.test.ts ./.claude/skills/dev-render-satellite/test/site-dist-frontmatter.test.ts ./.claude/skills/dev-render-satellite/test/site-package-render.test.ts ./.claude/skills/dev-render-satellite/test/package-freeze.test.ts`
- `akrogon run-check --name review-contracts -- bun test ./.claude/skills/write-satellite-content/test/review-page-contracts.test.ts`
- `bun .claude/skills/dev-render-satellite/scripts/freeze-renderer.ts`
- `bun run hooks:typecheck`

No full-suite runs; A owns those.

## 8. Done-when, evidence and report

All criteria in section 2 green on your commits, freeze outputs committed, and the four lines filled in:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
