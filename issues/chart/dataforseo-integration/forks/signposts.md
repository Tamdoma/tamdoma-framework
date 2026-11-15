# Signposts: serp-wireframing

Verbatim copy. Original: issues/chart/serp-wireframing/forks/signposts.md

Original, held in serp-wireframing. Session charts: dataforseo-integration, ia-revamp, serp-wireframing (split 1a). Missed-angle exchange: slots/signposts-angles-{B,C,D}.md over slots/signposts-draft.md.

## Question

1. When sources disagree, which wins? a (recommended) verified client facts and compliance > IA/GBP locks > SERP evidence, gaps recorded, never invented (B,C); b SERP wins; c stop for the operator each time. Steers: GBP H2 locks vs SERP sections, trust slots, banned topics, both handoffs.
2. Which pages get a SERP scrape? a (recommended) only pages IA marks with a target query (homepage or location pages as GBP landing pages, service, category, product pages); about, contact, legal and the support hub use fixed patterns (C,D); b every page; c one scrape per page template, reused. Steers: paid calls per build, the IA `page_role` field, what stays in pattern libraries.
3. A page has no usable SERP data (thin results, failed call, no key). What happens? a (recommended) that page stops; the operator gives another query or records a waiver (D,B); b fall back to the old pattern libraries; c go on and mark the page incomplete. Steers: whether old libraries survive, every error path, small-town builds.
4. Where do facts only the client knows live (GBP categories, services they do not want calls for, primary query per page, prices, licences)? a (recommended) in business records, written once, read by IA and wireframing; the agent proposes from GBP data and the operator approves (C,D); b the operator types them each run; c the agent works them out with no check. Steers: operator stops in both skills, record fields, wasted paid calls.
5. The brief's numbers (60% consensus, DA > 75 cut, 3x2 table trigger): a (recommended) scripts count; the model decides using the numbers as named defaults kept in one place with their source; gates check that every section traces to saved data (D,B); b scripts apply the numbers and gates block on them. Steers: every threshold fork, script and gate design.
6. Skills that read IA and wireframes (write-content, write-draft-landing-copy, design compositions, dev extraction, landing wireframe, template batch, SEO planning, targeted route): a (recommended) one new format; readers updated now to use the new fields; projects mid-build rerun wireframing (D,C); b readers accept old and new formats and adopt new fields later. Steers: leaf count, gate code, fixtures.
7. National and e-commerce IA routes: a (recommended) speed them up, and carry the local principles (trust slots, support hub, profit filter) only where research shows they fit (B); b carry them everywhere; c speed only, no principle changes. Steers: research and fork count in ia-revamp.

Cut from A's draft: chart order (dependency settles it: ia-revamp feeds wireframing) (B,C,D); scripts vs model as a signpost (framework patterns settle it in a fork) (B,C,D); proof style (test design, settled per fork; budget moved to Needs) (B,C).

## Taken

Operator 2026-11-14, verbatim: "1 - Okay, so only if it's punishing the search result. For example, you will look at page number two and see if laser hair removal is consistently mentioned there. But we will still have laser hair removal inside of the navigation, so it's not a problem. | 2a | 3a | 4 - Look at the .spec shared business folder. All of the client facts go there for now. | 5a | 6 - make Sure, that all the other downstream phases are able to extract from this new updated skill and subroutines according to framework rules | 7a - but don't call them local rules. If the research shows trust factors are needed, implement them weherever (whatever blueprint)."

A's reading, binding until corrected:
- S1: 1a with a change. Client facts win (no section for a service the client does not offer). A GBP-locked section stays on the GBP landing page unless the SERP shows it is punished: the topic is consistently present on page 2 (positions 11-20) and absent from the winners. Then the section drops from the landing page, and the service keeps its navigation link and its own page. Prior question context (worked example): Glow Med Spa, "med spa summit nj", laser hair removal on 2 of 10, CoolSculpting on 8 of 10 but not offered, prices refused.
- S2: 2a. SERP scrape only for pages IA gives a target query; fixed layouts for about, contact, legal, support hub.
- S3: 3a. No usable SERP data stops that page; operator gives another query or records a waiver.
- S4: client facts live in `/.spec/shared/business/` for now, read by IA and wireframing.
- S5: 5a. Scripts count; the model decides with the brief's numbers as named defaults in one place with source; gates check traceability to saved data.
- S6: every downstream phase must be able to extract from the new wireframe and IA output through framework rules. The sub-point "projects mid-build rerun wireframing" was not answered and moves to serp-wireframing as a fork question.
- S7: 7a. Trust factors go into any blueprint where research shows they are needed. Never named "local rules".

