# Voice and customer words

## Question
Applies to the client-copy lanes (website, landing, pitch). Amended by handoff-tests Q2-2a: a pitch's business folder is the speaking agency's. Satellites use their own `editorial_identity` (scope 1a).
Q1 (answered 1a with a mechanism, reshaped twice by operator replies): Confirm the `info-gathering-research` step after info-gathering, writing `voc/research.md` in the business folder, owned by one new skill.
Q2: When research finds little usable customer language, does the writer stop for the operator or continue with a note?
Q3: When the voice file is missing, pause for the owner or write from approved copy and audience notes?
Q4: Does approved page text become a voice example only on owner say-so, or always?
Q5: When a later repair touches approved text, note it to the operator only, or allow a scoped reported fix?
Q8: Does landing pause after research so the operator sees it before copy?
Q7: Google reviews through the existing browser connector first, with DataForSEO only for volume later, or DataForSEO in v1?

### Carries
- Agreed in the map (A,B,C): the Wiebe carrier is a short method statement in the brief, client voice wins on tone, the 199-line formula file is not bound to writing lanes.
- Scope taken: forks/scope.md (1a 2a 3a). System model slots/scope-merged.md: S2 client knowledge stock, missing customer-words producer, L4 approved-copy loop, L5 truth and voice check.
- Map: slots/map-merged.md F3-F6, K4-K6, P5-P6, practitioner Q1-Q3.
- Operator, verbatim: "the content should be written from the client's voice, which is in the shared business folder", "the writing style we will use Joanna Wiebe's voice of customer type of writing based on her copyhackers teachings", and the systems correction recorded in forks/scope.md Findings.

## Findings
- Exchange 2026-10-07: slots/voice-voc-B.md, voice-voc-C.md, merged slots/voice-voc-merged.md, rebuttals voice-voc-rebuttal-B.md, voice-voc-rebuttal-C.md.
- Practitioner: Wiebe review mining (copyhackers.com/write-copy-amazon-review-mining), Moors "How to Find Your Client's Brand Voice" Copyhackers 2021-04-27, Wiebe big brand voice, all read 2026-10-07.
- Agreed (A,B,C): one research pass per client reused across lanes; client testimonials and market quotes kept apart with a tag that reaches the spec; owner-approved copy first then voice.md, no caps, no neutral fallback, declared files passed whole; approval declared at the top of brand/voice.md; client-approved replacements applied word for word with an approved marker.
- Open differences: no-results path, missing voice, promotion to voice examples, repairs on approved text.
- Operator 2026-10-07, round 2 (restated once on "elid"), Q1 verbatim: "1a - Yes, this should be done as a subphase inside of the infogathering phase for all types of websites that are in the website workspace. We are doing this for all types of websites, not just the local website. What needs to be done is we need to do a form of actual research online in places like forums, Reddit, etc. where there is user-generated content. And if it's local in a particular local area, but don't focus on that, focus on the actual intent. f local, then local. If not local, then places where target customers gather. If needed, we can also use APIs like Data for SEO API to scrape the content. We can also get a lot from reviews, either from clients reviews or from the competitive reviews, and then we can classify all of that according to Joanna's strategy into different types of messages." Q2-Q5 not answered, still open.
- Final-shape check 2026-10-07: A draft slots/voice-voc-final-shape.md, returns slots/voice-voc-final-check-B.md, voice-voc-final-check-C.md.
  - A skill cannot run inside a user phase (user-phase-gate.ts:42-47) (A,C). B F1: the orchestrator could research inline during info-gathering, since business-write-gate.ts:312-314 already allows writes there.
  - Where the research is saved (C F3, A agrees): a skill deliverable promoted with `ownership: shared` to the shared deliverables folder (paths.ts:104, shared-promotion.ts:119, precedent test-audit-journey-strategy/subroutines/finalize/promote-deliverable.md:25), read through a new `voc_research_path` row in business-data-discovery.md. The business folder keeps only owner-supplied truth and no gate opens. B accepted a narrow gate opening tied to resolved phase and exact path (B F5).
  - journey-strategy-buildout attaches `after_phase: info-gathering` (local-business-website.md:260-263, NBW, ECOM), so its anchor moves after the new phase and its R0 harvest reuses the research (B F2, C F1).
  - Plumbing: add PCC rows without renumbering PCC-*-002 onward (C F2). Index pins business-write-process.test.ts:151, user-phase-gate.test.ts:265,341, phase-actor.test.ts:102 total 48 (B F3, C F2). docs/reference-index.md:5 skill count (B F3). The parallel-execution 88 is a lane count, unaffected (C F2). New `voc_research_path` key with its own producer_skill, business_data_path stays producer null (B F4, C F2).
  - Refresh compares a recorded offer and audience snapshot inside the research file (B F5).
  - Per entry: verbatim quote, source URL, context, retrieval date, source tag, bucket (C F5).
  - voc-mining.md:76 allows inferred phrasing as hypotheses. The writing path takes source quotes only, and Ulwick formula, gap taxonomy and frequency x intensity ranking are not writer rules (B F9).
  - How quotes reach batch workers (write-batch/SKILL.md:38-41,70-74 read only declared items) is decided in fact-pool (B F8).
  - Google reviews: dynamic pages, plain fetch fails (C F4, ZenRows 2026-02-11). Google's Business Profile API returns only the owner's reviews, Places API at most five per place (C F4). The Maps browser UI shows reviews without a key (B F6, support.google.com/maps/answer/6230175). DataForSEO Amazon reviews are marked temporarily unavailable (B F7, docs.dataforseo.com/v3/merchant-amazon-reviews-task_post). DataForSEO has no Reddit or forum source (dataforseo.com/apis/reviews-api).
  - Landing already lists an owner-written `voc/` folder in its info-gathering (advertising-landing-page.md:385-394), deleted under the agreed change. Pitch has no info-gathering (client-pitch-presentation.md:10-38) and reads the research only when another run produced it (C F5).
  - Missing-evidence behavior stays open as Q2 (B F10).
