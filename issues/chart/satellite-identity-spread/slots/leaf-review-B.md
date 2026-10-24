# Slot B: draft leaf review

Disagreements only. Evidence read 2026-10-21. Draft paths below are under `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/4edc714f-fce7-4864-9676-58da71030dae/scratchpad/leaves/satellite-identity-spread/`.

## deployed-persona-keep

**F4 — The persona-changing operator replan path is not identified.** Criterion 4 promises to preserve that path, while the design leaves its distinction from update open. The cited “replanned-site” test actually opens an update cycle and requires byte-identical output. It does not demonstrate a persona-changing replan route. Settle the exact entry and preconditions before handoff, or narrow the criterion to the existing fresh/no-snapshot behavior. Do not leave an implementer to invent a bypass for deployed protection.

Evidence: **better-than-training**, `.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts:1215` onward opens an update cycle; `:1222` expects the same persona bytes. `network-plan.ts:90` `PlanCli` and `:1052` `main` expose config/control/artifact roots and timestamp, no replan selector. `_shared/scripts/site-draws.ts:668` `previewSiteDraws` obtains the snapshot when update mode is active. **operator contract**, draft `deployed-persona-keep/brief.md`, criterion 4, and `design.md`, final Open-for-plan item. These inspected entries do not establish the promised persona-changing route.

**F5 — Fixing a recorded identity in place also changes its reservation obligation.** The design mentions the identity-blacklist push but does not bind pre-reservation of identities belonging to affected snapshot-covered sites. Existing code pre-reserves only unaffected peers. If an earlier unfrozen site draws a later fixed site's recorded identity, retaining the later snapshot creates duplicate identity IDs. Require all fixed recorded identity IDs to be reserved before fresh identity draws, while preserving unchanged draws where possible. Add mixed fixed/fresh update evidence, including a trailing fixed site. This is needed for the preservation mechanism, independently of names.

Evidence: **better-than-training**, `network-plan.ts:591` `planSites`, pre-scan at `:636` skips affected sites, whereas `:801`–`:812` draws and appends identity IDs in config order. `generate-persona.ts:477` `selectEditorialIdentity` only knows its supplied blacklist. **operator contract**, draft deployed-persona-keep design changes affected sites from redraw to recorded persona. Existing reservation logic does not cover that new fixed-state category.

## sibling-name-distinct

**F6 — Missing dependency on deployed-persona-keep.** The brief promises snapshot-covered sites retain names, and its design explicitly excludes the staging mechanism because another leaf owns it. Yet `state.yaml` has `blocked-by: []`. Add `deployed-persona-keep`, as identity-topic-rewrite already does. Otherwise this leaf must deliver a criterion through code it excludes and may land naming behavior before deployed protection.

Evidence: **operator contract**, draft sibling-name-distinct brief criterion 4, design Exclusions, and state `blocked-by`; identity-topic-rewrite state declares the prerequisite. **better-than-training**, `network-plan.ts:801` `planSites` currently redraws affected personas, `:988` stages the redraw, and `:999` invokes `checkDrift`.

**F7 — Exhaustion is still an undefined outcome.** An attempt-index hash stream repeats candidates and does not establish that no acceptable candidate exists. The contract supplies neither a finite candidate traversal nor a retry budget and its meaning. It also does not define what name-allocation “have” measures under a pairwise clash rule. Settle whether failure means the candidate space is exhausted or a bounded search failed, define the bound/traversal and diagnostic quantities, and make criterion 6 reflect that distinction. Otherwise implementers must choose behavior that can refuse usable pools while calling them exhausted.

Evidence: **operator contract**, `forks/name-allocation.md` Question 1a and draft sibling-name-distinct design name-function item specify attempt labels but no exhaustion boundary; brief criterion 6 requires need/have. **better-than-training**, `generate-persona.ts:548` `renderBusinessName` samples several finite component arrays, while `build-pools.ts:733` `drawReport` prints preview failure need/have. Sharing the preview guarantees agreement between consumers, not correctness of the search's exhaustion claim.

No disagreement with the settled name-rule examples or allocation location.

## identity-topic-rewrite

No disagreement. Ownership covers the data rewrite and deterministic propagation evidence, and the preservation prerequisite is declared. Semantic review remains necessary for the three-niche criterion.
