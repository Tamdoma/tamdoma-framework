# Final-shape check B: re-opened cut rule

Slot B, 2026-12-05.

## 1. Conflicts with locks or taken answers

- D1 · 3a against N3. "The 176 files get the 1a pass" collides with "the risk set is trimmed only after N3" in the same shape. By my sort on `3b481fb0de`, risk-flagged files are 15 of 38 in satellite-chain, 7 of 80 in satellite-render and 50 of 95 in satellite plan and content (`slots/split-B-scripts/areas.py`, `table.py` risk fields). Change: 3a says the pass covers the files with no risk flag now, and the flagged ones wait for N3.
- D2 · "2. Stop everything." The shape reads it as every framework leaf. The words may also cover charting, including the open lean-check-classes round. Change: the watch confirms the scope with the operator.
- The rest: none.

## 2. Wrong facts or attributions

- D3 · "emdash's 96 files wait for N1 (lock 2a)" has no source I can find. emdash-test-audit ran and merged under the old rule, so lock 2a did not hold it. My sort held only live-site-audit, pitch and journey-strategy for N1 (`areas.py`, `N1` pattern). Change: name the N1 row that covers emdash, or give emdash the same pass as the satellite areas.
- D4 · "The exact case that caught a regression (found from failing case titles)" is true only for titles that match one file. My run left 141 titles unmatched (`history.py`, `unmatched_titles`). Change: unmatched titles are listed for the reviewer, and their files are not treated as having no catch.
- `Tamdoma/akrogon#187`: open, none.

## 3. The cap line

- D5 · "Unjudged files are not kept by default" can be read as "deleted by default". Better wording: "A leaf ends with every file in one of three states: deleted, kept with a named reason, or listed unjudged. An unjudged file has no keep reason yet. The area is not done until its unjudged list is empty, and the follow-up leaf for that list is named in the same handoff."

## 4. Mechanism

- D6 · The hold. `akrogon stop --all` stops every in-progress open leaf, ends its seats at once, keeps the worktree and records it in `~/.akrogon/stopped.yaml`. `akrogon pause` stops automatic dispatch for the repo (`~/.akrogon/paused.yaml`). Both are needed, or planned leaves start on the next pass. Source: akrogon guide `12-when-work-stops.md`. Stop does not wait for a commit. Change: "running seats keep committed, verified work" becomes "the watch tells each seat to commit verified work, then stops it. Uncommitted work stays in the worktree."
- D7 · Re-brief. I found no akrogon command that changes a started leaf's brief. I searched `akrogon --help`, the guide and the chart-issues skill. `akrogon start` resumes the same leaf with its old plan. So the re-briefed audits, the second pass and the lane-split leaf are new leaves handed off from this chart in a new handoff review. Open: how the six old leaves end with landed work kept. I could not confirm what `akrogon close --by` does.
