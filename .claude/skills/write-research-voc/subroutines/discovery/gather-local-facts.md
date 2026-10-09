# Gather Local Facts

## Purpose

On route `local`, build the current places, decide the facts pass, and gather outside facts about each place as a draft facts file under `outputs.deliverable_dir`. This subroutine gathers evidence only. It does not save to the business folder.

## Procedure

1. Run this pass even when the VOC decision was `reuse`.
2. Build the current places from the business folder (local-facts library, Method step 1).
3. Decide `build`, `reuse`, `gap` or `refresh` against the saved `<business_data_path>/facts/local.md` (Method step 2). On `reuse`, write no draft, run the check on the saved file for the reply lines, and skip `finalize/save-local-facts`.
4. Research each place the decision covers (Method step 3). Check the owner's own claims first. A disagreeing outside source becomes a `conflicts` row, never an entry.
5. Record every source tried as a `sources_tried` row with its `place`, `result` and `reason`.
6. Write the draft in the local-facts "Facts file format" to `<outputs.deliverable_dir>/local-facts-draft.md`, with `built` set to today and `route: local`. On `gap`, carry the unchanged places' rows over byte-for-byte.
7. Record `facts_started` before the first outside read and count every search and page fetch for `facts_calls`.

## Output

Return the facts decision and reason, the draft path (none on `reuse`), the entry count per place, the conflicts, and the sources tried with their results.
