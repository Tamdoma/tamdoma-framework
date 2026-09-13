# Implementation report: migrate-charts

## Status: blocked at dependency gate (plan D2, checklist step 1)

No edits were made. The worktree is clean.

## Gate evidence

`akrogon status --charts` (2026-09-13, worktree):

```text
framework
  CHART                         DECIDED  UNSPECIFIED  STAGE       AGE
  client-review-integrations    5/5      0            handed off  1d
  framework-update-recovery     4/4      0            handed off  1d
  handoff-contract-gaps         0/0      1            charting    1d
  hooks-reports-import          8/8      0            handed off  22m
  legacy-lifecycle-residue      1/1      0            charting    1d
  legacy-scripts-machinery      4/4      0            handed off  55m
  satellite-network-operations  7/7      0            handed off  10h
  website-run-defects           7/7      0            handed off  14h
```

Header is `DECIDED`/`UNSPECIFIED`, not `TAKEN`/`FOG`. The installed command (`~/.local/bin/akrogon` → `/home/ivan/Work/infra/akrogon/src/akrogon.ts`) still reads `decisions/` folders and `## Resolution` headings (`src/status.ts:241-244`).

`rename-vocabulary` in the akrogon repo is at `phase: implement` (checked on second dispatch) — not merged, not installed. The design's dispatch-order dependency ("merged and `akrogon install` run before dispatch") is unmet.

If the migration ran now, every chart would report 0/0 under the installed command and done-criterion 3 could never produce matching before/after counts.

## Second blocker ahead (plan open limitation)

`requireCodeOnly` (`/home/ivan/Work/infra/akrogon/src/phase.ts:157`) rejects any `issues/` diff at the `implement → check.review` transition. This leaf's diff is entirely under `issues/chart/` and `issues/closed/*/chart/`. Even after the command is reinstalled, the transition fails until the gate exempts chart paths. `rename-vocabulary` hits the same wall merging its own chart migration, so its landing likely carries the fix.

## Resume condition

Re-dispatch `implement` after `rename-vocabulary` merges and `akrogon install` runs. The plan's D1 snapshot remains the before-counts; if live chart counts drifted meanwhile, D1's drift rule applies.

Second dispatch (same day): gate re-checked, header still `DECIDED`/`UNSPECIFIED`, `rename-vocabulary` now in `implement`. Blocked again, no edits.

Third dispatch (same day): gate re-checked, header still `DECIDED`/`UNSPECIFIED` (`src/status.ts:217` unchanged, `decisions/` still read at :241). `rename-vocabulary` remains at `phase: implement`, attempt B1, unmerged. Blocked again, no edits.

Changed files and reasons: none — blocked at gate.
Tests run: `akrogon status --charts` (gate check, output above); no code changed, no suite run.
Known limitations: dependency `rename-vocabulary` unmerged; `requireCodeOnly` rejects `issues/` diffs.
Unverified criteria: all four done-criteria — no migration performed.
