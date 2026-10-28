# Leaf draft review, slot B

## brief.md

F1. Done-criterion 1 requires unaffected states to stay byte-identical without limiting the mutation to a state-exclusive input. The prerequisite key also binds shared network configuration, renderer version and lighthouse version. A shared input change must invalidate every affected state. State that distinction so selective capture cannot pass by preserving stale recordings.

Evidence tier: handed-off dependency contract. Source: `issues/open/merge-verify-time/chain-evidence-capture/design.md`, Leaf architecture, Evidence key contents; draft `brief.md`, Done-criteria 1. Date: 2026-10-28.

F2. No done-criterion protects the merge-time gains. Criterion 2 can pass even if the new cheap-stage member adds substantial serial stage time. The design asks only to measure that cost. Add a measurable acceptance condition against the delivered baseline, with a stop condition if the proposed check cannot preserve it.

Evidence tier: binding operator decision and handed-off dependency contract. Sources: `issues/chart/verify-time-tradeoffs/INTAKE.md`, Source: operator 2026-10-28 (1); `CHART.md`, Destination; `issues/open/merge-verify-time/verify-lane-balance/brief.md`, Done-criteria 1 and 3; draft `design.md`, Open for the plan. Date: 2026-10-28.

## design.md

F3. Chromium enforcement has no capture-invalidation rule. The dependency's shared evidence key binds renderer and lighthouse versions, not Chromium. After a playwright-core upgrade changes only the Chromium revision, replay must refuse, but capture's stated selection rule can skip every state because their keys still match. Updating only the manifest revision would relabel old recordings. Define Chromium revision as an invalidator for every affected state in the shared rule and require the capture command to repair that mismatch through real capture.

Evidence tier: binding operator decision and handed-off dependency contract. Sources: `issues/chart/verify-time-tradeoffs/forks/tradeoffs.md`, Taken D2; `issues/open/merge-verify-time/chain-evidence-capture/design.md`, Leaf architecture, Evidence key contents; draft `brief.md`, What 1 and 3, Done-criteria 4; draft `design.md`, Writer and checker share one rule. Date: 2026-10-28.

F4. The cheap check's input construction remains an unresolved architecture choice. The existing repaired-state executor requires a build record, runs the negative rendered-review leg, copies the repair package, then calls `chainRunBuild` again. Running the existing pre-render step list alone therefore does not reach that state. Hashing committed sources instead is not established as equivalent to the dependency's key over the audited render's inputs. Choose the state-construction/keying approach and name its owned surface before handoff, including how all three consumers use the same inputs without rendering in the cheap check. The declared ownership currently gives the runner only a Chromium comparison, while the dependency does not promise a render-free state constructor.

Evidence tier: live code and handed-off dependency contract. Sources: `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`, homepage chain, `execChainVarietyReview` and `chainRunBuild`; `issues/open/merge-verify-time/chain-recorded-audit/design.md`, Leaf architecture; draft `design.md`, Owned surfaces and Open for the plan. Date: 2026-10-28.

## readiness.yaml

none
