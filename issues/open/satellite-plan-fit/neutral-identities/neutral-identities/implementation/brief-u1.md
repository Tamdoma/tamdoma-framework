# U1: non-trade fixture root `fixture-network-bookstore`

## 1. Goal

Create the seeded non-trade fixture root that proves neutral identities (plan D3-D5). One unit; leaf `neutral-identities`; you own only `.claude/workspaces/seo/satellite-network/test/fixture-network-bookstore/` inside the worktree.

## 2. Acceptance criteria

1. `fixture-network-bookstore/` exists with `README.md`, `control/satellite-network-config.json`, `00-network/provider-observations.json`, `00-network/pool-observations.json`, `00-network/operator-ranking.json` — nothing else.
2. `bun test ./.claude/workspaces/seo/satellite-network/test/fixture-network-bookstore.test.ts` exits 0 in your worktree. This runs the real builders (`buildProviders` with `minProviders: 8` + the ranking, then `poolsMain` into a temp dir) — every schema rule, pool minimum, smell gate and group constraint in section 4 must hold for real.
3. A README inside the fixture names every datum synthetic/fictional; every `source_url`, `url`, `final_url` and `website` uses an `*.example` host.

## 3. Read-first list

- `.claude/workspaces/seo/satellite-network/test/fixture-network/` — the plumbing fixture; clone its shapes.
- `.claude/workspaces/seo/satellite-network/test/fixture-network-bookstore.test.ts` — the test you make green (do not edit it).
- `.claude/skills/arch-discover-providers/schemas/provider-observations.schema.json` and `pool-observations.schema.json` — exact entry shapes.
- `.claude/skills/arch-discover-providers/scripts/build-pools.ts` `main`/`buildFiles`/`expectedFiles`/`assertCitationsAccepted`/`assertPoolsSmellClean` — the gate your files must pass.
- `.claude/skills/_shared/scripts/pool-smell.ts` `loadPoolSmellBans`/`smellPoolValues` — dedupe, formulaic-pattern and ≤5% phrase-key repetition rules per built pool file.
- `ponytail.md` in this skill folder.

## 4. Change list and needed interfaces

Four files, shape-cloned from the plumbing fixture with bookstore semantics throughout:

