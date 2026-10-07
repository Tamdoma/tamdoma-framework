# operation-capability final shape (after Round 21)

Operator 2026-10-06 verbatim: "1c - the new models are very good, no need to guard this anymore | 2 - no blocks anymore."

## Shape
1. Remove the output-tree command allow-list: detectGuarded, decideGuardedCommand, isTrustedRunner, READ_ONLY_COMMANDS, TRUSTED_RUNNERS, TRUSTED_RUNNER_ROOT (classify-spec-bash-mutation.ts:63-65,807-985,2552-2556) and their fixtures (write-lane-reachability.test.ts:818-858 and the classifier tests). blepsis evidence, `bun run integration lens ...`, review-state writes, rm of staging, sed/paste pipelines run as prescribed.
2. Supersedes 2026-09-18 O2. orchestrator.md:36 and docs/architecture.md:80 stop saying output trees accept only read-only commands and trusted runners. docs/validation.md:71-73 updated.
3. Q2: no Bash block for these cases, so no block message. Remaining Bash blocks (if any survive item 4) name their real decider instead of pretool-bash-astro-init.ts:160-165.
4. Open: does "no blocks anymore" also remove the other Bash classifier blocks on .spec (protected-core path decisions, schema-bound literal content and copy/move, opaque interpreter backstop spec-bash-write-unresolved, business-write gate user-phase-write, extension-selection-invalid)?

## Ask B
Check against HEAD 09f8b8047 and write disagreements with evidence (or 'none') to issues/chart/bash-capabilities/slots/operation-capability-final-check-B.md:
- Q1: List every block the Bash classifier and its adapter can still return after item 1, with the failure each one prevents (seed or test evidence) and whether Write/Edit or a completion validator covers the same function.
- Q2: What exact edits remove item 1 cleanly (code, tests, fixtures, docs, LESSONS lines)? What breaks if removed (other importers of these exports)?
- Q3: Does 1c make forks/lens-staging.md moot (staging can stay in .spec, review-state writes pass)? What still needs a decision there, e.g. review-state.ts having no CLI?

## B check applied
- F1 accepted: keep resolveTokenToNormalized (:817), cdTargetForSegment (:827), effectiveCwdChain (:847) for the business gate (:1230,1255,1912,2523). Rewrite the entry fast path (:2546-2556) instead of deleting a range.
- F2 accepted: removal alone does not prove operations work. Lens writes still pass integration-write-non-canonical.ts. Real operation proofs stay pending.
- Q2 edit list accepted as the leaf's removal inventory (constants :63-65, isGuardedPath, detectGuarded, hasProcessSubstitution, isTrustedRunner, hasMissingRedirectionTarget, decideGuardedCommand, code variant :27; tests write-lane-reachability.test.ts:604,818,917,934 split by case, classify-spec-bash-mutation.test.ts:21; docs orchestrator.md:36, architecture.md:80, validation.md:71; LESSONS :25,72,131 kept as history).
- F3 open for operator (Round 21b Q1): scope of "no blocks anymore" across B1-B13.
- Q3: lens-staging location question is moot (staging stays in deliverable_dir). Carried mechanisms: how review-state functions are invoked, durable annotation snapshot (pull.md:33-43, resolve.md:63), serving set and cleanup (publish.md:51,61,89). Open for operator (Round 21b Q2): close the fork.
