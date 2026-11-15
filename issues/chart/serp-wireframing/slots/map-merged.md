# Merged map: serp-wireframing + ia-revamp

Sources: slots/map-A.md, map-B.md, map-C.md, map-D.md (2026-11-14). Tags name the slots whose own map states the point. D carries extra weight per operator.

## Hub schemas (settle before any leaf) (D, C, A)

- M1 Wireframe unit (A W1, B F1, C F2, D F1). Options: per page; per template from one sample query; two layers: section list per template built from pooled SERP data of its pages plus a per-page brief keyed by section id; CUSTOM pages with a query get their own list. Two-layer recommended (D), close to A's overrides and B's "shared structure plus page evidence" and C's hybrid. Today: per template, homepage excluded (arch-create-wireframe kit/contracts.md, Template-to-Wireframe Mapping). Compositions are per template (arch-create-ia SKILL.md Step 3.5).
- M2 Where per-section fields live (A W2, B F7, C F1, D F2). Options: enrich public .md; sidecar beside `_section-source-map/<stem>.yaml`; separate SERP yaml/JSON. Sidecar recommended (C,D). Hook validate-section-contract.ts and write-content extract-unit-specs parse the numbered list (A,B,C,D). write-batch and dev-extract-batch read only unit specs, so one prep change reaches them; `word_count_targets` is already a write-content input with no producer (D). Contract text "no element contracts" (wireframe SKILL.md) and write-content "a hint, not a selector" must change (A,D).
- M3 IA to wireframe handoff (A I1, B F2, C F7, D F8). Options: sixth tree column; derive role from TYPE; YAML page plan beside architecture.md (role, query, location, locks, scrape yes/no). Page plan recommended (C,D). Four script parsers read the five-column tree: map-unit-types.ts, check-keyword-duplicates.ts, check-candidate-bindings.js, check-extracted-entries.js (D). Drift between tree and plan removed by a check script (C).

## serp-wireframing forks

- W1 Page parsing engine (A W4, B F6, C F3, D F3). content_parsing/live gives headings, text, tables; no image, list, video, accordion fields (A,D). Options: content_parsing plus a counting script over markdown or raw HTML (D, recommended); instant_pages with custom_js (C); browser-core connector, free but local Chrome and not replayable (A,C,D). Proof E3 decides.
- W2 Competitor text boundary (C P2, D F4). Scripts write capped digests (headings, counts, short excerpts); the model reads digests only (C,D). Removes injection and committed competitor text.
- W3 Result filtering before consensus (A C, B Q1, C F5, D Q2): classify each ranking result's page type (directory, article, service, product) and count only matching ones, exclusions recorded.
- W4 Page-2 depth (A W6, B F4, C F4): depth 20 SERP; full parse of 11-20 vs headings only (C). Winners, denominator and matching need named defaults (B).
- W5 Authority outlier (A W5, C F6, D F5): drop paid authority; flag by measured shape and SERP item type (A,C,D). DA is a Moz metric; DataForSEO SERP has no authority field (A,C,D); Backlinks would be a third API (D, $0.024 per bulk_ranks task).
- W6 Section ids and source tiers (D F6, B keep): pattern libraries become the id vocabulary; gate tier enum grows (SERP consensus, SERP gain, IA lock, client fact, fixed pattern) (D).
- W7 Stops and waivers per page, partial batch (B F5, C P7, D P5 Q7, F13): per-unit status, merge refuses stopped units; wireframing gets `checkpoint: true` (D).
- W8 Homepage (C C6, D F9): wireframed only when the page plan gives it a non-brand query (D); touches write-content core-homepage unit (C).
- W9 Query set (C Q3, D Q3): one primary query vs primary plus variants (fan-out documented by Google, ai-features doc).
- W10 Device, freshness, caching (A C, B Q2, C Q4 Q6, D Q1 Q5): record device, location, time per scrape; reuse only matching requests (B).
- W11 Cost guard (A W11, B, C P1): count planned calls before any live call; refuse over cap.
- W12 Readers (A W9, B D5, C L8, D D6): write-content prep, compositions, landing wireframe and copy, test-verify, test-audit-deliverable rules, image slots.
- W13 SEO planning (A W12, C F9, D F12): reads IA only today and decides no slugs (A,C,D). Additions: read wireframes for media SEO and FAQ schema, link map for local and e-commerce. Ownership: IA sets the query, SEO planning writes Title and H1, wireframing owns H2/H3 directives (D). FAQ rich results no longer appear as of May 2026 (B, developers.google.com/search/updates).
- W14 Mid-build projects (all): sidecar keeps old public files valid; readers require the sidecar; unfinished projects rerun (D).
- W15 Old pieces: replace WebSearch competitor discovery and 3-per-template cap, degraded/domain_only success, expert citations as section sources, homepage exclusion; keep ids, hook, sidecar, waivers, traceability script and fixtures, batch model, targeted route, pattern libraries as vocabulary (A,B,C,D).

