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
- N8 supplied 2026-11-15, late 2026-11-14 (not blocking dataforseo-integration): `DATAFORSEO_LOGIN` and `DATAFORSEO_PASSWORD` in the Buffalo Exterminators project `.env` (or exported in the shell). The integration runner reads the `.env` of the project it runs from (integrations/_runner.ts:169, _internal/profiles.ts:56-59); N1 covers the framework repo only. Consumed by ia-revamp and serp-wireframing proofs run in that project. Done: operator confirms; later `doctor` shows both names present.
- N9 supplied 2026-11-15, asked 2026-11-14: DataForSEO dashboard daily spending limit set to $50 (operator answer, integration-shape 10), API Settings, 24-hour UTC day, error 40203; also state whether auto-recharge is on. Done: `doctor` shows 50 once built; free `user_data` shows `money.limits.day.total = 50` before then.

Operator 2026-11-14, verbatim: "n1 - i set it up | n5 -  I'm working on a new project in ~/Work/personal/netreachconsulting/buffalo-exterminators. We are right now in the wireframing change phase, so you can use that client as a test. | n6 - use real competitors"

Operator 2026-11-14, verbatim: "n2 $5-$10 | n3 yes paid calls | n5 Use Buffalo Exterminators the main buffalo, ny location"

Correction 2026-11-14 (dataforseo-integration handoff review, operator reply verbatim "1a | 2a"): N3 bound for leaf `dataforseo-commands` supplied: at most $0.25 total DataForSEO spend for the whole leaf. N3 stays partly supplied for later leaves (ia-revamp, serp-wireframing recording runs).

## Autopilot signposts round 2026-11-15 (questions 1-10, needs N3-N10)

Operator verbatim: "1a | 2b | 3a | 4a - don't park anything, work within the parameters and the design of the framework, and make sure to use its mechanisms (skills, blueprints, phases, subroutines, etc) | 5a - immediately after you're done with charting, you will notify w-framework tab agent to start the lifecycle process. Remember: opus 5.5 high for implementation as slot a | 6a | 7a  | 8a | 9a | 10a | n3 yes | n4 yes | n5 yes | n8 - why do you need this? elid | n9 - done | n9 - how do I do this | n10 - yes, but not just haiku, any model | If you're unsure about anything else, run another round of singposts so we can nail the steering down."

