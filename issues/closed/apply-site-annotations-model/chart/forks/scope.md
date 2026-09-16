# Narrow evidence extension or new round model?

## Question
Q1: The contract at `apply-site-annotations.md:41-77` records one route + base_file per round with pre-edit evidence, and the reported work was a scripted 572-file sweep plus image swaps. Extend evidence with two anchors (global literal replacement, asset src swap) and let scripts produce rounds under the existing owner model (A), or redesign the round/owner model for multi-file sweeps (B)?

### Carries
- `resolve.md:61` served-surface check is report-only; `:69` rejects hand-editing the manifest. The resolve runner independently verifies literals and recomputes the fingerprint, so it is the real gate and stays.
- B rebuttal R4: contract gap is established, effort and schema-change necessity are not.

## Findings
- (B) `:75` limits evidence to owners in touched_files; `:77` rejects old literals surviving inside new literals. Both already fit a script that captures old literals before mutation and hands them to the producer.
- (A) The out-of-root part of the sweep is outside `:41` ownership regardless of model choice.
- Disagreements: none after R4 removed the "slowest" ranking.

## Taken
Operator 2026-09-15: "6 - explain it more elid" then "1a".
- Narrow: two anchors plus scripted edits recorded as rounds, resolve stays the gate. Reason: the existing evidence rules already accommodate scripted production, and a model redesign is unsupported by the evidence. Foreclosed: new round/owner model, ownership beyond output_path.
