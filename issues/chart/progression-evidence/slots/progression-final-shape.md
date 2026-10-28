# Proposed final shape: progression (A's autopilot pick, round 1)

Base: [progression-merged.md](progression-merged.md) picks, with these corrections marked **[C]**. Everything not marked stands as merged.

## Q1 (#424) — as merged

Plus **[C1]** `RecoveredChildProof.handback_timestamp` keeps its key and now means the stamp of the accepted terminal entry for either shape; a new key `terminal: 'handback' | 'final-reply'` records which shape was accepted. No reader renames.

## Q2 (#426) — repair-gate detection corrected (B's F1 adopted)

- **[C2]** A repair gate is a phase whose effective phase declaration (`parseEffectivePhases`, the reader `advance-phase.ts` uses) declares `repairs_with`. `ROUTE_KINDS` stays the adapter's finding-kind capability table only.
- **[C3]** The trusted adapter decides it: `gate-repairs.ts run-dir <handoff>` resolves the handoff's blueprint and phase through the effective phase reader and prints the run dir only for a repair gate; for any other phase it prints the fixed line `NOT_REPAIRS_GATE` and exits 0. test-verify runs `run-dir` first on every route. `NOT_REPAIRS_GATE`: write the log only, FAIL is `result: FAILED` with `coverage: complete`, PASS is `DONE`. Run dir printed: the Repairs epilogue as today, `result: DONE`. A declared repair gate whose phase is missing from `ROUTE_KINDS` already fails loudly at `write-findings`/`emit` (`unknown route`); nothing added.
- **[C4]** Dropped from the merge: A's agreement test between blueprints and `ROUTE_KINDS`, and the `_template.md` edit. `_template.md` `development-render-verify` keeps no `repairs_with`; under C3 its FAIL blocks as FAILED.
- Plan question allowed: how `run-dir` obtains the selected extensions for the effective phase list, using the existing reader, never a Markdown re-parse.

## Q3 (#444) — eligibility tightened (B's F3 adopted), origin binding not adopted (B's F2 held)

- Worker identity: compare the `skill` field of the fact's handoff and the candidate's handoff (the files already parsed for phase, blueprint and units); delete `factDispatchSkill`. `recordSuperseded` in advance-phase.ts compares handoff skill the same way (the rule `recordSupersededByRerun` already uses).
- **[C5]** A candidate whose record carries `completion_outcome: 'blocked'` never replaces a break or supersedes a failed record, in both `hardBreakReplaced` and `recordSuperseded`, whatever its failure evidence. Records without the field keep today's evidence rule. Current accepted residue keeps its exception through `attemptEvidenceClear`.
- **[C6]** Same-window candidates (key equal to `fact.dispatch`) also need `completion_outcome` not blocked; the cross-window identity, phase, blueprint and unit checks stay as they are for the cross-window branch only, because a same-window candidate shares the fact's handoff file.
- **Not adopted (B's F2):** binding the origin to a preserved attempt's `work_identity` and comparing bindings or walk. A's reason: the reported failure is the launcher-name comparison; the handoff file already supplies scope today, and `recordSupersededByRerun` reads the same files; a clean run of the same worker, phase and units in a later walk replacing an older walk's break is the wanted result. B's dissent stands and is recorded in the fork.

## Q4 (#430), Q5 (#445) — as merged

## Split — as merged

One standalone issue `progression-evidence`, five parallel leaves, no blocked-by: `pruned-child-terminal`, `verify-fail-blocks`, `worker-identity-replace`, `unrun-checkpoint-skip`, `analytics-record-update`.
