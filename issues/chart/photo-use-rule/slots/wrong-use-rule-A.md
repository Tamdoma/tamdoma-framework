# Fork notes, slot A: wrong-use-rule

Written before reading any peer file.

## Q1 · How the rule names wrong use

- Pick (a): replace the anatomy/object clause with one principle over the whole scene: everything visible could really happen as shown; a malformed, missing, extra or merged body part fails, and so does an object that could not exist or a real object in a state, position, orientation or use that could not work in the action shown; the real-condition exception stays. Reason: it states the rule over the whole set (L2 cut) and replaces two enumerated lists with one sentence. Cost: one version bump (1.2.0 to 1.3.0), which re-judges carried photo verdicts once (accepted under 5a).
- Rejected (b): add "wrong state, use or orientation" as a third item next to the anatomy and object lists. It grows the lists that #869 and #917 already grew once each.
- Rejected (c): name the three reported cases in the rule. It pins the seen cases, and the next neighbour returns (L2).
- Evidence: better-than-training, satellite-review-records.ts PHOTO_RELEVANCE_RULE_TEXT read 2026-12-03 (the clause says "an object that could not exist" only); closed leaves photo-rule-judges-anatomy (1.1.0, #869) and photo-anatomy-crop (1.2.0, #917), each adding one item.
- Pitfall: a broader principle could fail real, unusual but possible scenes. Removed by keeping the real-condition exception and wording the test as "could not work in the action shown", not "unusual".

## Q2 · What the judge views up close

- Pick pending a measurement (charting probe): the three rejected photos and the two accepted replacements, fetched read-only from MDConsultingNY/maintenance-bar git history, judged by the production judge model under rule 1.2.0 and under the Q1 principle with the crop sentence unchanged. Lean: keep the crop sentence unchanged when the principle alone fails all three and passes both controls; widen it only if a miss is traced to detail the full frame does not show.
- Observation: all three defects are visible in the full frame at the files' own size (972x1296 and 936x1170). The needle cap is about 30 px long.
- Rejected without evidence: B's contact crop (adds a second enumerated list), unless the measurement shows misses.

## Q3 · Producer side

- Pick (a): no producer change. Evidence: the network has no 00-network/photo-generation.json at any commit and no generated.jpg; the three photos are portrait webp files that show faces, while photo-generate.ts makes 1536x1024 landscape JPEGs whose CONSTRAINTS forbid a visible face. They were operator drops. A prompt nudge in photo-generate.ts cannot reach them.
- Rejected (b): C's prompt nudge away from hand-and-tool close-ups. It would not have touched these photos and is a deny-list (signpost 1a).

## Q4 · Proof

- Pick: the precedent form of the two earlier rule leaves. (1) The three rule homes hold 1.3.0 and agree: check-photo-relevance-rule.ts in the destination's checks, with one deliberate break. (2) A verdict judged under 1.2.0 is not carried: photo-carry test, red before the bump. (3) The four committed rendered-review recordings re-recorded under the standing grant, replays green. (4) Model choice: the reviewing seat reads the re-recorded verdicts; the catch rate on real photos is stated as unproven for the leaf, with the charting measurement recorded as the evidence this chart has.
- Rejected: committing the client's photos as a fixture (client images in the framework repo; fixtures stay synthetic per earlier signpost N1).

## Questions the fork does not ask

- Do the rule homes need the same principle in the placement lane's operator-photo path? (photo-gate.md applies the same rule to dropped and generated files alike, so no.)
