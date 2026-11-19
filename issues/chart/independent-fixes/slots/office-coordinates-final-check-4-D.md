# Final check 4 D: office-coordinates (#716)

Basis: live code read 2026-11-19. Only [c4] items checked.

- D1 The writer item is internally contradictory: the second script cannot both reuse the builder's listing parse with no copy and leave `build-gbp-profiles.ts` byte-identical. That file exports only `buildGbpProfiles` (`.claude/skills/admin-add-business-records/scripts/build-gbp-profiles.ts`, the sole `export`), and its unexported `parseListing` drops `latitude`/`longitude` when it builds the `Listing`. So nothing the second script can import today carries coordinates. It must either re-walk the response JSON itself to extract the two numbers (a partial copy of `parseListing`'s traversal), or the builder file changes to export the parse and carry the fields, in which case only its stdout can stay byte-identical, not the file. One of the two stated constraints has to be dropped and the shape should say which.
