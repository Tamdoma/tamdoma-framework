# Seat B leaf review

## audit-ledger-seed

No disagreement.

## update-cycle-seed

- F1. `brief.md`, criterion 4: “A drifted all-terminal ledger with no open cycle halts NO_UPDATE_TARGET in init.” Qualify this as a ledger with non-empty cycle history whose last cycle is closed. As written it also covers the no-cycle ledger in the preceding sentence, requiring two different refusal codes for the same input. The Taken decision distinguishes those states. Evidence: BT, `issues/chart/satellite-binding-seed/forks/update-plan-seed.md`, Taken Q1; `.claude/skills/arch-plan-satellite-network/scripts/init.ts::runInit` currently checks hash drift before its all-terminal/open-cycle test.
- F2. `ISSUE.md` update-leaf summary and `update-cycle-seed/brief.md`, What: the broad promise to refuse identity, domain or deployed-page edits “before any write” exceeds both the criteria and the settled mechanism. Cadence may already have committed the open cycle before the plan refuses identity/domain changes. Within planning, existing deployed-page `PLAN_DRIFT` runs after persona temp generation and idea-decision ledger writes. State instead that identity/domain edits halt before the update plan's first mutation, except failed phase-log bookkeeping, while existing deployed-page drift protection remains. Do not require the implementer to add a new early drift system or cadence identity check. Evidence: BT, `.claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts::main` opens cycles through `updateNetworkLedger`; `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts::planSites` calls `generatePersona` and applies `applyIdeaDecisions` in pass 1, then `checkDrift` during pass 2 before final file replacement; `runPlan` appends a failed phase entry on refusal. Taken Q2 requires the earlier preflight specifically for identity and domain and retains existing `PLAN_DRIFT` for deployed pages.
