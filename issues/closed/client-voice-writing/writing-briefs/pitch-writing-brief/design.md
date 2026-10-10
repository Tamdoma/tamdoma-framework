# Design: pitch-writing-brief

## Binding decisions, verbatim

### From scope fork, Taken
Source: issues/chart/client-voice-writing/forks/scope.md

Operator 2026-10-07: "1a | 2a | 3a |" (round restated once on "elid").

- Q1-1a: all four lanes (website, landing, pitch, satellite) take the new stance. Each lane keeps its voice owner: client copy uses the shared business folder, satellites use their own `editorial_identity`. Satellite LLM-tic lists and substring rerolls are removed with the rest of the rule stock. Each lane gets its own acceptance run.
- Q2-2a: journey reference files lose their page-copy mechanics and "governs page copy" claims. Journey and usability analysis stays. A file left with only mechanics is deleted and its references repaired. Each leaf checks no file still carries the retired principle names.
- Q3-3a: a parallel rewrite-round issue covers a selected-page rewrite (`batch-lane.ts:90-109`), prep provenance (`extract-unit-specs.md` outputs), and complete rewrite inputs, proven by one real run through saved source, log, extraction and rendered values. Satellite persona mismatch (`prepare-briefs.ts:797` vs `page-kind-home.md:5-15`) goes with the satellite lane. Render fit and duplicate projection stay with composition-contract and hero-role-fields, the `.spec` Bash block with bash-guard-removal. Real component capacity may inform the writer as information, never as word budgets. fact-pool is blocked by the rewrite round.
- Reason: the operator's systems correction, remove the whole rule stock rather than one copy of it.

Foreclosed: website-only (1b), claim-only edit of reference files (2b), rules-only chart (3b).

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

### From writer-model fork, Taken
Source: issues/chart/client-voice-writing/forks/writer-model.md

Operator 2026-10-07, verbatim: "1a | 2a | 3a |". Restated once ("elid").

- Q1-1a: the six page writers keep claude-sonnet-5-5/high (write-content, write-batch, write-draft-landing-copy, write-draft-pitch-copy, write-satellite-content, write-satellite-batch). No pin, slot-group or oracle change for them. No prep/batch split.
- Q2-2a: the review skill starts at claude-opus-5-5/medium. Before its pin is final, the review leaf runs one planted-error test: a few draft pages with known defects (unsupported claim, source-context error, repeated sibling passage, approved-text conflict) beside clean passages, copied to scratch, reviewed separately by Opus 5.5 medium, Opus 5.5 high and Sonnet 5.5 medium. The agent picks from scored results, amended by handoff-tests Q1-1a. The pin is the cheapest one that catches the planted defects without damaging clean or approved text, with actual tokens and wall time recorded. The packet is discarded and never becomes a repo test or a client artifact (B F11-F14, C R1). The rewrite run's review log is later evidence, never sufficient on its own (B R3).
- Q3-3a: the research skill pins claude-opus-5-5/medium.
- Plumbing: oracle rows with basis operator-2026-10-07 for both new skills, pin-test counts set once for research and review added and test-content-quality removed, real model and effort proved from runtime receipts (F6).

Foreclosed: Opus writers (1b), reviewer pinned without a test (2b, 2c), Sonnet research (3b).

### Scope of these decisions in this leaf
- scope 1a (pitch lane). voice-voc "Agreed without a question", Q3-3a, Q4-4a, with the amendment that a pitch's business folder is the speaking agency's. handoff-tests Q2-2a (all of it). writer-model Q1-1a (stays claude-sonnet-5-5/high).
- Excluded: the pitch-copy-review phase and its reading of `business_data_path` (copy-review-step). Slide titles stay outline work, untouched (checks Q1-1a).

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
- Self-made test: spawn a real pitch run on the pitch fixture (agency Northgate Studio in `business/`, prospect Hollow Brook Physical Therapy in `prospect/`). Acceptable case: the pitch speaks as Northgate to the clinic, in Northgate's voice.md tone, and names only sourced facts about both. Unacceptable case: a planted draft written in the clinic's own voice ("At Hollow Brook we...") is rejected by your check. Unproven: how a real prospect reacts.

## Leaf architecture
Owned surfaces: `.claude/skills/write-draft-pitch-copy/SKILL.md` (inputs, libraries, process steps 1, 1.5, 4), `kit/quickref.md`; `.claude/skills/dev-create-pitch/` SKILL.md startup (:139) and `subroutines/composition/draft-pitch-outline.md`, `subroutines/prep/discover-pitch-sources.md`; `.claude/workspaces/pitch/schemas/pitch-outline.schema.json` and `blueprints/client-pitch-presentation-config.json`; `.claude/workspaces/pitch/blueprints/client-pitch-presentation.md` phase inputs; the spine test stage 4 pitch case.

Exclusions: pitch-copy-review (copy-review-step). `joanna-wiebe-methodology.md` is unbound here and deleted by copy-gates-cleanup. (B)

Dependencies: none.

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
