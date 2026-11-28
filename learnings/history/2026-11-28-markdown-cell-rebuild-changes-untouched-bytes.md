# Rebuilding a Markdown table row can change untouched bytes

## Case

The `meta-row-change` CLI edits selected cells and promises to preserve every other byte. Its splitter trims all cells before the writer rebuilds the touched rows with uniform spaces. The planned fixtures already use that format. On a modified sencha fixture with three spaces in the untouched description cell, an H1 edit reduced the padding to one space.

## Evidence

Initial `review-A.md` N1 repro and `review-B.md` N1. On repaired head `141061cc2e`, `apply-meta-row-edits.ts` still trims in `rowCells` and serializes the whole row through `replaceCell`. The planned fixture proofs pass. No recorded mapping with affected padding was found for the leaf.

## Learning

When edits promise byte preservation, compare untouched spans against the original bytes and include a supported input with different formatting. Rebuilding the whole row and deriving expected output from the same padding convention masks the change.
