# Leaf review B: area-facts-in-context, 2026-11-19

Disagreements only. Paths are under `/home/ivan/Work/infra/tamdoma/framework`. Tier `read` = I opened the cited lines today. `brief` and `design` mean the draft files under `issues/chart/area-facts-in-context/slots/leaf-drafts/`.

## area-facts-tied-to-topic (handed off after this review)

L1. Criterion 2 names a test file and the wrong command. Tier read.
- `brief.md:14` says "`hooks/tests/research-route.test.ts` still passes under `bun run framework:verify:cheap`".
- `framework:verify:cheap` runs no hook tests. Its only hook entry is `hooks:typecheck` (`package.json:183`). Hook tests run in `hooks:selftest` (`package.json:8`), which sits in `framework:verify:core` (`package.json:184`).
- The review brief also bans a criterion naming a test file or a merge_checks command.
- Change `brief.md:14` proof to: "Proof: the reviewing seat reads the diff; the input line `inputs.area_facts` is still in the file." Drop the test name and the command. The same fix applies to `design.md:39`'s last clause, which can keep the pin as a fact but should not read as the proof.

L2. "Named under Open" points at two different artifacts, and step 8 has no home for a removed row. Tier read.
- The writer's page has `## Handoff Notes` with Open (`.claude/skills/write-content/kit/contracts.md:335`). The review log has its own `## Handoff Notes` with Open (`.claude/skills/write-review-copy/SKILL.md:178-182`).
- `brief.md:15` and tie-rule Q3 say "with those rows named under Open" without saying which.
- Change `brief.md:15` to: "step 12 says an area topic left uncovered because its rows could not be tied, with those rows named under Open in the page's Handoff Notes, is not a brief miss", and add: "a row the reviewer removes under step 8 is named by id in that `## Edits` row's reason". Without the second clause a reviewer removal is a silent loss, which the design's first avoidance mechanism (`design.md:25`) forbids.

L3. The Open for the plan item in `design.md:44` can be settled now. Tier read.
- The render needs no committed handoff and no consumer workspace. `.claude/hooks/tests/website-writer-context.test.ts:62-93` writes a temp handoff with `/.spec/x/` paths and runs `inject-context.ts --render meta-batch-slot-1 <file>`.
- The recorded `05-s5-write-1/handoff.json` points at capture-consumer paths (`manifest_path: /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/manifest.yaml`), so it is the worse choice.
- The same test already proves the render carries `## Library: libraries/writer-brief.md` (`website-writer-context.test.ts:115-116`, agent tier). The library is injected whole, so the paragraph follows.
- Change `design.md:44`: replace the Open item with "Criterion 1's render is `inject-context.ts --render meta-batch-slot-1` on a temp handoff holding one `location-page` work item, shaped as `website-writer-context.test.ts` builds it. No consumer workspace. No new test: that file already proves the library reaches the render."

L4. `design.md:33` understates which recordings have a changed input, and criterion 4 does not ask for the reason that lets them be reused. Tier read.
- writer-brief is `context_loading.always` (`.claude/skills/write-content/SKILL.md:74`), so it is an input of every recorded write-content stage: prep, write, repair, refine and rewrite, in the website, ecommerce and local cases, and of every recorded website review.
- Standing design `:16` says an input whose effect is unknown is investigated, never silently reused. "Only S5 and S6 carry `area_facts`" is the result of that investigation for writer and review stages. It is not stated for the others.
- Change `brief.md:16` last clause to: "and lists each committed recording whose writer or review instructions this leaf changes, with whether its recorded specs carry `area_facts` and the reason it is reused (the paragraph and both lane lines act only on `area_facts` rows; prep stages write no copy) or named for the re-record".

L5. One more line in the owned file pushes the other way. Tier read.
- `.claude/skills/write-content/subroutines/units/location-page.md:58`: "Emphasizes local landmarks and service area details from the records."
- The leaf already edits this file (`:175`). Leaving `:58` tells the location writer to emphasize landmarks while § 5 says use them only when tied.
- Change `design.md:39`: add "and the purpose line `:58` drops 'Emphasizes local landmarks'" or record `:58` as a named exclusion with its owner (#721 rewrites the unit files). I prefer the exclusion, because #721 D4 and D7 remove these templates anyway and a wider edit here is churn. Either way it should not be silent.

L6. Cross-chart contract has no home outside this leaf. Tier read.
- `design.md:46` records the keep-it contract inside the leaf design, which closes with the leaf. writer-follows-spec's drafts will be planned from their own chart.
- Not a change to the leaf. The line belongs in this chart's CHART.md as well (my rebuttal X3). Check it is there before handoff.

None on: ownership, `issues/` (the leaf touches none), binding decisions' homes, criterion 3's decider, criterion 4's "who decides, on what evidence, where recorded".

## local-recording-tie-rerecord (waiting draft)

L7. Criterion 2 names a test file and the wrong command, same as L1. Tier read.
- `brief.md:14`: "`local-area-facts.test.ts` pass on the new recording under `bun run framework:verify:cheap`".
- Change to: "Every test that reads `local/recording/` passes on the new recording in the destination's full verify, with any expectation the new instructions make false deleted with its reason."

L8. Owned surfaces miss a consumer of the recording. Tier read.
- `.claude/hooks/tests/area-facts-allocation.test.ts:9-13` takes its inputs from this recording (the S3 facts file, the S4 spec names and unit types, and the S4 request). A capture from S1 reruns research on the live web, so those inputs change.
- `client-voice-spine.test.ts` local block reruns the allocator on the recorded S4 request (`:912`, agent tier).
- `design.md:13` names only "client-voice-spine or local-area-facts expectation".
- Change `design.md:13` to: "and any expectation, in any test that reads `local/recording/`, that the new recording makes false (today `client-voice-spine.test.ts`, `local-area-facts.test.ts`, `area-facts-allocation.test.ts`)".

L9. The drop rule drops the model-choice read with the draft. Tier read.
- `design.md:17`: if place-pages' recapture lands after the first leaf, "that run is the re-record and this draft is not handed off".
- Criterion 3 (the reviewing seat reads S5 and S6 for ties) then has no owner. place-pages' leaf reads its recapture for allocation (`issues/chart/place-pages/slots/leaf-drafts/area-facts-follow-the-place/brief.md:40`), not for ties.
- Change `design.md:17` to add: "In that case criterion 3 still runs, as a $0 read of the recording place-pages committed, by this door before the chart closes, recorded in forks/tie-rule.md." Standing design `:11` allows the read on "a recording it already has".

L10. S6's plant is itself a standalone area sentence, and the brief does not say what the read expects of it. Tier read.
- The capture appends a restated row statement with a shifted year to a page section (`.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-local.ts:466-474,512-515`).
- Under the new step 8 a reviewer may correct the year and tie it, or remove it. Both pass the existing replay (`.claude/hooks/tests/local-area-facts.test.ts:79-86`), so no expectation becomes false. Good.
- Change `brief.md:15`: add "The planted area sentence counts as a used row for this read: the seat records whether review tied it or removed it." Otherwise the one sentence built to be standalone is outside the read.

L11. Small number. `design.md:15` says "$8.55 across 7 sessions". The seven `total_cost_usd` values in `local/recording/meta.json` sum to $8.57 (computed today). Use the figure the file gives.

None on: the grant's shape, the serial-order reason, blocked-by, the bound of one invocation.

## Summary

- Must fix before handoff: L1 (wrong command, banned form), L2 (which Open, and removed rows), L3 (settles the Open item).
- Should fix: L4, L5, L6.
- Waiting draft: L7 to L11, none blocks today's handoff.
