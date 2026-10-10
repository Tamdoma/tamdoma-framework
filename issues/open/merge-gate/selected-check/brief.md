# Brief: selected-check

## What
Change run-test-changed.ts (bun run test:changed) so an empty changed set selects nothing; paths under issues/ and learnings/ are not changes for selection; when the selection equals every candidate it runs `bun run framework:verify:core` instead of the sequential list; and it prints the selected scripts with the changed paths that caused them. Area-selection 2a stays: a changed path outside every owned folder selects every candidate.

## Why
The selector was taken and built on 2026-10-03 but never wired (#212). 4 to 6 of 16 core-first merge reds sat in suites a folder selection runs. Select-all ran 141 scripts one at a time (about 32 min), and an empty diff or an issue file also selected everything. (B) Repair scope and final proof: this run may fix another leaf's bug in-branch only when no lock, feature or acceptance rule changes, with a fail-first test in the owning code; rerun every changed stage and its consumers; stand-ins never count as proof; the final proof is valid at the final commit (standing-design.md, slow-run rule).

## Done-criteria
1. `bun run test:changed` with an owned-folder change runs that folder's suites plus the `always` scripts and prints which changed paths selected them.
2. With no changed paths, or only paths under issues/ or learnings/, it selects and runs nothing and exits 0.
3. A changed path outside every owned folder runs `framework:verify:core` (parallel lanes) rather than the sequential list.
4. An unowned registered script still fails with the file to edit named, and at the real package scripts no candidate is unowned.
5. The implementation report records one select-all run and one owned-folder run, each with wall time.
