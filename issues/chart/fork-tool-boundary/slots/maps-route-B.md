# maps-route: blind notes B

2026-11-08. Own position. No paid calls, model sessions, account logins or operator-browser access. Two fresh-profile hidden browser runs were stopped and removed.

## Pick, reason and cost

D1. Keep WebSearch for discovering provider candidates. Have `discovery/search-providers` drive the existing `connectors/browser-automation` operations through blepsis to confirm each candidate's listing and read its Google fields. The skill owns matching the business name, city/address and website. The shared connector owns browser operations and their errors. The existing builder owns schema validation and ranking. Do not add a Maps DOM scraper, browser fallback or credentialed service for this repair.

Read a selected Maps profile for every provider whose Google fields enter the dossier, including the client. A WebSearch-discovered profile URL still needs opening to confirm identity and current values. If WebSearch finds no profile, use a targeted Maps search for that provider and city. Otherwise the route still converts search-engine coverage gaps into missing listings. Do not scrape every search result or harvest review text. No-review-site networks keep the empty/inactive path without a Maps read.

D2. Keep these outcomes distinct at the search step:

- A confirmed profile read supplies only the values actually visible for that selected business. Record the final resolved profile URL as `google_business_profile.value` and as `source_url` for each Google field read there, with the actual observation date. Resolve share links through the connector. Keep website/city facts' own sources when those facts came from elsewhere.
- A completed targeted search with no confirmed listing can produce a null profile. The execution log records the query, the page read and the reason no listing was confirmed. This is evidence of an unsuccessful bounded search, not proof that the business has no profile anywhere. Do not fabricate a profile URL or place ID.
- Connector failure, consent/challenge blockage, partial/limited page, timeout, changed layout, ambiguous business identity or unreadable required values halts acquisition with a named code and repair. It must not emit successful provider observations with those fields replaced by null. Example: `PROVIDER_MAPS_READ_FAILED`, provider/city, attempted URL, operation, observed page state or underlying blepsis error, and the exact next repair. Preserve transport status/body/context when present. After an allowed retry, propagate the final error. Do not loop through alternate browsers or spoof identities.

An ordinary reject-optional-cookies action in this dedicated profile can be a documented part of the connector recipe. It is not a general consent/captcha solver. If that action still leaves a limited page, stop. A displayed “no reviews” state can justify a count of zero. A missing count cannot. Locale-aware reading must preserve the displayed evidence, for example Croatian `4,5` becomes numeric 4.5.

The existing nullable fields represent genuine absence, not failed acquisition. No new generic meta-checker or error-to-null adapter is needed. Successful search output remains the schema-valid observations file. A failed acquisition stops before that file is presented as a completed new observation set and before freezing providers. The existing execution log owns the attempted read and failure. The leaf must make the normal rerun reach this repaired step, rather than accidentally reusing rejected provider facts.

D3. Treat this as a **conditional route, not a handoff-ready promise**. The free observation below proves blepsis can launch, open Maps, handle ordinary rejection of optional cookies, identify a business and read a rating. It did not obtain that business's review count. There is no successful three-field Maps proof here. Keep that proof obligation open. Do not silently narrow to WebSearch-only or null counts to make the chart pass.

Cost: targeted changes to the search subroutine and its skill declarations, plus the existing rerun path if it otherwise skips rejected provider evidence. Agent-driven operations use the worker already executing discovery and incur no new API subscription, shared credential or separately launched model. Browser calls still consume that worker's normal execution time. A broad deterministic scraper would add selectors, localization parsing, anti-bot handling and maintenance not justified by this report.

## Rejected options

O1. Deterministic script that parses Google Maps DOM or undocumented internal arrays. It would turn one missing browser route into a new scraper with layout and locale failure modes. The current agent can judge the selected business through connector snapshots. Before adding code, use the existing connector errors, schema boundary and ranking checks for the failures they already catch.

O2. WebSearch-only, treating snippets or search-result absence as confirmed Maps data. It cannot satisfy the retained confirmation contract reliably. It also confuses a search index gap with a missing profile. A narrowed contract would be a product decision affecting ranking and outbound review links, not this route repair.

