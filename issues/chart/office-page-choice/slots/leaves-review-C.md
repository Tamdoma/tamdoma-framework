# Leaf review C: office-page-choice

Disagreements only. Every done-criterion is buildable within its leaf's owned surfaces; the three points below are the exceptions I found.

## F1 Both briefs bind criteria to a named test file and a named test title

Evidence: `read-pages-from-plan` criteria 1 to 3 and `office-pages-list` criteria 1 to 7 each end with a `Proof:` naming `.claude/hooks/tests/ia-spine.test.ts`, and `read-pages-from-plan` criterion 3 names an existing test by its title text. Other leaves in this repo state behavior only (for example `issues/open/geo-reads-leave-ia-plan/geo-reads-leave-ia-plan/brief.md`, section `## Done-criteria`), leaving proof placement to the plan.

Consequence: an equivalent proof in another test file cannot satisfy the criterion as written, and renaming that existing test breaks criterion 3's text without changing behavior. Move the `Proof:` lines to the designs (both already record the test strategy there) and leave the criteria as behavior.

## F2 `office-pages-list` criterion 7 asks the refusal to name an entry that may not exist

Evidence: criterion 7 requires `plan-keywords.ts` to exit 1 "naming the entry" also "for any present `office_pages` (`[]` included) on a business whose GBP offices sit in one distinct office city." An empty list has no entry to name, and for a non-empty list the one-city fault is the list itself, not any one entry. The existing refusal pattern names a key path, not an entry value: `keyword-research.ts:planPins` refuses with `pins.<service>` / `pins.<service>.<office>` detail under `OVERRIDE_STALE`.

Consequence: as written, the `[]` one-city case cannot be met literally. Reword to naming the `office_pages` key (and the bad entry only for the unknown and repeated cases).

## F3 `read-pages-from-plan` design records a correction its own file does not contain

Evidence: its design `## Binding decisions, verbatim` says "C's D2 and D3 adopted above," but nothing above that line in the file mentions the dual `planReads` slices or the presence-keyed refusal. Those are binding mechanisms in `office-pages-list`'s design only. The same correction paragraph is copied in both designs.

Consequence: the `read-pages-from-plan` implementer can read D2/D3 as in-scope for that leaf. Trim the copy in `read-pages-from-plan` to D1 only.
