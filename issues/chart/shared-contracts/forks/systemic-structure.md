# Systemic structure

## Question
1. Should the shared causes get their own chart, or be fixed inside each bug's chart?
2. How should the code that writes a file and the code that reads it stay in agreement?
3. How should fake tools in tests stay honest?
4. When should a workflow check its inputs?
5. Should any chart boundaries change?

### Carries
- Operator 2026-10-10, verbatim: "you need to take the systems thinking approach to all of these problems. We want to fix these issues from a systemic level, even if it reuires a deeper die or dive or a bigger rewrite to make sure that everything works. Look at the stock and flow analysis of every problem and see whether the reinforcing loops are reinforcing bad behavior if we continue like this with the current system, or if the balancing loops are balancing from for wrong targets and are not optimizing the system."
- Locks touched elsewhere: verify-speed round 3 1a and round 4 2a (merge-gate), inline-effort-block fix-mechanism (script-lane-effort), satellite runbook.md:91 freeze (satellite-frozen-read).

## Findings
- Shared mechanisms X1-X6 with slot tags: [systems-merged](../slots/systems-merged.md). Rebuttals: [B](../slots/systems-rebuttal-B.md) F1-F4, [C](../slots/systems-rebuttal-C.md) R1-R7.
- Stock: consumer-side patches, 11 of 37 seeds report one (C). Reinforcing loop: patches raise update cost, updates are deferred, drift grows, more patches (A,C). Balancing loop with the wrong goal: tests converge on the author's fixture, not the real host (A,B,C).
- Research: Meadows "Leverage Points" (B, checked 2026-10-10): rules beat parameters. Sterman "Learning from Evidence in a Complex World" May 2005 pp. 1-2 (B, checked 2026-10-10): self-confirming evidence and delayed feedback.
- Q2: writers declare outputs (write-network-link-plan/SKILL.md:61-64), readers name files only in prose (test-audit-satellite-network/SKILL.md:56) (C R3). Registry file rejected as a second drifting stock (B; C withdrew).
- Q3: offline-cloudflare/index.ts:3-5 claims 4.54.0 answers whoami --json (C). Recordings cannot prove systemd parsing or restore (B F2). Scenarios choose conditions, recordings make stub answers true (C R7).
- Q4: validate-handoff-schema.ts:1004,1334 already blocks routes on internal values (B F1).
- Q5: #198 and #200 share run-schedule-install.ts:57,79 (C R6). C withdrew paths-cross-boundaries and the #208 leaf.

## Taken
2026-10-10, operator: "1a | 2a | 3a | 4a | 5a"

1. 1a: one `shared-contracts` chart builds the shared rules; each bug chart keeps its concrete fix and waits only on a rule it actually uses. Reason: closes the inflow once instead of per bug. Foreclosed: 1b per-chart only.
2. 2a: skills declare the files they read; contracts-verify pairs every writer output with its readers on one shared schema and fails before merge on a mismatch. Binding: no new registry file; the check reads declarations skills must already make. Foreclosed: 2b central registry, 2c round-trip tests only.
3. 3a: real reports choose test conditions; fakes of version-pinned outside tools replay recorded real answers keyed to the pin and re-recorded on a bump. Binding: what a recording cannot prove gets a real test at its owning chart. Foreclosed: 3b scenarios only, 3c recordings for every fixture.
4. 4a: check everything that exists outside the route before any real change, then each step's output before the next step consumes it. Binding: values created inside the route are checked only once they exist; diagnostic and note writes are not real changes. Foreclosed: 4b check all at step 1.
5. 5a: emdash-fleet-hosts splits into emdash-fleet-snapshot (#196 #197) and emdash-fleet-unattended (#198 #200); satellite-maintenance splits into satellite-current (#188) and satellite-frozen-read (#194). No merges. Foreclosed: 5b commerce merge, 5c keep 11.
