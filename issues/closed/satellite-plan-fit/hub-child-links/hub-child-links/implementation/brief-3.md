# Unit W2b — verify `hub_child_link_missing`, repair-brief children refresh, repair docs

## 1. Goal

Verify flags hub pages whose body misses a sitemap child link, and hub repair briefs carry the current sitemap children (plan D4, D5, D6). Prerequisite landed: `sitemapChildren(sitemap, urlPath)` is exported from `.claude/skills/arch-differentiate-satellite-anatomy/scripts/sitemap-contract.ts` (import it).

## 2. Acceptance criteria

1. `ITEM_KIND` in `.claude/skills/write-satellite-content/scripts/verify-network.ts` gains `hub_child_link_missing: 'links'`.
2. `checkPage` emits `hub_child_link_missing` with detail `<hub-slug> -> <child-slug> <child url_path>` for each sitemap child of a `topic_hub`/`topic_cluster` manifest page whose body lacks a matching link. A link matches when `target_url === url_path` or the target's URL path equals `url_path`. The check runs outside the `staleGen` gate (it compares body to sitemap, not hashes). A zero-child hub emits nothing.
3. `SiteCtx` carries the loaded `sitemap` (add `sitemap: Sitemap` — `loadSite` already calls `loadSitemap`); the check reads sitemap `page_kind`/`url_path` from it, not from manifest `kind` alone.
4. `repairBrief`: when the bucket's sitemap page kind is `topic_hub`/`topic_cluster`, `children` on the base brief is overwritten with `sitemapChildren(site.sitemap, sitemapPage.url_path)` mapped to `{ slug, title, url }` — stale prep copies never survive. Non-hub units are untouched.
5. `subroutines/targeted/repair-links.md` gains `hub_child_link_missing` (link each `children[]` entry's `url` once, anchored on its `title`) in the citation/link findings line, and the same word is added to the mirrored line in `repair-paragraphs.md` and `repair-review.md`.
6. The planned red tests `a topic_hub missing a child link fails; linked and childless hubs pass` and `an added child flags the parent hub and the repair brief lists current sitemap children` in `test/verify-network.test.ts` pass; no other test in that file moves.

## 3. Read-first list

- `.claude/skills/write-satellite-content/scripts/verify-network.ts` — `ITEM_KIND` (~`:100-135`), `checkPage` (`bodyTargets` block ~`:491-496`), `SiteCtx`/`loadSite` (`:194-339`), `repairBrief` (`:994-1090`)
- `.claude/skills/arch-differentiate-satellite-anatomy/scripts/sitemap-contract.ts` — the new `sitemapChildren` export
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` — `bodyLinks`
- `subroutines/targeted/repair-links.md` `repair-paragraphs.md` `repair-review.md` — the shared finding-code paragraph
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns: `scripts/verify-network.ts`, `subroutines/targeted/repair-links.md`, `repair-paragraphs.md`, `repair-review.md`. Depends on: W1's `sitemapChildren`. Shared test resource: none beyond its own test file.

- In `checkPage`, after `bodyTargets` is built: look up `site.sitemap.pages.find((p) => p.slug === slug)`; when its `page_kind` is `topic_hub` or `topic_cluster`, for each `sitemapChildren(site.sitemap, sitemapPage.url_path)` whose `url_path` has no matching body link per AC2, `add(buckets, site, slug, 'hub_child_link_missing', slug + ' -> ' + child.slug + ' ' + child.url_path)`.
- Match rule: `bodyTargets.has(child.url_path)` or any `bodyLinks(doc.body)` entry whose URL path equals `child.url_path` (absolute-URL form). Simplest correct: compute `new Set(bodyLinks(doc.body).map((l) => l.target_url))` and a second set of URL paths parsed with `new URL(url, 'https://x.invalid').pathname` for absolute-looking targets.
- In `repairBrief`'s `base` IIFE: after `prep !== undefined` spread, if the sitemap page for `bucket.slug` is a hub kind, set `base.children` from `sitemapChildren(site.sitemap, sitemapPage.url_path)` mapped to `{ slug: c.slug, title: c.display_title, url: c.url_path }`. Apply the same in the fallback `doc`/`title` path so a hub without a prep brief still gets `children`.
- `ITEM_KIND` entry per AC1.

## 5. Do-not, reasons and exceptions

- Do not touch `prepare-briefs.ts`, the brief schema, or the writer templates — W2a owns them.
- Do not touch `sitemap-contract.ts` — W1 already landed it.
- Do not write or edit tests — the planned tests are A's; a red or wrong test returns a mismatch, never a test fix.
- Do not flag `page_unreadable`-adjacent behavior, do not gate the new check on `staleGen`, do not widen the finding to `geo_cluster` — scope is the two hub kinds in the brief.
- Keep the check cheap: sitemap + parsed body already in memory; no extra file reads.
- Return a mismatch with evidence to A instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.

## 6. Ordered steps

1. Add `sitemap` to `SiteCtx` and `loadSite` return (AC3).
2. `ITEM_KIND` entry (AC1).
3. `checkPage` child-link check (AC2).
4. `repairBrief` children overwrite (AC4).
5. Three repair subroutine doc lines (AC5).
6. Run the targeted command; expect the two new tests green and the rest unchanged (AC6).

Advisory size: 4 files, under 20 turns.

## 7. Commands

- `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` first if `node_modules` is absent.
- `akrogon run-check --name w2b-verify -- bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts` — cite the `check w2b-verify: <exit> <path>` line.

## 8. Done-when, evidence and report

Commit your chunk on detached HEAD in your worktree (product code only — no test edits), one commit, report the commit id. Command output kept goes through `akrogon run-check` citing the `check <label>: <exit> <path>` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