- Operator 2026-10-07, round 3 reply to Q1, verbatim: "1 - The thing is, nowadays we ask the AI in that step to fill out the empty folders and documents itself. So this is a new piece of info, so give me the etter solution Think about it from the system's perspective, we need the most elegant solution that works." Round 3 restated three times ("elid").
- Reshape check 2026-10-07: A draft slots/voice-voc-q1-reshape.md, returns slots/voice-voc-q1-reshape-B.md, voice-voc-q1-reshape-C.md. Both confirm the shape against live gates. It replaces the separate-phase and shared-deliverable design (voice-voc-final-shape.md items 1-3, 6) and dissolves the landing question, since landing has its own info-gathering and already lists the path.
  - Agent writes in info-gathering pass at business-write-gate.ts:309-310 with Write and Edit only, Bash writes stay denied at :305-307 (C F1). user-phase-gate applies to Skill only (:23-26), no PreToolUse hook covers Agent (settings.json:78-133), parallel-execution applies to framework Skill invocations only (parallel-execution.ts:82-94) (B F5, C F5).
  - Phase 1 Actions say "User populates files" (local-business-website.md:300,635,1185, landing advertising-landing-page.md:430-433). They become "AI drafts the folder including customer research, user confirms at the checkpoint" in LBW, NBW, ECOM and landing. user-phase-gate.ts header :5-7 and message :49 are aligned (B F1, F5, C F2).
  - One read-only research subagent harvests and returns sourced excerpts, the orchestrator writes the file once and owns the checkpoint (B F6, C F6). domain-routing.md:54 drops "VOC research" from write-draft-landing-copy (B F6, C F5).
  - Reuse: compare the recorded offer and audience snapshot, reuse when unchanged, refresh on change or operator request (B F2).
  - No validator lists required business files (C F3). The completeness check (file present, every entry has URL, context, date, source tag, bucket) is a prose step in Phase 1 validation, a model check. Operator reviews relevance at the checkpoint. It is not a truth or representativeness check (B F3).
  - A no-useful-quotes outcome is a valid file listing sources tried and why, with zero entries, which raises the Q2 choice (B F4).
  - Testimonials: `customers/testimonials.md` canonical. LBW tree moves it from `media/` (:619), landing drops `voc/testimonials.md` (:395) (B F8, C F4). Landing optional-input wording advertising-landing-page.md:451-453 and SKILL.md:78-83 change (B F8).
  - voc-mining.md:76 labels inferred phrasing as a hypothesis, never a quote. It stays, and the per-entry fields are added there so one file owns the method (C F8). This corrects the earlier reading in B F9.
  - Google reviews: `connectors/browser-automation` attaches to the operator's Chrome over CDP with navigate, click, eval, snapshot (browser-automation.md:5-7,39-47), enough for the client and a few competitors at manual speed, not bulk (C F7). A small real connector read is proved before Q7 coverage is promised (B F7).

