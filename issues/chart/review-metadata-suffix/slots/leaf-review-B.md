# Slot B leaf review

## ISSUE.md

no disagreement

## review-suffix-promise/brief.md

1. Criterion 3 should name an ordinary, unapproved writer-note edit.
   “Changes only text after the delimiter” also describes an edit to an
   approved span there, which must still fail under the fork's Taken.

   Evidence: a free probe imported the real `recordLane` and `compareLane`,
   recorded a page with ordinary notes and an approved span after METADATA,
   then changed each separately. Ordinary note: `[]`. Approved note:
   `approved_text_changed`. Source: `check-review-edit.ts`, `websitePage`
   collects approved spans across the whole file, and `comparePage`
   compares them. The probe ran under `/tmp/suffix-leaf-B-l4584rv7`, which
   was deleted afterward. No checkout file changed.

   Change wanted: say “changes only an ordinary writer-note value outside
   approved spans after the delimiter, leaving the recorded invariants
   unchanged.” Use that positive case in the test. This clarifies the
   existing guard, without adding another case or changing acceptance.

## review-suffix-promise/design.md

2. The block labelled “Taken, copied whole” starts in the middle of a
   quoted reference, not at the fork's actual Taken heading. It begins
   with `` `): remove a whole class... ``, includes carry fragments and
   the entire Findings/round text, and only later reaches the real Taken.
   Its later statement that every line of this copied block is binding
   consequently promotes research and deliberation into instructions.

   Evidence: compare this draft's Binding decisions section with
   `forks/suffix-promise.md`, the actual standalone `## Taken` section.
   `assets/shapes.md`, Leaf files, requires the applicable decisions with
   their answer, reason and foreclosed alternatives. The actual Taken
   content is present later, but the leading accidental material is not
   part of that decision.

   Change wanted: replace the purported whole-copy block with only the
   actual Taken section, including its binding avoidance mechanisms.
   Keep D1 separately as already done. Also remove the unsupported header
   claim that lines tagged (A,B) were changed in B's draft review. Those
   tags describe source attribution. I have not edited these drafts.

3. The notes-only deliberate break needs suffix capture as well as a
   comparison. The design currently says to add a suffix comparison to
   `comparePage`, but that function receives invariant records with no
   suffix text in them. A comparison of two absent values stays equal
   and does not turn the positive case red.

   Evidence: `check-review-edit.ts`, `WebsitePage` and `websitePage`,
   contain frontmatter, section_ids, metadata_delimiters and approved_spans.
   `comparePage` receives only those records, not the original page text.

   Change wanted: specify a temporary suffix capture in `websitePage`
   and comparison in `comparePage` for this deliberate break, then remove
   both and show no final script diff. Keep the added test on the real CLI.
   This makes the named mutation executable without changing the leaf's
   final ownership or adding a script acceptance change.

## review-suffix-promise/readiness.yaml

no disagreement

## review-suffix-promise/state.yaml

no disagreement
