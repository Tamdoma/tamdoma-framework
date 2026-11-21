# Rebuttal D: repair-loop-closure forks

Slot D, 2026-11-20. Disagreement only. Evidence is better-than-training (framework main 0fcd620852, inspected today) unless marked.

## Q1 1b: tag

- The data-cause half is B's, not mine. My map covered the checker cause only.
- I checked it and agree. `save()` in `.claude/skills/dev-build-astro/scripts/approved-page-data.js` copies extraction output to the `_approved/` mirror, so a direct `_approved` edit is lost on the next save.
- One change to the pick: "its upstream owner" is extraction, which this phase does not admit (`phaseAdmitsSkill`). Send a data cause to the same exit as an upstream producer (operator disposition, then Selected-page rewrite steps 3 to 5). Consequence otherwise: the exits paragraph gains a fifth exit with no dispatchable lane.

## Q1 1c: keep the concrete route

- Position: name `design-create-compositions` route `apply-change`. B's phase name can stay beside it.
- Evidence: lock #779 D2 already puts the admitting phase in the finding's evidence, so B's text adds nothing the lock lacks. The walk cannot re-enter `composition-maps` from render-verify (the lock rules out a rewind), and `phaseAdmitsSkill` refuses a blueprint-mode `design-compose-batch` here. A direct-mode route is the only entry the operator can dispatch. `design-create-compositions/SKILL.md` lists `apply-change: targeted/apply-change`.
- Consequence of the phase name alone: the disposition names a phase the operator cannot enter, and the finding returns on every gate rerun.
- Precision on my own pick: the tail is Selected-page rewrite steps 3 to 5 with `--units` set to the units whose composition changed. Step 3's selection sentence is keyed to writer pages. The command takes any unit ids.

## Q1 1e: one of my reasons was wrong, the rejection stands

- Correction: I wrote that emit does not know `repairs_with`. It can. `findings.json` carries `blueprint` and `route` (the phase name), both checked in `mapFindings`, and `gate-repairs.ts` already imports `resolveHandoffPhaseDetailed`.
- The rejection holds on a different fact. `emitRepairs` writes no file when `mapFindings` throws. An emit refusal for one unadmitted producer therefore blocks the admitted `dev-assemble-batch` repairs of the same run. The phase guard refuses only the unadmitted dispatch and lets the rest proceed.
- Consequence of A's refusal: one prose miss by the reviewer stops every repair in the round. Both guards cost one gate rerun. The phase guard already catches the failure (signposts 4a).

## Q2 mixed kinds: name the order

- B's fact holds. The comment in `batch-lane.ts` `repair` says a same-unit entry whose kind differs "stays unmerged and keeps tripping the partition rule".
- It is not created by #777. A custom page can already carry both kinds. #777 D2 makes it frequent.
- Position: the pick must say `failing_checks` first. The review judged the render that the script-check repair changes, so its findings can be stale after that repair.
- Consequence of leaving the order open: a parent that repairs `rendered_review` first has the worker edit against findings the next repair invalidates, and the round costs a third paid gate run.

## Q3 placement: I withdraw L6 from this chart

- Position: the re-record leaf belongs in browser-gate-cost, blocked by this chart's #777 and #779 leaves. The `finished-site-review.test.ts` expectation flip travels with it.
- Consequence of keeping it here: this chart cannot complete until a leaf of an unwritten chart exists.

## Q5: the exits paragraph has a dependency

- The "no dependency" line is right for the four locks. It does not cover the #772 paragraph, wherever it lands, including B's merged #778 plus #772 leaf.
- Evidence: the paragraph states that the rerun's `repairs: []` supersedes the failed batch record. On main `checkGateRule` still refuses that case with "carries failure_evidence and is neither superseded nor accepted".
- Consequence: landed before the #792 leaf, the runbook tells the parent a close will pass that main refuses. Either block the paragraph's leaf on the #792 leaf, or hold that one sentence for the #792 leaf to add.
