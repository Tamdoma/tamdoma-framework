# Brief: homepage-photo-subjects-vary

## What

The network variety review records, for every network with two or more sites, what each home page's photos show and whether those subjects converge, with a reason, in a required `homepage_photos` block of `variety-findings.json` (schema 1.1.0). Verify sends a converged group holding a site without approved home photos (file and image bytes equal to its current deployed snapshot) to the photo repair halt, before any design request; a group whose photos are all approved prints one line and does not halt. Photo-gate guidance spreads home subjects across sites where the generation plan writes subjects and where photos are placed.

## Why

Seven of ten satellite homepages showed the same kind of photo, an empty treatment room with a reclining treatment chair, and passed (leaf review 2026-11-19) (A,C), because the variety review compares site pairs and has no set-level judgment (Tamdoma/tamdoma-framework#715).

## Done-criteria

1. The `homepage_photos` block is required wherever variety findings are required; the parser refuses a missing block, an old 1.0.0 file, a converged call with no group, a group of fewer than two sites or with sites outside the findings, and a blank reason; `writeVarietyFindings` writes the block; the unit-outcome check reads an old or malformed file as not current, so the variety unit reruns (`unit-outcomes.ts` `parseVarietyArtifact`) (leaf review 2026-11-19) (A,B). Proof: the leaf's own cases in `bun test ./.claude/skills/_shared/libraries/satellite-review-records.test.ts ./.claude/hooks/tests/unit-outcomes.test.ts`, red first.
2. Verify routing on hand fixtures: a never-deployed converged network halts `PHOTO_REPAIR_REQUIRED` naming its sites, writes no design request, and halts again on a rerun with no photo changed; a deployed converged group with unchanged home files and bytes prints the group line and passes, also after a homepage copy or alt edit; a deployed site whose home image bytes changed under the same file name halts; not converged passes. Proof: the leaf's own cases in `bun test ./.claude/workspaces/seo/satellite-network/test/homepage-chain-review.test.ts` or the verify suite, red first.
3. The convergence call is the variety unit's recorded choice with its reason, read by the reviewing seat on the block's function checks; the leaf states that the call and "varied business scenes pass rule 1.0.0" stay unproven until the first real network run.
4. `rendered-satellite-variety.md` asks for the block, the halt text names new photos first and the sites to change, and `photo-gate.md` carries the two guidance lines naming varied business scenes. Read by the reviewing seat.
