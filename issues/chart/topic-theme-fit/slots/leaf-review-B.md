# Leaf review B: disagreements

## F1. topic-stock-contract: planner criteria precede their wiring

File and section: `topic-stock-contract/brief.md`, `## Done-criteria` 1 and 2; `topic-stock-contract/design.md`, `## Leaf architecture`, Consumers of changed state.

Wrong: criteria 1 and 2 require an owned-stock `network-plan` result, but the design expressly leaves `runPlan` and `planSites` calling `previewSiteDraws` without ownership and behaving as today. The frozen-file load belongs to the dependent theme-owned-research-plan leaf. There is no input through which the first leaf's real planner receives its supplied ownership.

Evidence: the two draft sections above and `theme-owned-research-plan/design.md`, `## Leaf architecture`, owned `previewSiteDraws` load (draft-contract tier, read 2026-11-13). `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts`, `PlanCli` and `planSites`: the CLI has no ownership input and the preview call supplies config, hash, artifact root, ledger and live status only (local-code tier, HEAD 7f6b9be9a4, read 2026-11-13).

Exact change: in the first leaf's criterion 1, require the real pool build and explicitly supplied shared preview, and remove `network-plan`. In criterion 2 require byte-identical shared draw results under reordered ownership lists. Add the positive planner result and planner order-invariance result to theme-owned-research-plan's criteria, where loading frozen ownership is owned. Keep the first leaf's explicit-input architecture.

## F2. topic-stock-contract: unchanged-output criterion conflicts with richer failures

File and section: `topic-stock-contract/brief.md`, `## Done-criteria` 5.

Wrong: “the same output as before the leaf” includes failures, but criterion 4 deliberately changes the pool build's printed failures. The extra requirement that existing suites stay green with unchanged expectations also makes a test expectation part of acceptance, even when that expectation describes the diagnostic being changed.

Evidence: this draft's criteria 4 and 5 (draft-contract tier, read 2026-11-13); `.claude/skills/arch-discover-providers/scripts/build-pools.ts`, `drawReport`, and `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts`, `assertPoolSize` and `buildPages`, currently omit parts of the required site/kind/need/have projection (local-code tier, HEAD 7f6b9be9a4, read 2026-11-13). `/home/ivan/.claude/skills/chart-issues/assets/shapes.md`, `## Preflight and validation`, requires observable results rather than assertions or repo-health claims outside ownership (contract-rule tier, read 2026-11-13).

Exact change: replace criterion 5 with: “Without supplied ownership, successful pool builds, shared draws and plans preserve their previous output. Failed draws retain their refusal codes and gain the site, page kind, need and count on hand required by criterion 4.” Put running the existing suites in the design's validation guidance, permitting expectations to change only for these intended diagnostics.

## F3. theme-owned-research-plan: check the bound ownership, not raw judgments

File and section: `theme-owned-research-plan/brief.md`, `## Done-criteria` 2; `theme-owned-research-plan/design.md`, `## Leaf architecture`, `build-pools.ts --check`.

Wrong: the criterion names the judgments file as missing or made for other stock. The raw judgments row shape has no stock binding. The frozen `pools/topic-ownership.json` carries that binding. A matching frozen record should not become unusable merely because its raw construction input is absent, and unchanged raw ids cannot reveal that their source stock changed.

Evidence: `issues/chart/topic-theme-fit/forks/fit.md`, `## Taken`, B2 and B3; `topic-stock-contract/brief.md`, `## What`, separates raw judgments input from the hash-bound frozen artifact (binding-decision and draft-contract tiers, read 2026-11-13). `.claude/skills/_shared/libraries/artifact-contract.ts`, `loadJsonArtifact`, is the existing loader boundary for the consumed artifact (local-code tier, HEAD 7f6b9be9a4, read 2026-11-13).

Exact change: criterion 2 and the design must name the frozen ownership record: missing or stale `pools/topic-ownership.json` returns exit 4; a matching frozen ownership passes the ownership check, with exit 0 once the other existing research checks pass. The raw judgments file is required when building or re-freezing ownership, not merely when checking an already frozen record.

## F4. theme-owned-research-plan: the trust-store effect exceeds the recorded grant

File and section: `theme-owned-research-plan/readiness.yaml`, `grants`, fixtures and effects; `theme-owned-research-plan/brief.md`, `## What`, recorder; `slots/handoff-review.md`, Grant and `## Taken`.

Wrong: the draft grants itself a temporary write and cleanup in `~/.claude.json`. The operation put to the operator limited file writes to the leaf worktree's test fixtures. The handoff review was answered by A, so it does not supply the missing operator approval for this larger effect. Cleanup does not remove the initial scope mismatch.

Evidence: `issues/chart/topic-theme-fit/forks/shortage-and-recording.md`, `## Findings`, Question 3's named call, Effects, and `## Taken`, operator answer 3a (operator-approval tier, 2026-11-13). `.claude/workflow/scripts/lib/satellite-replay-consumer.ts`, `createReplayConsumer`, calls `acceptConsumerTrust`, so this is a real transitive write (local-code tier, HEAD 7f6b9be9a4, read 2026-11-13). `/home/ivan/.claude/skills/chart-issues/SKILL.md`, `## Take`, says a field not put to the operator is not approved and larger effects need new approval (contract-rule tier, read 2026-11-13). Form-delivery's `forks/signposts.md`, `## Needs`, N10 asks about a different, fixed humanizer capture trust entry, not this topic recorder's entry (pending-approval record tier, read 2026-11-13).

Exact change: record this temporary topic-recorder trust entry and its removal as a separate unmet operator approval before handoff, then cite the operator's actual answer in readiness.yaml when supplied. A's handoff answer and the humanizer N10 trust question must not be cited as covering it.

## F5. all three leaves: the pre-existing-part proof links are incomplete

File and section: each `readiness.yaml`, `proofs`; `slots/handoff-review.md`, Pre-existing parts per criterion.

Wrong: topic-stock-contract and predeploy-topic-stock-refresh have empty proof lists. The research leaf links external-operation proofs but not the other existing parts its criteria consume. The handoff additionally claims the current planner/anatomy/pool suite result is in shortage-and-recording.md `F-HEAD`, but that record does not exist. Existing code and an intended own-test are not evidence of the claimed successful invocation.

Evidence: the draft readiness files and handoff's topic-stock-contract criterion-5 line (draft-contract tier, read 2026-11-13); `issues/chart/topic-theme-fit/forks/shortage-and-recording.md`, `## Findings` and `## Taken`, contain no F-HEAD observation (chart-record tier, checked 2026-11-13). `/home/ivan/.claude/skills/chart-issues/assets/shapes.md`, `## Preflight and validation`, and `/home/ivan/.claude/skills/chart-issues/SKILL.md`, `## Take`, require recorded observations of the pre-existing key parts and links from readiness proofs (contract-rule tier, read 2026-11-13).

Exact change: replace the missing F-HEAD reference with an actual recorded result, and link each leaf's consumed pre-existing parts to the smallest existing invocation that reached them, including the predeploy walk/freshness path and fixture restore path. Run only observations still missing, record their command, inputs, revision/date, result and limits in the fork, then reference those records from the affected readiness files and handoff. Keep the already stated N10 budget-stop hold.