O3. Official Places API as the default. It supplies the relevant structured fields, but needs a consumer-specific project with billing and credentials, can incur charges, and has storage/attribution constraints relevant to the frozen dossier. It does not fit signpost 3a's no-new-recurring-paid-spend route. No API call was made.

O4. BrightLocal/DataForSEO or another paid local-data provider as the default. This is the stronger operational direction for sustained scale, supported by the practitioner evidence below. It still introduces paid data and account/credential needs excluded by this fork's locks. Record the difference from the small repair. Do not claim agent-driven Maps reading is the scalable industry solution.

O5. Personal Chrome, a headed logged-in account, user-agent spoofing, captcha solving or a quiet alternate fetch path when Maps refuses. These either breach the retained browser ban or mask the acquisition failure. The correct result is a named halt.

## Evidence, tier and date

All local inspections and web research below are dated 2026-11-08.

F1. Operator-placed intake #568: the rejected consumer run read every provider's Maps data through personal Chrome, although the source search subroutine names only WebSearch. This is the supplied report, not a fresh reproduction of that session. The taken enforcement fork stops worker Chrome MCP calls with a tool error naming the connector. It does not create the provider fetch route.

F2. Primary local source: `search-providers.md:11-19` discovers candidates with WebSearch, permits nullable Google fields, demands a confirmed full profile URL, and currently turns an unconfirmed match into null. `provider-observations.schema.json` permits null rating/count/profile independently and does not represent an acquisition error. `SKILL.md:101,124` names only WebSearch for provider acquisition. This is the source to change.

F3. Primary local source and free in-memory observation: `build-providers.ts`, `rankGeography`, puts null-rated competitors at an alphabetical tail and omits them from numeric evidence. Missing client rating throws `CLIENT_NOT_RANKABLE`. Null review counts become negative infinity for rating ties. Null profiles pass through. Existing tests explicitly accept a null profile (`build-providers.test.ts:298`). I imported `buildProviders` with Bun, loaded `config-two-review-cities.json` and `observations-two-cities.json`, changed one field class at a time in memory, and built with minProviders=1: competitor-null-rating passed with only client numeric evidence; competitor-null-count passed; client-null-rating halted `CLIENT_NOT_RANKABLE`; all-null-profiles passed. No files written.

F4. Free tie observation: in the same fixtures, set Acme Plumbing and Austin Pro Plumbers to rating 5 in Austin, give Acme count 10 and Austin Pro count 1000, then repeat with Austin Pro count null. `buildProviders` with minProviders=12 returned `[Austin Pro Plumbers, Acme Plumbing]` first and `[Acme Plumbing, Austin Pro Plumbers]` second. This proves a count hidden by a failed read can silently change the ranking. The values and URLs were synthetic fixture inputs, not business claims.

F5. Primary downstream source: `arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts:430-483`, `loadProviderOrder`, requires numeric evidence for every provider, rejects null ratings under google_rating, and rejects null counts under google_review_count. `content-weaver-contract.ts:578-615` also requires evidence coverage for all providers. Thus the builder's null-rating tail already fails later; do not present it as an end-to-end publishable route or widen this repair into changing consumer ranking policy. Null counts under the default rating criterion can survive while changing tie order. Null profiles are filtered out of allowed Google-profile targets (`content-weaver-contract.ts:922-923,1342`), and `googleForm:1231-1235` uses the profile's presence to select the Google attribution form. Failed profile reads can therefore silently remove an intended Maps link/attribution path. A missing profile does not automatically halt those link checks.

F6. Primary connector source: `connectors/browser-automation.md`, Runtime shape, Prerequisites, Invocation and Interaction posture, names `blepsis` as its command entrypoint, a dedicated-profile launch and snapshot/eval operations. Installed skill `blepsis/SKILL.md` documents isolated runtime/profile variables and structured BrowserCoreError failures. No script should introduce another browser engine.

