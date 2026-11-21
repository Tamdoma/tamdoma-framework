# Map D: live-site-audit (#782)

Slot D, 2026-11-21. Independent map. No repository file edited, no DataForSEO call made (free or paid). Paths are relative to the framework repo root.

Short form: the audit fits in one thin seo blueprint over two scripts and the existing commands. Three of the seed's four problems disappear by design. One seed assumption is wrong (F2), and one part of the seed's fix list rests on a data source this repo already rejected (F3), so I would cut organic rank from the first outcome.

## Findings

- F1. Every command the improvised run used exists and needs no change: `integrations/dataforseo/index.ts` `commands`, and `integrations/dataforseo/README.md` section "Commands".
- F2. Goto wrappers are not a mobile-only problem. The committed desktop answer `integrations/tests/fixtures/dataforseo/serp-live.json` (task data `device: desktop`, `resolve_goto_urls: null`) has `domain: google.com` and a `google.com/goto` `url` on every organic item and on every `local_pack` item. The seed's "on mobile SERPs" is too narrow. `resolve_goto_urls` is already allowed (`integrations/dataforseo/commands/serp.ts` `ALLOWED_FIELDS`, test "serp accepts resolve_goto_urls and sends it in the task body" in `integrations/tests/dataforseo.test.ts`). It costs nothing extra and took 48 to 61 s per task (`issues/chart/dataforseo-integration/forks/integration-shape.md` P4, `issues/chart/ia-revamp/forks/page-selection.md` P23 and P24). Tasks run one at a time (`integrations/dataforseo/shared.ts` `CONCURRENCY = 1`), so 15 resolved tasks take about 13 to 15 minutes.
- F3. DataForSEO organic results did not match a real browser in November 2026. `issues/chart/ia-revamp/forks/page-selection.md` P25 and P26: 0 to 3 of 8 hosts shared with the operator's Chrome at the same `check_url`. The map pack did match. One unresolved answer was incoherent for its query (same file, "Correction 2026-11-15"). That chart moved organic reads to the operator's Chrome for this reason, which is why `arch-extract-competition-data` exists. The seed's fix-list group "phrases where competitors or directories outrank us" used the `serp` command for organic rank, so it may be unreliable. I cannot check it without the consumer run's saved answers.
- F4. Null volume is "not reported", never zero. Observed: city level gives 10 to 30 or null for "service + city" (`page-selection.md` P17), state level gave three nulls (P35, raw in `integrations/tests/fixtures/dataforseo/search-volume-live.json`), town codes return volume (`issues/chart/ia-revamp/forks/read-scope.md` HP1), 162 of 1,636 ideas were null (P34). `arch-research-keywords` already treats null as unknown: `groupedVolume` and `headTerm` (`unknown_volume: true`) in `.claude/skills/arch-research-keywords/scripts/keyword-research.ts`. Nobody has recorded the same phrase at a city code and a wider code.
- F5. The listing identity is already a record. `facts/gbp-profiles.yaml` holds an operator-confirmed `place_id` per office (`.claude/skills/admin-add-business-records/SKILL.md` section "Step 2: Create Missing Records", record shapes. `.claude/workspaces/website/blueprints/local-business-website.md` Phase 1 record steps 2 to 6, which say later reads use `place_id:<id>`). `business-info` accepts `place_id:` and `cid:` keywords (DataForSEO docs below, and probes P6, P8, P11, P14 in `integration-shape.md` and `issues/chart/ia-revamp/forks/business-facts.md`). Share links resolve only to a Knowledge Graph id, not a place id (`business-facts.md` P16 line, free curl 2026-11-15).
- F6. The business-write block is the gate working as built. `decideBusinessWrite` in `.claude/hooks/validation/business-write-gate.ts` allows a business write in three cases only: phase `info-gathering`, a blank write in `project-init`, or a forked skill writing a path its handoff declared in `outputs.business_paths`. The main session outside `info-gathering` is always denied (the seed's message is that function's last branch with `describePhase`). A lane for new record files already exists and needs no phase: `.claude/workflow/orchestrator/halt.md` section "Missing Business Records" (direct-mode `admin-add-business-records` handoff, create-only, `decideRecordLaneWrite`). The seed does not say this lane was tried. Changing an existing record has one precedent only, a single named file for `arch-create-analytics-config` (`.claude/hooks/tests/analytics-record-update.test.ts` header).
- F7. The audit blueprint shape exists twice. `.claude/workspaces/seo/blueprints/technical-seo-audit.md`: preflight checkpoint, pull, analysis, user review, one skill with routes, and "This blueprint stops at diagnosis and review". `backlink-portfolio-audit.md` adds `approval_required` and a post-approval promote phase. `.claude/workspaces/website/blueprints/technical-seo-fix.md` section "deliverable-discovery" reads only packs under `.spec/shared/deliverables/seo/technical-seo-audit/`.
- F8. `content-parsing` cannot carry the seed's page checks. Its answer has no meta description and no JSON-LD. The page title appears only as `h_title` inside topic blocks (DataForSEO content_parsing docs. Fixture `integrations/tests/fixtures/dataforseo/content-parsing-live.json` `page_content` keys: header, footer, main_topic, secondary_topic, contacts, ratings, offers, comments). The seed's fix list fed title edits and schema `paymentAccepted`. The repo already parses HTML and sitemaps: `node-html-parser`, `parse5` and `fast-xml-parser` in `package.json`, used by `.claude/skills/_shared/libraries/meta-slice/index.js` and `.claude/skills/dev-build-astro/scripts/verify-sitemap.js`. `.claude/workflow/orchestrator.md` section "Browser Access" allows an honest plain HTTP client for non-rendered resources.
- F9. US and English are assumed in places. `.claude/skills/arch-research-keywords/data/settings.yaml` `language_code: en` with source "Tamdoma client sites are written in English". `local-business-website.md` Phase 1 hardcodes `locations --country us` and `language_code` `en`. The seed run was Zagreb in Croatian. The `locations` command itself takes any `--country` (`integrations/dataforseo/commands/locations.ts`).
- F10. Unit prices seen: SERP $0.002 per 10 results, Ads task $0.09 flat for 1 to 1,000 keywords, `business-info` $0.0054, `content-parsing` $0.00015 (probe lines above, and DataForSEO docs "the price for 1 or 1000 keywords will be the same"). These match the seed's $0.25.
- F11. The `--max-cost` cap cannot stop the first task of a batch. In `runPaidBatch` (`shared.ts`) the cap check runs only when `highest !== null`, which needs one answered task. A one-task Ads batch with a cap under $0.09 still spends $0.09.
- F12. A rerun into the same `--out` folder reuses old answers at $0 by task fingerprint (`runTask` in `shared.ts`, `fs.existsSync(filePath)`). Good for a retry. Wrong for next month's audit.
- F13. The API often returns null for GBP fields that are set. `services` was null on every call. `additional_categories` was null in one read and filled in another. `attributes` was filled for one office of three. The primary category differed between Maps and `my_business_info` (`business-facts.md` P8, P11, P14 and the three `business-info-buffalo-exterminators-*.json` fixtures).

