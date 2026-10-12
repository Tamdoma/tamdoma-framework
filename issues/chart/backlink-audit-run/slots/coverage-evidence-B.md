# Coverage evidence: blind notes, Slot B

Read 2026-10-12. Repository HEAD observed: `bd562668dea904aad6bb1f9124801dcd6b7334a3`. No A notes or merged notes for this fork were read. Client data was read without changes. No crawl, paid call, provider API call, or writing lifecycle command was run. Public documentation was retrieved as the brief requests.

`B = .claude/skills/test-audit-backlink-portfolio`, `T = .claude/skills/test-audit-technical-seo`. Client-relative paths below start at `/home/ivan/Work/mutual/United Comfort Group/Robert B Payne/`.

## Q1. What evidence supports coverage states and recommendations?

### 1. Pick, reason, cost

**D1. Use the technical crawl's page inventory, with reviewed service-purpose assignments, rather than diagnostic addresses or single-word URL matches.** The technical producer should expose a declared inventory within its existing shared `findings.json`, derived from the bound crawl's `raw/internal_all.csv`. Include crawl target, date, scope, completion status and page facts needed by the reader: address, HTTP status, content type, indexability, canonical, title and H1. Preserve the selected-pack host, path and fingerprint binding already taken. Fingerprint the actual inventory-bearing content. Do not follow a moving `latest.json` or infer a raw folder from a Windows provenance string.

Keeping inventory in the existing producer artifact avoids another promoted backlink file or prior-pack read. This is a proposed producer/reader contract, not a field available today. Pair its declaration, writer and consumer under systemic 2a. Existing raw exports already contain the useful facts. No new crawl machinery is needed to project them.

Select successful HTML pages intended for search, resolve duplicate/redirect evidence to distinct eligible canonical pages, and consider every path depth. An agent assigns each page to the declared service clusters using its title, H1 and URL together, retaining page evidence and the reason for each assignment. A shared word such as “air”, “heating”, “repair” or “service” is not sufficient. Distinguish service landing pages from articles, forms, company pages and broad service-area summaries. Keep the existing editorial/system exclusions, but depth is not a service-purpose test. Multiple clusters may share a page only when its evidence supports each service. Ambiguous purpose or conflicting canonical evidence remains unresolved rather than silently becoming a match or a negative.

**D2. Make states observations about the selected inventory, not claims about the whole live site.** After the relevant inventory has been reviewed, `zero` means no confirmed service-page match in that inventory, `one` means one, and `covered` means two or more observed matches. Reports must explain that `covered` is a count bucket, not proof that the site's content meets demand. Missing inventory, an incomplete crawl or unresolved classification that could change a cluster's result yields informational `unavailable` for that cluster. Preserve confirmed URLs as evidence without treating an unavailable count as an exact total. A completed crawl still cannot prove that no orphan or newly published page exists outside its discovery scope.

Diagnostic findings and sitemap listings alone can supply candidate URLs, but cannot support verified service-page counts. Keep the bounded sitemap route as discovery evidence when the selected pack lacks usable inventory. Without page facts and purpose evidence, report coverage as unavailable with an explicit reason. Do not quietly upgrade sitemap URLs into verified pages, start another crawl, or block the backlink audit merely because this optional evidence is absent. A supplied invalid or changed pack still follows the already taken refusal rule.

**D3. Remove automatic add-page and expand-page prescriptions based only on zero/one counts or anchor volume.** The detector should identify pages and evidence limits. It may request a focused review where no service page was confirmed. Creating a page, improving an existing page, or addressing a technical visibility problem requires a supported service-intent/content finding. Titles and H1s help establish purpose, not content quality. Two pages can overlap, while one page can satisfy the service intent. Do not assign a site-defect severity from the old anchor-count table alone. Any priority should state the supporting demand and gap evidence.

Reason: Robert's real report turns URL filtering and vocabulary collisions into a business recommendation. Fixing the pack path alone repeats that error more reliably. Cost: an additive technical inventory contract, agent-reviewed page assignments saved with the coverage result, and paired coverage/consolidation/diff/report changes. Legacy packs without inventory remain limited evidence. No slug migration, new backlink artifact, automatic crawl, or paid call is implied.

### 2. Rejected options

- **O1. Keep today's rule after fixing pack selection.** It misses nested service pages, counts unrelated pages through shared words, admits broken diagnostic addresses, and treats one page as a gap without assessing its purpose or content.
- **O2. Only replace findings with `internal_all.csv`, remove the depth limit, and retain any-word matching.** Better source facts do not fix semantic collisions. HVAC repair pages would match several clusters through “repair”, and heating would still be assigned to oil delivery through “heating”.
- **O3. Treat a sitemap or a completed crawl as a complete live-site inventory and prove absolute zero from it.** A sitemap lists publisher-selected URLs. A crawl sees the URLs its scope and discovery settings reach. Neither gives an unconditional absence proof.
- **O4. Require a new complete crawl or fetch every page during the backlink audit.** Adds a prerequisite, cost and network work to optional evidence. Use the existing producer inventory, report its limits, and schedule separate verification only when authorized.
- **O5. Treat two matching URLs as sufficient coverage and one as thin coverage.** This confuses cardinality with quality and service intent. The inspected outside guidance supports assessing usefulness, not this numeric prescription.

