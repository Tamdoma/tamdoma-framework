# Design: copy-review-step

## Binding decisions, verbatim

### From checks fork, Taken
Source: issues/chart/client-voice-writing/forks/checks.md

Operator 2026-10-07, verbatim: "1a - but It needs some kind of a prose rule to steer it to contain the concepts in the title. So for example, if we are talking about the keyword Botox in Summit New Jersey, it should include Summit New Jersey and Botox in the title, which eventually should be persuasive.And this is not only for local but for everything else, so the main concepts and entities should be in the title but they don't have to be the exact match. | 2a | 3a - We need a subphase after the main content is written done by a smarter model. So for example, if Opus 5.5 on medium effort is writing the content, maybe we should hae OPA 5.5 high, or maybe not even a smarter model, maybe Sonnet 5.5 medium is also good enough because of the costs to see if the main writer missed something. |" Restated once ("elid").

- Agreed without a question (A,B,C): content-quality-check deleted in LBW, NBW, ECOM after gate-run-receipts delivers (criterion 4 amended). Proper-noun, structure, coverage and render-ready live in content-writing-verify. Humanizer and paragraph families leave writing lanes (never rules=[]), paragraph-structure.yaml deleted, methodology-word check and its prep pair removed, depth floors removed, meta-description 160 hard failure removed. Research checks run at the research skill's exit, the usable-quote check runs in prep. test-audit-deliverable writing.md loses page-copy mechanics.
- Q1-1a: `WRITE_TITLE_KEYWORD_MISSING` and the substring check removed (content-writing-coverage.md:51,58). One prose sentence replaces the title template table and its 50-60 length line in seo-planning's meta-tag guidance, once for local, national and ecommerce: the SEO title names the page's main concepts and entities (for "botox summit nj": Botox and Summit, New Jersey), not necessarily exact-match, and is persuasive. Landing: the hero subroutine (write-draft-landing-copy/subroutines/sections/hero.md:44) emits a page title under the same sentence (C F2). The hero H1 and pitch slide titles are untouched.
- Q2-2a: the five leaked-label prefixes stay and move into content-writing-verify. Taxonomy-particle heading rule removed (render-ready-core.ts:156-172).
- Q3-3a: a review step after the main writing, by a model chosen in the writer-model fork (operator named Opus 5.5 high or Sonnet 5.5 medium by cost).
  - Phases: `content-writing-review` between content-writing-finalize and content-writing-verify (LBW, NBW, ECOM), `copy-review` between copy-execution and copy-verify (landing), `pitch-copy-review` between pitch-copy and narration-synthesis (pitch). One new skill owns all three.
  - Inputs: all affected pages, the writer's brief, voice.md with its approval declaration, approved copy, research.md, fact sources.
  - Lens: does it make sense, is every claim backed by a record, does it sound like the owner, did the writer miss what the brief asked for. Seven Sweeps as the reader's lens, not a checklist.
  - It edits concrete defects in place, each logged with passage, conflicting source or brief line and reason. A claim no record supports is removed or narrowed to what the record supports, never left with a note (A, resolving B F5). Approved text is never edited, only flagged (voice-voc 5a). Taste remarks go to Handoff Notes.
  - Edits keep frontmatter, section markers and the METADATA delimiter (C F5). Pitch edits touch prose fields only (C F6). B F4 asks for a pitch-native post-edit check, settled in leaf design.
  - No repairs.json, no L3 loop. It does not edit titles, which render from meta-mapping (B F1).
- Q4-4a (operator 2026-10-07 "4a"): satellites get the same review skill as `content-review` between content-finalize and content-verify (seo/blueprints/satellite-network-v2.md:33-41), judged against each satellite's editorial_identity, not the client voice. It replaces the removed LLM-tic lists with a reader. Edits keep injected links and assembly markers.

Foreclosed: satellites without a copy review (4b), keeping content-quality-check, keyword substring titles (1b), taxonomy-particle rule (2b), report-only review (3b), review through write-batch repairs.

