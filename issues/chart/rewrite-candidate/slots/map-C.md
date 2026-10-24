# Territory map (slot C): rewrite-candidate (#338)

## Findings

- F1: `collectRouteObligations` in `.claude/hooks/infrastructure/deliverable-verification.ts` turns every `outputs_written` entry of every prep-route subroutine into an end-of-run existence obligation, with no condition. `prep/extract-unit-specs` frontmatter in `extract-unit-specs.md` declares only one entry: the candidate. The prep route in `write-content/SKILL.md` (`routes.prep`) is the same two subroutines for full and rewrite runs.
- F2: The candidate is a transient staged file, not an end state in either mode. Rewrite Mode in `extract-unit-specs.md` skips Step 8 (candidate never written). Full mode: Step 4.5 in `init-manifest.md` renames the candidate to `_batch-assignments.yaml` on fit pass and deletes it on refusal. So a correct run of either mode ends with no candidate on disk.
- F3: Full prep hits the same obligation. Evidence: F1 plus F2, and every completed prep fixture under `.claude/hooks/tests/fixtures/client-voice-spine/` (website happy/neutral/refine/repair/rewrite, ecommerce good) holds `_batch-assignments.yaml` and no candidate. Candidate files survive only in halted fixtures (no-voc, stop). Why live full prep was not reported failing is unexplained by the code (Q1).
- F4: The check is existence, not "written this run" (`obligationSatisfied` in `deliverable-verification.ts`). Pre-existing files satisfy it. Precedent: `page-assembly-finalize.md` (dev-build-astro) declares "written only when no override exists" files unconditionally and passes when the override file already exists. Drivers also seed a `batches: []` candidate stub before prep (`record-composition-spine.ts`, `capture-website.ts`), which can mask a missing candidate.
- F5: `OutputsWrittenEntry` in `subroutine-registry.ts` has only `path`, `ownership`, `description`. No conditional form exists anywhere. `loadSubroutineOutputsWrittenResult` there returns entries verbatim.
- F6: Consumers beyond verification: `shared-promotion.ts` reuses `collectObligations`/`obligationSatisfied` (so a fix inside the collector covers it) and `matchSubroutineOwnership` ignores entries without `ownership` (the candidate has none). `validateSubroutineOutputParity` in `validate-handoff-schema.ts` placeholder-checks every entry but filters `.spec` context paths out of parity. `validate-write-lane-reachability.ts` probes every declared path as a write lane. `validateSubroutineOutputsWrittenShape` in `contracts-verify.ts` checks only path, description, ownership, and tolerates extra keys.
- F7: No test covers `collectObligations` directly (no match in `.claude/hooks/tests/`). The rewrite fixture in `client-voice-spine.test.ts` replays recordings and never runs deliverable verification against the end state.

## Forks

- O1: Declare the published `_batch-assignments.yaml` instead of the candidate, on the subroutine that publishes it (`prep/init-manifest`, which currently declares no `outputs_written`). Matches the true end state in both modes. Removes the problem class (transient file declared as deliverable) with no new mechanism. Cost: in rewrite mode the published file pre-exists, so the obligation proves nothing about that run (F4). Same masking applies to a full re-prep whose fit refuses while an old published file remains.
- O2: Add a conditional field to `OutputsWrittenEntry` (for example skip when a named input is present) and honor it in `collectRouteObligations`. General and reusable (F4 shows other conditional outputs). Cost: every consumer in F6 must agree on the field, and the hook condition becomes a second source of truth next to the Rewrite Mode prose trigger in both prep subroutines.
- O3: Hardcode a rewrite exception in `collectRouteObligations` (skip this path when `inputs.rewrite_unit_ids` is set). Smallest change. Cost: skill-specific knowledge in a generic hook, and it leaves the full-mode half of F2/F3 in place.
- O4: Make rewrite mode write the candidate. Contradicts the documented contract in `extract-unit-specs.md` Rewrite Mode and Input ("the batch candidate stay untouched"), and a stale candidate is exactly what `init-manifest.md` Step 2 reads as fresh in the next full prep. Reject.
- O5: Drop the entry and declare nothing. Verification then rests on log-facts and work-item obligations (`collectLogFactsObligations`, `collectUnitObligations` in `deliverable-verification.ts`). Cost: loses the only route-level proof that batch staging happened in full mode, and the write-lane probe in `validate-write-lane-reachability.ts` loses the candidate path.

## Questions

- Q1: Why has live full prep not been reported failing the same way (F3)? Do agents copy instead of rename, does a seeded stub survive, or is completion checked before Step 4.5 publish? The answer decides whether O3 alone is too narrow.
- Q2: What should a rewrite run prove at verification time? Respec'd specs exist via log inventory only; nothing route-declared names them. Is vacuous-but-true (O1) acceptable?
- Q3: What is the exact rewrite trigger: input present, non-empty, or non-null? Both prep subroutines say "when the handoff carries `rewrite_unit_ids`" (Rewrite Mode in `extract-unit-specs.md` and `init-manifest.md`). Any hook condition (O2/O3) must match that, including `[]`.
- Q4: Does the alternative signal `batch_assignments_path` (candidate in full mode, published in rewrite mode, per Input in `init-manifest.md`) describe the mode more reliably than `rewrite_unit_ids`?
- Q5: Does `VERIFICATION_FAILED` here block phase advance, or only misreport status? INTAKE leaves this uninspected. It sets the real urgency.
- Q6: Where does the regression test live, given F7? A collector unit test feeding handoffs with and without `rewrite_unit_ids` covers O2/O3; O1 needs an end-state check against a published-only fixture.

## Risks

- R1: Existence checks (F4) let stale artifacts pass: a leftover candidate stub satisfies today's declaration, an old published file would satisfy O1 after a failed re-prep. Any option inherits this unless freshness is proven elsewhere.
- R2: O2 invites mode flags per subroutine over time; each new consumer of `outputs_written` must learn the field or silently diverge (F6 lists four today).
- R3: Fixing only the verifier call site instead of `collectObligations` would split verification from `shared-promotion.ts`, which filters missing artifacts through the same collector.
- R4: Changing the declared path (O1/O5) changes write-lane reachability probes; confirm the prep write lanes still permit the files each mode actually writes.

## Lean

O1 removes the wrong declaration instead of teaching the system when to ignore it, and F2 shows the candidate is wrong for full mode too, not only rewrite. Settle Q1 and Q3 before choosing O3, and Q2 before accepting O1's vacuous rewrite proof.