- S8 (1a): wireframing reuses the saved browser reads from `arch-extract-competition-data`; no DataForSEO SERP.
- S9 (2b): page 2 is read for every page that gets a read.
- S10 (3a): competitor pages via DataForSEO `content-parsing`; scripts write capped digests; the model reads digests only.
- S11 (4a, changed): nothing is parked; every change is built inside the framework's design with its own mechanisms (skills, blueprints, phases, subroutines, scripts, hooks).
- S12 (5a): fewest leaves with one checkable outcome each, parallel where independent; order facts + keyword skill -> competition skill -> IA -> wireframing -> end-to-end test on all site types. Right after charting, A notifies the "w-framework" tab agent to start the lifecycle; lifecycle slot A `claude-opus-5-5` high.
- S13 (6a): trust info is client facts in business records, placed by wireframing where competitor evidence shows it; missing facts are gaps, never invented; any blueprint.
- S14 (7a): no support hub page or footer link until the first article exists.
- S15 (8a): IA drops every step whose output no reader uses; scripts count.
- S16 (9a): mid-build projects rerun wireframing in the new format; readers read only the new format.
- S17 (10a): one read per page, its head term.
- Needs: N3 supplied ($10 and 500 DataForSEO calls across the epic's leaf runs); N4 supplied (paid model test runs, at most 6); N5 supplied (A invents two marked synthetic fixtures: national and e-commerce); N8 question back to the operator; N9 conflicting ("done" and "how do I do this"), asked back; N10 supplied: the browser hook exception covers the competition skill's agent whatever its model ("yes, but not just haiku, any model").

## Follow-up signposts round 2026-11-15 (questions 11-14, needs N8-N9)

Operator verbatim: "n8 - done the apis are in there | n9 - done now, it's set | 11a | 12a | 13a | 14b - the report will need to say how many were left out etc and the system will make it easy to rerun, with the operator in control |"

- S18 (11a): per office, at most 50 service searches (page 1 plus page 2 count separately) and at most 25 town searches on their own limit, both in the settings file; one search at a time; the run stops at the first CAPTCHA.
- S19 (12a): one operator stop per real build, at the end of `information-architecture`: keyword groups, page list and every merge with its reason on one screen.
- S20 (13a): local, national and e-commerce routes are all built in this epic and tested on the two synthetic fixtures plus Buffalo.
- S21 (14b, changed): a Google block (CAPTCHA) never stops the build. Reads already saved stay; the missing ones are skipped. The run report says how many reads were left out and which pages they belong to. A rerun reads only the missing ones and is started by the operator.
- Correction to S3 (2026-11-15, from S21): a page whose read was skipped because Google blocked it goes on without that read, keeps the default decision (its own page, no merge, no SERP-based sections) and is listed in the report. S3 still stops a page whose read ran and came back thin or failed for any other reason.
- Needs: N8 supplied 2026-11-15 (operator: credentials are in the Buffalo project `.env`; `doctor` confirms names only at the first proof there). N9 supplied 2026-11-15 (operator: daily limit set; free `user_data` read-back at the next paid proof).

- N11 supplied 2026-11-15, late find during ia-revamp handoff drafting (3 routes x 3 model-run skills needs 10 recorded skill test runs, above N4 6). Operator verbatim: "do 10, it doesn't matter". A's reading: at most 10 recorded skill test runs across the ia-revamp leaves (keyword-research-skill 3, competition-read-skill 4, ia-skill-revamp 3), replacing N4 for this chart; serp-wireframing leaves get their count asked with that handoff.
- N11b late 2026-11-15, pending, found in the ia-revamp leaf review (slots/leaf-review-merge.md): ia-skill-revamp needs 2 recorded runs beyond N11's 10, one `test-audit-deliverable` audit run (criterion 9) and one `keyword-intent` re-record (criterion 10). A told the operator a total of 13 and offered "keep 10"; no reply yet, so the grant stays at 10. Consuming leaf: ia-skill-revamp. Destination: `issues/chart/ia-revamp/approvals/n11b.md`, a `file` input of ia-skill-revamp, so `akrogon next` refuses that leaf until it exists. Done: the file quotes the operator's answer ("yes 12", or "keep 10" with criteria 9 and 10 narrowed by the door before dispatch). competition-read-skill has no retry run: a CAPTCHA-ended attempt waits for the operator. Notice 2026-11-15: /home/ivan/.config/herdr-app-sessions/infra/akrogon-notices/framework.notice.6e2696e9-ed8b-4362-953e-537e30d7b494.json.
- N11b correction 2026-11-15: supplied. Operator "yes 12" typed in watch tab t6 at 2026-11-15T19:59:09Z; written to `issues/chart/ia-revamp/approvals/n11b.md`; ia-skill-revamp grant raised to 5 runs, ia-revamp total 12.
- N11 (serp-wireframing part) asked 2026-11-15 with the serp-wireframing handoff, pending: recorded capture cases for the serp-wireframing leaves, a case being one capture-driver run of one fixture case (nested at most 20 skill invocations per case). Proposed "yes 23": ia-page-detail-drop 5, trust-facts-record 0, wireframe-evidence 0, wireframe-skill-revamp 5, seo-planning-narrow 5, wireframe-readers-move 5, serp-wireframe-e2e 3. Destination `issues/chart/serp-wireframing/approvals/n11.md`, a `file` input of each model-run leaf, so `akrogon next` refuses those leaves until it exists; trust-facts-record and wireframe-evidence dispatch without it. DataForSEO for wireframe-evidence comes from N3 ($0.30, 300 requests of the remaining $6.40 / 385).
- N11 (serp-wireframing part) correction 2026-11-15 (leaf re-check slots/leaf-recheck-D.md R3-R5): proposed "yes 27": ia-page-detail-drop 5, trust-facts-record 0, wireframe-evidence 0, wireframe-skill-revamp 5, seo-planning-narrow 7, wireframe-readers-move 6, serp-wireframe-e2e 4; still pending.
- N11 (serp-wireframing part) correction 2026-11-15: supplied. Operator "yes 27" typed in chart door t1tm at 2026-11-15T21:15:17Z; written to `issues/chart/serp-wireframing/approvals/n11.md`.
- N12 (late, 2026-11-15): supplied. Operator typed "Its fine, let them spend as much as needed, double the limits" in watch tab t6 at 2026-11-15T22:08:32Z. Every grant bound on unmerged ia-revamp and serp-wireframing leaves doubled; N3 ceiling now $20 and 1000 requests. Record: `issues/chart/<chart>/approvals/limits-x2.md`.
- N13 (late, 2026-11-16): supplied. competition-read-skill CAPTCHA blocker: operator typed "O1, slow down" in watch tab t6 at 2026-11-16T07:57:54Z. A fixed pause between Google loads goes in the read design and settings; criterion 2 unchanged; grants unchanged. Record: `issues/chart/ia-revamp/approvals/n13.md`.
- N14 (late, 2026-11-16): supplied. competition-read-skill runs: operator typed "Yes, allow it. 20-30 is okay, we need to get it done." in watch tab t6 at 2026-11-16T08:13:20Z. grants[0] raised from 8 to 30 recorded runs; page-load bound unchanged. Record: `issues/chart/ia-revamp/approvals/n14.md`.
