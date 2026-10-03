# Brief fix-I: removal persistence across reruns (F10)

## 1. Goal

Repair review-B recheck finding F10: a targeted rerun overwrites the persisted removal list with the current
(empty) invocation's removals, so `removed_paths` loses the pending about-route deletion. Pending removals must
survive reruns. Plan check.fix notes round 2; design L8 `commitExactFiles` contract (receipt-driven exact commit).

## 2. Numbered acceptance criteria

1. B's scenario passes: convert (records the about-route + dist removals) → targeted src/data edit → rerun
   profile → export: `removed_paths` still lists `src/pages/about.astro` (and the dist entries). A test automates
   exactly this on a scratch fixture copy.
2. Merge rule: persisted removals ∪ current-run removals, minus paths existing again in the project (a path that
   exists is not removed). Implement in `step-record.ts` (`writeRemovedPaths` reads the previous file, merges,
   writes back); no `write-profile.ts` change expected.
3. First-conversion behavior unchanged (existing export/removal tests green); no receipt-shape change beyond the
   corrected list contents.
4. `bun test` on owned/touched paths + full skill dir green; section 7 green.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `review-B.md` recheck F10 + `plan.md` check.fix notes round 2
- `scripts/lib/step-record.ts` (`writeRemovedPaths`/`readRemovedPaths`, ~106-125)
- `scripts/write-profile.ts` removal recording (~601-637, read-only context)
- `review-B-evidence/repair-1/rerun-result.md` + `targeted-rerun.log` (B's exact repro)

## 4. Change list and needed interfaces

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-conversion-ufix-i` (fresh, detached
at lane HEAD; already in it). Owned paths: `scripts/lib/step-record.ts`,
`test/unit/step-record.test.ts` + removal-persistence test. Landed prerequisites: full lane HEAD incl. fix-A–D.

## 5. Do-not, reasons and exceptions

- Do not touch `write-profile.ts` (peer owns it this wave) or any other script; the merge lives in the helper.
  Exception: none, return a mismatch if the helper cannot see what it needs.
- Do not change receipt shape, step recording, CLIs, or any other behavior. Exception: none.
- Do not touch routes/docs, kit files, compare, gates, or e2e spec. Exception: none.
- Do not weaken the `written_paths`/`removed_paths` tests; extend to the rerun case. Exception: none.
- If `/tmp` fails (inodes), use a scratch dir under `$HOME` outside any git repo.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief
  from A authorizing that change.
- Restated: helper-only merge, no script edits, honest removal tests; mismatches come back to A.

## 6. Ordered steps

1. `bun install` in the worktree; reproduce F10 (rerun empties `removed_paths`) (all criteria).
2. Union-minus-existing merge with the rerun-removal test first (C1, C2); first-conversion regression proof (C3).
3. Owned tests + skill dir + section 7 (C4).
Advisory size: about 3 files, under 20 turns. Real runs take minutes; record wall time.

## 7. Commands

```sh
export AKROGON_BASE=3ba38d7d8c563f033026a14cf6dba91110c9dcc7
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Plus `bun test` on owned test paths for red/green evidence (per plan IN7).

## 8. Done-when, evidence and report

Done when criteria 1-4 hold with pasted results (wall time) and suites + section 7. Commit only owned paths with
message "emdash-conversion fix-I: removal persistence"; return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