### 3. Evidence, tier, source and date

**F1. Operator evidence, read 2026-10-12.** This brief requests the real-client comparison and carries the instruction to prioritize impact. Cross-audit identity Taken 1a already chooses packs by recorded host and binds path/fingerprint. Pull-handoff Taken 5a keeps exactly four prior reads. D1 preserves both locks.

**F2. Better-than-training, repository contracts, read 2026-10-12.** `B/subroutines/analysis/service-page-coverage.md:85-115,121,128-134` tries diagnostic `findings.json` addresses, then sitemap, then unavailable. It restricts candidates to the apex or one path segment and excludes `/blog/`, `/blogs/`, `/news/`, `/tag/`, `/tags/`, `/category/`, `/categories/`, `/author/`, `/authors/`, `/feed/`, `/feeds/`, `/rss/`, `/sitemap` and `/robots`. The two-fetch ceiling is sitemap.xml then robots.txt. Sitemap-prefixed reasons win when that branch was attempted.

Matching lowercases/tokenizes URL segments and taxonomy terms and accepts any matching token. Counts determine zero/one/covered, and zero/one seed add/expand recommendations. Severity is then derived from anchor-row counts. No production coverage function was found in the inspected scripts. Therefore the local calculation below evaluates the documented rule, not a new production writer.

**F3. Better-than-training, read-only client replay, measured 2026-10-12.** Inputs:

- `seo/robertbpayne-com/target-vocabulary.yaml`, whose comment says its service vocabulary came from the April crawl's titles/H1s.
- `seo/robertbpayne-com/backlink-pulls/2026-06-08T12-52-52Z/manifest.json`, which records the same five-cluster taxonomy and is authoritative for this replay.
- `.spec/shared/deliverables/seo/technical-seo-audit/robertbpayne-com/findings.json`.
- `seo/robertbpayne-com/crawls/2026.04.20.04.38.43/raw/internal_all.csv` and its manifest.

The Python stdin calculation used distinct diagnostic addresses on the normalized target host, at most one nonempty path segment, and the documented exclusions. It tokenized lowercase paths and taxonomy terms with `[a-z0-9]+` and accepted a nonempty token intersection. There were 22 candidates after exclusions. Its results exactly match the stored June coverage counts and URLs, although June records sitemap as its source:

| Cluster | Rule result from technical findings | Saved crawl evidence the rule misses or misassigns |
|---|---|---|
| air-conditioning | covered, 2: `/air-conditioning/`, `/air-quality/` | Air quality is not an AC page. Seven eligible pages occur under `/air-conditioning/`, including repair, installation and maintenance. |
| heating | one, 1: `/heating/` | Nested furnace, boiler, repair, installation and maintenance service pages are present. |
| water-heaters | one, 1: `/water-heaters/` | `/water-heaters/repair/` is also a successful, indexable, self-canonical service page. |
| oil-delivery | one, 1: `/heating/` | It matches “heating” from “heating oil”. The actual `/heating/oil-delivery/` is dropped by depth. |
| indoor-air-quality | covered, 2: `/air-conditioning/`, `/air-quality/` | AC is counted through “air”. Actual humidifier, dehumidifier, ductwork and thermostat pages occur deeper. |

These are measured rule outputs and inspected page facts, not a new semantic classifier's production results. The crawl contains 14 eligible `/heating/` URLs, including oil-delivery and a request form. That prefix count itself is not a valid heating service-page total. An agent must judge the page's purpose.

**F4. Better-than-training, inventory location and limits, read 2026-10-12.** The crawl manifest records `status: complete`, April 20 start/end timestamps, target `https://www.robertbpayne.com/`, and 425 `internal_all.csv` rows. The CSV has content type, status, indexability, canonical, title, H1 and crawl timestamp fields. Of its rows, 145 are distinct HTTP 200, indexable, self-canonical HTML pages. These include articles and other non-service pages.

Technical shared findings contain 620 finding rows but only 242 distinct `address` values across hosts. The successful `/specials/` page is absent from those addresses, demonstrating that findings are not a complete copy of even this crawl's HTML inventory. `/toys-for-tots/` and `/early-bird-special/` survive today's shallow candidate filter despite HTTP 404. They do not change these five cluster counts, but expose the missing health check.

