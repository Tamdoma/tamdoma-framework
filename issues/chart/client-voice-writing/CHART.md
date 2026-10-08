# Chart: client-voice-writing

## Destination
Framework writing lanes write from the client's voice (shared business folder) with Joanna Wiebe's voice-of-customer method, with no sentence-mechanics rules or style gates, while every structural contract other code reads keeps working and facts stay true at bounded cost.

## Territory
System model (stocks, flows, sensors, loops L1-L5): [slots/scope-merged.md](slots/scope-merged.md).
Merged map: [slots/map-merged.md](slots/map-merged.md) (A,B,C), rebuttals applied.

## Forks taken
- [Scope](forks/scope.md): all four lanes (website, landing, pitch, satellite), each with its own voice owner; reference files lose page-copy mechanics; parallel rewrite-round issue, owned fixes stay with their owners (1a 2a 3a)
- [Voice and customer words](forks/voice-voc.md): `info-gathering-research` step writes sourced customer quotes to the business folder, approved copy then voice.md with no caps, stop for the operator when evidence or voice is missing, approved text protected, browser connector for reviews with DataForSEO left open as a later integration (1a 2a 3a 4a 5a 7a 8a)
- [Checks](forks/checks.md): content-quality phase deleted, title names main concepts and entities persuasively, leaked labels kept, one review step after writing in all four lanes that fixes concrete defects in place (1a 2a 3a 4a)
- [Fact pool](forks/fact-pool.md): local website builds only, area facts gathered per place in the research step's local route and saved to the business folder, prep spreads different facts across sibling pages, review step checks them, no cap (1a 2a 3a 4a)
- [Writer model](forks/writer-model.md): writers stay Sonnet 5.5 high, research skill Opus 5.5 medium, reviewer starts Opus 5.5 medium and a one-off planted-error test picks its final pin (1a 2a 3a)
- [Handoff tests](forks/handoff-tests.md): leaves test themselves with pinned `claude -p` writing runs on invented projects, the agent picks the reviewer pin from scored planted defects, a pitch speaks in the agency's voice (1a 2a)

## Open forks
None.

## Fog
None.

## Writing chain spine

Spine command: `bun run hooks:selftest` (destination blocking check `selftest`). The spine test is `.claude/hooks/tests/client-voice-spine.test.ts`. The first stage-owning leaf to merge creates it. The blocking spine runs only stages whose owners have merged, chained on real or replayed output, and reports each unmerged stage as blocked, never passed. Stand-ins for unmerged stages run only in a separate diagnostic run that never counts as proof. Each stage owner puts its stage in the blocking spine and deletes the diagnostic stand-in it replaces. The spine is complete when all six stages run with no stand-in.

| Stage | Owner leaves | Kind | Output consumed next |
|---|---|---|---|
| 1 research write gate | business-output-authority | script, real | business path write allowed or refused |
| 2 research | voc-research-step (default), local-area-facts (local) | model, replayed | `voc/research.md`, `facts/local.md` |
| 3 prep | website-writing-brief (voice whole, `source_paths`), voc-research-step (research in `source_paths`, empty stop), local-area-facts (`inputs.area_facts[]`), selected-page-rewrite (subset, provenance) | model replayed, scripts real | unit specs, batch handoffs |
| 4 write | website-, landing-, pitch-, satellite-writing-brief | model, replayed | pages |
| 5 review | copy-review-step | model, replayed | edited pages, edit log |
| 6 verify | copy-gates-cleanup | leaked-label and render-ready script real, test-verify run replayed | content-writing-verify result |

Rule owners: each lane's writer brief (leaves website-, landing-, pitch-, satellite-writing-brief) is the one definition of voice, truth and page job. The review step (copy-review-step) reads that brief as its lens and keeps no second copy. The leaked-label list is owned by copy-gates-cleanup in content-writing-verify.

## Off route
- Tamdoma/tamdoma-framework#188: satellite drip cadence lacks inputs, reads the wrong config filename and emits template ideas. Functional breakage, not over-constraint (A,B,C).
- #187 R27: Astro config `.cjs` import and Cloudflare account record. Build and deploy, not writing (A,B,C).
- Tamdoma/tamdoma-framework#191: browser-path-policy blocks the agent's blepsis install. An install bug, not writing. Operator 2026-10-07: "2a". Workaround: the operator runs the install in their own shell.

Handoff review 2026-10-07, operator verbatim: "1 - no, not yet. Only when akrogon merges its per issue/epic model choosing feature, which is still in charting mode | 2a |". Waits on akrogon chart `leaf-seat-override` (/home/ivan/Work/infra/akrogon/issues/chart/leaf-seat-override). At resume, recheck forks/handoff-tests.md F2: its worker-model fork lets claude subagents follow their seat model, which removes the reason given for `claude -p` child runs.
Held 2026-10-07
Leaf review 2026-10-07: [B](slots/leaf-review-B.md) F1-F7 and [C](slots/leaf-review-C.md) F1-F9 applied, none held. Operator 2026-10-07: "you can hand it off and park it?". Parked at issues/parked/client-voice-writing until akrogon `leaf-seat-override` merges, then recheck forks/handoff-tests.md F2 and run `akrogon unpark client-voice-writing`.
Handed off 2026-10-07