F7. Primary outside source: [Google Maps end-user terms](https://www.google.com/help/terms_maps/), last modified January 27, 2026, prohibit copying except permitted uses and mass downloading or bulk feeds. [Google robots.txt](https://www.google.com/robots.txt) disallows /maps/ generally but specifically allows /maps/place/ and /maps/search/. Those crawler directives do not grant reuse rights. A successful browser read proves access, not permission for a scaled frozen dataset. Do not convert this repair into a bulk extraction promise.

F8. Primary API sources: [Place Details](https://developers.google.com/maps/documentation/places/web-service/place-details) and [Places fields](https://developers.google.com/maps/documentation/places/web-service/reference/rest/v1/places) expose rating, userRatingCount and googleMapsUri. [Usage and billing](https://developers.google.com/maps/documentation/places/web-service/usage-and-billing) requires billing and authentication. [Places policies](https://developers.google.com/maps/documentation/places/web-service/policies) constrain storage and display, while allowing place-ID storage. An official API is not automatically a drop-in license to freeze and republish all its content.

F9. Named practitioner, vendor-hosted account: Andrew Longron, Coverage Creatives founder, describes using BrightLocal MCP to determine needed local data and its API for consistent structured data at scale in [Coverage Creatives case study](https://www.brightlocal.com/case-studies/coverage-creatives/). This is an attributed practitioner report, not an independent reliability benchmark. [DataForSEO local SEO](https://dataforseo.com/solutions/local-seo) similarly offers Maps/GBP/review JSON as its own product claim. My inference: data APIs are a more defensible scale architecture than maintaining a Google UI scraper. The locks exclude introducing them as the default here.

## Pitfalls, removal and free observation record

R1. Do not confuse a successful navigation with a complete profile read. My first fresh-profile run reached a consent page. In the second, reject-all reached the correct listing but Google explicitly displayed a limited view. Its selected-business rating was `4,5` and its address was `422 Detroit St, Ann Arbor, MI 48104`. The count `580` appeared only on a separate nested business, Zingerman's Next Door Café, with rating `4,6`. It is not the deli's review count. Scoped business matching and refusing incomplete values prevent this exact silent error.

P1. Self-check command: `blepsis --self-check`; then `blepsis --version`. Result: self-check ok, Node v26.13.0/linux, Chrome found at `/usr/bin/google-chrome-stable`, adapter phase-D version `0.4.0-phase-d`. CLI `--version` returned `0.1.0`. Limits: validates installation capability, not Google access or extraction.

P2. Public browser observation, 2026-11-08 16:00-16:01 UTC. Identity: a new anonymous dedicated profile, no account credentials. `mktemp -d /tmp/maps-route-B-XXXXXX` returned `/tmp/maps-route-B-kEo4NX`. Every following browser command used `BLEPSIS_RUNTIME_DIR=/tmp/maps-route-B-kEo4NX`.

```sh
blepsis launch
blepsis open_tab 'https://www.google.com/maps/search/?api=1&query=Zingerman%27s%20Delicatessen%20Ann%20Arbor%20Michigan'
blepsis snapshot 8C1F9193E78867D9677A81144FE2D59B
blepsis eval 8C1F9193E78867D9677A81144FE2D59B 'JSON.stringify({url:location.href,title:document.title,headings:[...document.querySelectorAll("h1")].map(e=>e.innerText)})'
blepsis stop 8C1F9193E78867D9677A81144FE2D59B
blepsis quit
```

Result: hidden Chrome pid 2766419, loopback port 40241, the temporary browser-profile path. Snapshot title `Prije prelaska na Google karte`, heading `Prije prelaska na Google`. Final URL was `consent.google.com/m?...`; no profile/rating/count obtained. Stopped here, closed the dedicated browser, verified no process used that profile and removed the runtime. Limit: proves launch, public navigation and detection of a consent page only.

P3. Public browser observation, 2026-11-08 16:03-16:04 UTC. Relaunched into a new profile at the same now-removed runtime path, still anonymous, hidden and isolated. Same requested URL.

```sh
blepsis launch
blepsis open_tab 'https://www.google.com/maps/search/?api=1&query=Zingerman%27s%20Delicatessen%20Ann%20Arbor%20Michigan'
blepsis eval 6AC8E97BFB2AAE382C6CFD6B0218DD1F 'JSON.stringify([...document.querySelectorAll("button")].map(b=>({text:b.innerText,aria:b.getAttribute("aria-label")})))'
blepsis click 6AC8E97BFB2AAE382C6CFD6B0218DD1F 'button[aria-label="Odbij sve"]'
blepsis snapshot 6AC8E97BFB2AAE382C6CFD6B0218DD1F
blepsis eval 6AC8E97BFB2AAE382C6CFD6B0218DD1F 'JSON.stringify({url:location.href,title:document.title,headings:[...document.querySelectorAll("h1")].map(e=>e.innerText),ratingLabels:[...document.querySelectorAll("[role=img]")].map(e=>e.getAttribute("aria-label")).filter(Boolean),limited:document.body.innerText.includes("Imate ograničeni prikaz Google karata.")})'
blepsis stop 6AC8E97BFB2AAE382C6CFD6B0218DD1F
blepsis quit
```

Result: Chrome pid 2937332, loopback port 46565, dedicated profile. Click returned `Clicked <BUTTON> "Odbij sve"`. Final selected heading `Zingerman's Delicatessen`; page title `Zingerman's Delicatessen – Google karte`; `limited: true`. Snapshot explicitly said `Imate ograničeni prikaz Google karata.` No selected-business review count was visible. Final URL:

```text
https://www.google.com/maps/place/Zingerman's+Delicatessen/@42.2846822,-83.7450713,17z/data=!3m1!4b1!4m6!3m5!1s0x883cae15b5e5762d:0x501e005b87064778!8m2!3d42.2846822!4d-83.7450713!16s%2Fg%2F12631qzlj?entry=ttu&g_ep=EgoyMDI2MTEwMy4wIKXMDSoASAFQAw%3D%3D
```

Limits: one public business, one machine/region and one date. Demonstrates profile identity, accepted URL form, rating reading and a real partial-data failure. Does not prove a complete three-field read, page absence, captcha handling, all Maps layouts, permitted bulk reuse or the worker's end-to-end execution. No login, personal tabs, user-agent override, CAPTCHA bypass or review-text harvesting used.

P4. Cleanup for both browser runs: stop the owned target, quit the dedicated browser, inspect `/proc/*/cmdline` for the exact `--user-data-dir=/tmp/maps-route-B-kEo4NX/browser-profile` argument, assert no matching browser pid, then `shutil.rmtree` the exact temporary runtime and assert it no longer exists. Both inspections returned `active_browser_pids []` and `runtime_removed True`. No fixture or browser helper remains.

R2. A successful three-field read and the acquisition-failure halt still need evidence before promising this route at handoff. The failure proof must show no successful observations/frozen provider output caused by the failure. P3 is evidence for an unavailable field under limited mode, not a reason to record null or zero. If no free sufficient success proof exists under the locks, keep this chart waiting or take the contract change back as a fork. A paid API or personal browser cannot silently fill the gap.

R3. Existing builders catch invalid shapes and some missing-ranking cases, but cannot infer whether a nullable value came from a failed browser read. The search owner must stop on failure. A second global scanner would not establish acquisition truth.

R4. A successfully rendered “no results” query must be scoped to the provider and city. A generic page, a list that has not finished loading, an ambiguous match or an unrelated nested business does not establish a genuine missing profile. Record the actual search evidence and avoid the stronger unsupported statement “this business has no profile.”

## Additional questions

Q1. How does the existing rerun invalidate and reacquire rejected provider evidence when frozen pools already exist? `SKILL.md:123` says `build-pools.ts --check` exit 0 completes with no session and no write, before `search-providers` at step 3. The citation-refresh route explicitly runs no provider search. A plain repeat of that invocation can skip this repair entirely. The chart must name and observe the existing recovery path, or include the smallest correction at this early-return owner. Do not invent a new repair command or operator waiver.

Q2. Is the retained route required to succeed anonymously from this region for all three fields? The free probe shows a real limited-page counterexample. If yes, the route is currently unproven and no paid replacement fits 3a. If no, specify the supported access conditions and honest halt behavior without promising that missing fields can be filled by search snippets or another listing's values.
