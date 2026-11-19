# Rebuttal E: satellite-build-blockers

Against map-merged.md, checked 2026-11-18. My map is map-E.md (sections cited as E-S1, E-P4 and so on).

## Tags citing lines E did not write

- Reproduction #689: "intended and tested in blepsis (A,B,D,E)". E-M3 cited documented intent only (blepsis `issues/closed/hidden-tabs/headless-default/brief.md:10`). E made no tested claim.
- Mechanism #689: "connector doc teaches `blepsis list_tabs` as step 1 (Typical flow) (B,C,D,E)". E-S4 wrote only the false `:223` claim and the dead `chrome_not_found` rows. The Typical flow point is not in map-E.
- Systems: "Three lessons name the same guard (`learnings/LESSONS.md:46,231,239`) (D,E)". E-S1 cited 231 and 239 only. Line 46 appears in my /tmp finding file, not in map-E.
- Systems: "Existing fixtures have one site per type (D,E)". E-P1 made a different claim with different evidence: `markDeployed` writes no snapshot (`network-plan.test.ts:452-465`), snapshot tests affect all sites (`:1936-2011`) or use a record-free peer (`:489-493`).
- Systems: "autoMode denies `blepsis quit` (C,E)". E-M3 wrote that ownership is unprovable from the pin and the only exit is the operator. E made no autoMode claim.
- Systems: "the only remedy withdraws the source network-wide (#706) (C,D,E)". E-F1 wrote that #706 needs an attestation input against the #313 no-bypass lock. E did not state a withdraw remedy.
- Q1 1a: "its ids seed exclusions for later affected sites". E-D1 O3 said emit the recorded sitemap verbatim and draw only where none exists. The seeding detail is new in the merge. No objection to the substance.
- Q1 Differ: "pools are frozen after plan (`network-plan.ts:1194-1198`)" tagged (A,C,D,E). E argued a deployed page set is authoritative (E-D1 O3, E-S1) and never cited a pool freeze. I have not verified `network-plan.ts:1194-1198` and would not rest 1a on it.
- Pitfalls: "plus a local_qa pair (A,B,D,E)". E-P1 asked for snapshot plus affected site plus trailing record-bearing peer. E proved the QA mechanism (E-M2) but did not name a local_qa pair test. It should be added, it is just not my line.

## One tag that reverses my map

- Q3 3a: "the identity test stays as the loopback proof with its 'runtime default' wording corrected (A,B,C,D,E)". E-P4 said the identity test stays unchanged. Correction of my own line: once Accept is added, the test comment claiming a runtime-default identity is false, so the wording must change. What stays unchanged is the assertion set (equal header sets, UA not Mozilla, `.claude/skills/test-audit-satellite-network/test/dilutor-probe-identity.test.ts:78-107`). The merge is right on substance and wrong that E wrote it.

## Picks I challenge

- Q2 2a, if picked: instruction order is the failure mode, not a fix for it. Intake evidence is 2 of 2 halts without the extra handoff sentence and 1 of 1 pass with it. 2a also leaves the dead-end recovery in place, because `search-providers.md:16` still forbids quitting a browser the invocation caused through a probe, and it leaves the other list-first probe sites mutating the singleton (E-F3). A never-launching status op removes op order as an input for every caller.
- Q3 3a, C additions only: `application/xml;q=0.9` and pre-pass URL dedup are bundled into the option I support. The Accept string in 3a without the xml token is the one with evidence (intake #695: tests 19 of 19 in the consumer with that exact value). The xml token has no evidence and changes the shared identity again. Dedup is a different mechanism and a separate leaf under signpost 7a, not part of this one.

## What I defend, one line per question

- Q1: 1a. A recorded-covered site does not redraw, because every field already moved to replay (E-S1) and records plus QA are the last redraw inputs left.
- Q2: 2c. Blepsis ships a status op that cannot launch, then the framework repoints probes and permits quitting a probe-caused browser (E-D2).
- Q3: 3a without C additions. One shared constant with the evidence-backed Accept value, runtime-default UA, identity test assertions unchanged (E-D3, E-P4 corrected above).
