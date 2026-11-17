# Design: wireframe-skill-revamp

## Binding decisions, verbatim

Each decision is copied below from its fork, from Taken to the end of the file, with later fills and corrections binding over the text they name. Decisions about other leaves' surfaces apply here only as the exclusions in Leaf architecture name.

### From forks/signposts.md (Taken onward, verbatim)

#### Taken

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

#### Needs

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

#### Autopilot signposts round 2026-11-15 (questions 1-10, needs N3-N10)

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

#### Follow-up signposts round 2026-11-15 (questions 11-14, needs N8-N9)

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

### From forks/wireframe-unit.md (Taken onward, verbatim)

#### Taken

A's pick 2026-11-15 (autopilot; S2, S6, S16, S17; operator values: removing over adding, framework mechanisms):

- Q1 two layers (A,B,C,D). The stem list (public `wireframes/<stem>.md`, ids and order, format unchanged) is built from the pooled reads of its read pages. Per-page variation is content only; a page brief never adds or drops a section (A,C,D). A page that needs another shape uses the existing split-stem row sharing one `template_type` (`kit/contracts.md` Section Source Sidecar Contract) (C,D). Own stems by rule: `home` always (see stops-locks-trust Q3) and CUSTOM pages with a `serp` object. A lock is a topic hosted by a stem section by default; when no section can host it organically, the landing template takes a split stem (D default, C exception). Every page with a read or with route facts (locks, client facts, trust gaps) gets a page brief; SERP-derived fields appear only on read pages; a page with neither reads the stem brief (D, B rebuttal 12). Rejected: per page (compositions are per template, `design-create-compositions/subroutines/prep/page-planner.md`); pooled only (loses per-page evidence); per-page conditional membership (B; adds an optional-section state to `test-verify/scripts/check-writing-pages.ts`, compositions and build, D W3, C). Standing dissent: B keeps conditional membership.
- Q2 public markdown and the section-contract hook unchanged. Reader-facing briefs: `wireframes/briefs/<stem>.yaml` and `wireframes/briefs/<stem>/<route-key>.yaml`, one schema (D; C rebuttal). The sidecar `_section-source-map/<stem>.yaml` stays internal traceability. Fields: section id; `heading_directive` (never on the H1/hero section, whose exact H1 is SEO planning's; the gate refuses one there, D R2); `resolution_brief` with the first-sentence answer; `must_include[]`, each item citing a digest reference; `blocks[]` from a closed vocabulary held in the section pattern libraries, stem level only, no counts; page-level `banned_topics[]` each with reason and counts; script-computed `word_ceiling` per section feeding the unit-spec `target_word_count` slot, no minimum (A,C,D). Dropped: media counts (P-W1), minimum words, per-section banned topics. Rejected: enrich public markdown (hook regex, two copies); fields in the sidecar (internal, per stem). Standing dissent: B prefers an optional editorial range over a ceiling.

Chosen drawing (Q1):

```text
stem list (per template)        page briefs (per page)
+----------------------+        +--------------------------+
| wireframes/service.md|  --->  | briefs/service/          |
| 1. hero              |        |   bed-bug-buffalo.yaml   |
| 2. service-intro     |        |   mice-buffalo.yaml ...  |
| 3. process-steps     |        | (directive, brief, must_ |
| 4. faq ...           |        |  include, banned, ceiling)|
+----------------------+        +--------------------------+
 design + build read this        writer reads list + brief
```

Final-shape fill 2026-11-15 (A, autopilot; check slots/forks-final-check-{B,C,D}.md; D weighted). Pending a focused re-check (slots/forks-fill-check-{B,C,D}.md) because K2, K3 and K5 add or move a mechanism.

- K1 (B1, D F1) replaces "every page with a read or with route facts gets a page brief ... a page with neither reads the stem brief" with: units = every page with a read or with route facts. A page whose read is thin (accepted `good enough`), CAPTCHA-skipped or absent but which has route facts (locks, client facts, trust placements) gets a facts-only page brief: locks and facts kept, SERP fields empty, punish result `inconclusive` so locks stay. Only a page with neither reads the stem brief.
- K2 (D F2, C D6): page units do not write section-keyed briefs, since section ids come from the pooled stem list and workers run in parallel. Each page unit writes a topic-keyed evidence card (the per-read topic map from opaque-id digest headings, plus the page's route facts) saved beside its digests. `wireframing-finalize` (single writer, parallel.md The Batch Model) pools the cards into the stem lists, then a script assembles each page brief through the sidecar's section-to-topic map. Brief gates run on the assembled briefs; the counting script and the gate read the saved cards, so a drop can be recomputed.
- K2a (C D5): a stem with no usable read (a CUSTOM page or `home` whose one read is thin or skipped) takes the pattern-library default section list for its page type, tier `default`, built in prep.
- K6 (B5, C D3, D F6) replaces "script-computed `word_ceiling` per section feeding the unit-spec `target_word_count` slot": the per-section `word_ceiling` rides in the brief block copied into the unit spec's per-section entries; `target_word_count` stays null.
- K7 (B2, C D4) replaces "`must_include[]`, each item citing a digest reference": each item carries a typed source matching its tier: digest card reference (`consensus`, `rare`), lock key (`lock`), facts-record path (`client_fact`, disclosures), pattern id (`default`); the gate checks each kind resolves.
- K9 (B4): each page brief records its resolved stem; the shared reader refuses a route mapped to no stem or to two, CUSTOM and fixed-layout pages included.

Second fill 2026-11-15 (A, autopilot; re-check slots/forks-fill-check-{B,C,D}.md; D weighted). These replace the named earlier fills. The peer leaf review checks them in the drafted designs, so no further focused round is run.

- K2' (D G3, C K2) adds to K2: the page unit writes, per topic in its card, the `heading_directive`, `resolution_brief` and `must_include` text. The assembly script places them under the host section; a section hosting several topics keeps entries in sidecar order and takes `heading_directive` from the first; the finalize gate fails a card topic neither mapped to a section nor waived in `omission_waivers`. Stem-brief prose is written in finalize.
- B3 (B): prep writes the facts-only card for every page with route facts but no usable read (accepted thin, CAPTCHA-skipped, read-less) before dispatch, so finalize never depends on a failed worker.
- K2a' (D G6) replaces K2a: a stem with no usable read gets its list in finalize through the existing `definition/section-skeleton` degraded path, tier `default`. Only `home` has a stored fixed list (stops-locks-trust Q3).
- K6' (D G5) replaces K6's "per-section entries": `inputs.sections` stays a string list (`check-writing-pages.ts` requires it); ceilings and brief fields go in the section-keyed `sections:` map write-content prep Step 2.6c already emits. Open for the plan: its exact nesting.

### From forks/evidence.md (Taken onward, verbatim)

#### Taken

A's pick 2026-11-15 (autopilot; S1, S5, S8, S10, S15):

- Q1 reuse IA's competitor marks, one classification (A,B,C,D). Parse list = IA-marked real competitors in positions 1-20 of each read, capped per read by a named default, deduped by the integration's fingerprint reuse (C,D). The digest script decides `usable` from content, and every count shows its denominator (C,D). Information-gain triggers come from `write-research-voc` (already gathers forums, Q&A and People-Also-Ask before IA) and from topics rare among winners (D). The marks file shape is set by ia-skill-revamp's plan ("Open for the plan"), so the evidence leaf is blocked-by ia-skill-revamp and reads the landed shape. Rejected: all 1-20 (directories in the denominator, double calls against N3's 500); a second classification (B; two answers to one question). Standing dissent: B wants forum and article results from the read itself parsed and shown separately.
- Q2 script digest per usable page: position, mark, ordered headings, words per heading, capped excerpt, flags countable from text (question heading, step heading, `table_content`, price pattern). The model reads digests only (S10). `blocks` are chosen from what each section must resolve, with the table/steps/FAQ rules in the pattern library. Image slots stay design's (`design-bootstrap-image-slots`, `_shared/scripts/image-slot-assignment.ts`). A script refuses a brief holding a long excerpt match (no copied competitor text). Caps in the defaults file; oversize units refused by the existing `batch-lane.ts fit`. Rejected: `instant_pages`, `on_page/raw_html`, extending the browser reader (A,B,C,D).
- Q3 defaults file `arch-create-wireframe/data/wireframe-defaults.json`, value plus source per key (pattern `test-audit-technical-seo/data/cwv-thresholds.yaml`) (A,B,C,D). The model maps digest headings to topics with rank hidden; a script joins rank and counts (D). Lock and alias matching uses `facts/services.yaml` aliases (C). Punished = at least 5 usable pages on each side, 0 of the usable winners (1-10) and at least 60% of usable page-2 pages (11-20) (B; C,D rebuttals). Fewer than 5 usable on either side = `inconclusive`, lock kept (B,C,D). A drop writes an `omission_waivers` entry with `source_tier: lock`, the lock key, the read and the four counts; the traceability gate recomputes it and refuses an unbacked drop as `UNADDRESSED_LOCK` (D). Banned topics use the same counts; `not_offered` covers a competitor topic for a service absent from the record service list (D). Rejected: keyword settings file (other owner); top-5 winners (2-3 usable pages, D W2); one-winner tolerance (S1 wording).
- Q4 SERP features stay out (A,B,C,D). Question topics come from winner question headings and VoC. Recorded in Off route.

Final-shape fill 2026-11-15 (A, autopilot; check slots/forks-final-check-{B,C,D}.md; D weighted). Pending a focused re-check (slots/forks-fill-check-{B,C,D}.md) because K2, K3 and K5 add or move a mechanism.

- K4 (D F4) replaces "position, mark" in the model-read digest: the digest the model reads carries an opaque page id; position and mark stay in the script's index and are joined after mapping. Gate: no position or mark key in a model-read digest.
- K8 (B3) adds to Q1: the parse-list script deduplicates URLs before submission, keeping every read and position reference, because `runIntegration` refuses an input holding the same task twice (`integrations/dataforseo/shared.ts` `fingerprintTask` check); saved responses are reused across calls.
- K11 (D F8) replaces "capped per read": the cap is per side (positions 1-10, 11-20), and the defaults check refuses a cap per side below the 5-page floor. Thin gets its own key (`thin_min_usable_page1`), not the punish floor; the evidence leaf sets its value from the usable-page counts in its Buffalo recordings and records that source in the defaults file.
- K12 (D F9) replaces "absent from the record service list": `not_offered` = the topic's service has no service page in the IA tree or is listed in `facts/services.yaml` `never_page`.
- K13 (D F10): the evidence leaf consumes a mark for every saved position 1-20 per read (ia-skill-revamp What "marks real competitors in each saved read"; competition-read-skill saves positions 1-20). The parse-list script refuses a read with unmarked saved positions, naming the read, so a narrower landed shape fails loudly. ia-revamp contracts are not edited (handed off).

Second fill 2026-11-15 (A, autopilot; re-check slots/forks-fill-check-{B,C,D}.md; D weighted). These replace the named earlier fills. The peer leaf review checks them in the drafted designs, so no further focused round is run.

- K12' (B1, C K12, D G4) replaces K12: `not_offered` = the topic's service matches no record offering in the business folder (the service records IA builds pages from), aliases from `facts/services.yaml` included. `never_page` services count as offered. Absence of a page is never evidence. Client facts win over a GBP lock (S1), so a lock for a service with no record offering is a client-fact conflict shown in the run log, not banned silently.
- K4' (D low): opaque ids come from the URL fingerprint, and model-read digests are sorted by id.

### From forks/stops-locks-trust.md (Taken onward, verbatim)

#### Taken

A's pick 2026-11-15 (autopilot; S3 + correction, S13, S19, S21):

- Q1 existing batch residue route (D; B,C rebuttals). Wireframing follows parallel.md's three-phase form in all three blueprints, keeping `wireframing` as the run phase id and adding `wireframing-prep` and `wireframing-finalize` (D M1); `checkpoint` stays false (S19). Each read page is a unit. A thin or failed read is dispatched like any unit; its worker runs the thin check and returns `units[].result: failed` with a `THIN_READ` finding (`_shared/log-facts-contract.md`) (D W1 fallback, taken as the only path so no never-dispatched case exists). The run ends `PARTIAL`; residue triage asks the operator per page: `fix` (new query through IA `targeted`, re-read through the competition skill's `targeted`, wireframe `targeted` for that unit) or `good enough` (the page uses the stem brief; the acceptance is the waiver). CAPTCHA-skipped pages are not failures: they use the stem brief and are listed in the run log (S21). Thin = fewer usable marked competitors in 1-10 than the named default (5, matching Q3's floor). Rejected: a `stopped` manifest status (erased by sync, or a shared-evaluator change); `checkpoint: true`.
- Q2 the section id is the anchor (B,C,D). The page brief records each lock as `{key, section_id}` or `dropped`; the shared reader answers lock key to fragment; write-content prep uses it in `internal_links`; dev renders each section root with `id` = section id; `check-candidate-bindings.js` gains section ids as a fragment source read from the bound markup that renders them, never from the brief alone (B rebuttal 13), and checks collisions against ids present on the page (C; no reserved list). Dropped lock: link to the parent page, no fragment (ia-revamp 3a). Rejected: writer heading slug (wording is free; edits change it).
- Q3 always a `home` stem: from evidence when the page plan gives the homepage a `serp` object, otherwise the fixed list moved out of `write-content/subroutines/units/core-homepage.md` into the pattern library, so `sections: null` leaves `check-writing-pages.ts` (B,C,D). SEO planning owns the exact H1 in an H1 column of `meta-mapping.md`, carried by `parseMetaMapping` into the unit spec and checked by test-verify's exact match (A,B,C,D); `write-content/kit/contracts.md` Hero H1 canonical sources changes. The hero keeps a `resolution_brief`, no `heading_directive` (D R2).
- Q4 one optional create-only `facts/trust.yaml` (licences, insurance, guarantees, pricing stance, disclosures with the page types they must appear on), checked by the business facts checker and written in the same `info-gathering` step (A,B,C,D). It holds only operator-confirmed facts; old-website claims are shown there as candidates and saved only when confirmed (D; rejected C's `verified` flag). Required disclosures are placed whatever competitors do. A required disclosure with no recorded text makes that page's unit fail with residue recommended `fix`; other missing trust facts are `TRUST_FACT_GAP` residue, recommended `harmless` only when no planned section depends on the fact, else `fix` (C rebuttal, D M3). Fixed layouts key on TYPE plus pageType; `trust_credentials_page` and `footer_support_hub` leave the page-plan role enum.

#### Proofs

- P-R1 2026-11-15, free. `bun test --isolate ./.claude/hooks/tests/phase-advance-decisions.test.ts -t "failed manifest record closes after acceptance"` at framework HEAD a6069248b0, bun 1.4.4, no identity (local fixture state): 1 pass, 5 expects. Observed: a manifest-phase record carrying `failure_evidence` with its unit `not_run` is refused (`coverage incomplete`), then closes (`advanced` to the next phase) after an accepted `checker` triage problem bound through `bindings.evaluator` (manifest path, request id, `unit_ids`) to that unit, with no superseding dispatch (`advance-phase.ts` `acceptedCoverageUnits`). Cleanup: test resets its temp state. Limits: only `checker` or `leftover` problems that carry `bindings.evaluator` cover a unit, and in live code only `_shared`'s gate path sets that binding (`.claude/hooks/infrastructure/verification-gates.ts:200-232`); a worker leftover from `buildTriageProblems` carries no evaluator binding, so a worker finding alone does not cover a unit. Does not prove the new THIN_READ check (leaf done-criterion).
- P-R2 2026-11-15, free, read-only. `dev-build-astro/kit/contracts.md:17,32,73`: every extracted section entry is keyed by `sectionId`, equal to the writer section id for single-source CUSTOM and TEMPLATE bindings, a derived `<content_source>--<slug>` key for N>1 slices, and a `consumer` override when declared; two sections resolving to one consumer id on a page halt `CONSUMER_ID_COLLISION`. `dev-build-astro/scripts/verify-mockup-fidelity.js:4,139` uses `data-section` for component identity, not the wireframe section id. No local website build exists (the Buffalo project has only `landing-pages/dist`), so rendered ids were not observed. Limits: proves the id is available at assemble time, not that it is rendered (the skill leaf's built-output criterion).

#### Correction 2026-11-15 (A, autopilot, from P-R1 and P-R2, before the final-shape check)

- Q1: the THIN_READ finding is emitted by the wireframing phase's checker gate (the traceability gate run through the existing verification-gate path with the unit id), not by the worker alone, because only a gate-bound checker problem covers a unit at close (P-R1). The worker returns `units[].result: failed` for that unit. `good enough` accepts the checker problem and the phase closes without a rerun; `fix` reruns the unit after the targeted re-read.
- Q2: the anchor is the section's consumer id (`sectionId`), which is the wireframe section id for single-source sections. A lock host must be a single-source section; the gate refuses a lock hosted by a sliced or multi-source section. Dev renders `id` = `sectionId` on each section root; the existing `CONSUMER_ID_COLLISION` halt already prevents duplicate ids from sections, so the new collision check covers only other page ids.

Final-shape fill 2026-11-15 (A, autopilot; check slots/forks-final-check-{B,C,D}.md; D weighted). Pending a focused re-check (slots/forks-fill-check-{B,C,D}.md) because K2, K3 and K5 add or move a mechanism.

- K3 (C D1, D F3) replaces the Correction's "traceability gate run through the existing verification-gate path": a new `arch-create-wireframe/verification-gates.json` (pattern: `dev-build-astro`, `write-satellite-content`) declares one script gate bound to the run route of `wireframing`, which emits `THIN_READ` and the missing-disclosure finding per unit id, so the checker problem carries the evaluator binding and `good enough` closes `wireframing` before finalize (P-R1). The finalize traceability subroutine stays for brief and lock checks.
- K5 (C D2, D F5) replaces the Correction's "the gate refuses a lock hosted by a sliced or multi-source section" and Q2's "read from the bound markup": the wireframing gate checks only that each kept lock names a host section. `check-candidate-bindings.js` gains the composition's section consumer ids as a fragment source; a lock fragment whose host section is sliced, multi-source or renamed by a `consumer` override no longer matches and fails as an unresolved fragment. Rendered ids are the readers leaf's dev built-output criterion.
- K10 (D F7) replaces "wireframe `targeted` for that unit" in `fix`: the existing selected-unit rerun (`batch-lane.ts rewrite --units`, then `sync --units`, prep for those units; parallel.md Selected-page rewrite pattern) after the targeted re-read. A page added through IA `targeted` uses the same path.
- K1 applies to Q1 and Q4: a thin, skipped or read-less page with route facts is still a unit with a facts-only brief, so a missing disclosure fails that unit.

Second fill 2026-11-15 (A, autopilot; re-check slots/forks-fill-check-{B,C,D}.md; D weighted). These replace the named earlier fills. The peer leaf review checks them in the drafted designs, so no further focused round is run.

- P-R3 2026-11-15, free: `bun test --isolate ./.claude/hooks/tests/phase-advance-decisions.test.ts -t "failed plain-phase record closes after acceptance"` at a6069248b0, 0 fail, 5 expects. Observed: a plain (non-manifest) phase record carrying failure evidence closes after operator acceptance with no rerun. Limits: fixture state only; does not run the new gate.
- K3' (D G1, C K3) replaces K3 and the P-R1-based Correction: the thin-read and disclosure check is a blocking script gate on the `prep` route in a new `arch-create-wireframe/verification-gates.json` (pattern `write-satellite-content/verification-gates.json`, gates `chrome-copy-complete` and `editorial-direction-complete` on `routes: ["prep"]`). Digests and trust facts exist in prep, so it prints one `THIN_READ` line per page with a saved read under `thin_min_usable_page1` and one missing-disclosure line per page, before any worker runs. Residue triage then asks the operator: `fix` = the targeted re-read for the named pages, then rerun `wireframing-prep`; `good enough` = accepted (P-R3), those pages take a facts-only card. No unit fails and the run does not end `PARTIAL` for this. A CAPTCHA-skipped or read-less page is not `THIN_READ`. Missing disclosure text is recommended `fix`. `TRUST_FACT_GAP` stays in the finalize traceability report: harmless when no section depends on the fact, else the script fails finalize with residue recommended `fix`.
- Q1 thin rule (C K11): thin = fewer usable marked competitors in 1-10 than `thin_min_usable_page1`; the parenthetical "(5, matching Q3's floor)" is withdrawn.
- K10' (D G2, B2) replaces K10: `fix` needs no unit rerun. A page added or re-read after `wireframing` closed is added to the manifest and assignments with the existing `batch-lane.ts reconcile`, dispatched, synced with `--units`, then `wireframing-finalize` reruns. If write-content already started, the changed stem lists and briefs change downstream input revisions, so the affected pages' outcomes void and rerun (`_shared/scripts/unit-outcomes.ts`, S16).
- K5 unchanged.

### From forks/readers-seo.md (Taken onward, verbatim)

#### Taken

A's pick 2026-11-15 (autopilot; S6, S11, S12, S16):

- Q1 one shared reader: `_shared/libraries/wireframe/` plus a thin CLI in `_shared/scripts/`, precedent `_shared/libraries/landing-census` + `_shared/scripts/read-landing-census.ts` (C,D). It owns the path layout and the join of stem list, briefs, sidecar and locks. Deterministic readers call it; prose readers get the joined view through the unit spec (B). Must change: write-content prep Step 2.6 and Step 5b and the homepage unit, `check-writing-pages.ts`, write-review-copy review criteria, compositions `page-planner` and `check-candidate-bindings.js`, dev section root id, the test-audit-deliverable architecture rule pack, `skill-dependencies.yaml`, IA Page Summary / per-page sections / Page Details and the `business-type` value move, the role enum. Check only: the hook, design-create-components, dev extract and assemble, `check-review-edit.ts`, landing and satellite skills. A grep criterion refuses `## Sections` parsing outside the shared reader and the hook. Standing dissent: B wants the reader only where several deterministic readers need it.
- Q2 SEO planning reads the page plan and, through the shared reader, the wireframes. It writes per page title, H1 and meta, and schema tied to sections and facts that exist; no FAQPage for display (FAQ rich results stopped 2026-05). It never writes sections or slugs (URL Rule stands). Pick against the intake: no media SEO (wireframes hold no image slots; design assigns slots after SEO planning) and no link map (IA's plan and navigation own links, write-content's `internal-links.yaml` consumes them, `content-cluster-map.md` has no reader) (A,D; C rebuttal). Standing dissent: B wants a media plan completed after design and a core link map.
- Q3 removals: WebSearch competitor discovery and its tool, the 3-per-template and 15-page caps, degraded and domain-only success, expert citations as sources, the homepage exclusion, IA Sections extraction, `ia-sections.yaml`, `ia_extraction`, `ia_gap`. Kept: ids and markers, hook, sidecar, waiver shape, traceability script and fixtures, batch model, `targeted`, pattern libraries as id vocabulary. Tiers become `consensus`, `rare`, `lock`, `client_fact`, `default` (D). Leaves, in D's R3 order (A,C,D; B dissent: two leaves): trust-facts-record; wireframe-evidence (scripts, no model); wireframe-skill-revamp (brief schema, shared reader, subroutines, gate, three-phase blueprint split, spine stage), blocked-by both; wireframe-readers-move and seo-planning-narrow, both blocked-by the skill leaf; serp-wireframe-e2e last. The producer lands first safely because the public markdown does not change.
- Answers to raised questions: parse cap per read is a named default and the run log states omitted ranks at the cap; "not offered" = absent from the record service list; a rerun voids unit outcomes through existing input revisions (`unit-outcomes.ts`), so downstream phases rerun (S16); the IA checkpoint screen and blocked-winner paid retries are recorded only (handed-off IA; no retry: removing over adding); the e-commerce blueprint body order is fixed by the skill leaf's blueprint split.

Final-shape fill 2026-11-15 (A, autopilot; check slots/forks-final-check-{B,C,D}.md; D weighted). Pending a focused re-check (slots/forks-fill-check-{B,C,D}.md) because K2, K3 and K5 add or move a mechanism.

- K14 (D F11): the `core-homepage.md` edit moves to wireframe-readers-move; the skill leaf adds the fixed homepage list to the pattern library only. Split stems sharing a `template_type` break today's write-content Step 2.6 until the readers leaf lands, so the skill leaf claims producer output only and downstream correctness is first claimed by serp-wireframe-e2e.
- K6 lands in readers-move: `target_word_count` stays null; per-section ceilings come through the shared reader.

### From forks/read-scope.md (whole fork from Question, verbatim, headings two levels down) (A)

Read-scope F13 reopens these locks in the blocks above: E10b/S5 (a city phrase can be read), S3 (merge rule), S7 (town reads), S9 (cap per office, ranking by grouped volume), S18 (criterion 2), competition-read-skill readiness grants[1] per-run bound. Kept: E19, S10, S21, N13. Where a block above conflicts with this one, this one binds. (A)

Writer-time fact finding (F10: the writer finds facts while writing and saves them with sources to `facts/local.md`) is deferred: the operator approved the plan that defers it (issues/chart/ia-revamp/approvals/read-scope-plan.md). F10's writer path is out of scope for every leaf; geo facts come from the existing local-facts pass (`write-research-voc`). (A,B)

#### Question

How far to cut the Google reads that competition-read-skill makes, so a run is short and stays under Google's CAPTCHA rate, and what replaces the evidence the cut removes.

Trigger: competition-read-skill blocked at implement. Google blocks the operator's Chrome after 28-46 loads; a Buffalo run is about 120 loads (3 offices, service reads and town reads, page 1 and page 2 each) and about 90 minutes at the N13 30 s pause; criterion 2 needs two back-to-back runs. Evidence: issues/open/ia-revamp/competition-read-skill/implementation/report.md (attempts 1-9 and the operator blockers).

##### Intake (operator, verbatim, typed in chart door t1tm, 2026-11-16T09:48:02Z)

> We need to cut down the criteria for searching. 90 minutes is too much, plus Google is showing captcha a lot. Consult with slot b, c, and d on what the optimal cut would me. My thoughts (challenge them freely): only get the competitors for highly local search terms intent (pest control near me, pest control buffalo -> they have to have those types of modifiers, 2 searches most). This is for local only. And then maybe we cut the list down to 10 services at the most? We'll still do keyword research for all of them, and all the other parts, but competition read skill would be for top 10 services (provided by the agent + checked by the operator) and the other sections would be inferred from those by similarity or some kind of statistical analysis (example: bed bugs and cockroaches services are similar, so some kind of statistical inference based on that for those services that don't make it to top 10). These are just my thoughts, discuss with consultants, and let's map the changes.

##### Carries (locks this fork must respect or name as reopened)

- page-selection Taken E19: every physical location gets its own service page for every service, volume or not. Reads decide only merges (S3) and town pages (S7).
- page-selection S9: one search limit per office in the settings file; phrases read in volume order up to the limit; unread services keep their default page and are logged unread. (The limit mechanism exists.)
- page-selection E10b/S5/S10: the read is the bare head term at the office city through a place-name `uule` + `pws=0`, footer checked by script.
- page-selection S3/E9: a service pair merges only when every office city's read shares 3+ real-competitor pages; 0-1 keep; 2 model decides; thin reads inconclusive.
- page-selection S7: a town read is the homepage head term at the town; a town page exists when it shares 0-1 real competitors with the office city read.
- signposts S21 (14b): a CAPTCHA never stops the build; saved reads stay, missing ones are skipped and reported; the operator starts a rerun of the missing ones.
- N13: 30 s pause between loads; N14: grants[0] 30 runs.
- serp-wireframing (handed off, not started) uses saved reads positions 1-20: IA marks every position (ia-page-detail-drop), wireframe-evidence fetches marked competitors page 1 and page 2 (punish rule needs 5+ usable pages on each side), Buffalo scope = pages of the 12 Buffalo-office service reads plus pages with no read; pages with no usable read get facts-only briefs and stems pool across pages of one template.
- Operator: framework patterns only, no invented mechanisms; Slot D's decisions weigh a little more.

#### Findings

- Exchange 2026-11-16: blind notes slots/read-scope-{A,B,C,D}.md, merged slots/read-scope-merged.md, rebuttals slots/read-scope-rebuttal-{B,C,D}.md.
- Free checks on saved Google reads (no new loads), A, 2026-11-16, script over issues/open/ia-revamp/competition-read-skill/implementation/evidence/buffalo-attempt-{3,7}-captcha/run/reads/*.yaml, status ok reads only (attempt 3: 22, attempt 7: 13):
  - Stability (D QD5.1): all 13 Buffalo city reads saved in both attempts, read 5 hours apart (03:30Z and 08:30Z), share at least 7 of the top 8 (6 at 8/8, 7 at 7/8). Criterion 2's 7-of-8 property holds on saved data across sittings. Limit: one day, one Chrome, the older plan form is the same form (bare + place uule + pws=0).
  - Page 2 (D QD5.3): on the 13 Buffalo service and home reads, page 2 holds 4-9 results whose host is not on a hand-made directory/info list (median 8). Limit: host heuristic, not IA's competitor marks and not content-parsing usability. Contradicts "page 2 rarely yields 5 usable firms" for service reads; town reads hold 3-7.
  - Towns (D QD5.2): 9 Buffalo town reads ("pest control" at the town) share 2-4 non-directory hosts with the Buffalo "pest control" top 10 (Buffalo has 5 such hosts). S7 makes a town page only at 0-1 shared real competitors, so on this host proxy no Buffalo town read would earn a page. Limit: host proxy, not marks; 9 of 24 towns.

#### Operator round 1 (2026-11-16, verbatim)

"1 - Leaning towards a, but the problem is the intent. The intent for the keyword must be local commercial. Look at the results so far, some top pages are completely informational or with a different intent | 2 - This is the problem, right? These three offices are in three different cities, so we need to do it on a per location basis. But we shouldn't be doing the searches for Buffalo location from Sanborn location or Niagara Falls. Let's discuss this more | 3a - But the prohibited sections also need to be inferred as well. Prohibited sections are very important part of the process | 4 - I don't understand what you mean by this. Are you telling me that there is no search volume for pest control in Niagara Falls? | 5b | 6a - They need to be inferred from the actual location they fall under. We still need to stick to the fact that these pages have to be unique. Look at the framework. But the sections can be inferred from the actual location they belong to | 7a | 7 - Let's remove the proof. This was good enough. Only one search | 9a |"

Taken: 5b (no pre-read operator stop), 7a (page 2 on read services and office home reads), 8 (no stability proof run; the saved attempt 3/7 comparison stands; one run), 9a (one cap for all routes). Adopted without objection: main office = most volume; reads ordered by value. Open: 1 intent, 2 per-office reads, 3 banned topics for unread pages, 4 (clarified below), 6 town sections from the parent office.

Facts gathered for round 2 (A, 2026-11-16):
- Intent: top-10 labels on attempt 3 Buffalo reads (host/path heuristic, I = info/DIY/forum/.gov/.edu): "carpenter ant control" 6 I, "mosquito mosquito control" 7 I, "pest control for rats" 7 I, "wasp nest disposal" 4 I; "... exterminator" phrases 0-3 I (tick 0, bed bug 1, cockroach 1, bee near me 1).
- Volume: the keyword step never asked city volume for "pest control" (seeds are service words; evidence/../answers/keyword-ideas-*.json). Buffalo "pest control" 720 (P34). Service head terms: Niagara Falls bed bugs 40, cockroaches 20, rest 0-10; Sanborn 0-10; 20 of 24 marked unknown. Google Ads reports small numbers as 10 or none, so these offices cannot be ranked by volume.

#### Operator round 2 (2026-11-16, verbatim)

"1 - it still needs to be the one with most search volume that mostly presents commercial intent. That's why I like the idea of service + city, but I wouldn't force it. Come up with a solution. | 2 - leaning towards c, but the long pause should be minimal. 5 mins good enough? | 3c | 6 - what was the previous decision? Why does it conflict with what I told you | Search volume needs to be figured out (all keywords grouped) per office/location."

Taken: 3c (unread pages take a ban only when most read pages of the same template ban it, labelled borrowed). Leaning 2c (each office read at its own city, one office per sitting). New operator rule: service volume is the sum of all grouped terms, per office.

Facts for round 3 (A, 2026-11-16):
- Grouped sums per office from the fixture answers (keyword-ideas-*.json joined to phrases.yaml terms): Buffalo bed bugs 4980, rodents 2080, cockroaches 1150, bees 1010, ants 1000, wasps 710, mice 570, rats 450, mosquitoes 340, fleas 240, flies 50, ticks 20. Niagara Falls: bed bugs 1090, bees 560, wasps 280, rodents 280, cockroaches 270, mice 240, ants 220, rats 180, mosquitoes 150, fleas 120, flies 50, ticks 10. Sanborn: bed bugs 450, bees 260, rodents 220, wasps 200, mice 200, rats 180, mosquitoes 180, ants 160, fleas 120, cockroaches 80, flies 40, ticks 20. Limit: Google Ads gives close variants one shared number ("trapping mice" and "trapping a mouse" both 480), so sums count some searches more than once.
- Rest between sittings: block 1 at 2026-11-15T23:38Z (44 loads); attempt 3 at 03:29Z, about 4 hours later, ran 46 loads; attempt 7 blocked at about 28 loads after more loads earlier that day (report.md:51, :82, :90, :131). No data on rests shorter than hours.
- DataForSEO Labs `search_intent/live` (docs page read 2026-11-16): per keyword a label informational / navigational / commercial / transactional with probability; up to 1000 keywords per call; no location field; price not on the page (sample 4 keywords $0.0125). Not yet called.
- Previous town rule: E19 (operator, page-selection.md:60, :62) research decides town pages, whether the office's pages already cover the town; S7 fill (:78) town read of the home term, page only at 0-1 shared real competitors.

#### Consult round 2 (B, C, D, 2026-11-16)

Notes: slots/read-scope-r2-{B,C,D}.md (brief slots/read-scope-r2-brief-X.md).
- R1 read phrase: all three reject the Labs intent label as the rule (no local-service class; reads words, not results; "pest control for rats" and "carpenter ant control" carry CPC 12.43 and 39.14, so likely labelled commercial) (B,C,D). Pick: the keyword model that already groups terms marks the terms that seek a provider for the offering; a script takes the highest-volume marked term; same term for read and page target (B,C,D). Buffalo switches (D): ant exterminator 90, rat exterminator 20, wasp exterminator 30, mosquito exterminator near me 40. No city-word terms exist in any Buffalo group (C,D). No marked term: unread path (D), read top term flagged intent_unverified (C), operator alternative path (B). Paid test: skip (D predicts fail), or comparison only before any Labs build (C).
- R2 grouped volume: collapse terms with identical volume, monthly series and bid numbers inside one group, count once (C,D). Buffalo bed bugs 4980 -> 1630; order changes, top-10 set unchanged at all 3 offices (C,D recomputed). B: only collapse what the source names, check cutoff first. Small offices: sums there track phrase count at the 10 floor (D).
- R3 rest: correction (D, report.md:99,:124,:127,:131): the third sitting blocked at 47 loads counting check + attempts 5-7, not 28. Blocks at 44, 46, 47 loads per sitting; gaps of 33 s to 10 min did not reset; about 4 h cleared it twice. Picks: 4 h (D), one office per day (C), 5 min as an untested try (B).
- R4 towns: a town page needs town-specific facts (B,C,D). Who picks: operator list (B), page-town mark in geo-areas (C), any geo-areas.md row with facts in facts/local.md, existing NO_AREA_FACTS check, up to 10 per site (D). Neighbourhoods inside the office city (Kaisertown, North Buffalo) should not get town pages (C,D).
- D side note: thin-read bar is 3 real competitors (settings), so a guide-heavy read with 3 firms passes the backstop.
- R3 correction 2 (D revised, checked by A in report.md:131, :152-:183): block 3 at 08:42:35Z; from 09:24Z (42 min later) to 09:59Z, 42 loads (grants[1] 139 -> 181) ran with no CAPTCHA across attempts 8-10 and two checks, ending by reboot and operator stops, not by a block. Confounds: host reboot and the switch to the Ivan profile window in between. The earlier fact "no data on rests shorter than hours" is wrong. D now picks 60 minutes.

#### Operator round 3 (2026-11-16, verbatim)

"1 - don't skip it, try to find the best most commerical option. For example service + city, or another variation that's the same | 2 - we upgraded the breaks to 30 seconds. No waiting 4 hours, are you crazy? 5 mins, tops. Even if we get captchad, I'll solve them. | 3 - yes | 6 - the towns (lets call them geo areas) Are already predetermined in the shared business folder. The problem is we need to do the search volume for them or even do some demographic analysis to do the biggest ones. The focused location service pages and location pages will have them mentioned, too |"

Taken: R2-sum collapse (identical volume + monthly series + bid numbers counted once inside a group). Rest between office sittings at most 5 minutes; the operator solves any CAPTCHA by hand (the reader still never solves one; it stops, and the rerun keeps saved reads). R1: never skip a service; when no grouped term seeks a provider, find the most commercial variant (for example service + city). R6: geo areas are the existing geo-areas.md rows; pick the biggest by search volume or demographics; location pages and office service pages mention them.
Open: R1 variant method; R6 ranking source and how many geo-area pages.

#### Consult round 3 (B, C, D, 2026-11-16)

Notes: slots/read-scope-r3-{B,C,D}.md.
- R1b: the grouping rule says "Add no term and no key" (group-terms.md:22, D); the 3 saved Ads answers hold 0 of 3,726 terms with a city word (C, D). Options: D, the script adds "<record service phrase> <office city>" to every group per office, volume asked in the existing search-volume call (one task per office, $0.27 on Buffalo), counted as provider-seeking, wins only on volume, bare term wins ties, read and target the same string, no double city (hasWord). C, the model writes at most 3 variants only for groups with none, one volume batch per office, volume wins when a bucket apart, else model order. B, the model writes variants (city form and synonyms), volume batch, model judges, script picks highest. D pitfall: two services both read by city phrase can look alike to the merge rule.
- R6: options: D, volume of the site's main term at each geo area's own Ads code (Buffalo: 24 of 24 resolved areas have a code, 23 City/Municipality, Kaisertown Neighborhood, North Buffalo unresolved); page when above the Ads floor (20+), facts in facts/local.md, not Neighborhood, top 10 per site, ties by record order; $2.16 once per site, needs the $1.00 per-call cap raised or calls split; no population step (no step collects population; local facts are free text). B, the same volume first, official population (Census) only for ties at 10 or null, facts gate, 10 per site. C, population first, collected by the existing local-facts pass with an added Census instruction, facts gate, 10 per site and 5 per office, volume reported only. All: in-city neighbourhoods mention only; nested areas (Williamsville inside Amherst) need the operator's record to decide.

#### Operator round 4 (2026-11-16, verbatim)

"1 - This is a good idea. How about we also take the first real competitor in the search engine result page and then look at the keyword that they are mostly targeting? You can find it in the title tag and maybe the H1 tag as well, and then make that the actual keyword. How about that? This is only in case where we are not sure what keyword we should be targeting. Does that make any sense? Consult with the consultants. | 6 - I'm leaning towards i, But with a couple of modifications. First, we will not put any restrictions, so, not at most 10 pages per site. The local facts can be made up, not in the sense that we are making them up, but in the sense that we can pull the data and make the page more relevant for the search results. We don't have to get any actual facts from the client, but these would be good to have. |
Discuss both points with consultants."

Leaning: 1h (script adds "<service> <office city>" per group, counted provider-seeking, wins on volume; no merge when both reads used the city form). 6i without the per-site cap; local facts may be outside research, client facts optional.

#### Consult round 4 (B, C, D, 2026-11-16)

Notes: slots/read-scope-r4-{B,C,D}.md.
- R1c: all three: useful as a suggestion, not an automatic swap; a changed target needs a fresh read of the new phrase (2 loads), since read and target stay one term. Title source: the read already walks each result's h3 (serp-js.ts LINKS), titles can be saved by a second script call on the loaded page 1, 0 loads, 0 paid calls (C, D); H1 only via content-parsing, which runs later in wireframe-evidence, so skip it (C, D); B would fetch via content-parsing early. Trigger: thin read at the existing S3 stop, the IA model suggests "<service words> <office city>" from real competitors' titles, operator accepts, rerun one page (D); flagged unsure (only the 1h city phrase was provider-seeking, unknown volume, or bucket tie) with at least 2 of the first 3 real competitors' titles agreeing, volume checked, shown at the IA stop, adopted only through a targeted re-read (C); no provider term or all null, first marked competitor (B). Pitfalls: brand words (compare with host), city words (strip plan place names), home pages titled "pest control" (same-offering check), title lists naming several services.
- R6b: outside research already meets "pull the data"; local-facts pass is outside research and client facts are already optional (B, C, D). No cap: accept (B, D); keep a raisable settings cap, default 10 (C). If no cap, facts gate rises: at least 3 entries of at least 2 kinds (D; check-local-facts.ts prints NO_AREA_FACTS only at zero entries; fixtures hold 4-6 per place); C adds at least 1 market or geography entry tied to the service and one sentence in the local-facts method preferring service-relevant facts; B: at least one verified service-relevant fact, judged. IA output lists every geo page with volume, fact counts and parent office (C).

#### Operator round 5 (2026-11-16, verbatim; message ends mid-word)

"1j | 6 - yes, they all need to be unique all the time. All the fact, But they don't all have to come from the client or from the infogathering process. The agent will find the facts and create them and put them into the context of the page so it reads fluently for humans, makes sense, but sends a lot of geographical relevance, and they're unique enough w"

Taken: 1j. 6: no cap; every geo-area page unique; facts may be found by the writing agent, not only client records or the local-facts pass; real and sourced (round 4: "not in the sense that we are making them up"), woven into the page for geographic relevance. No fixed fact-count gate.

#### Final shape (draft for peer check)

- F1 Read phrase, per service per office: the keyword model marks grouped terms that seek a provider for the offering; the script adds "<record service phrase> <office city>" to every group per office (volume via the existing search-volume call), counted provider-seeking; the highest volume among marked terms wins, the bare term wins ties; the same term is the read phrase and the page target (no double city); no service is skipped.
- F2 Unsure services (only the city phrase was provider-seeking, unknown volume, bucket tie, or a thin read): the reader saves page-1 result titles with a second script call on the loaded page (0 loads); the IA model suggests a phrase when at least 2 of the first 3 real competitors' titles agree after brand and place words are stripped and it names the same offering; it shows at the IA stop; if the operator accepts, the targeted route re-reads that page (2 loads).
- F3 One search per read (place-name uule + pws=0); pages 1 and 2 on service reads and office home reads.
- F4 Each office's pages are read at that office's own city. Up to 10 services per office, ranked by that office's grouped volume with close variants (identical volume, monthly series and bid numbers) counted once. The 10 cap covers local, national and e-commerce routes.
- F5 One office per sitting; at most 5 minutes between office sittings; 30 s between loads (N13). At a CAPTCHA the reader stops (it never solves); the operator solves it by hand and reruns, saved reads kept (S21).
- F6 Main office = most grouped volume. Read order: home, then services by volume.
- F7 Merge (S3): a pair merges when every office city's reads meet the band; a pair with a service unread at any office does not merge; no merge when both reads used the city form.
- F8 Services past the cap at an office keep their page (E19), facts-only brief, pooled template stem, and a ban only when most read pages of the same template ban it, labelled borrowed (3c).
- F9 Criterion 2: no stability run. Met by the saved attempt 3 vs 7 comparison (13 Buffalo reads, at least 7 of top 8, 5 h apart); one fresh run becomes the fixture.
- F10 Geo areas: no Google town reads. The site's main term volume at each geo-areas.md row's own Ads code (existing search-volume command, calls split under the $1.00 per-call cap; Buffalo about $2.16 once, inside keyword-research-skill's $6.00 grant). A page when the row has an Ads code, its type is not Neighborhood, and volume is 20+; no cap; ordered by volume; nested areas follow the operator's record. Every page is unique: the writing agent finds real, sourced local facts and weaves them in; client facts optional. Location pages and office service pages mention every area.
- F11 Side defect for this leaf: serp-js.ts cuts saved paths at 80 characters (QD6).

#### Final shape check (B, C, D, 2026-11-16)

Notes: slots/read-scope-final-{B,C,D}.md. Accepted: F2 merged two triggers that cannot share the 2-of-3 test (C X1, D X2); no route re-reads one page with a new phrase (B, C X2, D X1); F2 lacked the volume check and target/mark update (B, C); F8 must cover CAPTCHA-skipped pages and the facts-only contract gains borrowed bans (B, D X7); F10 lacked parent-office sections, the tie rule, where writer-found facts are saved, and a no-fact rule (C X3-X4, D X4-X6); reopened locks unnamed and 5b missing (D P1-P2). Option 1j text as offered: "Whenever we're unsure about a phrase: for example, no 'hire someone' phrase existed, there are no search numbers, or Google found too few real competitors. It suggests a phrase only if at least 2 of the top 3 competitors agree on it."

#### Final shape (revised)

Replaces the draft above. F1, F3, F4, F5, F6, F9, F11 unchanged.
- F2 Titles: the reader saves page-1 result titles on every page-1 read with a second script call on the loaded page (0 loads). Unsure = only the city phrase was provider-seeking, unknown volume, bucket tie (known before the read), or a thin read (known after IA marks). With 3+ real competitors, the IA model suggests a phrase when at least 2 of the first 3 real competitors' titles agree; with 1-2 (thin), the first real competitor's title gives the suggestion at the existing thin stop. Brand words (host compared), plan place names and other offerings are stripped; a bare business-type phrase is not suggested. Volume comes from the saved Ads rows, else unknown. All suggestions show at the IA stop. Accepting one is a change: the operator's pick becomes that service's head term for that office through the keyword skill's targeted route (one office), which makes the read missing, and the competition skill's targeted route reads it (2 loads); page target, marks and merges for that service are recomputed; the old read is kept as history, not evidence. The pinned head term input to the keyword targeted route is new and named as a leaf change.
- F7 Merge (S3): unchanged from draft; a re-read replaces the superseded read.
- F8 Unread pages (past the office cap, or skipped by a CAPTCHA and not yet rerun): own page (E19), facts-only brief plus a borrowed ban when most read pages of the same template ban the topic, labelled borrowed; the wireframe-skill-revamp facts-only contract gains that ban line.
- F10 Geo areas: no Google town reads. The site's main term volume at each geo-areas.md row's own Ads code (existing search-volume command, calls split under the $1.00 per-call cap; Buffalo about $2.16 once, inside keyword-research-skill's $6.00 grant). A page when the row has an Ads code, its type is not Neighborhood, and volume is 20+; no cap; ordered by volume, ties by record order; nested areas follow the operator's record. Sections come from the parent office's pages (borrowed read keeps its real query and place). Every page is unique: an agent finds real, sourced local facts (the local-facts pass, or the writer during writing); every fact used is saved with its source to facts/local.md so the copy review keeps it; an area where no fact is found gets no page yet and is listed at the IA stop. Client facts optional. Location pages and office service pages mention every area.
- F12 5b: no operator stop before the reads; the IA stop shows plan, merges, suggestions and geo pages.
- F13 Locks reopened: E10b/S5 (a city phrase can be read), S3 (merge rule), S7 (town reads), S9 (cap per office, ranking by grouped volume), S18 (criterion 2), readiness grants[1] per-run bound. Kept: E19, S10, S21, N13.
- Unconfirmed by operator words: the 20+ floor and the Neighborhood rule in F10 (round 4 removed only the cap).

#### Operator round 6 (2026-11-16, verbatim)

"q1 - yes | no that was it."

#### Taken

2026-11-16, operator rounds 1-6 above. The read scope is "Final shape (revised)" with F1-F13 as written, the draft's unchanged lines included; the 20+ volume floor and the Neighborhood rule in F10 are confirmed; round 5's message was complete.

Operator approval of the split and the keyword leaf budget, 2026-11-16 (issues/chart/ia-revamp/approvals/read-scope-plan.md), verbatim: "Yes, approved. If you need to modify the merged code, create new leafs to overwrite or just discard the leafs that were merged, whatever is better, faster and cheaper." then "and then go". (A)


### From forks/data-format.md (Operator round 1 and Final shape (revised, taken), verbatim, headings two levels down) (A)

Where a block above conflicts with this one, this one binds. The G-codes FS refers to (G1, G2, G3, G7, G9, as in the fork's "Picks after rebuttal"): G1 per-phase files at fixed paths, one owner each, joined by keys; G2 keys `service` = record file name (keyword-intent-geo's `slug` becomes `service`), office = the GBP profile `name`, `page` = the keyword page key, `route` = the IA route, page plan entries carry lists `services` and `reads` only where they apply; G3 per-term volume in phrases.yaml `terms: [{term, volume}]`, filled by script from raw answers each build, null and 0 differ, provider marks stay in groups.yaml (held: B); G7 keep every read, report.yaml lists current ones, the reader's `savedReads` scan of reads/ changes to use it, `built` date in report.yaml only; G9 IA marks keyed by read + position, evidence files in their own folder, YAML, raw content-parsing JSON kept. (A)

#### Operator round 1 (2026-11-16, verbatim, door t1xr)
"1 - o1 | 2 - o1 | q3 - o1 | q4 - o1"
- Q1 O1: fields `required_sections` (stem list), `required_topics` (per section), `prohibited_topics` (per page, each with reason punished|not_offered|operator, counts, reads, borrowed).
- Q2 O1: one checked overrides file per phase in the research folder (keywords: pinned head terms per service and office; wireframes: operator-required or prohibited sections and topics per stem), read by full and targeted reruns.
- Q3 O1: no version field; strict keys refuse an old shape with a rerun hint.
- Q4 O1: keyword-intent-geo may finish planning; its build waits until these answers are in its contract.

#### Final shape (revised, taken)
- FS1 Names live in brief and card fields only; wireframe-evidence count flags (`punished`, `inconclusive`, `not_offered` per topic per read) keep their names (C). Brief per stem: `required_sections[]` = the section entries finalize already writes (it also renders the public stem list from them, so they cannot disagree), each `{section_id, required_topics[], source}`; `required_topics[]` item `{topic, source: {kind: consensus|rare|lock|client_fact|default|operator, ref}}`, keeping the existing typed source (B,C); page `prohibited_topics[]` item `{topic, reason: punished|not_offered|operator, source, counts?, reads?, borrowed?}`, evidence fields present only for evidence reasons (C,D); `prohibited_sections[]` `{section_id, reason: operator, source}` for whole-section operator bans, matching the operator's original words (B). (A,B,C,D)
- FS2 Overrides: `keywords/overrides.yaml` in the keyword base deliverable folder, never a targeted run folder (D); `pins` keyed by service then office. Written by the operator by hand and by one keyword script on an accepted suggestion, which replaces only that service+office entry and keeps the rest, as merge-office.ts does for phrases.yaml (C,D); arch-research-keywords SKILL.md "never hand edit" list names it as the one exception (D). `deliverables/architecture/wireframes/[project]/overrides.yaml` (B), keyed by stem then section_id: `required_sections`, `prohibited_sections`, `required_topics`, `prohibited_topics` (reason operator); a split stem inherits its base stem's entries (C). Operator entries win over evidence (D). A check script halts with a named code when a service, office, stem or section_id key no longer exists; topics are free text and not checked (D). (A,B,C,D)
- FS3 No version field in research output files; skill frontmatter `version`/`_schema_version` untouched (B). Strict unknown-key refusal for files the framework writes; vendor JSON (DataForSEO answers, content-parsing responses) and raw browser output (`pending/<id>.json`) stay open (C,D). The shared parser names the owning step by file (phrases.yaml -> keyword research, reads -> competition reads, page plan -> IA, briefs -> wireframe) (C). Saved read shape never loses or renames a key; new keys are optional (D). A shape change that must refuse old files changes a required field, and its test includes one old fixture (B). (A,B,C,D)
- FS4 keyword-intent-geo build waits for the amended contract. (A,B,C,D)
- G1, G2, G3, G7, G8 (as FS3), G9 as in "Picks after rebuttal".

### From forks/read-scope.md (Operator round 7, operator additions, F10a-F10e, J1-J7, verbatim, headings two levels down) (A)

Where a block above conflicts with this one, this one binds. It replaces the earlier F10, the round 6 `geo_min_volume` confirmation, K11 and K12 wherever they appear above.

#### Operator round 7 (2026-11-16, verbatim, door t1xr)
Context: the operator asked why keyword cost rose; the door showed the Buffalo recording's $2.43 = 3 office lookups ($0.27) + 24 geo-area lookups ($2.16) at $0.09 per task.
"Ok, let's remove area page lookups. We'll do them without search volume. All of them."

#### F10 amended (proposed, for peer check)
- F10a No search-volume lookups for geo areas. Every geo-areas.md row gets an area page candidate: no Ads code, no location type, no volume floor, no cap, ordered by record order; nested areas follow the record.
- F10b Kept from F10: sections come from the parent office; geo pages borrow the parent office home read (K5); every page needs a real, sourced fact in facts/local.md, and an area with none gets no page yet and is listed at the IA stop; location and office service pages mention every area.
- F10c Removed: geo_tasks_per_call, geo_min_volume, the per-area volume calls and their task files, location_type matching (K12), the Neighborhood rule; HP1 and HP3 no longer back a criterion.
- F10d keyword-intent-geo's grant drops the geo-area spend; its saved office answers are reused at $0.
- Operator addition (verbatim, door t1xr, 2026-11-16): "But we will make them for individual locations, don't omit that. Locations where the actual offices are."
- F10e Area pages are built per office: each office's own `locations/<office>/geo-areas.md` rows become that office's area pages, under that office's location, with that office as parent. Location pages follow the existing locations rules (E19, L3: offices in one city share one landing page); an area listed under two offices stops for operator resolution as L6 already says. A service-area business with no office folder gets no area pages. (Revised after peer check: the door's earlier "one page per office" and "every office keeps its own location page" went beyond the operator's words, B F8, F9.)
- Operator addition (verbatim, door t1xr, 2026-11-16): "The section inference still stays." F10b unchanged: area page sections are inferred from the parent office (its home read, K5), with borrowed bans per F8.

#### F10 amendment check (B, C, D, 2026-11-16) and door decisions
slots/f10a-{B,C,D}.md.
- J1 `phrases.yaml` `geo_areas: [{office, area}]` in file order; `geoAreaTexts` keeps file order across tables and bullets (C, D). North Buffalo and Kaisertown become candidates.
- J2 `geo_areas[].office` uses the data-format G2 office key; the IA join to facts/local.md uses the existing link from that key to the office folder (`location` in facts/local.md); if no link exists in the records, `geo_areas` also carries `location` (the folder) (D A6, A7).
- J3 Facts join on area and location, never area name alone (C, D).
- J4 Area page route under the office's location route, `/locations/<location-slug>/<area-slug>/`, using the kit's `/locations/` prefix (arch-create-ia/kit/contracts.md:107) (D A8).
- J5 Removed with F10c: `ads_location_code`, `location_type`, `volume`, `eligible`, `reason`, the unresolved-row log, the geo task files and their command print, the geo file name in ANSWER_MISSING, ordering by volume, `geo_tasks_per_call`, `geo_min_volume`, held K11, K12 (B, C, D). HP1 and HP3 stay in readiness as spend history only; the $5.00 ceiling stays; $0.18 stays counted (B, C, D).
- J6 keyword-intent-geo's Buffalo run is recorded again: one model run of the 6, about $0 DataForSEO since office answers are saved (B, D). Its plan.md is invalid in the parts listed by B and D, so it is replanned.
- J7 The IA stop lists area pages without volume, plus areas with no fact (C, D).

### Standing design

Installed path: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: gate scripts and the shared reader run real on hand-written known-good and known-bad inputs at real size. The model stages (unit cards, finalize pooling) replay one recorded skill run per fixture; any change to instructions, templates or the brief schema re-records under the grant. The prep-gate acceptance path is shown with the existing residue tools, not new machinery.

## Leaf architecture

Owned: `.claude/skills/arch-create-wireframe/` (SKILL.md routes and subroutine table, kit `contracts.md` incl. the Section Source Sidecar Contract and new brief schema, `process-wireframing.md`, `quickref.md`, `wireframe-template.md`, subroutines, libraries `section-patterns.md`, `national-section-patterns.md`, `ecommerce-section-patterns.md` incl. the closed `blocks` vocabulary and the fixed homepage list, scripts incl. `verify-section-traceability.ts` and its fixtures under `test/section-traceability/`, new `verification-gates.json`), new `.claude/skills/_shared/libraries/wireframe/` and its CLI in `.claude/skills/_shared/scripts/`, the wireframing phases in the three website blueprints, the `wireframes_path` entry in `.claude/workflow/skill-dependencies.yaml`, and the wireframe stage of `.claude/hooks/tests/ia-spine.test.ts`.

Removed from the skill: WebSearch in SKILL.md allowed tools and its use in `subroutines/research/page-section-intelligence.md`, `kit/quickref.md`, `kit/process-wireframing.md`; `subroutines/extraction/ia-deliverable.md`'s IA Sections extraction, `ia-sections.yaml`, `ia_extraction`, `ia_gap`; the 3-per-template and 15-page caps in `prep/compute-template-batches.md`; degraded and domain-only success; expert citations as sources; the homepage exclusion.

Buffalo scope: prep is held to the Buffalo scope by the scoped page plan wireframe-evidence commits; the full Buffalo plan is never run in this leaf. That scope holds the Buffalo office's read pages, its unread pages and its geo pages (read-scope F8, F10). (A)

Borrowed bans (read-scope F8): computed at finalize, not prep, because the bans of the read pages exist only after their cards are written. For an unread page (past the office read cap, or CAPTCHA-skipped and not yet reread) the finalize assembly script (K2' above, the script that places card topics under host sections) adds to its facts-only brief each topic that more than half of the read pages of the same stem ban, entered in `prohibited_topics[]` with `reason: punished`, `borrowed: true` and the counts (read pages of that stem banning it, read pages of that stem). A page bans a topic when wireframe-evidence's counts mark it `punished` for that page's read. No new evidence is fetched. The facts-only brief contract in `kit/contracts.md` gains that line. No existing finalize aggregation script exists on main (`arch-create-wireframe/scripts/` holds only `verify-section-traceability*.ts`); the assembly script is this leaf's. (A,C)

Geo pages (read-scope F10): a geo page borrows exactly one read, its parent office's home read (named in the IA page plan's geo page entry). It resolves to the stem of the page that read belongs to and takes that read's evidence, cited with its real query and place label (L-c fill); unique copy comes from the writer and `facts/local.md`, outside this leaf. (A,C,D)

Local-area section (K8): office service page briefs (`city/<city>/<slug>`) get the local-area section, whose wireframe contract asks for local area content, so write-content Step 5b treats them as area-using units covering their office's `geo-areas.md` rows. This replaces the dropped page-plan `geo_areas` field. (A,B,C,D)

Brief schema (data-format FS1): the brief fields are `required_sections[]` (`{section_id, required_topics[], source}` plus `heading_directive`, `resolution_brief`, `word_ceiling`), `required_topics[]` (`{topic, source: {kind, ref}}`, kind `consensus|rare|lock|client_fact|default|operator`), `prohibited_topics[]` (`{topic, reason: punished|not_offered|operator, source, counts?, reads?, borrowed?}`) and `prohibited_sections[]` (`{section_id, reason: operator, source}`), in briefs, cards, `kit/contracts.md`, the shared reader and `verify-section-traceability.ts`. Finalize renders the public stem list from `required_sections[]`, so the two cannot disagree. wireframe-evidence count flags keep their names. Where a quoted block above names `must_include` or `banned_topics`, read `required_topics` and `prohibited_topics`. (A,B,C,D)

Operator overrides (data-format FS2, H13, H14): `/.spec/workspaces/[workspace]/deliverables/architecture/wireframes/[project]/overrides.yaml` (inside the declared `wireframes_path`, `SKILL.md`:117-121), shape `{<stem>: {required_sections: [section_id], prohibited_sections: [section_id], required_topics: {<section_id>: [topic]}, prohibited_topics: [topic]}}`: the section lists and `required_topics` are keyed by stem then section id, `prohibited_topics` by stem only because FS1 makes prohibited topics page-level; this clarifies FS2's "stem then section_id" (B). Declared in the shared reader with strict keys. A split stem inherits its base stem's entries. Prep and finalize, full and targeted, read it; the finalize assembly script applies it and operator entries win over evidence, each with source kind `operator` and `ref` pointing at its entry. A required section absent from the evidence is added with source `operator` and facts-only content (the facts-only card path). Key checks run when prep (the prep gate) and finalize (the assembly script) read the file, before any entry applies: stem keys against the IA templates and stems the run resolved, section ids against the pattern-library section id vocabulary (the first-column kebab ids of `libraries/section-patterns.md`, `national-section-patterns.md`, `ecommerce-section-patterns.md`, per `kit/contracts.md`:29). A failed key halts `OVERRIDE_STALE`, a code added to the closed `HaltCode` union (`scripts/verify-section-traceability.ts`:9, fixtures copy `verify-section-traceability-fixtures.ts`:8) and to the `SKILL.md`:195 halt list. `verify-section-traceability.ts` stays the backstop for references inside briefs. Topics are free text and not checked. Only the operator writes it. (A,B,C,D)

Lock drop backing (H12): the finalize gate's `UNADDRESSED_LOCK` check accepts an operator `prohibited_sections` entry for the lock's section as backing, beside the counts and a client-fact conflict. (D)

Brief file name (H11): `route-key` is the IA page plan `route` without its leading slash and any trailing slash, slashes kept as folders (area pages end in a slash, read-scope J4). No existing rule forms a route key from a route (the shared `file-route` `fileRoute` goes from HTML file path to route, the other direction). (D)

Strict keys (data-format FS3): briefs, cards, the sidecar and `overrides.yaml` refuse an unknown key through the shared reader and name wireframing as the step to rerun; wireframe-evidence YAML names wireframe evidence. No version field. (A,B,C,D)

Phases: `wireframing-prep` (prep route: builds units and facts-only cards, runs the prep gate), `wireframing` (run phase id kept, batch workers write cards), `wireframing-finalize` (pools stems, assembles briefs, runs traceability), checkpoint false, pattern `.claude/workflow/orchestrator/parallel.md` "Every parallelizable blueprint phase is three phases" and the content-writing prep/finalize phases in the same blueprints. The batch worker today is `.claude/skills/arch-template-build-batch/` (parent `arch-create-wireframe`, units keyed by template type); it is owned here and changes to page units writing cards. Open for the plan: capture of the recorded runs through `.claude/workflow/scripts/lib/phase-capture.ts` `captureStage`, the shared part existing drivers use.

Prep gate: `routes: ["prep"]`, `blocking: true`, `type: script`, pattern `.claude/skills/write-satellite-content/verification-gates.json`. Acceptance of a failed prep record without rerun is existing behavior (P-R3).

Consumers relying on changed state: write-content `subroutines/prep/extract-unit-specs.md` Step 2.6 (keys by template type; split stems sharing a `template_type` are wrong until wireframe-readers-move), `test-verify/scripts/check-writing-pages.ts`, `design-create-compositions/subroutines/prep/page-planner.md` (`wireframe_path`), dev-build-astro. The public stem format, section markers, sidecar and waiver shape stay, so these keep working for one-stem-per-template output. Downstream correctness for split stems is first claimed by serp-wireframe-e2e.

Re-entry: `enter-blueprint.ts --at wireframing-prep` needs the phase in `entry_phases` (pattern `.claude/workspaces/seo/blueprints/satellite-network-v2.md`); re-entry deletes hook dispatch records only, and unit outcomes void through input revisions.

Depends on: wireframe-evidence (digests, index, counts, defaults), trust-facts-record (`facts/trust.yaml`), and through them ia-page-detail-drop, ia-skill-revamp (page plan with locks and `office_type`, keyed by `route` with `services`, `reads` and `pages` lists and no `serp` object, data-format G2, H10) and business-facts-records.

Exclusions: `core-homepage.md`, `check-writing-pages.ts`, write-content, write-review-copy, compositions, dev, test-audit-deliverable (wireframe-readers-move); IA output drops and the role enum (ia-page-detail-drop); SEO planning and the H1 column (seo-planning-narrow).


## Spine

Command: `bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts` (created by business-facts-records; stage list in `.claude/hooks/tests/fixtures/ia-spine/stages.json`). Stages this issue adds or re-records, in chain order, each passing on Buffalo and both synthetic fixtures and replacing any stand-in for its stage:

| Stage | Owner | Consumes |
|---|---|---|
| records (trust.yaml added) | trust-facts-record | business-facts-records records |
| IA (re-recorded without the dropped sections) | ia-page-detail-drop | ia-skill-revamp skill and inputs |
| evidence | wireframe-evidence | re-recorded marks and page plan, competition-read-skill reads |
| wireframes | wireframe-skill-revamp | evidence, records, page plan |
| SEO planning | seo-planning-narrow | wireframes, page plan |
| write-content prep | wireframe-readers-move | wireframes, briefs, meta-mapping |
| joined run | serp-wireframe-e2e | all of the above |

Rule owners where writer and checker sit in different leaves: the brief schema, including locks as `{key, section_id}`, is owned by wireframe-skill-revamp; `check-candidate-bindings.js` (wireframe-readers-move) reads it through the shared reader and never restates it. The meta-mapping H1 column is owned by seo-planning-narrow, which also owns its test-verify check; wireframe-readers-move carries it into the unit spec through `parseMetaMapping`.

## Held disagreements

None on this leaf's lines. K6 (hub read) and K13 (no-fact areas) are held on keyword-intent-geo and ia-skill-revamp; this leaf only consumes their outputs.

## Binding decisions, verbatim: loose judgment (2026-11-17)

Source: operator, relayed by watch t1xw on 2026-11-17: "f3, f4 and f5 -> these need to be fixed. There should be no slop checks and tests." and "Everything that the model needs to decide should be loose, and not suffocated by endless tests." Fork record: issues/chart/serp-wireframing/forks/loose-judgment.md.

This decision supersedes every earlier line here that conflicts with it, including K3', the Q1 thin rule (C K11), the K11 use of `thin_min_usable_page1` as a stop, the Q1 THIN_READ checker, the `good enough`/`fix` residue for thin reads, the more-than-half borrowed-ban rule, and the hero `heading_directive` and long-excerpt refusals.

- L1 (F3) No check, gate, test or capture driver matches model wording. The capture driver's match on the obligation text 'prep-evidence THIN_READ' goes. A driver advances on phase state and files, never on text the model wrote. Mechanical checks test function only: content exists, keys and states are valid, references resolve, nothing is blank.
- L2 (F4) Thin read: a model call recorded in the brief with its reason. Prep logs the usable page-1 count as a note the model weighs.
- L3 (F4) Borrowed bans: the same stem's `punished` topics are carried with their counts and reads. A model picks which ones the unread page prohibits and records a reason. No share threshold applies.
- L4 (F4) Long-excerpt match and hero `heading_directive`: no refusal. The unit is told that SEO planning owns the H1 and that competitor text is evidence, not copy. Any overlap or hero guidance is the model's judgment.
- L5 (F5) The THIN_READ prep stop goes. A logged note, no stop, no operator answer. Prep still blocks on missing required disclosure text, because that is a record that is absent (function).
- L6 Keep built and merged work that does not conflict. Recordings already captured that exercised the removed gate are re-recorded inside the existing grant bound of 10 cases. If the bound cannot cover the re-recordings, stop and say so.

Open for the plan: where the borrowed-ban model call runs (a finalize model step, or the unread page's unit after the read pages' cards exist), choosing the option with the fewest moving parts.
