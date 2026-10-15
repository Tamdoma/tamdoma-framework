# Migration

## Question
Q3. Which existing sites get a separate favicon, and when: new renders only, explicit renderer upgrades, or every active v2 network?

## Findings
- Renderers are frozen per build unless explicitly upgraded (`render-sites.ts:145-157`, `freeze-renderer.ts:74-78`), so a source change alone reaches no existing network (B).
- Recorded 0.3.0 networks take only shutdown commands (`.claude/workspaces/seo/satellite-network/runbook.md:91`) and stay excluded (B rebuttal F3).
- A live site switching from logo-as-favicon is a visible change and a redeploy (C Q9).
- Round 3, 2026-10-13: [round3-merged](../slots/round3-merged.md) from [round3-B](../slots/round3-B.md), [round3-C](../slots/round3-C.md), rebuttals [B](../slots/round3-rebuttal-B.md), [C](../slots/round3-rebuttal-C.md).
- An upgrade is whole-renderer, so it brings every other change between the site's version and the target (`render-sites.ts:317-353`) (B,C).
- The audit is network-wide, so one unrecorded peer fails the whole network under Q1 1a (`render-sites.ts:606-627`) (B,C).
- Halted sites re-enter through resume. Handed-off sites have no known rebuild route. Tearing-down sites should not be rebuilt (B).

## Taken
Operator 2026-10-13: "3c".
- Q3 3c: only fresh sites render with the favicon renderer. Existing v2 sites keep their frozen renderer, and this chart migrates none of them and adds no inventory pass. 0.3.0 networks stay excluded. Consequence shown to the operator before answering: an existing network that later adds a site or content fails the Q1 1a check, because its old sites have no record. The existing explicit `renderer_upgrade` mechanism (`render-sites.ts:141-157`) stays the operator's route for such a network, outside this chart. Reason: operator choice, existing live sites are not touched by this work.
