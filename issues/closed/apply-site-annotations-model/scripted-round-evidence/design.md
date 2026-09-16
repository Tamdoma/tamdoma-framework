# Design: scripted-round-evidence

## Binding decisions, verbatim

### Narrow evidence extension or new round model?
Operator 2026-09-15: "6 - explain it more elid" then "1a".
- Narrow: two anchors plus scripted edits recorded as rounds, resolve stays the gate. Reason: the existing evidence rules already accommodate scripted production, and a model redesign is unsupported by the evidence. Foreclosed: new round/owner model, ownership beyond output_path.

Interpretation (B): "two anchors" are the two worked uses of the existing `edit_evidence` shape (`closure-proof.ts:37-41`), a content correction under `applied_content` and an image src swap under `applied_design`. No new field, no file count, no changed verifier semantics.

Excluded: all other charts. Edits to source-of-truth and spec mirrors outside the Astro root are outside this skill's ownership and are not covered.

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md
Current interpretation: the change is documentation plus verifier tests; no live resolve call, no credentials, no external annotation mutation (B). The verifier tests are the artifact. Negative tests are criterion 3.

## Leaf architecture
Owned surfaces: `apply-site-annotations.md` prose and JSON examples, cases added to `integrations/tests/lens-closure-proof.test.ts`.

Interfaces: manifest shape unchanged; `EditEvidence { paths, present, absent }` as defined.

Exclusions: no change to `resolve.md`, the `integration lens resolve` runner, `closure-proof.ts` semantics, round ownership (:41), manifest hand-editing rule (:69), or the report-only served-surface check (:61).

Dependencies: none.

Slot exchange 2026-09-16: A drafted, B reviewed as implementer (R19-R22), A merged.
