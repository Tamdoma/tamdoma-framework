# Plan: hub-child-links

`debate: no` — synthesized directly from brief, design and live surfaces.

## Decisions

- D1: Brief field is `children: [{ slug, title, url }]`, present only on `topic_hub` and `topic_cluster` briefs (`Open for the plan: the child list's field names` resolved). `url` is the sitemap `url_path`, `title` the sitemap `display_title`. Non-hub briefs carry no `children` key. Schema adds an optional `children` array under `additionalProperties: false`, required items `slug|title|url`.
- D2: One derivation, shared: `sitemapChildren(sitemap, urlPath)` in `.claude/skills/arch-differentiate-satellite-anatomy/scripts/sitemap-contract.ts` returns sitemap-order pages whose `parent_url_path === urlPath`. Prep's `briefJson` and verify's repair-brief builder both call it — this is the "derived the same way as prep" binding.
- D3: Hub identity in prep comes from `briefJson`: kind is `sitemapPage.page_kind` when the page is in the sitemap, else `fields.page_kind`; the parent path is `sitemapPage.url_path ?? fields.url_path`. Existing page-unit briefs (fields from frontmatter) get the same result because the sitemap lookup wins — same derivation as prep.
- D4: Verify: `checkPage` adds `hub_child_link_missing` (`ITEM_KIND` → `links`) for every sitemap page of kind `topic_hub`/`topic_cluster` in the site manifest whose body misses a child link, detail naming hub and child (`<hub-slug> -> <child-slug> <url_path>`). Independent of `staleGen` (it is a body-vs-sitemap fact, not hash-dependent). A link "lands" when `target_url === url_path` or its URL path equals `url_path`. A zero-child hub contributes no items, so it passes. `SiteCtx` gains the loaded `sitemap`; `pageUnitType` already yields `topic_hub`/`topic_cluster` from the prep brief.
- D5: Repair briefs: in `repairBrief`'s `base`, when the sitemap says the bucket slug is a hub, overwrite `children` with the live `sitemapChildren` — a stale prep-brief copy can never ship an old child list. No-cycle repair briefs get the same overwrite.
- D6: Templates: `page-kind-topic_hub.md` gains "`linked-subtopic-list` links every `children[]` entry once — one `[title](url)` per entry" (the existing `body_link_host` host name stays for the client sentinel). `page-kind-topic_cluster.md` gains the same for `question-list`. `repair-links.md` gains `hub_child_link_missing` in the citation/link findings line; the mirrored list in `repair-paragraphs.md` and `repair-review.md` gets the same word (lesson 2026-09-26: grep every doc claim on a changed surface).
- D7: Update-added child needs no cycle plumbing in verify: once the sitemap and manifest carry the child, the hub body's unchanged content fails D4's check, and D5 re-derives the repair list. `update_idea_pending` on the child's own bucket is pre-existing behavior, not this leaf's finding.

## Read-first

