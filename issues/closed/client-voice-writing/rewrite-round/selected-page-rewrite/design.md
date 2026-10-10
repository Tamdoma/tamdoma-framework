# Design: selected-page-rewrite

## Binding decisions, verbatim

### From scope fork, Taken
Source: issues/chart/client-voice-writing/forks/scope.md

Operator 2026-10-07: "1a | 2a | 3a |" (round restated once on "elid").

- Q1-1a: all four lanes (website, landing, pitch, satellite) take the new stance. Each lane keeps its voice owner: client copy uses the shared business folder, satellites use their own `editorial_identity`. Satellite LLM-tic lists and substring rerolls are removed with the rest of the rule stock. Each lane gets its own acceptance run.
- Q2-2a: journey reference files lose their page-copy mechanics and "governs page copy" claims. Journey and usability analysis stays. A file left with only mechanics is deleted and its references repaired. Each leaf checks no file still carries the retired principle names.
- Q3-3a: a parallel rewrite-round issue covers a selected-page rewrite (`batch-lane.ts:90-109`), prep provenance (`extract-unit-specs.md` outputs), and complete rewrite inputs, proven by one real run through saved source, log, extraction and rendered values. Satellite persona mismatch (`prepare-briefs.ts:797` vs `page-kind-home.md:5-15`) goes with the satellite lane. Render fit and duplicate projection stay with composition-contract and hero-role-fields, the `.spec` Bash block with bash-guard-removal. Real component capacity may inform the writer as information, never as word budgets. fact-pool is blocked by the rewrite round.
- Reason: the operator's systems correction, remove the whole rule stock rather than one copy of it.

Foreclosed: website-only (1b), claim-only edit of reference files (2b), rules-only chart (3b).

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
- scope Q3-3a (all of it except the satellite persona mismatch, which belongs to satellite-writing-brief).
- fact-pool F8 only for the rewrite half: a rewrite reads what a create reads. local-area-facts proves its stored allocation survives a rewrite.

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
- Self-made test: criterion 5 is the leaf's model check. It uses write-batch at its own pin through the real batch lane and slot dispatch, not an Agent subagent.
- The run does not judge prose. It proves that the chosen inputs reach the page and nothing else moves.

## Leaf architecture
Owned surfaces:
- `.claude/skills/_shared/scripts/batch-lane.ts`, `batch-size-fit.ts` and their tests.
- `write-content/subroutines/prep/init-manifest.md`, the `outputs_written` provenance in `prep/extract-unit-specs.md` (outside the locked :200-226 range).
- `write-batch/SKILL.md` worker log section (:72).
- The rewrite route in the apply-change and extraction owners, only where a markdown-only change must reach the JSON.
- Spine stage 3 subset.

Exclusions: render fit and duplicate projection (composition-contract, hero-role-fields). The `.spec` Bash block (bash-guard-removal, closed). Component capacity is passed to the writer as information only, never as a word budget.

Dependencies: website-writing-brief. Its new writer prompt and `source_paths` are what the real rewrite run and the stage 3 subset record, so the recording is made once on the final prompt. Fields local-area-facts adds later reach rewrites through the shared item builder. (C)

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