## 1. Outcome and smallest shape

Outcome to hand off: in a project with business records and a live local site, the operator selects one seo blueprint, approves one printed plan (task counts and one cost cap per command), and gets a fix list. Every item names the answer file or record path it came from. Running the report again on the same answers gives the same list at $0.

Smallest shape inside existing machinery:

- S1. A `plan` script. It reads `facts/gbp-profiles.yaml`, the service records, the live sitemap and the two location lists. It writes the task files into a new dated run folder and prints task counts and caps. No model judgment.
- S2. The existing commands, unchanged, run from those task files.
- S3. A `report` script. It reads the saved answers through their manifests, the fetched pages and the records. It writes `findings.json` and `fix-list.md`. No model judgment.
- S4. One thin `test-audit-*` skill with setup, pull and analysis routes, and one seo blueprint that copies the four-phase shape of `technical-seo-audit.md`. The preflight checkpoint is the approval gate.

First outcome carries three checks, picked because committed recordings can prove each:

- C1. GBP against site against records: phone, address and postcode, hours, website, categories, attributes, photo count, rating.
- C2. Page phrase coverage against volume: which planned phrases each page uses in title, H1, H2 and body.
- C3. Map-pack presence and pack competitors per phrase, matched by `cid`.

Cut from the first outcome: organic rank (F3), keyword ideas (Q8), any business-record write (Q6), fix application.

No disagreement with 7a. This is narrower than the seed on organic rank.

## 2. Forks

- Q1. Host shape.
  - O1 one thin skill plus one blueprint (S4). Cost: a new skill must be registered and pass `bun run hooks:verify`. Recommended, because promotion to shared deliverables and the checkpoint run through the Skill lane (`.claude/workflow/orchestrator.md` section "Runtime Model").
  - O2 new routes on `test-audit-technical-seo`. That skill already has eight scopes (`SKILL.md` input `scope`) and its `findings.json` feeds `technical-seo-fix`. A second finding shape in the same skill invites a consumer reading the wrong pack.
  - O3 scripts plus a README recipe, no blueprint. Smallest, but the operator asked for a selectable blueprint, and nothing enforces the approval stop.
  - Not an option: `admin-design-mini-blueprint`. Its own description says it is one execution and not a permanent blueprint.