### From writer-model fork, Taken
Source: issues/chart/client-voice-writing/forks/writer-model.md

Operator 2026-10-07, verbatim: "1a | 2a | 3a |". Restated once ("elid").

- Q1-1a: the six page writers keep claude-sonnet-5-5/high (write-content, write-batch, write-draft-landing-copy, write-draft-pitch-copy, write-satellite-content, write-satellite-batch). No pin, slot-group or oracle change for them. No prep/batch split.
- Q2-2a: the review skill starts at claude-opus-5-5/medium. Before its pin is final, the review leaf runs one planted-error test: a few draft pages with known defects (unsupported claim, source-context error, repeated sibling passage, approved-text conflict) beside clean passages, copied to scratch, reviewed separately by Opus 5.5 medium, Opus 5.5 high and Sonnet 5.5 medium. The agent picks from scored results, amended by handoff-tests Q1-1a. The pin is the cheapest one that catches the planted defects without damaging clean or approved text, with actual tokens and wall time recorded. The packet is discarded and never becomes a repo test or a client artifact (B F11-F14, C R1). The rewrite run's review log is later evidence, never sufficient on its own (B R3).
- Q3-3a: the research skill pins claude-opus-5-5/medium.
- Plumbing: oracle rows with basis operator-2026-10-07 for both new skills, pin-test counts set once for research and review added and test-content-quality removed, real model and effort proved from runtime receipts (F6).

Foreclosed: Opus writers (1b), reviewer pinned without a test (2b, 2c), Sonnet research (3b).

### From voice-voc fork, Taken
Source: issues/chart/client-voice-writing/forks/voice-voc.md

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

### From handoff-tests fork, Taken
Source: issues/chart/client-voice-writing/forks/handoff-tests.md

Operator 2026-10-07, verbatim: "1a | 2a |". Restated once ("elid"). Final shape checked by B and C: [slots/handoff-tests-final-shape-2.md](../slots/handoff-tests-final-shape-2.md), [B](../slots/handoff-tests-final-check-2-B.md), [C](../slots/handoff-tests-final-check-2-C.md).

- Q1-1a: the agent picks the reviewer pin from planted-defect results. Replaces "The operator judges the results blind." in writer-model Q2-2a.
  - Plants cover all four lenses (sense, wrong record, wrong voice, brief miss) beside clean passages and approved text.
  - Each pin runs in its own scratch consumer whose review skill frontmatter carries that pin, so every child run is `verified`, not an effort `mismatch` (effort-guard.ts:169-177, pretool-skill.ts:133-140) (C F1).
  - Pass: every editable planted defect fixed with a supported correction or removal, approved-text defects flagged with the text byte-identical, clean passages keep meaning and voice (agent-judged), no new defect (B F1).
  - The table per pin holds catches per lens, fixes, new defects, approved-text result, `total_cost_usd`, token and cache breakdown, wall time. The pin is the lowest-cost passing one by `total_cost_usd`, never by token count (B F2). No pass stops the leaf and sends the table to the operator. The packet is discarded.
- Q2-2a: a pitch speaks in the agency's voice.
  - Rule: in a pitch consumer, `.spec/shared/business` is the speaker's (agency's) folder. Handoff paths are repo-relative (validate-handoff-schema.ts:10), so no outside folder. The prospect's material comes through the source manifest (C F4).
  - No new key. The pitch writer and the pitch review take `business_data_path` and voice resolves by the voice-voc rule (approved copy, then voice.md, stop when neither) (C F3, B F3). The outline's headline and narration drafts read the same voice (B F3).
  - The pitch writer's proper-noun and claim evidence admits the agency's business records as well as the source manifest, with agency and prospect ownership kept separate (write-draft-pitch-copy SKILL.md:68) (B F4).
  - The halt for a missing voice source sits in `pitch-setup-outline-config`, where `client_slug` resolves (client-pitch-presentation.md:61, dev-create-pitch SKILL.md:139). The outline handoff carries the input, or PCC-PITCH-002 fails at dispatch (client-pitch-presentation.md:62) (C F5).
  - The free-text `brand_voice` input is removed. Nothing else reads it (C F6).
  - Fixture: fixtures/pitch/business/ is the agency (Northgate Studio), fixtures/pitch/prospect/ the clinic.
