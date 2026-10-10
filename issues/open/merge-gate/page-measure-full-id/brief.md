# Brief: page-measure-full-id

## What
page-measure.mjs (:382-387 openBlankTab and its callers) uses the full target id that blepsis 8f3ec8e prints and logs the blepsis runtime dir and its teardown. verify-script-execution.js:351 keeps parsing the id; its stub (dev-build-astro/scripts/fixtures/script-execution-gate/bin/blepsis.mjs:95) prints a full-format 32-hex id if any caller checks the format.

## Why
One merge failure was blepsis "No page list cached": target commands needed pages.json even with a live tab (#207). blepsis now prints full ids that resolve against the live browser; the framework caller must pass them and leave a trail when a runtime dir disappears. (B) Repair scope and final proof: this run may fix another leaf's bug in-branch only when no lock, feature or acceptance rule changes, with a fail-first test in the owning code; rerun every changed stage and its consumers; stand-ins never count as proof; the final proof is valid at the final commit (standing-design.md, slow-run rule).

## Done-criteria
1. page-measure opens a tab, and target commands on it succeed with the runtime's pages.json removed, against blepsis at or after 8f3ec8e.
2. page-measure logs the runtime dir it uses and when it tears it down.
3. page-measure refuses to run with a blepsis older than 8f3ec8e (open_tab printing a short id), naming the required commit.
4. The script-execution gate still passes with its stub.
