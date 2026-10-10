# Design: copy-gates-cleanup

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

### From scope fork, Taken
Source: issues/chart/client-voice-writing/forks/scope.md

Operator 2026-10-07: "1a | 2a | 3a |" (round restated once on "elid").

- Q1-1a: all four lanes (website, landing, pitch, satellite) take the new stance. Each lane keeps its voice owner: client copy uses the shared business folder, satellites use their own `editorial_identity`. Satellite LLM-tic lists and substring rerolls are removed with the rest of the rule stock. Each lane gets its own acceptance run.
- Q2-2a: journey reference files lose their page-copy mechanics and "governs page copy" claims. Journey and usability analysis stays. A file left with only mechanics is deleted and its references repaired. Each leaf checks no file still carries the retired principle names.
- Q3-3a: a parallel rewrite-round issue covers a selected-page rewrite (`batch-lane.ts:90-109`), prep provenance (`extract-unit-specs.md` outputs), and complete rewrite inputs, proven by one real run through saved source, log, extraction and rendered values. Satellite persona mismatch (`prepare-briefs.ts:797` vs `page-kind-home.md:5-15`) goes with the satellite lane. Render fit and duplicate projection stay with composition-contract and hero-role-fields, the `.spec` Bash block with bash-guard-removal. Real component capacity may inform the writer as information, never as word budgets. fact-pool is blocked by the rewrite round.
- Reason: the operator's systems correction, remove the whole rule stock rather than one copy of it.

Foreclosed: website-only (1b), claim-only edit of reference files (2b), rules-only chart (3b).

### Scope of these decisions in this leaf
- checks: the "Agreed without a question" bullet (all of it), Q1-1a only for removing `WRITE_TITLE_KEYWORD_MISSING` and the substring check, Q2-2a (all of it). The title sentence belongs to the writing-brief leaves.
- scope Q1-1a: the rule stock is removed, not one copy of it.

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
- One model run: the recorded test-verify `content-writing-verify` run for spine stage 6. Its grant and proof match the other model leaves. Other fixtures are plain files under the leaf's test folders. (B,C)
- Fail-first: each moved check gets a failing fixture before the move and passes after. Each deleted gate gets a fixture that the old code failed and the new verify passes.
- `content-quality-check` is deleted only after gate-run-receipts delivers, because its criterion 4 assumes the phase keeps working. This leaf is blocked by it, so the criterion holds until then without an amendment.

## Leaf architecture
Owned surfaces:
- The three website blueprints' `content-quality-check` phase and PCC rows.
- `.claude/skills/test-content-quality/` (deleted).
- `.claude/skills/test-verify/` subroutines that `content-writing-verify` runs (blueprint :47, skill test-verify).
- `test-verify/subroutines/verify/content-writing-coverage.md`, `test-content-quality/scripts/render-ready-core.ts` (moved).
- `_shared/libraries/humanizer-validator/kit/rules/paragraph-structure.yaml` and the lane rule loading.
- `hooks/validation/validate-paragraph-rhythm.ts`, `hooks/index.ts`, `hooks/infrastructure/validation-profile.ts` and their tests, `hooks/checksums.json`.
- `_shared/scripts/gate-repairs.ts` and `hooks/tests/gate-repairs-adapter.test.ts`, `workflow/patterns.md`.
- `_shared/libraries/copywriting/joanna-wiebe-methodology.md` (delete) and `test-audit-journey-strategy/subroutines/phases/build-manifesto.md:32,37`. (B)
- `test-audit-deliverable` writing rule pack, `prep/extract-unit-specs.md:117,662-668`.

Exclusions: the writer briefs and title sentence (writing-brief leaves). The review phase (copy-review-step). Research exit checks (voc-research-step). `extract-unit-specs.md:200-226` and `units/service-page.md:184-198` are locked by composition-contract hero-role-fields, so this leaf does not edit them. `units/legal-page.md` mechanics belong to website-writing-brief. (A)

Dependencies: gate-run-receipts (repair-owners). copy-review-step (the review phase sits between finalize and verify and must exist before the quality phase leaves). (A)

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
