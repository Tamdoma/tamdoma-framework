# Repair sub-brief 8: re-record ecommerce `contradict-fact` and `equivalent-fact` under the corrected writer rule

Worktree: `/home/ivan/.akrogon/worktrees/framework/purchase-facts-u8` (all paths below are relative to it)

## 1. Goal

Review-B F2 repair: the writer rule changed from "state `value` verbatim" to "state in the writer's own words with `value` meaning preserved". These two full-chain live cases must be re-recorded at the leaf's committed head so the committed evidence reflects the corrected contract: `contradict-fact` and `equivalent-fact` (`--page-variant` on each). These are live `claude -p` runs, each tens of minutes.

## 2. Acceptance criteria

1. `.claude/hooks/tests/fixtures/client-voice-spine/ecommerce/contradict-fact/` is fully re-recorded: every committed file in the dir reflects this run (the driver deletes and rewrites the dir; do not keep stale files).
2. `.claude/hooks/tests/fixtures/client-voice-spine/ecommerce/equivalent-fact/` fully re-recorded the same way.
3. Both `meta.json` files carry this run's `source_revision` (the worktree HEAD), `recorded_at` and `capture_command`.
4. `contradict-fact/review/log.md` `## Edits` names `product-pages/pantry-pack.md` — the review lane repaired the planted contradiction.
5. `equivalent-fact/review/after/product-pages/pantry-pack.md` is byte-identical to `review/before/product-pages/pantry-pack.md`, and the `## Edits` table has no `pantry-pack.md` row — the by-meaning lane left equivalent wording untouched.
6. Exactly one commit touching only `ecommerce/contradict-fact/` and `ecommerce/equivalent-fact/`.

## 3. Read-first list

- `.claude/hooks/tests/fixtures/client-voice-spine/ecommerce/README.md` — case layout and recapture commands.
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts` — header comments `:20-50` for what a recording contains.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths (only these): `.claude/hooks/tests/fixtures/client-voice-spine/ecommerce/contradict-fact/`, `.claude/hooks/tests/fixtures/client-voice-spine/ecommerce/equivalent-fact/`.

Two commands, run through `akrogon run-check` one at a time in the foreground with a timeout above the expected live-run length (each launches real `claude -p` sessions; past runs took roughly 10-25 minutes per case — set your tool timeout to at least 1800s):

```bash
akrogon run-check --name capture-ecom-contradict-f2 -- bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case ecommerce --page-variant contradict-fact
akrogon run-check --name capture-ecom-equivalent-f2 -- bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case ecommerce --page-variant equivalent-fact
```

Each prints `check <label>: <exit> <path>` to stderr — cite it. A failed run keeps `failure-<case>-<ts>/` under the printed evidence root and leaves the committed case dir untouched; on failure, report the check line and the failure dir path, do not commit a partial.

## 5. Do-not, reasons and exceptions

- Do not touch any other path: no driver edits, no fixture edits, no other case dirs, no test files, no page-variant fixtures. Exception: none.
- Do not edit generated recording content by hand — it is a real run's output; a bad run is a failure report, not an editing task.
- Do not stop the run yourself: no `pkill -f`/`killall`/pattern kills — the pattern would hit sibling runs. A run that must stop uses `akrogon stop-run <run-id>` (the id the `run` line printed at start); a run you cannot stop that way is reported stuck.
- Do not run two captures at once — one command in the foreground, wait for exit, then the next.
- An `equivalent-fact` run where the review lane rewrites the planted equivalent wording to the record `value` is a mismatch, not a commit: report the `## Edits` row so A judges whether the lane violated its by-meaning contract.

Reasons restated: recordings are the leaf's live evidence (done-criterion 7); a hand-touched or interleaved capture would be false evidence. The exception to any exclusion is a revised brief from A.

## 6. Ordered steps

1. Setup (once, serialized):
   ```bash
   flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'
   ```
2. Run the `contradict-fact` capture (foreground, long timeout). On nonzero exit, skip to step 4 reporting the failure dir.
3. Run the `equivalent-fact` capture.
4. Verify criteria 4 and 5 (read `review/log.md` `## Edits` in both cases; diff `equivalent-fact/review/{before,after}/product-pages/pantry-pack.md`).
5. `git add` only your two owned dirs; commit once, `test(purchase-facts): …` style message matching the repo (check `git log --oneline -10`). No `Test-Change:` trailer — A adds the citation commit when landing.

Advisory size: 2 owned dirs, 2 long commands. Do not "help" a slow run by polling its log; the exit status is the result.

## 7. Commands

Exactly the two `akrogon run-check` commands above, in order, then `git status` to confirm only the two dirs changed.

## 8. Done-when, evidence and report

Both `check <label>: 0 <path>` lines cited, `meta.json` verified (read each, quote source_revision/recorded_at/capture_command), criteria 4-5 evidence quoted, one commit on your two dirs only, working tree clean. Report the four lines below plus commit ID and both check lines.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