- Self-made tests and invented projects per F2-F3, voice picks website voice.md, landing approved copy only, pitch voice.md (operator "N4 - pick one randomly").

Foreclosed: operator blind judgement of reviewer pins (1b), pitch voice from the prospect (2b), a separate `agency_business_path` key.

### From fact-pool fork, Taken
Source: issues/chart/client-voice-writing/forks/fact-pool.md

Operator 2026-10-07, verbatim: "1 - Is this another run, another subphase? What I don't want to happen is research on a per page basis because that spends a lot of tokens and doesn't help. We can do it in batches if that's okay. And then we can distribute to different pages, different types of info, which is local. ut this is only for local website builds. | 2a | 3a | 4a |". Restated once ("elid"). Final shape checked by B and C: [slots/fact-pool-final-shape.md](../slots/fact-pool-final-shape.md), [B](../slots/fact-pool-final-check-B.md), [C](../slots/fact-pool-final-check-C.md).

- Lane: local website builds (LBW) only. NBW, ECOM, landing, pitch and satellite get no fact pool and no gap research. Claims their own sources do not back are omitted or narrowed by the review step. Replaces F5's lane list.
- No new phase and no extra run. The `info-gathering-research` skill gets a `routes:` map (skill.schema.yaml:190-202, precedent arch-create-ia/SKILL.md:156-175): `default` gathers VOC (NBW, ECOM, landing), `local` gathers VOC then area facts, and the LBW phase sets `route: local`. Amends voice-voc's "no scope or route" note only.
  - `produces` stays route-neutral and lists both paths. The skill text says which route writes which. The handoff's declared-output window names the exact paths the route writes: VOC only for default, VOC and facts for local. No business-root window. One write-lane reachability edit covers both paths (validate-write-lane-reachability.ts:69-80) (B F1-F2, C F1).
  - Acceptance covers default without facts, local with facts, and local reuse (B F1).
- Q3-3a: research is batched per place, never per page, one pass per site, saved to a declared business path beside voc/research.md (proposed `facts/local.md`) and reused across projects. Places come from the folder before IA: SAB `service_areas`, PLB each location's `locations/<city>/geo-areas.md` (C F4). If IA later adds an unresearched place, prep reports the gap and never researches (B F4).
- Entries carry F2's fields plus `place` and `type` (proposed: history, landmark, neighbourhood, community, geography, market).
- Q1 distribution in prep (extract-unit-specs, the existing one-per-site prep run, local-business-website.md:32-36): for each place, sibling pages get different entries spread across types, via one `inputs.area_facts[]` block on any unit whose real sections use area facts. In the consumer that is service pages, location pages, homepage and contact (C F3). Not restricted to one unit type, and no area section is added to pages that lack one (B F3).
  - location-page reads `area_facts[]` instead of the separate `location_details.neighborhoods/landmarks` lists (C F3).
  - Add `area_facts[].place` to the unflagged list at extract-unit-specs.md:194, or prep halts with CANONICAL_SOURCE_VIOLATION (C F5). Do not reuse the trade-only Step 2.6c (:199) (C F6).
  - Allocation is stored and reused across selected rewrites, so a rewrite never takes an entry an untouched sibling holds. Exhaustion is reported (B F5).
  - A page with no entry left uses the folder's own area text, no research (C F7).
- Q2-2a: the review step checks local outside numbers, dates and names against the page's assigned entries. Addresses, credentials, prices and service availability are checked against their business records, never an area entry (B F6). No new script. Proper-noun validation stays.
- Q4-4a: a few solid entries per place, no retrieval or clock cap, calls, time and tokens logged. A place with none goes to the operator. A failed facts pass keeps usable VOC, saves what is supported and never overwrites a good earlier record (B F6).
- Carry: location-page.md:58 "Emphasizes geographical entity vectors" is scope 2a text to remove (C F8).

