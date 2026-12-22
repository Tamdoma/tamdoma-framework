# Implementation report: review-record-save

Base: `09af4f928940bd6f870c4602ec39e1786eed98ba` (prior and new; fetch + rebase `--no-rerere-autoupdate` onto `origin/main` moved nothing at implement start, after commit `0dfe3ebed0`, after `66116f8b94`, and after `4b8d4fc87d`).
Head: `4b8d4fc87d3417af11395f99edf6db2c97ef62b4`, including planning commit `b07a8cfe09` (kept step).

## Changed files

- `.claude/skills/_shared/scripts/gate-repairs.ts` — `writeReview` beside `writeFindings`, `main` dispatch, usage text. Path from `dirname(outputs.log_path)/site-review/site-review.json` only, no repairs-phase gating; handoff without `log_path` fails closed. Refuses before any write on a missing manifest, a manifest with no `capture_id`, a missing/non-string review `capture_id`, or an ID mismatch naming both IDs and the manifest path. Success re-stringifies with two-space indent plus trailing newline and prints `WRITTEN <path>`.
- `.claude/skills/test-verify/subroutines/verify/finished-site-review.md` — Step 3 builds the document (no direct write), Step 2 carried entries go into the new document, both producer-redirect lines change the Step 3 document, and one save step at the end of Step 4 pipes the document to `gate-repairs.ts write-review <test-verify-handoff-path>` once on pass and on fail, after producer redirects and the final verdict settle and before the Repairs epilogue. A mismatch is cured by fixing the document; a missing manifest by rerunning Step 1 capture.
- `.claude/test-growth/review-record-save.md` — census reason for the planning step's +36 `.claude/hooks` lines.
- `.claude/hooks/tests/gate-repairs-adapter.test.ts` — planning commit only (kept step, `Test-Change:` trailer on `b07a8cfe09`); unchanged in implement.

## Commands and proof results

All recorded runs through `akrogon run-check`, worktree as working directory, throwaway script outside the worktree (deleted after the final run).

- Criterion 1 (recorded): `check criteria-proof: 0 .../implementation/check-criteria-proof-1797546875147-768619.log`, rerun on the final head `check criteria-proof-rerun: 0 .../implementation/check-criteria-proof-rerun-1797546965652-835820.log`. Both handoffs (one naming `development-render-verify`, one with no phase) exit 0, print `WRITTEN <dirname(log_path)>/site-review/site-review.json`, and the written file carries the review content.
- Criterion 2 (recorded + kept step): same logs. Mismatch exits 1 naming `capture-b` (review) and `capture-a` (manifest); missing manifest exits 1 naming `.../capture/capture-manifest.json`; the sentinel earlier review is byte-unchanged in both cases. Kept step: `check c2-kept-test: 0 .../implementation/check-c2-kept-test-1797546873263-768379.log`, rerun `check c2-kept-test-rerun: 0 .../implementation/check-c2-kept-test-rerun-1797546965255-835827.log` (1 pass, commit `4b8d4fc87d` tree).
- Criterion 3 (recorded): same proof logs. Stub capture (`SITE_REVIEW_CAPTURE_STUB=1` on `run-site-capture.ts`, acceptable fixture) into `<log_dir>/site-review/capture`, review saved through `write-review`, second stub capture with identical inputs marks all 6 manifest routes `reused: true` with `prior_review` carried, and `/` carries `prior_findings` with cause `proof-cause`.
- Criterion 4 (reviewing seat's reading): the only save instruction in `finished-site-review.md` is the one `write-review` call at the end of Step 4, on pass and on fail, after the producer redirects and before the Repairs epilogue. No line tells the reviewer to write or update `site-review.json` directly; reads of a previous bound review in Step 1 stay.
- Criterion 5 (recorded, shown once): same proof logs. `validateSpecPath` from the worktree denies `.spec/workspaces/website/logs/testing/test-verify/site-review/site-review.json` (`allowed:false`, spec-path-malformed). No hook code changed.

Docs check before the final verify: one read-only helper given only the worktree, the base-to-head diff and the task. It returned one false statement (F1: the save step's refusal remedy for a missing manifest), corrected in commit `66116f8b94`. Sweeps for gate-repairs subcommand listings, direct-write instructions, and tracked pictures found nothing else; test-verify `SKILL.md`'s epilogue correctly omits `write-review` (subroutine Step 4 routes there and places the save before the epilogue).

First `akrogon verify` on `66116f8b94` was red with two causes in this diff: `TS2345` at `gate-repairs.ts:571` (`string | null` passed to `resolveRepoPathField`) and `check:test-census` (+36 `.claude/hooks` lines with no reason file). Both fixed in `4b8d4fc87d` (`?? fail(...)` narrowing; `.claude/test-growth/review-record-save.md`), criteria proofs rerun green above, then refresh (no move) and:

- `akrogon verify` on `4b8d4fc87d3417af11395f99edf6db2c97ef62b4`: `verify leaf 4b8d4fc87d3417af11395f99edf6db2c97ef62b4: green` (`verify cheap: 0 .../implementation/check-cheap-1797546980225-836439.log`).

No command sized minutes, hours or unknown ran outside `akrogon verify`. No paid sessions, no grants used.

## Known limitations

- Criterion 3 is proven through the stub capture seam, which runs the same `findPriorRun` pairing and reuse path; capture code is unchanged and no real-browser run was made (plan gap decision).
- Criterion 4 rests on the reviewing seat's reading, per the plan.
