# Intake: live-site-audit

## Scope

Handed chart of the session (signposts Taken 1, original in issues/chart/verify-red-tests/forks/signposts.md): #782. Destination framework, one issue `live-site-audit` with leaves audit-plan, audit-evidence and audit-blueprint (blocked by both); grouping per forks/contracts.md Taken 8.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#782
- Operator: door message 2026-11-20 (A's terminal t1xr, /chart-issues args)

## Source: Tamdoma/tamdoma-framework#782

# No blueprint runs a DataForSEO audit of a live local-business site and its Google Business Profile, so operators improvise one from parts of other blueprints

Source: Tamdoma/tamdoma-framework#782
URL: https://github.com/Tamdoma/tamdoma-framework/issues/782

Origin repo: CastrumS/amp-auto-website

Unverified intake.

## Observation

Feature request from the operator. After a local-business site was live, the operator wanted a DataForSEO check of the live site and its Google Business Profile, ending in a source-cited fix list. No blueprint covers this, so the session improvised it by combining pieces that other blueprints and skills use at build time. The operator wants a reusable blueprint for this so other projects can run it without improvising.

What the improvised run did (one office, Zagreb, Croatian, total spend $0.25):

1. `bun run integration dataforseo doctor`: balance and daily limit.
2. Free `locations --country hr` and `locations --country hr --list ads`: picked the city `location_code`.
3. Built five task files from the live sitemap, business records (services, office, neighbourhoods) and the operator's approval of every file and `--max-cost` before any paid call:
   - `business-info`: 1 task (brand + street + city), $0.0054
   - `keyword-ideas`: 1 task with 20 seed service phrases, $0.09
   - `search-volume`: 1 task with 42 exact phrases (service + city, "autoservis + neighbourhood"), $0.09
   - `serp`: 15 tasks, mobile, depth 20, $0.06
   - `content-parsing`: 21 key pages (home, contact, location, about, every service page), $0.003
4. Analysis by session-written scripts (written and deleted in the session):
   - SERP: our organic rank, map-pack presence, top competitors per phrase.
   - Content: headings and text per page, then which high-volume phrases each page uses (title, H1, H2, body).
   - GBP vs site vs business records: phone, address/postcode, hours, website, categories, attributes (payment), photos, reviews.
5. Output: a fix list in three groups, each item with its source file:
   - phrases where competitors or directories outrank us
   - pages missing high-volume phrases
   - facts that differ between site and Google

The fix list then fed site edits (titles, headings, FAQs, schema `paymentAccepted`) and GBP edits (postcode, categories).

Problems hit along the way that a blueprint would settle once:
- On mobile SERPs every organic `url` is a `google.com/goto?url=...` wrapper and `domain` is `google.com`. The real host is only in `breadcrumb` / `website_name`. A first pass using `domain` reported "not ranking" for every phrase. `resolve_goto_urls` was not set in the tasks.
- Ads data at city level (`location_code` for Zagreb city) returned null `search_volume` for 27 of 42 exact phrases, including most "service + city" and every neighbourhood phrase but one. Nothing tells the operator up front how to read null vs low volume, or whether to retry at a wider location.
- The operator's `share.google/...` GBP link could not be resolved without a browser, so the listing match was confirmed only by name, street, phone and website.
- Facts the audit established (payment is cash only, an outsourced service the site may name) could not be written back to `.spec/shared/business/`: the `user-phase-write` hook blocks business writes outside info-gathering ("No current phase (no-current-phase) does not allow business writes").

## Location

- seo workspace blueprints: `.claude/workspaces/seo/blueprints/` (existing: backlink-portfolio-audit, data-led-pr-campaign, satellite-network-v2, technical-seo-audit)
- `integrations/dataforseo/` commands: doctor, locations, business-info, keyword-ideas, search-volume, serp, content-parsing
- Parts that overlap: `.claude/skills/arch-research-keywords/SKILL.md` (keyword ideas and volumes), `.claude/skills/arch-extract-competition-data` (Google result reads through Chrome), `.claude/skills/test-audit-technical-seo` (crawl-based audit), `.claude/workspaces/website/blueprints/local-business-website.md` lines 729-733 (business-info read at records time)

## Reproduction

On a project with a live local-business site and a claimed GBP, ask for a DataForSEO check of the site and the profile with a fix list. No blueprint or skill route matches, and the agent assembles commands, task files and analysis scripts by hand. Seen once (this session).

## Expected behavior

Per the operator: a blueprint they can select in any project to run this audit with the same steps, approval gate, spend caps and fix-list output, without improvising. Details beyond the steps above: Not provided.

## Urgency

Not blocking. Workaround: improvise each time. That costs a long agent session and gives non-repeatable analysis (session scripts are deleted, and the SERP host trap above is easy to miss). Spend itself is small ($0.25 here).

## Suspected cause

The framework's DataForSEO uses all sit before or during the build, and no phase measures a live site.
- `arch-research-keywords` runs before information architecture.
- `local-business-website.md` reads `business-info` while writing business records.
- `technical-seo-audit` is a Screaming Frog crawl with no rankings, keyword volume or GBP data.
- `arch-extract-competition-data` reads Google through the operator's Chrome, not the `serp` command.

So the parts exist but no blueprint chains them for a post-launch check, and no skill owns comparing GBP against site against records, or checking page phrase coverage against volume.

Whose view: agent.

Files read:
- `integrations/dataforseo/README.md` and `commands/*.ts`
- `integrations/dataforseo/shared.ts` (input validation and cost cap)
- `.claude/workspaces/seo/blueprints/*.md` (frontmatter)
- `.claude/workspaces/seo/blueprints/technical-seo-audit.md` (phases)
- `.claude/skills/arch-research-keywords/SKILL.md` (frontmatter)
- `.claude/workspaces/website/blueprints/local-business-website.md` lines 729-733

These are the vendored framework copies in a consumer project, not the framework source.

Not inspected: the full bodies of arch-research-keywords, arch-extract-competition-data and test-audit-technical-seo, and any roadmap or planned blueprint outside this checkout. A planned or in-progress post-launch audit blueprint would make this a duplicate.

Related reports: none found. Searched Tamdoma/tamdoma-framework, all states: `dataforseo audit blueprint` (limit 10), `dataforseo business-info serp` (limit 10), and the filing account's reports since 2026-11-18 (limit 30).

## Source: operator door message 2026-11-20 (A's terminal t1xr, /chart-issues args)

I need you to take a look at all the pulled issues.I need you to consolidate them and categorize them into their own charts. You will use the following consultants to resolve them: codex astra 6.2 high, agy neon high and claude code fable 5.2 high  You and the consultants will take a look at every issue from the systems perspective. Figure out how to resolve every problem without adding additional complexity by making everything elegant and smooth. Look at all the stock and flow analysis flows, all of the reinforcing and balancing loops in the system, and see where something is stuck. Anticipate potential breakages so nothing breaks. Full autopilot mode Even the signposts. The solutions that I marked as complete in the consumer repos should go like that, unless you find a mistake. Then you can fix it yourself in the chart. When you're done with every individual chart, nudge the w-framework to start the new "akrogon next".

## Agent findings

- Map by A, B and D 2026-11-21 (slots/map-*.md), merged into forks/contracts.md Findings with proofs O1 (live sitemap and page GET, node-html-parser) and O2 (pack `cid` match on committed recordings). The seed holds no `## Operator decision` heading (checked 2026-11-21 after the pull at 2026-11-21T03:06:35Z). Signpost 7a applies (#782 named: smallest useful outcome inside existing machinery, no paid DataForSEO call at charting; standing dissent B prefers 7b).