- Operator 2026-10-07, round 4 reply to Q1, verbatim: "1 - No it doesn't. We always force it to do it. It does have a mechanism for doing it itself, but please look into it. Basically the point is that we need to think about this from a systemic level. It's a stock and flow thing. The flow needs to be dynamic. Meaning all the other inputs can be either manual by us or by the agent itself if we ask of it. But the research should come at that specific point some time. Probably as a subphase after everything else is filled out. Look at the subphase mechanism." This supersedes the inline reshape.
- Subphase check 2026-10-07: A draft slots/voice-voc-q1-subphase.md, returns slots/voice-voc-q1-subphase-B.md, voice-voc-q1-subphase-C.md.
  - Filling mechanism: the orchestrator gathers by conversation or files and writes the folder only when asked (startup.md:55-104, business-write-gate.ts:309-310) (A).
  - "Sub-phase" in this framework is a doc term for sequential phases. `scope` only disambiguates one skill used twice (blueprint.schema.yaml:46-49). `info-gathering-research` is an ordinary one-skill phase with no scope or route (B F3, C F1).
  - Write authority (A synthesis of B F1 and C F2): a skill may write a business path only when that exact path is in the skill's own `produces` contract and a live declared-output window covers it. No phase name hardcoded in the gate (C F2). A handoff-declared path alone grants nothing, so a research handoff cannot overwrite brand/voice.md (B F1). From-client and symlink denials stay first (business-write-gate.ts:200-227). validate-spec-path.ts:354-355 and validate-write-lane-reachability.ts:58-61 get a lane for the declaring skill (C F3).
  - Envelope: deliverable_dir is the voc folder, research.md listed in outputs_written and the log, log in the workspace logs (pretool-skill.ts:299-316, validate-handoff-schema.ts:306-330, deliverable-verification.ts:102-119) (B F2).
  - Required inputs are a usable offer and audience. Locality only when relevant. Research discovers where the audience gathers and what alternatives they use (B F4, NBW:1202-1207, ECOM:1164-1168).
  - Reuse sensor: the first step compares recorded offer, audience and market scope with the current folder, logs reuse or refresh, honors an operator refresh, and keeps the old file until the replacement succeeds (B F5, C F6).
  - An empty research outcome is saved honestly and surfaced at the next checkpoint, and copy drafting never treats it as usable VOC (B F6), Q2.
  - Landing's next checkpoint is lens-client-review, after copy-prep (advertising-landing-page.md:23-27, blueprint-checkpoint-cadence.test.ts:10-17), Q8 (C F4).
  - skill-effort-pins.test.ts:141 pins 93 skills, moves to 94 with a design-table row. No reference-index count test exists (C F5).

- Operator 2026-10-07, round 5 reply, verbatim: "2a | 3a | 4a | 5a | 7a - I will add DataForSEO later on, so Don't put any blocks on the road for that integration. It will be a part of the integrations folder as per the framework rules. | 8a |". Q1 confirm omitted, still open. Round restated once ("elid me all the rest of the qas").
  - Integrations live in `integrations/<slug>/`, auto-discovered and run through `bun run integration <slug> <command>` (.claude/docs/architecture.md:86,118-137) (A). So the research method names source types, not tools. Retrieval follows the existing web-access rules (orchestrator.md:65-73), and nothing in the skill, its tests or the file format assumes browser-only retrieval. A later `integrations/dataforseo/` plugs in with no change to the research contract (A).

## Taken
Operator 2026-10-07: Q1 "1a" (after two operator reshapes), round 5 "2a | 3a | 4a | 5a | 7a ... | 8a". Restated 6 times across rounds 2-5 ("elid").

