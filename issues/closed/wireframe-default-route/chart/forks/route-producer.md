# Does the default route gain the manifest producer, or do the artifacts move?

## Question
Q1: The default wireframing route (`arch-create-wireframe/SKILL.md:140-146`) omits `prep/compute-template-batches`, the only writer of the manifest that `finalize/wireframe-merge` and `finalize/section-traceability` require (SKILL.md:186-189). Add the producer to the default route (A), or relocate/broaden outputs so the validator passes without it (B)?

### Carries
- No locks. Consumer report north-fork-radiance @ d500d823; route and parity mechanism match at HEAD d6e72a030.
- B rebuttal R3: route composition and artifact ownership are two decisions, not alternatives. Artifact ownership continues in artifact-containment.

## Findings
- (both) Manifest write is at `subroutines/prep/compute-template-batches.md:85`, not on the default route.
- (B) `validate-handoff-schema.ts:338` models ordered in-phase provenance and `:353` requires concrete input values, so a producer on the route satisfies the validator as-is.
- (B) Declaring outputs cannot create a missing producer; broadening deliverable_dir to pass parity expands output authority.
- Disagreements: none.

## Taken
Operator 2026-09-15: "1a".
- Add `prep/compute-template-batches` to the default route before the finalizers. Reason: the validator already accepts ordered in-phase producers, so this is the smallest change that removes the missing-file class. Foreclosed: moving artifacts or widening the output contract as a substitute for a producer.