- Q2. Organic rank source.
  - O1 cut it. Pack presence and pack competitors stay. Loses the seed's "directories outrank us" items. Recommended for the first outcome.
  - O2 keep `serp` organic with `resolve_goto_urls: true`. Invites false fixes if results are still poisoned (F3). About 50 s per task.
  - O3 a later held leaf that keeps `serp` organic only after one answer agrees with a browser read. Needs a paid grant and the operator's Chrome.
  - O4 reuse `arch-extract-competition-data` reads. Free of DataForSEO, but it needs `phrases.yaml`, the operator's Chrome and its long pauses (`settings.yaml` `google_load_pause_seconds`, `office_pause_seconds`), and it ties the audit to a build-time file.
- Q3. Device and depth for the pack read.
  - O1 desktop, depth 10. Proven by the committed fixture. Half the seed's price. Recommended.
  - O2 mobile, depth 20, as the seed ran. No committed mobile answer exists, so it needs a paid observation.
- Q4. Volume location level.
  - O1 one level (the office city code). Repeats the seed's 27 nulls of 42.
  - O2 widen and retry on null. This is a fallback path, the spend is unknown at approval time, and widening can still return null (P35).
  - O3 fixed level by phrase type, planned up front: phrases that name a place are read at country level, bare phrases at the office city code. Two tasks, $0.18. Null prints as "no data at this area" and sorts after known volumes. Recommended. The level rule is my reasoning, not a sourced practice, and no recording compares levels (F4).
- Q5. Where own-page facts come from.
  - O1 `content-parsing`, as the seed ran. Paid, and it lacks meta description and JSON-LD (F8).
  - O2 plain HTTP fetch of sitemap URLs, parsed with the HTML parser already in the repo. Free, and it gives title, meta, headings and JSON-LD (phone, address, hours, `paymentAccepted`). Risk: bot protection on the site, which then needs the browser connector. Recommended.
  - O3 local `dist/`. Not the live site, so it misses deploy drift.
- Q6. Facts the audit learns about the business.
  - O1 the audit writes nothing under `/.spec/shared/business/`. Record differences are a fix-list group naming the record path. A new file goes through the existing create-only lane (F6). A change to an existing file stays with the operator. Recommended, and it matches 4a.
  - O2 a new update route per record file, like the analytics precedent. A new acceptance path, and the create-only rule is deliberate (`admin-add-business-records/SKILL.md` "The write gate admits creation only, never overwrite").
  - O3 open the gate for the audit phase. Breaks the gate's one rule for every later blueprint.
- Q7. Country and language.
  - O1 required inputs at preflight (location list paths and `language_code`), no default. A missing value halts. Recommended.
  - O2 reuse the `arch-research-keywords` setting. It is `en` by a stated assumption (F9), so a Croatian site gets wrong data silently.
  - O3 infer from records. No record field holds language today.
- Q8. Phrase source for C2.
  - O1 record-derived phrases only (service, service plus city, GBP category terms), read with `search-volume`. Deterministic. Recommended for the first outcome.
  - O2 add `keyword-ideas`, as the seed ran. Ideas come back mixed with informational terms (P34: "bed bugs" 1,900), so they need the grouping judgment that `arch-research-keywords` `mapping/group-terms` already owns. Copying that step breaks one-owner. A later leaf can call that skill's `targeted` route instead.
  - O3 `phrases.yaml` head terms when present. Projects built before 2026-11-15 have none.

## 3. Practitioner questions

Searched 2026-11-21: "DataForSEO no search volume data for some keywords", "local rank tracking geo-grid single location misleading", "Google Business Profile audit checklist primary category NAP", "share.google link place id cid". Results were DataForSEO primary pages plus vendor-tier articles. I found no primary practitioner study and did not read the Whitespark ranking-factors study itself.