Foreclosed: per-page research, fact pools outside LBW, a separate facts phase, a numbers script (2b), keeping facts only in the workspace (3b), a retrieval or clock cap (4b).

### Scope of these decisions in this leaf
- checks Q3-3a (all of it), Q4-4a.
- writer-model Q2-2a as amended by handoff-tests Q1-1a, and the plumbing bullet for this skill.
- voice-voc Q5-5a (approved text never changed, conflict noted to the operator).
- handoff-tests Q1-1a (all of it), Q2-2a only for "the pitch review takes `business_data_path`".
- fact-pool Q2-2a, only the rule that business claims are checked against business records. Assigned area entries are added to the LBW inputs by local-area-facts.

### Operator decision 2026-10-09, criterion 7 blocker
- Option 1 of the check.fix round 2 blocker is taken. Add one SKILL.md Step 4 line: a passage repeated on a sibling page is a concrete defect the review removes, never a taste note under Handoff Notes. That line is the code fix that permits reruns under the 2026-10-07 grant: one RB1 pin test, then one `--case record` run. The cheapest passing pin rule still picks the pin.
- If that record misses a plant with no new skill gap behind it, one more `--case record` run is allowed. A second such miss stops the leaf.
- Criterion 7 keeps its every-plant bar. The catch-rate threshold (option 2) is not taken.

### Operator decision 2026-10-09, round 3 blocker
- Option 1 is taken. The pin is claude-opus-5-5/medium by decision, overriding the cheapest-passing-pin rule for this leaf: sonnet/medium missed valid plants in P5, P7, R8 and R9, and one clean pin-test sample does not outweigh that. No new pin test is run. The pin move is the code change that permits a rerun under the 2026-10-07 grant.
- Up to two `--case record` runs at that pin. The first record that catches every valid plant is the one kept. If both miss, the leaf stops.

## Standing design

Installed path: /home/ivan/Work/infra/akrogon/skills/chart-issues/assets/standing-design.md

Interpretation shared by every leaf of this epic:
- No auth, no secrets, no .env values. The only outside operations are pinned `claude -p` runs on the operator's existing Claude Code login and, in the research leaves, read-only public review pages through blepsis. Both are proven (chart forks writer-model P2 and voice-voc P1).
- Self-made writing tests (operator 2026-10-07: "you need to instruct Claude inside of the handoffs to create tests for itself by spawning subagents that will be writing"): a leaf that changes a writer, reviewer, research or prep prompt spawns real runs and checks them itself. Spawn them with the existing `launchSkillSession` (`.claude/workflow/scripts/lib/session-trace.ts:197`), which runs `claude -p --model <pin> --effort <pin>` in a scratch consumer, records each Skill dispatch from hook captures and proves the child's model and effort with `checkChildTier` (:213). Build the scratch consumer the way `lib/satellite-replay-consumer.ts` does (git archive of the committed tree, injector rewrite, trust accepted). Do not use Agent-tool subagents for these runs: the akrogon claude harness forces them to Sonnet.
  - Child env drops `CLAUDE_CODE_SUBAGENT_MODEL`, `CLAUDE_CODE_SUBAGENT_MODEL_FORCE` and `CLAUDE_CODE_EFFORT_LEVEL` (as `run-batch-lane-trace.ts:491` does for effort).
  - One session per scratch consumer at a time, the session lease released between sessions (`run-batch-lane-trace.ts:613`, `session-lease.ts:182-193,233`). Concurrent runs each get their own consumer.
  - The scratch consumer's settings list every model the run uses in `availableModels` (`effort-guard.ts:128-130`).
  - Batch writers are proved through real batch-lane handoffs and slot dispatch, never as direct text (`pretool-skill.ts:217-228,327-330`).
