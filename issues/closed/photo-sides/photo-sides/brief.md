# Brief: photo-sides

## What

A photo with a hand or foot on the wrong side of the body fails review, the reviewer writes down the limbs, sides and digits it saw, and planned photos of bare hands or feet are framed so the sides are easy to see.

## Why

Two networks reached the operator with left legs ending in right feet, and one with a three-legged patient and a six-toed foot (#1017). The rule never mentions sides. Extra limbs and toes it already bans, and reviewers missed them, because nothing made them look limb by limb.

## Done-criteria

1. The photo rule is version 1.4.0, fails a wrong-side body part, and tells the judge to count each person's limbs and find each hand's and foot's side on the whole image before cropping to count digits. Photo placement and rendered review both state it, and `check-photo-relevance-rule.ts --check-subroutines` passes.
2. The reviewer's instructions say the verdict's `shows` line names the limb count and each visible hand's and foot's side and digit count. No script checks its words.
3. The photo planning instructions say that a subject showing bare hands or feet asks for both, with toes or fingers toward the camera and big toes inside.
4. A photo verdict judged under 1.3.0 is judged again on the next review instead of being carried.
