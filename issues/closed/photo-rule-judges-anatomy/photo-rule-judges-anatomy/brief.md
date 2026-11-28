# Brief: photo-rule-judges-anatomy

## What

The photo relevance rule both photo judges read gains one clause: visible anatomy and objects must be physically possible, and a real, physically possible condition within the site's subject is not a defect. The rule version moves to 1.1.0 in every copy, and the committed rendered-review recordings that pin 1.0.0 are re-recorded from one real run each.

## Why

Tamdoma/tamdoma-framework#869: photos with broken feet, a malformed wound and impossible stairs passed the placement judge and the rendered review, because the shared rule asks only about topic, setting and claims.

## Done-criteria

1. `PHOTO_RELEVANCE_RULE_TEXT` at `PHOTO_RELEVANCE_RULE_VERSION` 1.1.0 carries the anatomy and plausibility clause and the real-condition exception, and `photo-gate.md`, `rendered-satellite-review.md` and its example JSON block state the same text and version; the drift check also refuses an example `rule_version` that differs from the constant. Proof: `check-photo-relevance-rule.ts` in the destination's checks, with one deliberate break of the example version turning it red.
2. A photo verdict recorded under 1.0.0 is not carried: its carry key no longer matches, and `verify-rendered-review.ts` refuses a 1.0.0 verdict. Proof: the existing photo-carry and verify tests updated to the new version.
3. The `photo-carry` and `nav-wrap` rendered-review recordings are re-recorded at 1.1.0 from one real run each through `run-unit-outcome-proof.ts --kind rendered-review` under the leaf's standing grant, and their replays pass `verify-rendered-review.ts`. They run one after another, because `run-unit-outcome-proof.ts` rebuilds and deletes the single `CONSUMER_ROOT` (`context-acceptance-consumer.ts`) on every run. The photo-carry case's prior verdict moves to 1.1.0, so the re-recorded `photo-carry` still carries entry 0. Proof: the re-recorded fixtures replayed in the destination's checks.
4. Model choice: each judge decides from the photo and the rule whether visible anatomy or objects are possible, and records the verdict and its reason in the existing photo verdict entries. The reviewing seat reads the re-recorded runs for the clause being applied. Unproven and stated: the catch rate on real malformed photos, since fixtures stay synthetic (signpost N1) and the cases hold no malformed photo.
