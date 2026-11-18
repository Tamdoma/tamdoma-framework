# Rebuttal D: state-field-fixes

## R1 · Q4 O1: the predicate must be `work.items` only, not "or unit ids"

The merged line reads "`work.items` or unit ids". The second half reopens the trap.

- `evaluateUnits` (unit-outcomes.ts) takes its unit set from `handoffUnitItems`, which reads `work.items` and nothing else. A handoff that carries only `unit_id`, `inputs.unit_id` or `inputs.unit_ids` records zero units today.
- `handoffUnitIdsLocal` (verification-gates.ts) is wider. It falls back to top-level `unit_id` and `inputs.unit_id`.
- The whole-phase review handoff in parallel.md (step "Draft the review per `handoff-drafting.md`") carries `inputs.unit_ids` and is not a unit dispatch. The warning sentence we plan to delete exists for this handoff.

If the predicate accepts any unit id field, that review handoff plus a `manifest_path` writes an empty store again, and the warning sentence cannot be deleted. The predicate should be "`work.items` is a non-empty array", the same field the evaluator reads. Nothing is lost against head, because head records no units for the other shapes.

## R2 · Q1 overspent peers: neither side needs new code, and the "never redistribute silently" premise is already false at head

I side with B and E on keeping the halt, with one correction to the reason.

- `assignSiteAnchors` (network-plan.ts) already places past the mix for home sites. The `restHomes` loop cycles `placeableOrder` once deficit tokens run out, with no record and no halt.
- It halts only for rank (`rank sites need branded`) and footer (`footer sites need branded or naked`), where placement forces the type.

So after O1 the overspend case is: homes cycle silently, rank and footer halt. A's "place nearest type" is the existing home behaviour. B's rule would require changing the home path, which no seed asks for. The leaf should delete the peer charge and leave both behaviours as they are. If the door wants the home overshoot recorded, that is a separate decision, not part of #631.

One trap to carry into the leaf: after O1 a rank site whose peers hold every desired branded anchor still halts, and the operator has no recovery except editing `anchor_distribution`. The halt text should say that. The seed's network is not in this state (deficit branded 1).

## R3 · Q2: my F3 is withdrawn, the attribution is right but the position was wrong

The notes record "D drops the refusal as redundant". I said the phase-advance manifest check covers it. The seed itself shows the phase advancing with 8 units pending, and B and C reproduced the exit 0. I have no evidence that a check sits between finalize and content-review. Keep the `unfinishedUnits` refusal in O1.

## R4 · Q5: C's three additions widen the leaf without a failing case

- "Nearest existing ancestor when the file does not exist yet": at head an in-repo absolute path resolves to a doubled path that never exists (my scratch run returned `<repo>/home/ivan/.../package.json`). Returning null for a missing file is no regression, and `parseHandoffFile` requires `existsSync` anyway.
- "Normalize `handoff_path` in `claimSlotDispatch`": the lesson file states production records always use the repo-relative form. The only recorded case is a test seed. With the resolver fixed, a wrong seed resolves, so the writer-side normalization guards a case the resolver already handles.
- `rootSpecDir()` containment: the `.spec` branch of `resolveRepoPath` already delegates to `resolveRepoPathField` before the slash branch. I have not tested an absolute path under an overridden spec root, so I leave this one to C's evidence.

The leaf stays at one branch in `resolveRepoPath` plus B's four test spellings.
