# Merged opening map: repair-batch-phase

Sources: map-A.md, map-B.md, map-C.md. Tags name the slots whose own map holds the line. All evidence is inspected code or git, 2026-10-21, HEAD 5ccdda904.

## Cause (A,B,C)

- `phase-sequence.ts:56` `skillPhaseDeclarationError` admits only `phase.skill` for a named phase. The slot dispatch is judged as the worker `write-satellite-batch` (resolved at `phase-sequence.ts:74`), so the repair handoff for `content-verify` is refused. (A,B,C)
- Fixing that alone moves the refusal to `validate-phase-sequence.ts` `resolveNamedPhase` (`phase-skill-mismatch`). (A,B,C)
- `validate-handoff-schema.ts:245` already admits `repairs_with`, so schema check and dispatch guard disagree. (A,B,C)
- No window in history where the lane could pass: guard 854b5bb52 (2026-07-17) predates `repairs_with` 8803fbefb (2026-09-13); 969d8c8de only added slot identity resolution. (A,B,C)

## Downstream of the guard

- Sequence ordering passes: the repair runs while the gate phase is current. (C; A expected the same)
- Deliverable verification and commit position match by phase name only, so they accept a repair completion. (B,C)
- Posttool progression `getMatchedPhaseIndex` (`posttool-core.ts:126-141`) requires `phase.skill`, so a repair completion gets no progression record. Harmless today, since a `repairs_with` phase returns `status: 'repairs'` without advancing. (A,B,C)
- `handoff-route.ts:~77` matches only primary skill; batch context does not call it, a direct repair owner and route-bound completion verification do. (A,B)
- `handoff-resolver.ts` `resolveExplicitPhaseIdentity` throws on the same mismatch at draft time; repair handoffs are written by batch-lane, not the drafter, so not on the reported path. (A,C)
- `checkpoint-gate.ts` priority 1 misses the repair, then priority 3 matches the unique skill to `content-writing`, the wrong phase. (A)
- Close: `advance-phase.ts` collects records by phase, any skill; `--gate-handoff` must be the latest-opened record, so the documented flow (repairs, then gate rerun, then close) works. A failed repair record blocks close until a same-skill clean retry or acceptance. No change to close authority. (B,C)
- No current `*batch*` skill declares `routes:`, so the route fallback trap is latent. (C)

## D1 Admission rule

- **O1 one shared predicate in `phase-actor.ts`** (`phase.skill === skill || phase.repairs_with === skill`), used by every site that matches a *named* phase against a skill. (A,B,C)
- O2 patch the two guards only. Rejected: leaves the drift that caused #317. (A,B,C)
- O3 include `repairs_with` in skill-only or scope-only inference. Rejected: a batch skill is primary in one phase and repair owner in others, so inference becomes ambiguous. (B,C; A same in effect: "leave skill-only resolution untouched")
- O4 rewrite repair handoffs to the producer's own phase or direct mode. Rejected: misattributes and breaks gate-close association. (A,B)
- Admit only provable repair handoffs (work items carry `repair`). Rejected: the schema check does not distinguish, so it reintroduces disagreement. (C)
- Admit any `producer` named in the envelope. Rejected: no failing case, and it makes a hot guard read workspace files. (C)

## D2 Which call sites take the predicate

Differences:
- A: guards 1-2, handoff-route, handoff-resolver, checkpoint-gate priority 1, posttool `getMatchedPhaseIndex`, schema check.
- B: guards, named resolver, handoff-route, posttool attribution. Keep caller-specific uniqueness, sequence and freshness checks.
- C: guards and schema check; handoff-resolver optional ("near zero once the predicate exists"); posttool left alone as harmless.

A's proposed rule: every site that matches a named phase against a skill uses the predicate, skill-only inference stays as is. That covers all of A's list and is the union of B and C.

## D3 Parse normalization (C)

`phase.skill` is lowercased at parse (`phase-actor.ts:225`), `repairs_with` is not (`phase-actor.ts:289`). Lowercase it once in `normalizePhase`.

## D4 Refusal message (C)

The mismatch message names both admitted skills, e.g. `uses write-satellite-content (repairs_with write-satellite-batch), not X`.

## D5 Gate authority (B)

A repair worker is attributed to the gate phase but never closes it. Acceptance stays the gate rerun with its own empty bound envelope (`issues/closed/batch-and-bash-lane/gate-repairs/design.md:5`). (B; C agrees in F8)

## Proof shape

- Admission through the real slot identity and full pretool chain: repair skill admitted; primary skill admitted; a third skill, unknown phase, future phase refused. (A,B,C)
- Completion attributed to the gate phase without advancing. (A,B)
- Documented sequence: repair completes, gate reruns clean, `advance-phase.ts --from <phase> --gate-handoff <rerun>` closes; repair completion with the old non-empty envelope cannot close. (B,C)
- No live model run needed; hook entry with recorded tool input and the real blueprint suffices. (A)

## Off route candidates

- Per-producer dispatch, Repair Lane step 4: producers other than skill or `repairs_with` already fail the schema check. Separate report if it fails live. (B,C)
- Lint refusing `repairs_with` together with `checkpoint` or `parallel-with`. (C Q4)
- Clearer close message when the latest record is a repair, not a gate rerun. (C)
- Declaration uses all-selectable phases, sequence uses effective phases: pre-existing asymmetry. (C)
- Duplicate phase names with different scopes under `repairs_with`: none in current blueprints. (C)

## Split

One leaf, debate no. (A; B and C propose one change set)