- Q1-1a, research step:
  - `info-gathering-research`, an ordinary one-skill phase directly after `info-gathering` in LBW, NBW, ECOM and landing, `checkpoint: false` on website blueprints. Other business inputs keep their dynamic inflow: the operator, or the agent on request, during info-gathering.
  - One new single-purpose skill owns it. Required inputs: usable offer and audience, locality only when relevant.
  - Output: `/.spec/shared/business/voc/research.md`. Each entry carries verbatim quote, source URL, context, retrieval date, source tag (client, competitor, market) and Copyhackers bucket (pains, desired outcomes, what else they tried, triggers to buy, objections). The file records the offer, audience and market scope it was built from.
  - The first step compares that snapshot with the folder, reuses or refreshes, honors an operator refresh, logs which, and keeps the old file until the replacement succeeds.
  - Write authority: a skill writes a business path only when the exact path is in its own `produces` contract and a live declared-output window covers it. Spec-path and write-lane validators get a lane for the declaring skill. From-client and symlink denials stay first.
  - Plumbing: journey-strategy-buildout anchor moves after the new phase, new PCC rows without renumbering, index pins and phase-actor total, skill-effort-pins 93 to 94, `voc_research_path` dependency key with its producer, business_data_path stays producer null, domain-routing.md:54 drops VOC research from landing copy.
  - voc-mining.md is the one method file and keeps its :76 hypothesis-labelling rule. Phase 1 text in all four blueprints says inputs come from the operator or the agent on request.
  - Testimonials canonical at `customers/testimonials.md` (LBW moves it from media/, landing drops voc/testimonials.md).
  - Landing inference paths deleted (write-draft-landing-copy/SKILL.md:207-209,322, voc-research-synthesis.md:16-17,25) and landing optional-input wording updated.
- Agreed without a question: voice order is owner-approved copy, then voice.md, declared files passed whole, no caps, no neutral fallback. Approval declared at the top of brand/voice.md (path, date, approver, scope, tone-example vs exact-wording), newer owner direction supersedes, intake forms never count as approved. Precedence line above business-data-discovery.md:13. Client-approved mockup-refine replacements applied word for word with an approved marker.
- Q2-2a: when research yields no usable quotes, the file records sources tried and why, and writing stops for the operator, who may approve drafting without customer words. Copy drafting never treats an empty file as VOC.
- Q3-3a: no voice file means use owner-approved copy, else pause for the owner unless the operator approves a neutral draft.
- Q4-4a: approved page text becomes a voice example only on owner say-so.
- Q5-5a: a later repair never changes approved text. It leaves the text and notes the conflict to the operator.
- Q7-7a: Google reviews through `connectors/browser-automation`, with one real connector read proved before handoff. Operator: DataForSEO comes later as `integrations/dataforseo/`. The research method names source types, not tools, and nothing in the skill, tests or file format assumes browser-only retrieval.
- Q8-8a: landing's research phase is `checkpoint: true`, so the operator sees research before copy-prep. blueprint-checkpoint-cadence test moves with it.

Foreclosed: inline research in the orchestrator, research as a shared deliverable outside the business folder, phase-name hardcoding in the gate, writing on with only a note when research is empty (2b), guessing tone (3b), automatic voice promotion (4b), repairs editing approved text (5b), DataForSEO in v1 (7b).

Amended by [fact-pool](fact-pool.md) Taken 2026-10-07: the LBW `info-gathering-research` phase sets `route: local`, which also gathers area facts. Other lanes use `default`.

## Proofs
- P1 browser read of Google reviews (Q7-7a), A, 2026-10-07, blepsis 0.1.0, operator's machine, blepsis dedicated Chrome profile, no Google login.
  - Commands: `blepsis list_tabs`; `blepsis open_tab "https://www.google.com/maps/search/physical+therapy+Summit+NJ"`; `blepsis eval <tab> <click "Reject all" on consent.google.com>`; `blepsis eval <tab> <click listing "Summit Physical Therapy Inc">`; `blepsis eval <tab> <click Reviews tab>`; `blepsis eval <tab> <read div.jftiEf: author present, .rsqaWe date, .wiI7pd text>`. Rerun with `?hl=en&gl=us` on the direct listing search returned the same reviews in English.
  - Result: 3 reviews read ("4 months ago", "I had a fantastic experience at Summit Physical Therapy following surgery..."), listing URL https://www.google.com/maps/place/Summit+Physical+Therapy+Inc/@40.7183678,-74.2439756,11z.
  - Cleanup: proof tabs closed (blepsis has no close op, and `window.close()` fails after navigation, so navigated tabs closed through CDP `/json/close/<id>`), `blepsis stop`, `blepsis list_tabs` shows only the pre-existing about:blank.
  - Limits: the first run hit Google's consent wall (gl=HR), cleared with "Reject all", so the dedicated profile now holds a consent cookie and the first-run wall is untested. Selectors are Google-internal and may change. A plain search result list differs by locale. Proves read access to real review text, not the research skill's behavior.