Account: the session puts truthful, data-traced pages first, pays for SERP data only on pages meant to rank, stops rather than guesses, keeps client facts in business records, and keeps every downstream reader working. It gives up hard numeric gates and blanket rule copying across site types.

## Needs

- N1 supplied 2026-11-14: `DATAFORSEO_LOGIN` and `DATAFORSEO_PASSWORD` in the framework repo `.env` (operator). Free check `GET /v3/appendix/user_data` 2026-11-14: HTTP 200, status 20000, cost 0, balance $42.80 of $51 deposited, 10,000 calls per minute. Does not prove SERP or On-Page access; the first paid proof does.
- N2 supplied 2026-11-14: charting proof budget $5-$10 (operator). A's reading: aim under $5, hard stop at $10 total DataForSEO spend across this session's charting proofs, each paid proof logged with its cost.
- N3 partly supplied 2026-11-14: leaf DataForSEO recording runs approved ("yes paid calls"). Count and dollar bounds not stated; A proposed $10 / 500 calls; the bound is confirmed at handoff review before any leaf grant records it.
- N4 pending: grant for paid model launches when a done-criterion needs a recorded IA or wireframe skill run.
- N5 partly supplied 2026-11-14: local fixtures = Buffalo Exterminators; single-location case = its main Buffalo, NY location (operator); multi-location case = all 3 offices, project at `/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators` (operator wrote ~/Work/personal/netreachconsulting/buffalo-exterminators). PLB, 3 GBP offices (Buffalo, Niagara Falls, Sanborn), 12 pest services, website workspace in the wireframing phase with IA done; records hold GBP share links but no GBP categories or place ids. Still pending: a national/B2B and an e-commerce fixture, or approval to invent them.
- N6 supplied 2026-11-14: recordings may name real competitors and be committed ("use real competitors").
- N7 supplied 2026-11-14 (found late): Claude seats Read and Edit any `.env.example`. Fix from slot D (dataforseo-integration/slots/env-access-D.md): `Read(!**/.env.example)` and `Edit(!**/.env.example)` added right after the `.env.*` deny rules in `~/.claude/settings.json` and the committed `.claude/settings.json` (gitignore negation, per settings file). Live check on new dummy names: `.env.example` read and edit allowed; `.env.zq7`, `.env.example.zq7`, `.env.local` denied.
- N8 late 2026-11-14 (not blocking dataforseo-integration): `DATAFORSEO_LOGIN` and `DATAFORSEO_PASSWORD` in the Buffalo Exterminators project `.env` (or exported in the shell). The integration runner reads the `.env` of the project it runs from (integrations/_runner.ts:169, _internal/profiles.ts:56-59); N1 covers the framework repo only. Consumed by ia-revamp and serp-wireframing proofs run in that project. Done: operator confirms; later `doctor` shows both names present.
- N9 pending 2026-11-14: DataForSEO dashboard daily spending limit set to $50 (operator answer, integration-shape 10), API Settings, 24-hour UTC day, error 40203; also state whether auto-recharge is on. Done: `doctor` shows 50 once built; free `user_data` shows `money.limits.day.total = 50` before then.

Operator 2026-11-14, verbatim: "n1 - i set it up | n5 -  I'm working on a new project in ~/Work/personal/netreachconsulting/buffalo-exterminators. We are right now in the wireframing change phase, so you can use that client as a test. | n6 - use real competitors"

Operator 2026-11-14, verbatim: "n2 $5-$10 | n3 yes paid calls | n5 Use Buffalo Exterminators the main buffalo, ny location"

Correction 2026-11-14 (dataforseo-integration handoff review, operator reply verbatim "1a | 2a"): N3 bound for leaf `dataforseo-commands` supplied: at most $0.25 total DataForSEO spend for the whole leaf. N3 stays partly supplied for later leaves (ia-revamp, serp-wireframing recording runs).
