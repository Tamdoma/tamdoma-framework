# maps-route, merged notes (A, B) — 2026-11-08

Sources: slots/maps-route-A.md, slots/maps-route-B.md, plus A's free observation p2b below.

## Options

- **Connector reads in the providers step, failure halts with a named code** (A,B agree on the connector and the failure rule; differ on who drives it):
  - the worker drives blepsis ops (`open_tab`, `snapshot`, `eval`, `click`) itself inside `discovery/search-providers`; the skill owns matching, the connector owns browser errors, the builder owns schema and ranking (B D1). Reason: no new Maps scraper; the agent can tell the selected business from a nested one (B R1) and read locale numbers (`4,5`). Cost: per-run model judgment on extraction.
  - a deterministic `scripts/read-maps-profile.ts` over blepsis printing typed outcomes `found` / `no_listing` / `MAPS_READ_FAILED` (A). Reason: one testable place for extraction and failure classification. Cost: a scraper with layout, locale, consent and limited-view handling to maintain (B O1).
- Read every provider whose Google fields enter the dossier, client included; a WebSearch-surfaced profile is still opened to confirm identity and values; without one, a targeted Maps search for provider and city (B D1; A agrees).
- Outcomes (A,B): confirmed profile read supplies only values visible for the selected business, with the final profile URL as value and `source_url`; a completed scoped search with no confirmed listing may give `null`, with the query and page recorded; connector failure, consent or challenge page, limited view, timeout, layout change, ambiguous identity or unreadable required value halts with a named code (`PROVIDER_MAPS_READ_FAILED`, provider, city, URL, operation, page state or blepsis error, next repair). A missing count is never zero; a displayed "no reviews" state may be zero (B).
- WebSearch-only with a narrowed contract (rejected A,B): silent wrong ranking and lost profile-link attribution.
- Places API or paid local-data providers (BrightLocal, DataForSEO) as default (rejected A,B under 3a): billing, per-consumer credentials, storage terms. Paid data APIs are the stronger scale architecture (B F9, practitioner Andrew Longron via BrightLocal case study); recorded, not adopted.
- Personal Chrome, logged-in headed account, UA spoofing, captcha solving, quiet alternate fetch (rejected A,B).

## Evidence

- (B) Free in-memory build observations: competitor null rating passes into the alphabetical tail; null count passes and flips a rating tie (`[Austin Pro, Acme]` vs `[Acme, Austin Pro]`); client null rating halts `CLIENT_NOT_RANKABLE`; null profiles pass.
- (B) Downstream: `generate-sitemap.ts` `loadProviderOrder` requires numeric evidence for every provider (null rating fails later); `content-weaver-contract.ts` filters null profiles out of link targets and `googleForm` switches attribution on profile presence: a failed profile read silently removes the Maps link path.
- (A,B) robots.txt fetched 2026-11-08: `Disallow: /maps/` with `Allow: /maps/search/` and `Allow: /maps/place/` (B is right; A's note missed line 107). Robots does not grant reuse rights; Google Maps terms (last modified 2026-01-27) prohibit mass downloading and bulk feeds (B F7).
- (B) `blepsis --self-check` ok, Chrome at `/usr/bin/google-chrome-stable`.
- (B) P2: fresh anonymous dedicated profile, Croatian locale from this machine, Maps search URL lands on `consent.google.com` ("Prije prelaska na Google karte").
- (B) P3: after "Reject all", the selected listing (Zingerman's Delicatessen, rating `4,5`, final `/maps/place/...` URL) shows "Imate ograničeni prikaz Google karata." (limited view); no review count for the selected business; the only visible count (580) belonged to a nested business.
- (A) p2b 2026-11-08 16:07 UTC: fresh throwaway profile, `hl=en`: `consent.google.com` ("Before you continue to Google Maps", `gl=HR`). A tried "Accept all" in the throwaway profile; the harness refused it as consent given for the user. Not retried. Cleanup: blepsis stop/quit, no process on the profile, folder removed. The throwaway profile also opened a Claude Chrome extension OAuth tab on its own; untouched.
- (B Q1) `SKILL.md` Process step 2: preflight exit 0 (pools valid) completes with no session, so a plain rerun never reaches `search-providers`; the citation-refresh path runs no provider search either. The annarbor network cannot recover through an existing rerun.

## Pitfalls and what removes each

- Consent and limited view block every anonymous read from this region, and an agent may not accept cookies for the operator: the cookie choice is the operator's. Proposed: a human-only prerequisite where the operator opens blepsis's default dedicated profile headed (`blepsis launch --headed`) and makes their own Google cookie choice once per machine that runs network research; the halt's repair step names this when consent or limited view reappears (A).
- Unproven three-field read (B R2): a free proof after that prerequisite reads profile URL, rating and count for one public business through the default runtime; until then the route is not handoff-ready (A,B).
- Nested-business values (B R1): read only the selected business panel; ambiguity halts or records unconfirmed.
- A null that hides a failed read: the build cannot infer acquisition truth (B R3). Proposed (A): each review-city provider observation records its Maps read (`url`, `observed_at`, outcome `profile` / `no_listing` / `unconfirmed`); the provider build refuses a provider without it and a null Google profile whose outcome is `profile`.
- Rerun reach (B Q1): proposed (A): the same recorded Maps read makes old provider data detectably incomplete, so the step-2 preflight also checks providers and a network whose providers lack Maps read records resumes at `search-providers` and rebuilds `providers.json` without rebuilding valid pools.
- Scale and terms: one read per provider, sequential, no review-text harvesting, no bulk promise (B F7).

## Open questions

- (B Q2) Must anonymous reads succeed from every region? Proposed answer: no; supported access is a dedicated profile with the operator's own cookie choice, and anything else halts honestly.
- Halt at the first failed provider or list all failures at the end? Either way nothing is written as `null` for a failure.

## Where slots differ

1. Who drives the connector: the worker (B) vs a deterministic script (A).
2. The recorded Maps read field, build refusal and preflight reach are A proposals B has not seen.
3. The operator cookie-choice prerequisite is A's proposal answering B Q2.
