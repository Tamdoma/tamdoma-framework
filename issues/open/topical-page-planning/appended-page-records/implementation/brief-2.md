# Brief U2: cadence drafts carry the record

## 1. Goal

Land plan D2, D3, D4: cadence emits `subject/title/slug/group` on canned and deterministic paths, sources groups from the site sitemap, and pre-filters title-plus-slug (C1, C2, C3).

## 2. Numbered acceptance criteria

1. `run-fixture.ts` passes end to end with bundles validating against the new drip schema (new_article entries carry subject/slug/group with the article-string/blog-null split).
2. Deterministic path (no canned file) emits for an info site an article with `slug=<source>-seasonal-guide`, `group` equal to the site's first `topic_hub` group, and subject from the source page; for a partner site a blog_post with `group: null`. Proven by a pasted temp-copy run with the canned dir renamed away.
3. A draft whose folded title or exact slug matches any readable sitemap drops and increments `titles_dropped_duplicate`; proven by the existing T2-style assertion plus one slug-collision case in the fixture run output.
4. `new-article.md` reads `# version: 1.1.0` and demands subject, slug, group; `verify-prompts.ts` (if it pins versions) passes or is updated to the new pin.

## 3. Read-first list

- Plan D1-D4 plus Interfaces in `plan.md`
- `.claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts` (`SitemapPage`, `SitePage`, `sitePages`, `fullBundle`, `cycleIdeas`, `seenTitles`)
- `.claude/skills/write-satellite-publish-cadence/scripts/regenerate-fixture.ts` (sitemap spec plus canned suggestions)
- `.claude/skills/write-satellite-publish-cadence/kit/prompt-templates/new-article.md`
- U1's landed `UpdateIdea` shape (read it from the lane HEAD, do not redesign)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns: `run-drip-cadence.ts`, `regenerate-fixture.ts`, `new-article.md`, canned `new-article` fixture file (hash-named; recompute after the prompt bump), generated fixture sitemaps. Prerequisites: U1 landed. No shared test resource. Consumed by U5 (e2e reuses the conversion shape).

Binding changes (copy, do not redesign):

```ts
type SitemapPage = { url_path: string; slug: string; page_kind: string; display_title: string; topic_slug?: string; subject?: string; group?: string };
type SitePage = { page_id: string; slug: string; title: string; subject: string; url: string; topic_tags: string[]; body_sha256: string };
type NewArticleDraft = { idea_id: string; subject: string; title: string; slug: string; page_kind: PageKind; group: string | null; topic_tags: string[]; rationale: string };
```

- `sitePages()`: `subject` is `page.subject ?? page.display_title`.
- Deterministic drafts in `fullBundle`: `title` keeps `<page title> seasonal guide`; `slug` is `<page.slug>-seasonal-guide`; `subject` is the source `SitePage.subject`; `group` is the first same-site `topic_hub` group in sitemap order for `article`, `null` for `blog_post`. Article with zero groups throws `MISSING_INPUT` naming the site.
- `seenSlugs: Set<string>` seeded from every readable sitemap alongside `seenTitles`; drop when folded title hits `seenTitles` OR exact slug hits `seenSlugs`; both sets gain kept drafts.
- `cycleIdeas()` copies `subject/slug/group` into the U1 `UpdateIdea` variants.
- Prompt `new-article.md` v1.1.0 text keeps the current two lines and appends: `Each idea carries subject (page subject), slug (authoritative URL slug, never derived at plan time), and group (article: the target topic_hub group from the site sitemap; blog_post: null).`
- Fixture generator: add one `topic_hub` page `{slug: 'hvac-hub', page_kind: 'topic_hub', group: 'hvac maintenance', subject: 'Fixture hub subject'}` to the sitemap spec for every site (plus its page file, manifest, dist entries following the existing pattern); canned `new-article` suggestions gain `subject/slug/group` (articles use the hub group; keep `page_kind: article` since cadence does not enforce parent rules); delete the stale hash-named canned file and write the new one under the recomputed hash.

## 5. Do-not, reasons and exceptions

- Do not touch `update-cycle.ts`, either schema, `network-plan.ts`, `prepare-briefs.ts`, `update-units.ts`, or any SKILL/doc: other units own them; touching them causes cherry-pick conflicts.
- Do not derive slugs with any `slugify(title)` helper: the deterministic slug is string concatenation (single source of authority is the draft).
- Do not enforce frozen `page-records.json` scope in cadence: the planner owns it (D4/D7 split).
- Do not commit anything under `issues/`: the phase gate refuses it.
- On any conflict between this brief and the plan, return a mismatch with file, line, and smallest fix instead of changing scope or an interface; the exception is a revised brief from B authorizing the change.
- Restated: other units' files stay untouched because parallel waves share the lane; slugs stay concatenated because derivation is the deleted defect; frozen scope stays in the planner because two enforcers drift; `issues/` stays out of the branch because the gate rejects it; mismatches return to B because only B revises the contract.

## 6. Ordered steps

1. Bump the prompt, recompute the canned hash, and update the generator plus canned suggestions; run `run-fixture.ts` and watch schema validation fail on the old shape (criterion 1 red).
2. Extend the TS types, `sitePages`, deterministic drafts, `seenSlugs`, and `cycleIdeas` to green the fixture run (criteria 1-3).
3. Prove the deterministic path via a temp copy with canned dir renamed away; paste bundle excerpts (criterion 2).
4. Add the slug-collision drop case to the fixture evidence (criterion 3) and settle the prompt version pin (criterion 4).
5. Run section 7 commands; repair only this unit's files. About 4 files, under 20 turns; beyond that return a mismatch with evidence.

## 7. Commands

From the worktree root, after `bun install`:

```sh
export AKROGON_BASE=22eab2e7aa51c51c25254249c671e26ce530f01e
bun ./.claude/skills/write-satellite-publish-cadence/test/run-fixture.ts
bun run hooks:parity && bun run contracts:verify
```

Run only these, never the full suite.

## 8. Done-when, evidence and report

Done when criteria 1-4 hold with section 7 output pasted green plus the deterministic temp-run excerpt and the new canned hash filename.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
