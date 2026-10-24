# One rerun identity for admission and every verified clear

## Question

Q1. Which rerun identity do admission and clearing use, and which completion paths clear a matched failure?

### Carries

- Fork admission-rule (1a).
- Positional repair record `issues/closed/opus-effort-tiers/effort-dispatch-guard/implementation/repair-3.md:5-10`: "a positional invocation has no handoff path and must match on skill plus phase".

## Findings

- Admission normalises paths and admits a null invocation path (`verification-gate-failure.ts:126-142`); `clearMatchingEffortFailures` compares raw strings (`skill-completion.ts:828-841`). A rerun admitted under another spelling of the same path verifies but clears nothing (A,B,C).
- Positional skills: `invocation.handoffPath` is set only for `argument-kind: handoff` (`normalize.ts:69-71`), so a positional rerun is null at admission while its failure stores raw args (`pretool-skill.ts:155,172-178`) (C X1, verified by A). Positional skills have no dispatch record (`posttool-skill.ts:240-241`); their verified completion runs `completeDispatch(null, ...)` (`pretool-skill.ts:165-166`), which skips `recordEffortEvidence` (`skill-completion.ts:217`), so nothing clears (C X2).
- 14 pinned fork skills are positional (all `admin-*`: `context: fork` + `argument-kind: positional`), so this is live (A, frontmatter scan 2026-10-21).
- The reconcile CLI clears only its own dispatch id on verified evidence for pending entries and deferred progressions, and its record-less branches call `completeDispatch(null, ...)` (`effort-evidence-reconcile.ts:198-208,228-229,238-244,299-301`) (B final check F1, C final check D2). `recheck-completion.ts:329` clears its own id before the completer runs `recordEffortEvidence`.
- The deferred-progression matcher (`hook-state-tracking.ts:1574-1610`) compares two dispatch-side values and is not a precedent across the invocation/dispatch split (C X3).
- The existing test at `.claude/hooks/tests/effort-failures.test.ts:278-283` uses `dev-a`, a handoff-kind fixture (`:55-64`); under the shared identity it must be repointed at a positional fixture, not deleted (C final D1, C X4).
- Options: 2a one predicate keyed on the skill's argument kind, used by admission and every verified clear (A, after B,C checks); 2b normalise in clearing only (C, rejected: leaves positional and record-less paths admitted but never cleared); 2c store null path for positional at the writers (C alternative, rejected: still needs a legacy-entry rule, which argument kind gives without migration).
- Return files: slots/final-shape.md, final-check-B.md, final-check-C.md.

## Taken

A's pick under autopilot, 2026-10-21: 2a.
- One rerun-identity predicate on (failure, skill, phase, handoff path): skill equal case-insensitively; phase equal; for a skill whose registry `argumentKind` is `handoff`, a failure with a non-null path matches only an equal `normalizeRepoRelative` rerun path and a null rerun path does not match; a null failure path matches any; for any other argument kind the path is not compared.
- One shared clear (own dispatch id plus every failure the predicate matches) runs at every place that resolves effort on verified evidence: `recordEffortEvidence` in skill-completion, the record-less verified branch of `reconcileOneInline` in pretool-skill, and the verified pending-entry and deferred-progression paths of the reconcile CLI. A site that already reaches `recordEffortEvidence` through `completeDispatch(dispatch, ...)` needs no second call.
- No writer change and no state migration. `no-model-request` keeps today's own-id behavior and gets no matching clear (off route).
Reason: it removes every admitted-but-never-cleared path the exchange found with one identity and one clear, and keeps positional identity as the repaired design defines it. Rejected: 2b, 2c as above. No standing consultant dissent (C's earlier 2b preference was withdrawn by its own X1/X2 findings once the shape covered positional and record-less paths).
