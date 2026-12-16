# keep-several — test census reason

Areas touched: `.claude/hooks` and `.claude/skills/dev-lens-connector`.

The leaf adds two kept steps in existing test files, red before implementation: one case in `.claude/hooks/tests/selection-fields.test.ts` proving criterion 1 (several planned variants kept, the rest retired, repeated and unplanned paths refused with the state unchanged, the next round publishing exactly the kept set, and a later single pick still recording) and one step in the existing fresh-entry case in `.claude/hooks/tests/phase-advance-decisions.test.ts` proving criterion 4 (`retired_designs` cleared on blueprint re-entry). A later change accepting a repeated or unplanned path, publishing dropped variants again, or dropping `retired_designs` from the fresh-entry clear list passes the single-pick writer test and the round-1 publication test green while a client sees dropped variants in the gallery or the new walk hides variants dropped in an earlier run, because no kept test reached several-select followed by a round-2 publish or seeded `retired_designs` at blueprint entry. No new test file is added.

Existing Lens refine fixtures supply a recorded pick so they exercise refined publishing, including extra pages and font delivery, after kept rounds became possible. All cases and assertions remain unchanged.
