# Merged territory map: #39-#66 (HEAD 58f525efb)

Sources: map-A.md (A, plus three A verification subagents and one Fable 5.1 systemic review, tagged (A)), map-B.md (B). Tags: (A), (B), (both).

## Already delivered at HEAD
- #40.2 anatomy skill wiring: 284c26f9c. (both)
- #42.2 audit build root: 48f4dcf0e. (both)
- #58 fictional clinics/reviewers: provider-pools deleted 284c26f9c; Review/Person forbidden 39d899a1a. Residual refusal is not reproducible at HEAD. (both) B: do not carry. A: operator decides close.
- #60 Blocker B carrier hashing: 9833a99c5. (both)
- #64 kind enum: e75bc9a61. Voice appendix live. (both)
- #50.2 reviewer draw removed. (both)
- #44 premise: ClientRouter banned (astro-mpa-default). Residual: anonymizer halts on dynamic JS. (both)
- #49 halt code: 2de8cd4c5. file:// transport live. (both)
- #63 f1 layout-plan wiring: retired by operator 2026-09-22; restoring it is foreclosed. (both)

## Locks the intake presses on
- L1 ownership.md:10 (2026-09-21) top-level ownership; #45/#66 reopen. (both)
- L2 layout-plan-fate.md (2026-09-22) structural gate "stays as is"; #63 f2 reopens. (both)
- L3 satellite-network-operations CHART.md:25 "operator-ds fixed"; #62 shows undispatchable. (both)
- L4 hooks-reports-import bash-scan-crash.md:12 crash-only repair, interpreter policy retained; #43 is a missing regression inside it. (B)
- L5 skill-fork-lifecycle completion-contract.md:25, batch-concurrency.md:70. (B)
- L6 astro-mpa-default route-model.md:19 MPA-only. (B)

## Systemic causes
- S1 Adjacent-phase contracts are declared, never executed. validate-handoff-schema checks shape/existence (:777,1093,1163), contracts:verify checks paths (contracts-verify.ts:503-524), no fixture network exists. Explains #40.1 #42.1 #42.3 #46 #49 #52 #53 #59 #61 #64v #65 #41. (A) B names the same need as FOG1 "same-HEAD replay" and DEP2/3 end-to-end proof. (both on the need; A for a checked-in fixture run)
- S2 Satellite build has no contract: dev-build-astro scope satellite improvises ("authored-in-build"), so no markers, no manifest, no carrier classes, one shared template, one 404. #63 #65 #60A #41 #53. (both) B: adapter to current build (rec) or distinct route. A(Fable): deterministic satellite renderer replacing dev-build-astro for this blueprint.
- S3 Vocabularies copied per skill: archetypes x2, site_id x2, voice_seed x2, page kinds x4. #40.1 #61 #64v #39. (A) B: one authority per interface (D2-Q2, D4-Q2). (both)
- S4 Vertical data is hvac/phoenix only. #39 #40.3 #46 #47. (both) B+A: per-network frozen vocabulary artifact validated before dispatch.
- S5 One skill completion advances one phase; satellite dispatches N per phase. #48 #51 #50 divergence. (both) B: aggregate owner advances when all units terminal. A(Fable): per-site loop inside one dispatch for script-backed phases.
- S6 Bash guard classifies by text, trusts only bun/node; framework ships .sh against its own TS rule. #43 #56 #55. (both) A+Fable: port helper to .ts. B: recognise helper (rec) or port.
- S7 Updater ownership by top-level name. #45 #66. (both) A+Fable: per-file (ls-tree -r). B: move consumer state out (rec) or per-file.

## Disagreements carried to rounds
- G1 #41 404: B exclude operational pages from editorial overlap. A: per-site 404 from persona; identical 404 is itself a footprint.
- G2 #62: B move generated operator DS to consumer spec namespace. A: ship prebuilt/static tokens; delete the bootstrap dependency.
- G3 #56 helper: B recognise helper with argument validation. A: port to bun .ts, delete .sh.
- G4 #45/#66: B relocate consumer state. A: per-file ownership.
- G5 #48: B aggregate completion rule. A: per-site loop in one dispatch (and fix counter to act on completed phase).
- G6 phase order: Fable proposed audit before anonymize. A rejects: #53 proves anonymizer breaks CSS; post-anonymize audit is the only check on shipped output. B DEP3 agrees with A. (A,B vs Fable)
- G7 #51: A harness-owned. B framework can inject per-dispatch scratch subdir via inject-context.ts:213.
- G8 #59: B keep closed role set + migration. A: subset rule (foreground keys subset of surface keys) is the stated intended contract and costs nothing.

## Proposed destinations (charts)
- C1 satellite-network-end-to-end: a fresh network on shipped fixture data runs every phase to deploy-ready and the audit measures the shipped output. #39 #40 #41 #42 #44r #46 #47 #49 #50 #52 #53 #59 #61 #62 #63f2 #64v #65. (A grouping; B split into D1-D4, D9)
- C2 phase-completion: #48 #51. (both)
- C3 batch-and-bash-lane: #43 #55 #56. (A grouping; B D6+D7)
- C4 update-ownership: #45 #66. (both)
- C5 website-point-fixes: #54 #57. (A grouping; B D8+D10)

## Real dependencies
- C1 fixture run depends on C2 only if phases stay N-dispatch. (A)
- C3 guard repair needed to prove batch generator through Bash lane unless the helper is ported to .ts. (B DEP4, A)
- C4 independent. C5 independent. (both)

## Pitfalls
- Same threshold on a different similarity measure has no meaning; calibrate. (B)
- A null guard in the segmenter that stops scanning is a policy bypass. (B)
- `git add` is an index write, not read-only. (both)
- #54 negative fixture must satisfy earlier fields to reach its intended failure. (B)
- Special-cased segment skips shared checks (LESSONS 2026-09-18). (A)
- #59 medical_aesthetics pool is consumer-side, absent here. (both)

## Human prerequisites
- None new. Lighthouse+Chromium on the check machine for the audit transport. (both)
