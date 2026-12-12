# Design: client-link-texts

## Binding decisions, verbatim

From issues/chart/satellite-client-links/forks/client-links.md `## Taken` (A's picks under Full autopilot, not operator words):

> 1a. Reason: signpost 1a, and the operator's "less code": the dilutor-fit judgment already sees the whole network, a fresh plan already requires its file and an update run already skips it. Branded text is the model's choice and always contains the client's real name; partial_match text is the model's choice; each with a reason. Naked stays the bare domain. Rank sites keep the client's name. The writer override (`effectiveClientAnchor`, `client_anchor_text`, `draftTextBySlug`) is deleted. Rejected: 1b (new file, gives a script-only step a writing job), 1c (finds it late; a text match would decide), a phrase pool, a config field.
>
> 2a lands before 1a: without it, 1a's texts would halt every live network's next update.

From issues/chart/verify-signal/forks/signposts.md `## Taken`, session direction:

> A's picks under Full autopilot, 2026-12-10, not operator words: 1a 2a 3a 4a.
>
> The session removes causes and closes dead reports first, and keeps settled rules unless their reason no longer applies. It gives up quick guard checks. Traps avoided: 1a growing stop-and-repair rounds; 2a re-sorting old noise; 3a undoing a fix by accident; 4a landing work through a false red.

Operator, 2026-12-10, every chart: "Can we use less code than needed, and can we actually remove redundant code that is causing these problems? Think about that first before cramming new code on."

Excluded here: the rest of that fork (2a) belongs to the client-link-target leaf; #1049 belongs to satellite-slug-cut.

Standing design: /home/ivan/.akrogon/releases/5d5312427a4438c717aaf3db9a46ff1bc753ec84/skills/chart-issues/assets/standing-design.md. Here: the words, and whether two sites may share them, are the model's choice. A script checks only that each listed site has words and a reason. No script compares the words with each other, and none checks that branded words hold the client's name: the instruction says it and the reviewing seat reads it. No paid run is bought to see a choice; what stays unproven is stated in the report.

## Held disagreements

- Not a decision, the decision stands: rank sites keep the client's name. B: a network with two or more review sites then still repeats the name, and #1018 names those sites; storing `client_name` on the link plan for the audit would let the words vary in about three lines. Unanswered by the operator.
- Not a decision, the decision stands: branded words may add a place or focus to the client's name. C: that is a keyword link, so the recorded anchor mix (`anchor_summary`, `anchor_distribution`) stops describing the real one. Unanswered by the operator.

## Leaf architecture

- Owned: `.claude/skills/arch-discover-providers/` `scripts/dilutor-fit.ts`, `schemas/dilutor-eligibility.schema.json`, `subroutines/finalize/dilutor-fit.md`, `evidenceVerdict` in `scripts/build-pools.ts`, `test/fit-helpers.ts`; `.claude/skills/arch-plan-satellite-network/` `scripts/dilutor-contract.ts`, `scripts/link-allocator.ts` (`anchorText`), `scripts/network-plan.ts` (fresh plan only), `anchor-allocation.md`; the override's removal in `.claude/skills/write-satellite-content/` (`content-weaver-contract.ts`, `assemble-page.ts`, `data/page-evidence.schema.json`) and `write-satellite-batch/SKILL.md`; `.claude/workflow/scripts/run-satellite-live-replay.ts` and `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`, which build a fresh plan's fit file by hand and need words in it. (B,C)
- Placements and types have one calculation. The planner builds its inputs inline in `planSites`, and `network-plan.ts` already imports the fit contract, so the two functions and that input step move to `link-allocator.ts`, where the preview and the planner both call them. (B,C) `build-pools.test.ts` configs carry no `anchor_distribution`; the test config gains one, the code gets no default. (B) Both follow from the config and the drawn pages, which the fit file's existing stale check already binds, so no new axis is needed.
- The field is optional in the schema. `dilutor-opener.ts` loads the same file on live networks for dilutor swaps, and `dilutor-fit --pages recorded` rebuilds it there. Only the plan page source and a fresh plan require the words: `--freeze` and `--check` in `dilutor-fit.ts` with `--pages plan`, `evidenceVerdict` for that source, and `planSites` when the plan is fresh. (B)
- A planned network that is not live yet redoes the fit step once. No fallback to the old words.
- The override's other caller is the recorded fixture script `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-review.ts`.
- `assertClientLinkSourceParity` has no caller outside tests, so it goes whole. (C)
- An old evidence draft that still holds `client_anchor_text` and is reused in a repair is refused at assembly (`EVIDENCE_SCHEMA_INVALID` names the field) and the writer removes it. Only assembly validates against that schema. No code strips it: #1018 found the field never set.
- The audit's home-text exemption in `link-payload-core.ts` stays: a live page may carry words its writer chose.
