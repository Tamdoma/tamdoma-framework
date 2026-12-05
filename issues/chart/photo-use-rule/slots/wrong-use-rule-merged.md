# Merged notes: wrong-use-rule (#1009)

Sources: slots/wrong-use-rule-A.md, -B.md, -C.md. Tags name the slots that hold each line.

## Q1 · How the rule names wrong use

- Option 1a (B,C; A after measurement): extend the existing possibility clause in place, stated over the whole class, version 1.2.0 to 1.3.0, three homes in one diff. B's measured text (arm 3): "Visible anatomy (hands, feet, digits, limbs, faces) and visible objects (stairs, furniture, equipment) are physically possible, and every object is shown as it really works: a malformed, missing, extra or merged body part, an object that could not exist, or a real object in a state, orientation, fit or use it cannot have in the scene shown, fails, while a real, physically possible condition ... is not a defect." Cost: about 25 words, one re-judge of carried verdicts (5a).
- Option 1b (A's first draft): replace the clause with "everything visible could really happen as shown ... a real object in a state, position, orientation or use that could not work in the action shown". Measured weaker (below): the judge excused an upside-down clipboard as "still works for writing".
- Option 1c (C's wording): 1a plus "tools" in the object list and examples "such as a capped instrument applied to skin, a tool held backwards, or mismatched parts". Not measured. B rejects any example drawn from the reported photos (L2).
- Rejected by all (A,B,C): naming the three cases; a second rule paragraph or a verdict field; an unconditional state ban (C: a capped syringe on a tray is fine).

## Q2 · What the judge views up close

- Option 2a (A,B): keep the 1.2.0 crop sentence (each visible hand, foot and face). B's arm 4 (object crop added) moved no verdict against arm 3; judges cropped the syringe and clip unprompted; all three defects are visible in the whole image (A); the 1.2.0 production judge cropped and still passed (B E4).
- Option 2b (C): add "each tool or object in use (whole object and where it meets a body or surface)". Reason: hand crops can cut off a clip or far edge, and generated photos have no face crop. Cost about 15 words and up to one more crop per photo.
- Option 2c (B's map option, withdrawn by B): crop only the contact point.

## Q3 · Producer side

- Option 3a (A,B,C): no change to photo-generate.ts. The three photos did not come from it: no photo-generation.json in the network or its history, portrait webp with faces, while photo-generate.ts makes 1536x1024 JPEGs with "No visible face" (A,B,C). The placement judge in photo-gate.md is the earliest framework step that sees every photo and reads the same rule (B,C).
- Rejected (A,B,C): C's map nudge away from hand-and-tool close-ups (would not have reached these photos, deny-list under 1a, fights TREATMENT_SENTENCE, changes job.prompt resume matching (C)).

## Q4 · Proof

- Agreed (A,B,C): (1) three homes at 1.3.0 agree, check-photo-relevance-rule.ts and its test with a deliberate break; (2) a 1.2.0 verdict on unchanged bytes is not carried, photo-carry.test.ts red before the bump; (3) the four rubric-pinned rendered-review recordings (distinct-15, nav-wrap, photo-carry, stub) re-recorded from one real run each under the standing grant, one after another because they share .temp/proof-34b/consumer (C), with photo-carry's prior-review.json moved to 1.3.0 so entry 0 still carries (C).
- Option 4a (A,C): the model choice is read on the re-recorded runs; the catch rate on real wrong-use photos is stated unproven for the leaf; the charting measurements are the chart's evidence.
- Option 4b (B): also have the reviewing seat give the three rejected photos (by commit and hash) to a fresh subagent with only the rule and page titles, and record each verdict in the report, no expected value committed. C rejects: standing design says a choice never buys a paid call by itself, and n=3 proves no recall.
- Rejected (A,B,C): committing the client photos as a fixture; script checks on `shows` wording.

## Evidence

- Rule 1.2.0 passes all three rejected photos: A (Opus 5.5 medium, production judge model, one session each, 2026-12-03, captures in direct/check-base-*.log) and B (arm 1, fresh subagents, Fable 5.2).
- A's principle draft (1b) on Opus 5.5: needle fail (cap on), overhang fail (pen off the board, not the paper), upside-down pass (judge read the clip as "at the far edge"), accepted needle fail (grip), accepted clipboard pass (judge read its clip as "faces her ... still works"). Captures direct/check-a-*.log.
- B arms 2 to 4 (Fable 5.2): arm 2 misses the upside-down clipboard; arm 3 fails all three and passes both accepted; arm 4 equals arm 3. Upside-down was the judges' least certain call. One run per arm.
- An Opus 5.5 run of arm 3 was not made: the harness's auto-mode classifier denied A's nested-session launch on 2026-12-03.
- #869 and #917 leaves both stated the catch rate unproven (B E5); the same class returned twice.

## Points where slots differ

- Q1 wording: 1a (B, A) vs 1c examples (C).
- Q2: 2a (A,B) vs 2b (C).
- Q4: 4a (A,C) vs 4b (B).

## Questions raised outside the fork

- B X1: these photos show faces and have no generation record, and the face rule applies only to files named in photo-generation.json. If an unrecorded generation route exists, generated faces reach sites unchecked. Separate report.
- B X2: the overhang photo failed for a true reason other than the operator's. Assumed outcome: fails for any true reason.
- B X3 / A: orientation is the least certain case (perspective was misread in A's runs).
- C: crop file naming when one photo needs several crops; nav-wrap expected-value assertion on re-record drift.