- `brief.md`, `design.md`, `readiness.yaml` (this leaf folder)
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` (`briefJson`, `sitemapFields`, cycle resolution)
- `.claude/skills/write-satellite-content/scripts/verify-network.ts` (`ITEM_KIND`, `checkPage`, `repairBrief`, `updateFindings`, `briefsOf`)
- `.claude/skills/write-satellite-content/data/page-brief.schema.json`
- `.claude/skills/arch-differentiate-satellite-anatomy/scripts/sitemap-contract.ts`, `generate-sitemap.ts` (`SitemapPage`, `validateSitemap` invariants), `data/parent-child-rules.json`
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` (`bodyLinks`)
- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-topic_hub.md`, `page-kind-topic_cluster.md`, `repair-links.md`
- `.claude/skills/write-satellite-content/test/prepare-briefs.test.ts`, `test/verify-network.test.ts` (fixture helpers)
- `.claude/workflow/scripts/run-satellite-live-replay.ts` (full replay driver, `PHASES`, receipt)

## Interfaces needed

- New export `sitemapChildren(sitemap: Sitemap, urlPath: string): SitemapPage[]` in `sitemap-contract.ts`.
- Brief schema: optional `children` property; emitted only for the two hub kinds.
- Finding: `hub_child_link_missing` → `links` kind.
- Reused as-is: `loadSitemap`, `bodyLinks`, `parseMarkdownDocument`, `pageBucket`/`add`, `repairBrief`, `runVerifyCli`/`runPrep` test harnesses.

## Waves

### W1 — shared child derivation (owns `.claude/skills/arch-differentiate-satellite-anatomy/scripts/sitemap-contract.ts`)

- Export `sitemapChildren(sitemap, urlPath)` per D2. No other change to the file.

### W2a — prep + schema + writer templates (owns `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts`, `data/page-brief.schema.json`, `subroutines/targeted/page-kind-topic_hub.md`, `page-kind-topic_cluster.md`; prerequisite W1)

- `briefJson` emits `children` per D1/D3; schema per D1; template edits per D6 (hub and cluster templates only).

### W2b — verify check + repair refresh (owns `.claude/skills/write-satellite-content/scripts/verify-network.ts`, `subroutines/targeted/repair-links.md`, `repair-paragraphs.md`, `repair-review.md`; prerequisite W1)

- `SiteCtx` carries `sitemap`; `checkPage` emits `hub_child_link_missing` per D4; `ITEM_KIND` entry; `repairBrief` overwrites `children` per D5; repair subroutine lists the code per D6.

W2a and W2b share no owned path and no test resource; both need W1 landed. Each owns its own test additions inside the existing test files (W2a → `test/prepare-briefs.test.ts`, W2b → `test/verify-network.test.ts`) — separate files, still disjoint.

### W3 — live replay evidence (owns the leaf's evidence record only; prerequisite W2)

- One full replay on the plumbing fixture per the standing design's real good case: `bun .claude/workflow/scripts/run-satellite-live-replay.ts --evidence-dir .temp/hub-child-links/replay`. Session timeout basis 1,800,000 ms; no measured full-replay case recorded, so size is hours-or-unknown. Record revision, date and capture command in the leaf's implementation log. Restart boundary: the driver is single-run; on failure rerun the same command against a fresh evidence dir.

Doc surface: `repair-paragraphs.md` and `repair-review.md` (mirrored finding list), `repair-links.md`, `page-kind-topic_hub.md`, `page-kind-topic_cluster.md` — the only docs that enumerate findings or teach the two templates' lists. SKILL.md/quickref name no per-kind list contents and stay unchanged.

## Acceptance criteria → tests → evidence

- C1 (each hub brief lists exactly its sitemap children): new test `hub briefs carry exactly their sitemap children` in `test/prepare-briefs.test.ts` — info_or_blog site with `/topics` topic_hub + two article children + one `/` article (no `children` key), local_qa site with `/pipes` topic_cluster + two question_detail children (needs `topic_slug`/`question_text` sitemap fields). Command: `akrogon run-check --name hub-briefs -- bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts`. Size: seconds. Rerun trigger: prepare-briefs.ts or schema change. Red now: briefs have no `children` field.
- C2 (missing child link fails naming hub and child; full and zero-child hubs pass): new test `topic_hub missing a child link fails; linked and childless hubs pass` in `test/verify-network.test.ts` — `/topics` hub with children `child-a`,`child-b`, body links only `child-a`; a second hub `lone-hub` with zero children. Assert repair entry `site-1/topics`, kind `links`, item `hub_child_link_missing` naming `topics` and `child-b`; repair body links both children, rerun verify → clean; `lone-hub` never flagged. Command: `akrogon run-check --name hub-verify -- bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts`. Size: seconds. Red now: no `hub_child_link_missing` code exists.
- C3 (added child flags the hub; repair brief carries the current sitemap children, both hub kinds): new test `an added child flags the parent hub and the repair brief lists current children` — site-1 info_or_blog (`/topics` + `child-a` in manifest), site-2 local_qa (`/pipes` + `question-a`); cycle `cycle-1` open with pending `new_article` `child-c` (site-1) / `question-b` (site-2); sitemaps already carry the added children (post-plan-update state). Assert `hub_child_link_missing` on both hub units and the written repair briefs list the full current children. Command: same file. Size: seconds. Red now: same missing code.
- C4 (full replay writes topic_hub and topic_cluster pages linking every child; verify passes): the live replay itself — `akrogon run-check --name live-replay -- bun .claude/workflow/scripts/run-satellite-live-replay.ts --evidence-dir .temp/hub-child-links/replay` run at implementation time by the worker (or A), evidence `<dir>/receipt.json` plus the leaf log line recording revision, date, command. Size: unknown (first full replay since the driver exists; cap is the session timeout basis). Rerun trigger: templates, brief or verify changes.
- C5 (regression): `akrogon run-check --name cheap -- <checks.cheap>` (`flock`-guarded `bun install` + `akrogon guard own-modules` + `bun run framework:verify:cheap`). Size: minutes. The brief names no whole-suite run; this is the leaf's own configured cheap check.

## Open questions

None — the design's single open question (field names) is D1. `readiness.yaml` proves the Claude Code launch flags (Opus 5.5 medium recorded session, Sonnet 5.5 high probe READY); `env_names` is empty, no credential is named by the design, so no `Missing:` blocker exists.

## Red run at plan time

`akrogon run-check --name hub-briefs -- bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` — `check hub-briefs: 1 implementation/check-hub-briefs-1792310598459-1557733.log`: 29 pass, 1 fail. `hub briefs carry exactly their sitemap children` — `children` is undefined on the topic_hub brief (C1).

`akrogon run-check --name hub-verify -- bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts` — `check hub-verify: 1 implementation/check-hub-verify-1792310600691-1561760.log`: 41 pass, 2 fail.

- `a topic_hub missing a child link fails; linked and childless hubs pass` — repairs `[]`, no `hub_child_link_missing` emitted (C2).
- `an added child flags the parent hub and the repair brief lists current sitemap children` — no `site-1/topics` repair unit (C3).

All three failures are the intended red: the finding code and the `children` field do not exist yet. No other test moved.
