# Unit W2a — prep brief `children`, brief schema, hub/cluster writer templates

## 1. Goal

Hub briefs carry their sitemap children so the two writer templates can link every child (plan D1, D3, D6). Prerequisite landed: `sitemapChildren(sitemap, urlPath)` is exported from `.claude/skills/arch-differentiate-satellite-anatomy/scripts/sitemap-contract.ts` (import it).

## 2. Acceptance criteria

1. `briefJson` in `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` emits `children: [{ slug, title, url }]` only for `topic_hub` and `topic_cluster` pages: kind from `sitemapPage.page_kind` when the sitemap holds the slug else `fields.page_kind`; list from `sitemapChildren(inputs.sitemap, sitemapPage?.url_path ?? fields.url_path)`; `slug` = page slug, `title` = `display_title`, `url` = `url_path`. Non-hub briefs carry no `children` key; a hub with no children carries `children: []`.
2. `.claude/skills/write-satellite-content/data/page-brief.schema.json` gains optional `children`: array of objects `additionalProperties: false`, required `slug`, `title`, `url`, each `{"type":"string","minLength":1}`.
3. `subroutines/targeted/page-kind-topic_hub.md` says `linked-subtopic-list` lists the brief's `children[]` with one `[title](url)` link each; `page-kind-topic_cluster.md` says the same for `question-list`.
4. The planned red test `hub briefs carry exactly their sitemap children` in `test/prepare-briefs.test.ts` passes; no other test in that file moves.

## 3. Read-first list

- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` — `briefJson` (~`:831-870`), `SiteInputs`/`BriefFields` (~`:215-280`), existing `loadSitemap` import at `:24`
- `.claude/skills/arch-differentiate-satellite-anatomy/scripts/sitemap-contract.ts` — the new `sitemapChildren` export
- `.claude/skills/write-satellite-content/data/page-brief.schema.json` — `dilutors` item shape is the pattern to copy
- `subroutines/targeted/page-kind-topic_hub.md`, `page-kind-topic_cluster.md`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns: `scripts/prepare-briefs.ts`, `data/page-brief.schema.json`, `subroutines/targeted/page-kind-topic_hub.md`, `subroutines/targeted/page-kind-topic_cluster.md`. Depends on: W1's `sitemapChildren` export. Shared test resource: none beyond its own file.

- `briefJson`: compute `const sitemapPage = inputs.sitemap.pages.find((p) => p.slug === fields.slug)` (already present), derive `kind`/`urlPath` per AC1, add `...(hubKinds.has(kind) ? { children: sitemapChildren(inputs.sitemap, urlPath).map((c) => ({ slug: c.slug, title: c.display_title, url: c.url_path })) } : {})` to the brief object. Put the `HUB_KINDS` set at module scope.
- Schema: add `children` under `properties` mirroring the `dilutors` shape.
- Templates: one added sentence each, near the existing section instructions:
  - topic_hub, in `linked-subtopic-list`: "List the brief's `children[]` in sitemap order, one `[title](url)` Markdown link each — every child linked exactly once."
  - topic_cluster, in `question-list`: "List the brief's `children[]` in sitemap order, one `[title](url)` Markdown link each — every child linked exactly once."

## 5. Do-not, reasons and exceptions

- Do not touch `verify-network.ts` or its tests — W2b owns it.
- Do not touch `sitemap-contract.ts` — W1 already landed it.
- Do not write or edit tests — the planned test is A's; a red or wrong test returns a mismatch, never a test fix.
- Do not add `children` to repair-brief synthesis or dilutor-choice briefs — W2b owns `repairBrief`.
- Do not emit `children` on non-hub briefs — the brief contract lists children only for the two hub kinds.
- Return a mismatch with evidence to A instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.

## 6. Ordered steps

1. `sitemap-contract.ts` already exports `sitemapChildren` on your base commit; verify the import compiles.
2. Schema change (AC2).
3. `briefJson` change (AC1).
4. Two template sentences (AC3).
5. Run the targeted command; expect the new test green and the rest unchanged (AC4).

Advisory size: 4 files, under 20 turns.

## 7. Commands

- `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` first if `node_modules` is absent.
- `akrogon run-check --name w2a-prep -- bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` — cite the `check w2a-prep: <exit> <path>` line.

## 8. Done-when, evidence and report

Commit your chunk on detached HEAD in your worktree (product code only — no test edits), one commit, report the commit id. Command output kept goes through `akrogon run-check` citing the `check <label>: <exit> <path>` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
