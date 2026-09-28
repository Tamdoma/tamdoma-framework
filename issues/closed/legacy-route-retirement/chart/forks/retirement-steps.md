# What does retirement deliver now, and what waits for v2?

## Question
Q1 · What stops new legacy builds now: text only, or text plus a refusal in the tools?
Q2 · Is the migration tool built now in parallel, or only after live-replay passes?
Q3 · Who runs each network move?
Q4 · What proves a network has moved?
Q5 · Must update-replay (the deploy proof) also pass before real networks move?

### Carries
- [legacy-route](legacy-route.md) Taken 1a.
- satellite-update-loop Q40-44: renderer upgrades are explicit and pinned.
- Published routes must not be re-slugged (topical-page-planning findings).

## Findings
See ../slots/retirement-steps-merged.md (with rebuttal corrections) and the raw rounds retirement-steps-{A,B,C}.md.
Human prerequisite (operator): the full list of old networks, where each lives, and its ledger state. Blocks migration and deletion, not the Q1 change.

## Taken
Round 1 reply, 2026-09-28, operator (verbatim): "1 - The old way doesn't have to be even mentioned anymore because they won't know how to do the old work because we will completely overwrite it. | 2a | 3 - I don't understand. What do you mean by moving? Who is moving what and when? | 4 - Again, I don't know what moving means In this context. | 5 - In order to understand this question, I have to understand what do you mean by moving. Who is moving what and when. I thought that the old networks will still stay the same."
Not yet taken. The reply conflicts with legacy-route Taken ("move old networks to v2"). Clarification round follows.
Operator note, 2026-09-28 (verbatim): "The photos will be created manually for now." Recorded in renderer-nav-chrome/forks/v2-photos.md. It removes lost photos as a reason against moving old networks.
Round 2, 2026-09-28, operator: "A1, B1"
- QA-A1: the old networks are frozen as deployed. No migration to v2, no move tool, no move checks. They stay live, get no new content or fixes, and can still be shut down. Reason: they do not need changes, and a move costs days plus a new look. Supersedes the "move old networks to v2 once live-replay passes" part of legacy-route Taken 1a. The rest of that Taken stands.
- QB-B1: both old networks (my-aesthetic-doctor-2026-q3, hoboken-nj-aesthetics-2026-q3) are already live. No in-flight legacy build needs the tools.
- Q1 (round 1 reply, now taken with QA and QB): delete the legacy route completely now and remove every instruction that mentions it. Operator: "The old way doesn't have to be even mentioned anymore because they won't know how to do the old work because we will completely overwrite it."
- Q2 (2a) is moot and dropped with QA-A1. Q3, Q4 and Q5 are dropped with QA-A1.
- Open: QC, whether the shutdown path keeps working for frozen networks (decommission stage 1 deploys through dev-cf-pages-deploy, whose 0.3.0 preflight branch reads the anonymizer summary, `preflight/index.ts:44-55`).
- QC-C1, operator 2026-09-28: "c1". Keep only the legacy piece that decommission stage 1 needs to redeploy a frozen 0.3.0 site without its client link. Everything else of the legacy route is deleted and no instruction mentions it. Reason: a leaving client is handled by the normal shutdown tool. Foreclosed: total wipe with manual Cloudflare shutdown (C2).
- Finding at leaf-draft review, 2026-09-28 (B, verified by A): decommission stage 1 fails for every network, 0.3.0 and 0.4.0. `teardown-core.ts:262` defaults to `dev-cf-pages-deploy/scripts/run-per-site.ts`, the handoff it builds sends `mode: link-removal-only` (`teardown-core.ts:601`), and `deploy-core.ts:79` halts on anything but `deploy_mode: satellite`. The fixture suite expects that failure (`test/run-fixtures.ts:226`) and passes only through `peer-skill-mocks/deployer-mock.ts`. QC-C1 assumed a working shutdown.
- QD-O1, operator 2026-09-28: "o1". Repair decommission stage 1 first, for 0.3.0 and 0.4.0 networks, proven offline with fixture adapters for external effects. The legacy deletion waits for that repair and keeps only what the repair proves it needs. Reason: new networks need a working shutdown anyway, and it makes QC-C1 true. Foreclosed: delete first and repair later (O2), and dropping shutdown for frozen networks (O3). QC-C1 stands.