`integrations/seo-spider/shared.ts:111-149` requests `Internal:All` in every export tier. `T/subroutines/validation/spider-findings-ingest.md:94-98` names it the master URL inventory. `T/subroutines/phases/whole-skill-crawl.md:39-42` places raw exports under the timestamped crawl. The shared pack contains only findings and remediation plan, as `T/docs/consumer-design-notes.md:5-12` declares. Robert's pack stores a Windows `crawl_manifest` string, not a portable shared inventory. A reader cannot assume that path exists on the current machine.

This evidence describes the April snapshot, not the live October site. No client HTTP requests were made. Completion establishes that the configured crawl finished, not that it found every page.

**F5. Better-than-training, actual report impact and downstream contracts, read 2026-10-12.** Robert's shared backlink `report-team.md:85-97` calls heating the highest-severity coverage gap against one first-level page. Its `report-client.md:27,47,57` recommends strengthening heating coverage. The existing nested service pages directly weaken that recommendation's stated basis.

`B/subroutines/analysis/findings-consolidate.md:64,89-105` saves `coverage_findings` without reinterpretation. Client report `:103-104` selects upstream coverage/recommendation seeds and rejects unsupported thresholds. Team report `:84-98` renders a dedicated coverage section. Both must carry source date/scope, confirmed page evidence, uncertainty and the revised recommendation boundary.

`B/libraries/run-diff-contract.md:46-50` excludes unavailable, while the detector includes it. `B/scripts/verify-diff-fixture.py:88-92` reads `service_page_coverage` and expects row-level cluster signatures, whereas the real findings writer saves `coverage_findings` with cluster IDs. The settled real-writer diff repair must handle these states through the declared cluster identity, not manufacture zero for missing data. A source, inventory, taxonomy or matching-method change is an evidence/method change, not proof a site gained or lost pages. Keep those distinctions in findings/diff/report within the four-file prior-read lock.

**F6. Outside primary documentation, checked 2026-10-12.** The Screaming Frog team, authors of the crawl tool, explains that orphan pages cannot be discovered solely from internal links and describes additional sources needed to discover them. Its Internal tab includes URLs found by the crawl. This supports scoped observations rather than absolute absence claims. [Screaming Frog: Find orphan pages](https://www.screamingfrog.co.uk/seo-spider/tutorials/find-orphan-pages/).

Google describes a sitemap as the preferred canonical URLs a publisher wants shown in search, not an independently verified inventory of live service pages. My inference: listing alone cannot establish response status, purpose or completeness. [Google: Build and submit a sitemap](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap).

Google's content guidance assesses whether content helps users achieve their goals and provides substantial value. My inference: page counts alone cannot establish adequacy or justify producing another page. The scoped-count recommendation is consistent with both teams' guidance, but the count buckets and technical eligibility rules are our proposed product contract, not a Google requirement. [Google: Creating helpful, reliable, people-first content](https://developers.google.com/search/docs/fundamentals/creating-helpful-content).

### 4. Pitfalls and what removes them

- **R1. Correct pack, wrong recommendation.** Inventory facts plus saved purpose assignments replace diagnostic-address and any-word matching. Count buckets stay informational until independent gap evidence supports an action.
- **R2. Empty or partial evidence becomes an absence claim.** State the observed scope/date. Missing or incomplete inventory and material classification uncertainty stay unavailable. Sitemap discovery does not become verified coverage.
- **R3. Replay silently reads another crawl.** Bind the inventory within the selected pack and fingerprint it. Do not re-resolve latest, translate provenance paths by guessing, or accept changed supplied content.
- **R4. Evidence improvement appears as website improvement.** Diff preserves unavailable and reports changed sources/methods separately from comparable observations. Update writer and both report readers on the same contract.
- **R5. A test proves its own invented rule.** Use the real saved export shapes as recorded evidence, then call the eventual production inventory/count functions. Include nested service pages, unrelated shared words, redirects/404/assets, duplicate canonicals and incomplete evidence. An agent reviews semantic assignments. This stdin replay is diagnostic research, not proof of that future implementation.

### 5. Questions the fork should settle before handoff

- **Q2. Are zero/one/covered explicitly inventory observations, or must they make whole-site claims?** Recommend scoped observations. Whole-site claims require a separately defined discovery/completeness contract the current crawl does not provide.
- **Q3. Does the technical producer expose the portable inventory inside its existing shared findings?** Recommend yes. Decide legacy treatment explicitly and keep unavailable informational rather than adding an automatic crawl prerequisite.
- **Q4. Does count alone create a recommendation or severity?** Recommend no. Require an evidenced intent/content/visibility gap before add/expand advice. One-page adequacy and multi-page overlap are agent judgments.
- **Q5. How are material uncertainty and evidence changes carried through the diff?** Recommend preserving uncertainty and source/method provenance, with no page-growth claim when the observation basis changed. Do not invent an arbitrary freshness cutoff. Reports disclose the crawl date, and a request for current verification is separate work.
