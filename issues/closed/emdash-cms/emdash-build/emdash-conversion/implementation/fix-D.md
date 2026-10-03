# Brief fix-D: receipt completeness (F7 + F8) — wave 2

## 1. Goal

Repair review-B findings F7 (receipt omits the route deletion) and F8 (receipt timing covers only export).
The conversion receipt must record removals plus every step's result and the whole-run time. Plan check.fix
notes F7/F8; design verification 1a (ten-minute threshold) and the L8 `commitExactFiles` contract. Runs in wave
2, after fix-A/B/C land, because it touches files they own in wave 1.

## 2. Numbered acceptance criteria

1. F7: `conversion-receipt.json` gains the conversion's removed committed paths (e.g. `removed_paths` alongside
   `written_paths`), sourced from a record persisted by the removing script (`write-profile` already tracks
   `removed` in memory at ~528-534 — persist it project-locally; `export.ts` must not re-derive deletions by
   existence filtering). A test with before/after project snapshots asserts the removed route appears in the
   receipt and a `written_paths`-only consumer would miss it.
2. F8: every convert step (write-profile, build-seed, fill-local, crawl-compare, run-gates, export) records its
   result (name, exit code, argv, duration) to a shared project-local record (gitignored `.emdash/`); export
   aggregates all recorded steps into receipt `steps` and sets `run_seconds` to the whole-conversion elapsed time
   (sum of step durations + export, or first-step start to export end — pick the honest one and document it).
   Suggested mechanism: one `scripts/lib/step-record.ts` helper called from each script's main; alternatives
   acceptable if smaller.
3. Receipt shape additions are additive only (`removed_paths`, fuller `steps`, whole-run `run_seconds`);
   existing fields and their meaning unchanged. Existing export tests updated only where they asserted the old
   single-step shape.
4. `bun test` on owned/touched paths + full skill dir green; section 7 green. A real chain + export run shows a
   multi-step receipt with non-zero total time.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `review-B.md` F7/F8 and `plan.md` check.fix notes
- `scripts/export.ts` (receipt construction ~186-242, `computeWrittenPaths` existence filter ~127-185)
- `scripts/write-profile.ts` `removed` tracking (~528-534) and each step script's `main()` entry/exit shape
- `test/export.test.ts` receipt assertions (~164-170 after-snapshot iteration to fix)
- L8 contract note: `commitExactFiles` commits only declared paths (finding trace; the helper itself is out of
  scope — this unit only supplies the data)

## 4. Change list and needed interfaces

Worktree: created by A at wave-2 time at the then-lane HEAD (this brief spawns after wave 1 lands). Owned paths:
`scripts/export.ts`, `scripts/lib/step-record.ts` (new), step-record calls in `write-profile.ts`,
`build-seed.ts`, `fill-local.ts`, `crawl-compare.ts`, `run-gates.ts` mains (minimal one-spot edits),
`test/export.test.ts`, new receipt tests. Landed prerequisites: lane HEAD including fix-A/B/C.

## 5. Do-not, reasons and exceptions

- Do not change any CLI surface or gate/seed/fill/compare behavior; step recording is additive telemetry.
  Exception: none.
- Do not touch routes/docs, kit files, `import.ts`, `spine.ts`, or e2e spec. Exception: none.
- Do not weaken the `written_paths` completeness test; extend it to removals. Exception: none.
- Do not commit the step record or receipts; they stay project-local/scratch. Exception: none.
- If `/tmp` fails (inodes), use a scratch dir under `$HOME` outside any git repo.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief
  from A authorizing that change.
- Restated: additive telemetry only, no behavior change, receipts stay uncommitted; mismatches come back to A.

## 6. Ordered steps

1. `bun install` in the worktree; reproduce F7 (deleted route absent from receipt) and F8 (single-step receipt,
   export-only seconds) (all criteria).
2. Persisted removals + receipt field with snapshot test first (C1).
3. Step-record helper + per-script calls + export aggregation with multi-step test first (C2, C3).
4. Real chain + export multi-step proof + owned tests + skill dir + section 7 (C4).
Advisory size: about 10 files, under 30 turns. Real runs take minutes; record wall time.

## 7. Commands

```sh
export AKROGON_BASE=3ba38d7d8c563f033026a14cf6dba91110c9dcc7
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Plus `bun test` on owned test paths for red/green evidence (per plan IN7).

## 8. Done-when, evidence and report

Done when criteria 1-4 hold with pasted results (wall time), a real multi-step receipt excerpt, and suites +
section 7. Commit only owned paths with message "emdash-conversion fix-D: receipt deletions and timing"; return
the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