## dataforseo integration forks

- X1 Shape (A A1, C F10, D F11): `integrations/dataforseo/` per integrations/docs (config.yaml, README, index.ts, commands/, mandatory doctor). Thin commands per endpoint saving raw response with a manifest (seo-spider pattern), reduction in skill scripts (D, A W3). Two secrets (login, password); extra `credentials.*_env` read by the command (D, portal example). `.env.example` entry forced by verify-secret-env-index drift check (A).
- X2 Live vs task queue (C, D): live recommended.
- X3 Do not copy `_shared/libraries/ahrefs-client` as a second client pattern (D).

## ia-revamp forks

- I1 Section ownership (D F7, B F4): IA owns no sections, only named locks (GBP secondary categories, trust facts); deletes the `ia_gap` tier and the dead "Sections:" extraction (PLB template has none). Dropped GBP H2 breaks the child page's upward link target (B).
- I2 GBP facts (A I8, B F8, C F8, D F10): business record in admin-add-business-records `## Facts` format, proposed from my_business_info by place id, approved at an IA checkpoint; which phase writes it (write-research-voc already writes facts/local.md) (D). API shows public data, not owner service lists or margins (C).
- I3 Single vs multi-location detection and homepage role (A I2, B F3).
- I4 SAB (B F3, C Q2, D F16): county keyword form with base town in parentheses is not searchable; decide SAB landing page and query form.
- I5 Support hub (A I6, D F17): empty indexable hub is thin; reserve route and add footer link with the first article (D) vs noindex; reuse content-hub mapping (A).
- I6 Trust factors (A I5, D F18): required facts bound to records inside section briefs; a section only when SERP or a record supports it (D). clutterScore is site-level distracting resources, not nav links (A,D).
- I7 IA efficiency (A I7, C, D F15): default route runs both plb-locations and sab-service-areas; kit process files restate subroutines; detection asks the user inside a forked skill; scope-check order conflict (A). One home per step, business type from records (D).
- I8 Profit filter (A I4, C): business-record list of unwanted services.

## Human-only steps found

- H1 Each location's GBP website URL set to its landing page by the client (C Q1).

## Claims corrected (A,B,C,D)

Information gain patent is assistant next-document selection, ranking use unconfirmed. contentEffort exists, weight unknown. clutterScore misread by the IA spec. 60%, 3x2, page-2 test have no primary source. Word count: Google "(No, we don't.)". DA unavailable. DataForSEO parsing has no media/accordion counts. "Engine identical across site types" contradicted by e-commerce SERPs and IA routes (C,D). GBP 1:1 mirroring not Google guidance (D, support.google.com/business/answer/3038177).

## Split (A,B,C,D agree on order)

integration → business records → IA local → IA efficiency → wireframe capture and contract → readers → SEO planning and blueprint wiring. Hubs M1-M3 settled first (C,D).

## Operations needing proof (A,B,C,D)

serp/google/organic/live/advanced (depth 20, location_coordinate, AIO async); on_page/content_parsing/live (and instant_pages if chosen) on ~20 real URLs; business_data/google/my_business_info/live by place id; serp/google/locations (free); doctor and error bodies on sandbox; Backlinks only if W5 flips.
