# Final check 4 B: office-coordinates (#716)

Checked 2026-11-19 at HEAD 682e96b9e.

- X1 ([c4] parse, incomplete list). Two more test files run `check-business-facts.ts` and will fail once `--scope local` requires the new file: `.claude/hooks/tests/business-record-lane.test.ts` and `.claude/hooks/tests/trust-facts.test.ts` (grep today). The shape names only `business-facts-check.test.ts` and the ia-spine records case. The leaf should list all four.

Checked and found sound:
- Importing the builder from a second script is safe: its CLI body runs only under `if (import.meta.main)` (`admin-add-business-records/scripts/build-gbp-profiles.ts:217`). The listing parse is not exported today (the only export is `buildGbpProfiles`, `:184`), so the leaf adds the export.
- The ia-spine records case does not conflict with "`buffalo/business/` stays byte-identical": it copies the folder to a temp directory before it runs the check (`.claude/hooks/tests/ia-spine.test.ts:270-273`), so the file is staged in the copy.
- No hook names `gbp-profiles.yaml` (grep of `.claude/hooks`, tests excluded, no match), so no path allow-list blocks the main session's Write of the new file.

No other defect.
