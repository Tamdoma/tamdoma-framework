# Slot B rebuttal

## R1 — Q-cap still needs the operator decision

Merged line: `forks-merged.md:26`.

I retain removing the generated-prose maxima as the technical recommendation, but concede that the cross-chart rule reserves retiring this check to the operator. Moving the bound to fixed template text also removes the existing rendered-output check. It does not avoid that rule. No inspected reader establishes a need for the proposed replacement bound.

Evidence: `issues/chart/framework-update-clean/slots/sysmap-merged.md:94` says “Only the operator retires a check.” `.claude/skills/arch-define-entity/data/persona.schema.json:57` and `:62` bound rendered strings; `scripts/generate-persona.ts:427` and `:428` interpolate inputs before validation. The unbounded inputs enter at `:255`, and interpolation is at `:576`.

Exact change: record Q-cap as requiring operator authorization to retire the rendered maxima, with B recommending removal of both maxima while retaining meaningful-content validation. Do not introduce a fixed-template cap solely to describe retirement as relocation. Neither an arbitrary higher maximum nor truncation satisfies every currently valid input. Hold only this decision/leaf if authorization is absent.

## R2 — “Every failing site” overstates exact sequential parity

Merged line: `forks-merged.md:17`.

Evidence: `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts:901` passes earlier draws' record exclusions to the next site, then `:905` reserves the selected records. `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts:403` throws without producing a selection when capacity fails. Subsequent sites then have no actual preceding selection state to replay.

Exact change: report every independently checkable failure and the first failed dependent draw, marking later dependent draws uncomputed/blocked. After all page draws succeed, collect all page-level fit shortages. Do not invent allocations for a failed site or restart each later site against an undepleted pool and call that planner parity. This preserves useful diagnostics without promising nonexistent subsequent outcomes.

## R3 — The fit artifact needs an update producer

Merged lines: `forks-merged.md:16`, `:28`.

Research-produced fit covers the initial preview, but the merged leaf does not assign who supplies eligibility for appended pages or changed citation targets. Stale-evidence refusal alone leaves supported updates permanently blocked.

Evidence: `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts:1118` allocates citations to appended pages, and `:1130` applies dilutor swaps. `.claude/skills/write-satellite-publish-cadence/subroutines/mapping/suggest-new-article.md:3` produces new subjects/slugs. Its `subroutines/prep/load-approved-pools.md:15` already loads approved targets with topic and authority rationale, while `subroutines/mapping/suggest-dilutor-refresh.md:3` emits replacement candidates. These are separate inputs from the initial research preview.

Exact change: give dilutor-fit ownership of eligibility for appended pages and replacements, including the existing update judgment caller and its artifact/hash binding. Reuse the current approved-target evidence rather than create a second URL registry. Keep selection deterministic and remove cross-page exclusions on the append path too. Name the update producer before handoff, or explicitly leave update adoption outside this leaf with its existing behavior preserved and a separate owner. Do not require new fit evidence on updates while assigning no producer. Q-brand's adopted optional override and Q-replan's no-automatic-rewrite rule otherwise stand.

## R4 — Live proof machinery is not fully supplied by the cited recording

Merged lines: `forks-merged.md:16`, `:19`, `:21`, `:32`.

- **P1, dilutor-fit research judgment:** a ready case capture is missing. `.claude/workflow/scripts/run-satellite-live-replay.ts:1135` instructs its research session to replay the recorded observations through finalize, not perform the new fit judgment. Trial mode begins after research (`:152`). The existing `lib/session-trace.ts:248` launcher and `lib/satellite-replay-consumer.ts:234` consumer seeding are reusable machinery, but not a captured fit case. Assign a prerequisite to add the fit-stage capture using those helpers, with frozen candidate/page inputs, real judgment output, then real allocation/check consumption. Do not count replaying old observations as the new judgment.
- **P2, neutral-identities prep and writer:** `.claude/workflow/scripts/record-satellite-write-stage.ts:327` runs the real prep script, but `:329` writes chrome deterministically itself. It also places an already-authored persona (`:132`, `:322`), so it does not prove the changed persona producer or model-written chrome. The full `run-satellite-live-replay.ts` does run network-plan (`:1195`) and real prep judgment (`:1197`, `:1217`) before writing, but its entry seeds the fixed fixture (`:1107`). For the proposed non-trade case, use a prerequisite case adapter around that existing flow with `seedFixtureNetwork`'s `fixtureRoot` option (`lib/satellite-replay-consumer.ts:50`, `:239`), or name another existing complete capture. The single-site recorder remains suitable for the writer part after staging actual generated persona inputs. A complete non-trade prep-plus-writer capture is not presently named by the merge.
- **P3, hub-child-links writer:** existing full `.claude/workflow/scripts/run-satellite-live-replay.ts` can capture the network-plan → prep → writer → verify chain on its multi-type fixture. The smaller `record-satellite-write-stage.ts` can capture a topic_hub after adding an appropriate fixture page: it enumerates prep's batch handoffs (`:216`) rather than hard-coding units. Its current single-site seed is info_or_blog (`.claude/hooks/tests/fixtures/client-voice-spine/satellite-write/seed/artifact/site-1/03-ia/sitemap.json:4`), so do not claim that same capture covers topic_cluster. Choose the existing full replay for both kinds, or deliver case selection in the prerequisite adapter. The current recording's four units are not hub evidence (`recording/meta.json:32`).

Exact change: name these capture choices and any missing adapter prerequisite in the split before writing live done-criteria. Standing design `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md:10` forbids a product leaf extending machinery to prove itself. Fixture data changes alone do not require a new runner. Reuse the available launcher/consumer/recording paths and add only the missing case orchestration.