- `README.md`: one short file — states this is a checked-in fixture root for `run-satellite-live-replay.ts --fixture-root`, that the niche is independent bookstores in Portland OR + Eugene OR, and that every provider, pool entry, citation and fact is synthetic/fictional (no real business or page). Must contain the word "synthetic" (the test greps lowercase).
- `control/satellite-network-config.json`: copy the plumbing config structure byte-shape-wise — `_schema_version: "0.6.0"`, same `package`, `strategy` (set `network_theme` bookstore-appropriate, keep `site_type_distribution` 1/1/1/1, `approval_mode`, `audit_evidence_ttl_days`), `anchor_distribution`, `cross_link_mode`, `body_link_target_unsatisfied_policy`, `dilutor_count_range`, `weaver_reroll_ceiling_per_run`, indexing/hosting blocks. Changes: `network_id: "fixture-network-bookstore-2026-q1"`; `client` = fictional `Fern & Quill Books`, `industry: "independent bookstores"`, `primary_site: "https://fernandquill.example/"`, `target_offer` a bookstore offer, `expert_name`/`expert_title` bookstore-flavored; `geography` country US region OR city Portland, `service_area` [Portland, Eugene]; `sites` keep `site-1..site-4` with types `partner_business`, `review_or_comparison`, `info_or_blog`, `local_qa`, `region` "OR", `target_city` Portland/Portland/Eugene/Eugene, bookstore `working_title`/`persona_angle`/`target_keywords` (avoid trade words like "homeowners"), `.example` domains. `site-1` keeps `entity_intake` with all fields the plumbing site-1 carries (streetAddress…relationship_to_client, authorization_note) — fictional Portland bookstore NAP. `per_site_overrides: []`.
- `00-network/provider-observations.json`: `{network_id, observations}` — exactly 8 observations, all `target_city: "Portland"` (the review site's city), unique `name`s of fictional Portland bookstores, exactly one named `Fern & Quill Books`. Each entry: `website`, `city`, `google_rating` (sourcedNumber), `google_review_count` (sourcedInteger), `facts` array of `{claim, source_url, observed_at}` (≥2 bookstore claims), `google_business_profile: null`. Ratings strictly descending across the 8 with `Fern & Quill Books` highest (operator ranking must show the client strictly best or `build-providers` rejects at :226). All `source_url` `https://*.example/...`; `observed_at` a `YYYY-MM-DD` date.
- `00-network/operator-ranking.json`: `{"criterion":"google_rating","direction":"desc","evidence":[{provider,value,source_url,observed_at} ×8]}` — one entry per provider name (exact spelling), values matching the observations, sorted desc with the client first.
- `00-network/pool-observations.json`: `{network_id, name_topics, qa_topics, slug_pools, qa_questions, neighborhoods, qa_geo_scopes, page_records, citations}` — every array populated:
  - `name_topics`: ~26 bookstore one-word stems (Shelf, Page, Chapter, Prose, Binding, Spine, Ink, Story, Novel, Verse, Tome, Leaflet, Quill, Margin, Index, Bookmark, Folio, Author, Genre, Reading, Library, Catalog, Notes, Answers, Ledger …) — check the smell gate's per-group dedupe.
  - `qa_topics`: 6 bookstore groups (e.g. "Events and Clubs", "Staff Picks", "Ordering and Shipping", "Used Books", "Gift and Membership", "Store Visits").
  - `slug_pools`: entries `{value, page_kind, route_key, source_url, observed_at}`; `value` matches `^[a-z0-9]+(-[a-z0-9]+)*$`. `page_kind` ∈ `home/service/service_city/about/contact/blog_post/article/topic_hub/topn_list/comparison/question_detail/geo_cluster/topic_cluster`; `route_key` ∈ `default` or a brand archetype (`family_owned clinical editorial local_expert luxury eco disruptor pragmatic master_practitioner patient_teacher field_veteran methodical_diagnostician`). Size: mirror the plumbing file's per-group counts but **at minimum** cover every group the drawn cells need — see step 2. Slugs must be bookstore-flavored (staff-picks, used-book-trade-in, author-signing-nights, …) and unique per built file.
  - `qa_questions`: ~78 entries `{question, slug, group}` across the 6 qa_topics groups; groups must match `qa_topics` values (the fixture's own consistency — qa group names are consumed by the sitemap draw).
  - `neighborhoods` + `qa_geo_scopes`: `geo_key` **must be** `portland-or` and `eugene-or` (`geoKey` = `slugify(city)-region`) — invent plausible fictional district names (the README labels them synthetic); ~20 per geo_key for neighborhoods, ~15 per geo_key for scopes.
  - `page_records`: `{subject, title, slug, group, page_kind, route_key, source_url, observed_at}`, `page_kind` ∈ `article/topic_hub/topn_list/comparison`; group rules enforced at `build-pools.ts:505-543`: every `article`'s group must name a `topic_hub` group's group (≥3 articles per topic_hub group) and every `comparison`'s group must name a `topn_list` group's group (≥2 comparisons per topn_list group); unique slugs AND titles case-insensitively. Mirror the plumbing layout: 3 topic_hub groups each with ≥4 articles, 4 topn_list groups each with ≥2 comparisons. Route keys `editorial`/`local_expert` like the source or any valid archetype.
  - `citations`: ~200 entries `{url, title, publisher, source_url, observed_at, probe:{http_status:200, final_url, fetched_title, probed_at}}`, all on `*.example` hosts (e.g. `https://library-journal.example/...`, `https://oregonlive.example/...`), `fetched_title` nonempty and free of `BOT_CHECK_TOKENS`/`ERROR_PAGE_TOKENS` (`build-pools.ts:135-136`) and `probe.url`/`final_url` matching `url`.

## 5. Do-not, reasons and exceptions

- Do not edit `fixture-network-bookstore.test.ts`, the plumbing fixture, or any product code — you own only the new directory; a red test with correct fixture files is a mismatch, return it.
- Do not add extra files (no `sites/`, `phases/`, `tools/`) — the seed consumes exactly these paths; extras rot.
- No real business names or real URLs anywhere: this is the synthetic label the design requires; `*.example` hosts only.
- No generic repeated slug stems per group — `smellPoolValues` rejects >5% phrase-key repetition and duplicates.
- If the config schema refuses a field you need, return a mismatch naming the field rather than restructuring the config.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree, then create the four files per section 4 (write JSON via a script or heredoc — these are data files; pretty-printed 2-space like the plumbing fixture).
2. Run `akrogon run-check --name u1-fixture-test -- bun test ./.claude/workspaces/seo/satellite-network/test/fixture-network-bookstore.test.ts` from the worktree root. If it fails with `POOL_COUNT_INSUFFICIENT`/`PROVIDER_SEARCH_INSUFFICIENT`/`POOL_SMELL_FAILED`/`schemaInvalid`, the halt names the gap — grow or fix that group and rerun until exit 0. The pins test must stay green (you don't touch its inputs).
3. `git add` the new directory and commit `feat(satellite-network): add synthetic bookstore fixture root for neutral-identities`.

Advisory: 4 files, ~30 turns (JSON authoring is iterative against the test).

## 7. Commands

- `akrogon run-check --name u1-fixture-test -- bun test ./.claude/workspaces/seo/satellite-network/test/fixture-network-bookstore.test.ts`

Run nothing else; A runs the leaf's proofs and checks.

## 8. Done-when, evidence and report

Done when the test file exits 0 in your worktree, the four files are committed and you can paste the commit ID and the `check u1-fixture-test: 0 <path>` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
