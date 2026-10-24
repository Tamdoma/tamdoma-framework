# Slot B: implementer review of the hosting-inventory leaf draft

Do not open any `.env*` file, do not read /home/ivan/Downloads/accounts.csv values, and avoid `.spec/orchestrator`.

Context: forks/hosting-assignment.md (Taken, Operator answer 2026-10-18, Operator answers 2026-10-19, Proof records, Permanent database), slots/ledger-merged.md, slots/ledger-rebuttal-B.md (your R1-R3). frozen-assignment has merged (issues/closed/satellite-hosting-assignment/frozen-assignment/). The operator answered 2026-10-19 that the sheet lists satellite sites only and approved the permanent database, which now exists.

Draft: slots/hosting-inventory-draft/ (ISSUE.md, hosting-inventory/brief.md, design.md, readiness.yaml, state.yaml).

Review it as the implementer against the code on origin/main: .claude/skills/arch-plan-satellite-network/scripts/init.ts, .claude/skills/_shared/libraries/cf-transport/, .claude/skills/admin-satellite-network-decommission/scripts/run-delete-worker.ts, the pool schema in .claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json, purchase approval and the deploy picker. Check in particular: the sheet-as-legacy choice replacing item 15, the scoring and guard SQL in one batch within D1 limits, the network_key at decommission time, whether init can reach the ledger in its tests and runs, and anything an implementer would have to guess.

Write to the return file numbered findings F1.. each with evidence (file:line) and the exact fix, or `agree` alone.
