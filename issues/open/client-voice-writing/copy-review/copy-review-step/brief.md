# Brief: copy-review-step

## What
One new skill reads finished copy the way a careful editor would and fixes concrete defects in place. It is named under the `[prefix]-[name]` convention and starts pinned at claude-opus-5-5/medium. It runs once after the main writing in every lane:
- `content-writing-review` between content-writing-finalize and content-writing-verify (LBW, NBW, ECOM).
- `copy-review` between copy-execution and copy-verify (landing).
- `pitch-copy-review` between pitch-copy and narration-synthesis (pitch).
- `content-review` between content-finalize and content-verify (satellite-network-v2).

It asks four questions of each passage:
1. Does it make sense?
2. Is every claim backed by a record?
3. Does it sound like the voice owner? That is the client for website and landing, the agency for pitch, `editorial_identity` for satellites.
4. Did the writer miss what the brief asked for?

The lane's writer brief from the writing-brief leaves is its rule, read whole, with no second copy. The website review reads the voice and approved copy through the `source_paths` list from website-writing-brief. Seven Sweeps is the reader's lens, not a checklist.

How it edits:
- An unsupported claim is removed or narrowed to what the record supports.
- Approved text is never edited, only flagged to the operator.
- Every edit is logged with passage, conflicting source or brief line, and reason.
- Taste remarks go to Handoff Notes.
- Edits keep frontmatter, section markers, the METADATA delimiter, injected links and assembly markers. Pitch edits touch prose fields only.
- Large sites are reviewed in page batches inside one run.

There is no repairs.json and no repair loop. Titles are not edited.

Before its pin is final, this leaf runs a planted-error test, and the agent picks the pin from the scores.

## Why
Removing the form rules removes the old sensors. Truth, sense and voice failures (#187 R5, R13-R17, R21-R24) need one reader with the client's sources, not more gates. The operator asked for "a subphase after the main content is written done by a smarter model ... to see if the main writer missed something".

## Done-criteria
1. All four lanes' blueprints run the review phase in the stated position, dispatching the new skill with all affected pages, the writer brief, the voice source with its approval declaration, approved copy, `voc/research.md` when present, and fact sources.
2. On each lane's fixture, a planted unsupported claim is removed or narrowed, a planted source-context error is fixed, a repeated sibling passage is fixed, an off-voice passage is brought back to the voice owner, and a brief miss is filled. Each edit is logged with passage, source and reason.
3. Planted approved text with a defect stays byte-identical and is flagged to the operator. Clean passages keep their meaning and voice.
4. After review, website pages still pass content-writing-verify (frontmatter, markers, METADATA), landing passes copy-verify, satellite pages pass content-verify with links and markers intact, and pitch copy passes a pitch-native schema check of the edited fields.
5. Planted-error test: each of claude-opus-5-5/medium, claude-opus-5-5/high and claude-sonnet-5-5/medium reviews identical scratch copies, each in its own scratch consumer whose review skill frontmatter carries that pin, so every child run is `verified`. The table per pin records catches per lens, fixes, new defects, the approved-text result, `total_cost_usd`, token and cache breakdown, and wall time.
   - Pass means every editable planted defect is fixed with a supported correction or removal, approved-text defects are flagged with the text byte-identical, clean passages keep meaning and voice, and no new defect appears.
   - The skill is pinned to the lowest-cost passing pin by `total_cost_usd`. With no passing pin, the leaf stops and sends the table to the operator.
   - The table goes in the implementation report. The packet is discarded and never becomes a repo test or a client artifact.
6. The final pin has an oracle row on basis `operator-2026-10-07`. Adding or removing a pinned skill or phase needs no hand-edited skill count, effort count or phase index. New PCC rows are added without renumbering. (A)
7. Spine stage 5 (review) is recorded from one real run at the final pin, with the child's model and effort proven from its transcript, (C) and replayed in `bun run hooks:selftest`. The stage joins the blocking spine and its diagnostic stand-in is deleted. (B)
