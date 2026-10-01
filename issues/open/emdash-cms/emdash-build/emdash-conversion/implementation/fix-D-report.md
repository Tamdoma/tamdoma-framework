# fix-D worker return (landed as lane commit 5ca806541)

Worktree commit: 55416ba4b (cherry-picked clean). 9 files, owned paths only.

## Delivered (F7 + F8, one mechanism)

- New `scripts/lib/step-record.ts`: `recordStep(name, main)` wraps each convert main, appending
  `{name, exit_code, argv, started_at, seconds}` to gitignored `<project>/.emdash/steps.jsonl`; write-profile
  (first step) resets the record to bound the run.
- F7: write-profile persists `removed` (incl. `dist/` files enumerated before the rename) to
  `.emdash/removed-paths.json`; export adds `removed_paths` with no existence filtering. Snapshot test extended.
- F8: export aggregates all recorded steps + `site-export` into receipt `steps`; `run_seconds` spans first-step
  start through export end (`started_at` set to that instant so `ended_at - started_at` holds).

## Evidence (worker-pasted)

- step-record unit 5 pass; export test real-chain receipt shows steps write-profile/build-seed/fill-local/
  site-export, `run_seconds` 19.0, `removed_paths` with about.astro + 16 dist files; full dir 157 pass + 1
  browser-lock flake (standalone rerun 2/2 green); section 7 green.

## Limitations (accepted)

- No record when `--project` missing/nonexistent. Mid-sequence rerun appends unless write-profile re-bounds.
  Failed-step exit inferred (USAGE→2 else→1); run-gates returns its real code.
- Note for B/L8: `removed_paths` includes renamed-away `dist/*` paths (fixture commits dist/); `commitExactFiles`
  (L8-owned) does not consume the new field yet — this leaf supplies the data only.