- PQ1. Where does the searcher stand? Pack rank changes block to block, so one point misleads (BrightLocal, "Local Search Grid", brightlocal.com/blog/introducing-local-search-grid. MarTech, "Why Local Rank Trackers Fail", martech.org/local-rank-trackers-fail. Both seen as search summaries 2026-11-21). The first outcome reads one point and must say so on every pack item. A grid multiplies cost by its points.
- PQ2. Is the SERP source telling the truth today? Advanced Web Ranking, "Why Your Tracked Rankings No Longer Match What You See in Google", read 2026-11-15 per `page-selection.md` Findings: organic can be wrong while packs and ads look normal.
- PQ3. Is a null a zero? DataForSEO help center, "no search volume data for some keywords" (search summary 2026-11-21): Google Ads returns no data for some keyword groups and DataForSEO cannot change it. DataForSEO search_volume docs (read 2026-11-21): "if there is no data then the value is `null`" and "Google Ads provides combined search volume values for groups of similar keywords". Variants share one number, so summing variants double counts. `groupedVolume` already counts equal rows once.
- PQ4. Does `language_code` cause nulls? An older DataForSEO blog post ("stop using language settings in keyword data API", search summary 2026-11-21) says a language field made some tasks return no data. Unknown whether it still applies. The seed's 27 nulls ran with Croatian. Only a paid comparison answers it.
- PQ5. Is this the right listing? Match by `place_id`, never by name. A bare brand keyword returned the wrong office, and one listing hides its address (`business-facts.md` P15, P16).
- PQ6. Which GBP fields can the API see at all? See F13. A null field means "not returned".
- PQ7. What gets audited first? Verification, name, address and phone, primary category, then hours and website (Search Engine Land GBP audit guide, search summary 2026-11-21). Secondary sources name primary category as the strongest pack signal.
- PQ8. How fresh is the data? Ads volume never covers the current month (search_volume docs, `date_to`). Rank is one moment. Every item should carry its answer's datetime.
- PQ9. Limits and billing. Ads Live allows 12 requests a minute (docs). SERP bills per 10 results, so depth 20 doubles the price (docs, `depth`).

## 4. Pitfalls and what removes each

- R1. Goto wrappers (seed problem 1, widened by F2). Removed by design: the report matches the client in the pack by `cid` from the `business-info` answer and never reads `domain`. Done-criterion: on the committed `serp-live.json` the report finds the client's two pack rows by `cid`. If organic ever returns, the plan script sets `resolve_goto_urls: true` on every task.
- R2. Organic results that do not match Google (F3). Removed by cutting organic (Q2 O1).
- R3. Null city-level volume (seed problem 2). Removed by design (Q4 O3). Done-criterion: on `search-volume-live.json` every phrase prints "no data", none prints 0.
- R4. Unresolvable `share.google` link (seed problem 3). Removed by design: identity comes from `facts/gbp-profiles.yaml`. A missing file halts through the existing `MISSING_BUSINESS_DATA: facts/gbp-profiles.yaml` path (`halt.md` section "Missing Business Records"), where the operator confirms the place id against the dashboard.
- R5. Business-write block (seed problem 4). Removed by design (Q6 O1). The audit has no business write to block.
- R6. Null GBP field reported as "missing on Google" (F13). Done-criterion: an item built on a null field says the API returned nothing and asks for a dashboard check. It never says the profile lacks the value.
- R7. Stale answers reused on a later audit (F12). Removed by design: one dated run folder per run, as `technical-seo-audit.md` does with `crawls/<timestamp>/`.
- R8. Cap that cannot stop the first task (F11). Removed by the preflight checkpoint showing task counts per command before any paid call. The plan prints counts and caps, not a price promise, because unit prices can change.
- R9. Exact-phrase match in inflected languages. Croatian changes word endings, so a page can serve a phrase without holding it word for word. Done-criterion: the report states "phrase not found word for word" and where it looked, and never "page does not target phrase".
- R10. Wrong country or language used silently (F9). Removed by Q7 O1. Limit: `keyword-research.ts` and `check-business-facts.ts` are proven on US lists only.
- R11. Sitemap is not the page list. Done-criterion: the report lists each URL's fetch status and skips nothing silently.
- R12. Fix list has no machine consumer. `technical-seo-fix` reads another pack (F7). The first outcome stops at the reviewed list. Feeding site edits is a later seed.
- R13. Fixtures with client data. Signposts Taken forbids real review text and reviewer names. Tests should use the committed Buffalo fixtures and synthetic records, not copied consumer answers.

## 5. Proofs

No paid call is needed for the first outcome. Each operation and what reaches it:

| Operation | Observation available | Gap |
|---|---|---|
| `doctor` (`appendix/user_data`) | P1, 2026-11-14 | none |
| `locations` serp and ads | committed `locations-us.json` and `ia-spine/recordings/locations-ads-us.json`, P31 | another country: one free call at handoff |
| `business-info` | committed `business-info-live.json` (`cid:`) and three office fixtures (name plus `location_name`) | no committed raw `place_id:` answer. P8, P11, P14 are fork text only |
| `search-volume` | committed `search-volume-live.json`, 16 ia-spine manifests | same phrase at two levels, non-English language |
| `serp` pack by `cid` | committed `serp-live.json` (desktop, depth 10) | mobile, depth 20 |
| `serp` organic with resolve | P4, P23, P24, fork text only | cut (Q2) |
| `content-parsing` | committed `content-parsing-live.json`, P28 | not used under Q5 O2 |
| own-page fetch and parse | local check on synthetic HTML | none |
| business-write gate | `.claude/hooks/tests/user-phase-gate.test.ts`, `business-record-lane.test.ts` | none |
| share-link resolve | not needed (R4) | none |

Proven another way or cut: mobile SERP is cut (Q3 O1). Organic rank is cut. The two-level volume rule does not need an observation to be safe, because a null prints as "no data" under either outcome.

The sandbox does not help. It is free and returns dummy data in the real structure (DataForSEO docs, appendix/sandbox, read 2026-11-21), but it accepted an unknown field with status 20000 (`integration-shape.md` Findings, sandbox probes), and the command surface has no sandbox by an earlier pick (`integration-shape.md` Taken 2a).

## 6. Operator-only needs

- N-a. Charting and the first outcome's leaves: nothing.
- N-b. First live run in a project (after release, not a leaf prerequisite): DataForSEO names in that project's `.env`, the site URL, a confirmed `place_id` per office, country and language, and approval of the printed plan. Same as signposts N5.
- N-c. Read-only access to the improvised run's saved answers in CastrumS/amp-auto-website. No clone exists under /home/ivan/Work (searched by name, depth 6). Under 6a they would be free real observations of mobile SERP, Croatian volume nulls and a `place_id` read, and they would settle F3 for that run.
- N-d. Optional grant, about $0.40, only if A wants the cut parts back: four `search-volume` tasks (same phrases, city and country, with and without `language_code`), two `serp` tasks plus one Chrome read at the same `check_url`, one `business-info` by `place_id:`.

## 7. Split

- L1. `plan` script: records, sitemap and lists in, task files and printed counts out. Checked locally: every task file passes its command's field validation under the test runtime (`setDataforseoRuntimeForTests`), the `business-info` keyword is `place_id:<id>`, and each phrase sits at its planned location level.
- L2. `report` script: answers, pages and records in, `findings.json` and `fix-list.md` out. Checked locally on the committed fixtures with done-criteria R1, R3, R6, R9, R11.
- L3. Skill routes and blueprint: selectable, preflight checkpoint before any paid call, dated run folder, user review last. Blocked by L1 and L2, because it runs both scripts.
- L1 and L2 do not depend on each other. L2 reads answers through the existing manifest format (`Manifest` in `shared.ts`), not through L1's output.
- Held, not in this handoff: organic rank behind a browser-agreement proof (needs N-d), keyword ideas through `arch-research-keywords` `targeted`.
- Off route: a record update lane, a rank grid, fix application through `technical-seo-fix`, GBP edits.

## Sources read outside the repo (2026-11-21)

- docs.dataforseo.com/v3/serp/google/organic/live/advanced/ (`resolve_goto_urls`, `device`, `depth`, `local_pack` fields including `cid`). The last part of the page was not read.
- docs.dataforseo.com/v3/keywords_data/google_ads/search_volume/live/ (null rule, limits, pricing, dates)
- docs.dataforseo.com/v3/keywords_data/google_ads/locations/ (any Google location type except Okrug, postal codes return no data)
- docs.dataforseo.com/v3/business_data/google/my_business_info/live/ (`cid:` and `place_id:` keywords, item fields)
- docs.dataforseo.com/v3/appendix/sandbox/
- docs.dataforseo.com/v3/on_page/content_parsing/live/ and /v3/on_page/instant_pages/
- docs.dataforseo.com/v3/serp/google/maps/live/advanced/

## Not inspected

- The improvised run's files (no local clone).
- `.claude/skills/test-audit-technical-seo` subroutines and `arch-extract-competition-data` subroutines beyond frontmatter.
- Whether `check-business-facts.ts` and `build-gbp-profiles.ts` work on non-US lists.
- `.claude/schemas/blueprint.schema.yaml` beyond its phase key names.
- Other slots' maps, as instructed.
