# Final-shape check: built-output-gates (Slot C, round 3)

- **F1:** none
- **F2:**
  - **`[r3 B,D]` omits `template.required_relationships`, breaking line 12's `exit 0` proof case:** `_shared/libraries/schema-plan/index.js:85-114` derives `required_relationships` (`{ from, via, to }`) from the same template `@id` patterns as `template.ids`, and `dev-build-astro/scripts/verify-schema-conformance.js:204-223` (`practitioner`, read 2026-11-18) resolves `from` and `to` separately. When `current-url` is unbound in the plan, skipping `SCHEMA_MISSING_ID` at `:196-202` still leaves `[current-url]#webpage` unresolved in `required_relationships`, which matches zero built nodes, emits `SCHEMA_PLANNED_CONTENT_MISSING:<route>:[current-url]#...`, and exits `1` on every relationship-bearing template (`PRODUCT`, `CATEGORY`, `SERVICE`, `LOCATION`). Removal: skip `required_relationships` edges whose resolved `from` or `to` still holds an unbound declared `plan.tokens` token (`isDeclaredToken`, `:53-55`), folding them into the same recorded unproven skip.
- **F3:** none
- **F4:** none
- **F5:** none
- **F6:** none
- **F7:** none

F1: ok
F2: block: `[r3 B,D]` skips unbound tokens in `template.ids` (`:196-202`) but `template.required_relationships` (`:204-223`) still emits `SCHEMA_PLANNED_CONTENT_MISSING` with bracket literals and exits 1
F3: ok
F4: ok
F5: ok
F6: ok
F7: ok
