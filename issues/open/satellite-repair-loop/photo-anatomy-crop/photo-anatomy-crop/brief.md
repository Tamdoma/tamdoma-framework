# Brief: photo-anatomy-crop

## What

The shared photo relevance rule moves to version 1.2.0 and gains one view-neutral sentence: before a photo passes, each visible hand, foot and face is viewed in a crop of the image at its own pixels or larger. `PHOTO_RELEVANCE_RULE_TEXT` and `PHOTO_RELEVANCE_RULE_VERSION` in `satellite-review-records.ts` change, and the synced copies in `photo-gate.md` (placement lane) and `rendered-satellite-review.md` (rendered review) follow. The version bump expires every carried 1.1.0 photo verdict through the existing carry key. The four committed rendered-review recordings are re-recorded under the new rubric.

## Why

#917: a reviewer under rule 1.1.0 passed photos with malformed hands for four rounds. #869 added the anatomy clause and proved only that the text exists; nothing told the judge to view a hand closely, and the carry kept each miss. Whether the #917 reviewer opened the photo files at all is not verified (the review transcripts were not inspected) (B).

## Done-criteria

1. The three rule homes hold the 1.2.0 text and version and agree. Proof: `bun run framework:verify:cheap` (`test:photo-relevance-rule`).
2. A photo verdict judged under 1.1.0 on unchanged bytes is not carried under 1.2.0 and is listed to judge. Proof: photo-carry.test.ts, red before the bump and green after.
3. The four committed rendered-review recordings (distinct-15, nav-wrap, photo-carry, stub) stand under the new rubric, each re-recorded from a real run through `run-unit-outcome-proof.ts --kind rendered-review --case <case dir>` under the standing grant. The recorder rebuilds one trusted consumer at `.temp/proof-34b/consumer`, the shared resource that makes the runs go one after another. Proof: `bun test ./.claude/workflow/scripts/check-unit-outcome-proof.test.ts` green (rubric pin and replays).
4. Whether a re-recorded photo verdict viewed each hand, foot and face in a crop is the reviewer's choice: the reviewing seat reads the recorded photo verdicts' `shows` and evidence in the new recordings and records what it found. The catch rate on real malformed photos stays unproven, stated in the implementation report.
