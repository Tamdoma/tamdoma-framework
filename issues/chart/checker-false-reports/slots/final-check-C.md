# Final-shape check C: corrected lines only

Evidence checked 2026-10-28 on HEAD `867f672f9`; tiers as in map-C (T1 ran code, T2 read code).

## Disagreements

1. **Q2 pair association (B F10): "(same group)" does not mean one extracted record at the reporter's nesting depth.** In `collectValues` (check-extracted-entries.js:272-302, T2 today), `group` is replaced at every array-of-objects level (`sub = index`) and `key` stays the top-level entry key. So leaves of `items[0].links[1]` and `items[3].links[1]` share the same `key#group` (`items#1`) while sitting in different records. The reporter's shape is exactly this nesting: feature slides each holding `links: Link[]`. A pair test implemented as group equality can therefore certify a pair crossed across two slides' same-index links, where the correction says it must stay uncovered. Criterion 2's one-level crossed fixture still passes either way, so no criterion is unpassable; the corrected rule text overclaims. Record identity is available on each leaf as its `path` (e.g. `items[3].links[1].label`, :282): the correction should name the record by that path's record prefix, not by group. This also settles the placement note in the design: the path exists in `synthesize` today, so an `auditCoverage` placement would need certified pairs threaded into it, which the corrected lines do not mention.

2. **Architecture-gate red-first bullet (B F8, C): one lumped sub-case is already green on the base.** The bullet lists criterion 4's `class:list` cases among those "shown red on the base and green after". The string-literal sub-case with a bare-filename map entry already passes on the base: `class:list={["prose prose-lg max-w-none"]}` passed check 12 in my map-round probe (T1, 2026-10-28) because the current map-parity test substring-matches the whole tag. The red sub-cases of criterion 4 are the identifier form `class:list={[proseClasses]}` and `class:list` combined with a path-form entry. Under the same correction's own rule ("already-passing forms stay green"), the bullet should not claim the string-literal form as red.

## All other corrected lines

None. The Q5 scalar criteria (binding-checks criteria 4-5), Q4 `class:list` entry rules and legacy criterion 5, the F13 check 13 criterion 7, the prefix strip pinned inside `findComponentMapEntryForFile` with scan-helpers unowned, the Q6 exact-path scope with the proof-home split pinned to the direct bun test, and the Q2 separator set all match the code and the Taken picks, leave no guess, and keep every criterion passable within the owned surfaces.
