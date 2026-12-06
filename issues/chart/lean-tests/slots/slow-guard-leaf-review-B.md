# Leaf review: hook-guard-trim-area and the three slow-case-cut leaves, slot B (read only)

Checked against main 5375720d75 and the latest green land log (shared-workflow-trim-area check-verify-1796566562944). At 5 s the log holds 259 cases, 5,437 s: emdash set 75 (2,881 s), satellite set 100 (1,491 s), landed lists 52 (798 s), landed catch-all 25 (192 s).

## Defects
- D1. `slow-case-cut-landed/design.md:206`, the catch-all ("every tracked test file no open trim or cut leaf owns") cannot be done as written. Its 25 slow cases sit in hook files such as `phase-advance-replays.test.ts` (83 s), `pruned-child-replay`, `lost-receipt-replay`, `fork-terminal-stop`, `subagent-stop-handler`, `stop-refusal`, `hook-state`, `agent-ledger` and `declared-output-window` (a P3 row). The same line exempts "walk-control hook tests" with no file list, so the leaf cannot tell which of these it may delete. Fix: name the walk-control files, or cite the file that lists them.
- D2. Same line, two owners. "Open" is not defined, and merged leaves also live under `issues/open/`. If it means "not merged", the emdash files match the catch-all once `emdash-trim-area` merges, while `slow-case-cut-emdash/design.md:206` owns them too. Fix: "a file no leaf design under issues/open/lean-tests lists, whatever its phase".
- D3. `brief.md:14` in all three slow leaves names four kept spines. The kept set is larger (kept-spines/ISSUE.md). Four unnamed spine files have cases of 5 s or more and fall into the D1 catch-all: `client-voice-spine.test.ts` (2 cases, 40 s), `media-intake-spine.test.ts` (9 s), `schema-spine.test.ts` (6 s), `satellite-review-spine.test.ts` (5 s). As written they are deleted, against the Taken's kept-spine exception. Fix: the exception reads "every spine file named in kept-spines/ISSUE.md", and design :206 excludes them.
- D4. `brief.md:13` in all three asks for each runner's seconds from the land log. The log has per-case times and two `verify-stage` lines, and no time per runner command. `design.md:208` only covers a listed file with no case. Fix: the leaf times each owned runner line once through `akrogon run-check`.
- D5. Runner ownership is undefined. `brief.md:5` says "a `package.json` line this leaf owns", but `design.md:206` defines ownership through `### Owned test files` lists, which hold no script lines. Three leaves could claim one runner. Fix: a runner line belongs to the leaf whose listed folders hold the runner's script path, the rule the trim designs use.
- D6. `slow-case-cut-emdash/state.yaml:6` and `slow-case-cut-satellite/state.yaml:6` add `verify-area-lanes`, which slow-tests.md Taken Q2 does not name. The overlap is real (serial and ignore lines in `package.json`, design :206), so keep the blocker and correct the Taken.
- D7. `hook-guard-trim-area/brief.md:21` says "the eight excluded files below", and nothing follows. Fix: "named in the design's Exclusions" (design.md:217).
- D8. Gap: `page-data-annotations-dispatch.test.ts` (8 s, in hook-guard's 69) is owned by no slow-case leaf, and hook-guard brief.md:16 can keep it. Fix: one line in the hook-guard design applying the slow-tests rule to its own files.

## Checked, no defect
- hook-guard: 69 files listed, all on main, 14,165 lines, none of the eight. No overlap with hook-cli, hook-lane or any other design list. `blocked-by: []` is right: the old leaf's blockers `scripted-class-cut` and `verify-pin-unlock` are merged.
- landed: `blocked-by: []` is right. None of its six lists holds a file under `dev-build-emdash/test/` or `satellite-network/test/`, so it never edits a `verify-area-lanes` line.
- The emdash and satellite sets share no file with each other, with landed's lists or with hook-guard.
- `readiness.yaml` is byte-identical to the template in all four.
