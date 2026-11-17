# Design: wireframe-readers-move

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

### Standing design

Installed path: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: deterministic readers and checkers are proven on fixtures in the producer's real layout. Model-facing instruction changes to write-content and write-review-copy require one re-record of the client-voice-spine website case under the grant; its replay is the proof. The dev rendered-id criterion builds one fixture page, the smallest check that shows rendering.

## Leaf architecture

Owned: `write-content/subroutines/prep/extract-unit-specs.md` (Step 2.5 meta-mapping read, Step 2.6 incl. 2.6c section map, Step 3 unit-spec templates incl. the H1 field, Step 6 internal link map), `write-content/kit/contracts.md` Render-Ready Field Contract (Hero H1 source), `write-content/subroutines/units/core-homepage.md`, `write-content/scripts/` readers that parse wireframes, `test-verify/scripts/check-writing-pages.ts` (`sections: null` path), write-review-copy review criteria (`subroutines/lanes/website.md`), `design-create-compositions/subroutines/prep/page-planner.md`, `design-create-compositions/scripts/check-candidate-bindings.js`, the dev-build-astro section root rendering (component-build and page-assembly phases), `test-audit-deliverable/libraries/rules/architecture.md`, consumer notes in `.claude/workflow/skill-dependencies.yaml`, the re-recorded `.claude/hooks/tests/fixtures/client-voice-spine/` website case, the composition-spine recording (`.claude/workflow/scripts/record-composition-spine.ts`), and the write-content prep stage of `.claude/hooks/tests/ia-spine.test.ts`.

Literal interfaces: `inputs.sections` stays a string list; brief fields and `word_ceiling` go in the section-keyed `sections:` map Step 2.6c emits (Open for the plan: exact nesting); `target_word_count` null; lock link `{href: <route>#<section_id>}`.
Brief field names (data-format FS1): unit specs and write-review-copy read `required_sections`, `required_topics`, `prohibited_topics` and `prohibited_sections` as wireframe-skill-revamp's brief schema names them, through the shared reader; where a quoted block above names `must_include` or `banned_topics`, read the new names. (A,B,C,D)

Open for the plan: which dev-build-astro file puts the root attribute (no current `sectionId` or `data-section` render found in `kit/pattern-page-template.astro`, `pattern-layout-template.astro` or `section-content.ts`).

Depends on: seo-planning-narrow (blocked-by: H1 column, `parseMetaMapping`) and through it wireframe-skill-revamp (shared reader, brief schema, `home` stem, fixed list in the pattern library).

Exclusions: meta-mapping production, `parseMetaMapping` and the test-verify H1 check (seo-planning-narrow); the producer (wireframe-skill-revamp); IA output drops and the role enum (ia-page-detail-drop).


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

## Binding decisions, verbatim: loose judgment (2026-11-17)

Source: operator, relayed by watch t1xw on 2026-11-17: "f3, f4 and f5 -> these need to be fixed. There should be no slop checks and tests." and "Everything that the model needs to decide should be loose, and not suffocated by endless tests." Fork record: issues/chart/serp-wireframing/forks/loose-judgment.md.

- L1 No check, gate, test or capture driver matches model-written text or makes a quality call by a count threshold. Mechanical checks test function only: content exists, keys and states are valid, references resolve, nothing is blank. Strict equality applies only to a value carried literally from its owner, such as the meta-mapping H1 copied into a unit spec. It never applies to text a model wrote freely.
- Sweep result for this leaf (2026-11-17): see the fork record.