- Invented projects: each scratch consumer is seeded from the chart fixtures at `/home/ivan/Work/infra/tamdoma/framework/issues/chart/client-voice-writing/fixtures/<lane>/`, copied into the consumer's `.spec/shared/business/` (and `prospect/` or `editorial-identity.json` where the lane has one). Every invented fact is marked FIXTURE. Real competitor reviews stay competitor-tagged and never stand for the fixture's own outcomes. Voice sources: website brand/voice.md, landing approved copy only, pitch the agency's brand/voice.md, satellite editorial_identity.
- A model-judged check (your own judgement of a spawned run) tests one known-acceptable and one known-unacceptable case and states what stays unproven. Judge meaning, voice and truth, never exact wording. Approved text is compared byte for byte.
- Chain rule: committed tests replay output recorded from one real run (capture command, source revision, date, pin), re-recorded, never hand-patched. A changed prompt always gets one fresh real run through its consumer and checks. No merge requires a live model run.
- Fail-first: a removed rule's test is deleted with its reason, a new behavior shows one deliberate break turning its test red.
- Scratch consumers, recordings that are not committed, and trust-store entries added for scratch consumers are removed at the end of the attempt, on success and on failure.

### Interpretation for this leaf
- Self-made test: the planted-error test above is the leaf's main model check. The four lanes' fixtures each hold one known-acceptable page (must pass untouched) and one page with plants (must be fixed). Unproven: defects nobody planted, and real client acceptance at lens-client-review.
- Slow run: the three-pin test is a live run. A bug found in another leaf's code is fixed in-branch only when no locked decision, feature or acceptance rule changes, with a fail-first test in the owning code. The final table must come from the final commit.

## Leaf architecture
Owned surfaces:
- The new skill folder under `.claude/skills/` and its tests.
- The review phase, its PCC rows and its handoff inputs in `local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`, `advertising-landing-page.md`, `client-pitch-presentation.md` (with its config JSON), and `seo/blueprints/satellite-network-v2.md`.
- `workflow/scripts/contracts-verify.ts` oracle row, `hooks/tests/skill-effort-pins.test.ts`, the phase-index-pinned tests, `blueprint-checkpoint-cadence.test.ts` where it lists phases.
- The spine test stage 5.

Exclusions: writer briefs (writing-brief leaves). Content-quality deletion and verify changes (copy-gates-cleanup). Area-fact inputs (local-area-facts).

Dependencies: website-writing-brief, landing-writing-brief, pitch-writing-brief, satellite-writing-brief. The review reads each lane's new writer brief as its rule, and the website review reads the `source_paths` list. (A)

## Writing chain spine

Spine command: `bun run hooks:selftest` (destination blocking check `selftest`). The spine test is `.claude/hooks/tests/client-voice-spine.test.ts`. The first stage-owning leaf to merge creates it. The blocking spine runs only stages whose owners have merged, chained on real or replayed output, and reports each unmerged stage as blocked, never passed. Stand-ins for unmerged stages run only in a separate diagnostic run that never counts as proof. Each stage owner puts its stage in the blocking spine and deletes the diagnostic stand-in it replaces. The spine is complete when all six stages run with no stand-in. (B)

| Stage | Owner leaves | Kind | Output consumed next |
|---|---|---|---|
| 1 research write gate | business-output-authority | script, real | business path write allowed or refused |
| 2 research | voc-research-step (default), local-area-facts (local) | model, replayed | `voc/research.md`, `facts/local.md` |
| 3 prep | website-writing-brief (voice whole, `source_paths`), voc-research-step (research in `source_paths`, empty stop), local-area-facts (`inputs.area_facts[]`), selected-page-rewrite (subset, provenance) | model replayed, scripts real | unit specs, batch handoffs |
| 4 write | website-, landing-, pitch-, satellite-writing-brief | model, replayed | pages |
| 5 review | copy-review-step | model, replayed | edited pages, edit log |
| 6 verify | copy-gates-cleanup | leaked-label and render-ready script real, test-verify run replayed | content-writing-verify result |

Rule owners: each lane's writer brief (leaves website-, landing-, pitch-, satellite-writing-brief) is the one definition of voice, truth and page job. The review step (copy-review-step) reads that brief as its lens and keeps no second copy. The leaked-label list is owned by copy-gates-cleanup in content-writing-verify.
