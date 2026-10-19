# Repair sub-brief 7: re-record ecommerce `good` and `omit-fact` under the corrected writer rule

Worktree: `/home/ivan/.akrogon/worktrees/framework/purchase-facts-u7` (all paths below are relative to it)

## 1. Goal

Review-B F2 repair: the writer rule changed from "state `value` verbatim" to "state in the writer's own words with `value` meaning preserved". These two full-chain live cases must be re-recorded at the leaf's committed head so the committed evidence reflects the corrected contract: `good` (bare run) and `omit-fact` (`--page-variant omit-fact`). These are live `claude -p` runs, each tens of minutes.

## 2. Acceptance criteria

1. `.claude/hooks/tests/fixtures/client-voice-spine/ecommerce/good/` is fully re-recorded: every committed file in the dir reflects this run (the driver deletes and rewrites the dir; do not keep stale files).
2. `.claude/hooks/tests/fixtures/client-voice-spine/ecommerce/omit-fact/` fully re-recorded the same way.
3. Both `meta.json` files carry this run's `source_revision` (the worktree HEAD), `recorded_at` and `capture_command`.
4. `omit-fact/review/log.md` `## Edits` names `product-pages/pantry-pack.md` — the review lane repaired the planted omission.
5. Exactly one commit touching only `ecommerce/good/` and `ecommerce/omit-fact/`.

## 3. Read-first list

- `.claude/hooks/tests/fixtures/client-voice-spine/ecommerce/README.md` — case layout and recapture commands.
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts` — header comments `:20-50` for what a recording contains.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths (only these): `.claude/hooks/tests/fixtures/client-voice-spine/ecommerce/good/`, `.claude/hooks/tests/fixtures/client-voice-spine/ecommerce/omit-fact/`.

Two commands, run through `akrogon run-check` one at a time in the foreground with a timeout above the expected live-run length (each launches real `claude -p` sessions; past runs took roughly 10-25 minutes per case — set your tool timeout to at least 1800s):

```bash
akrogon run-check --name capture-ecom-good-f2 -- bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case ecommerce
akrogon run-check --name capture-ecom-omit-f2 -- bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case ecommerce --page-variant omit-fact
```

Each prints `check <label>: <exit> <path>` to stderr — cite it. A failed run keeps `failure-<case>-<ts>/` under the printed evidence root and leaves the committed case dir untouched; on failure, report the check line and the failure dir path, do not commit a partial.

## 5. Do-not, reasons and exceptions

- Do not touch any other path: no driver edits, no fixture edits, no other case dirs, no test files, no page-variant fixtures. Exception: none.
- Do not edit generated recording content by hand — it is a real run's output; a bad run is a failure report, not an editing task.
- Do not stop the run yourself: no `pkill -f`/`killall`/pattern kills — the pattern would hit sibling runs. A run that must stop uses `akrogon stop-run <run-id>` (the id the `run` line printed at start); a run you cannot stop that way is reported stuck.
- Do not run two captures at once — one command in the foreground, wait for exit, then the next.
- A `good` recording where the writer omits or contradicts a fact and the review lane repairs it is a mismatch, not a commit: report the `## Edits` row(s) citing `sample-products/` so A judges whether the writer rule failed.

Reasons restated: recordings are the leaf's live evidence (done-criterion 7); a hand-touched or interleaved capture would be false evidence. The exception to any exclusion is a revised brief from A.

## 6. Ordered steps

1. Setup (once, serialized):
   ```bash
   flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'
   ```
2. Run the `good` capture (foreground, long timeout). On nonzero exit, skip to step 4 reporting the failure dir.
3. Run the `omit-fact` capture.
4. Verify `omit-fact/review/log.md` `## Edits` names `product-pages/pantry-pack.md` (criterion 4).
5. `git add` only your two owned dirs; commit once, `test(purchase-facts): …` style message matching the repo (check `git log --oneline -10`). No `Test-Change:` trailer — A adds the citation commit when landing.

Advisory size: 2 owned dirs, 2 long commands. Do not "help" a slow run by polling its log; the exit status is the result.

## 7. Commands

Exactly the two `akrogon run-check` commands above, in order, then `git status` to confirm only the two dirs changed.

## 8. Done-when, evidence and report

Both `check <label>: 0 <path>` lines cited, `meta.json` verified (read each, quote source_revision/recorded_at/capture_command), criterion-4 check quoted, one commit on your two dirs only, working tree clean. Report the four lines below plus commit ID and both check lines.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
