# Sub-brief 5: record the `contradict-fact` and `equivalent-fact` captures (unit U5)

Worktree: `/home/ivan/.akrogon/worktrees/framework/purchase-facts-u5` (all paths below are relative to it)

## 1. Goal

Plan decision D9: record the two new full-chain live cases — `--page-variant contradict-fact` and `--page-variant equivalent-fact`. Both case dirs are new (`ecommerce/contradict-fact/`, `ecommerce/equivalent-fact/`). These are live `claude -p` runs, each tens of minutes.

## 2. Acceptance criteria

1. `ecommerce/contradict-fact/` exists as a complete recording: `meta.json`, numbered session dirs, `artifacts/`, `review/` (with `planted-page.json`, `before`, `after`, `log.md`, `diff.txt`), `scripts.json`, `verdict.md`.
2. `ecommerce/equivalent-fact/` exists as a complete recording the same way.
3. Both `meta.json` files carry this run's revision, `recorded_at` and `command`.
4. Exactly one commit touching only those two new dirs.

## 3. Read-first list

- `.claude/hooks/tests/fixtures/client-voice-spine/ecommerce/README.md` — case layout and recapture commands.
- `.claude/hooks/tests/fixtures/client-voice-spine/ecommerce/pages/contradict-fact/pantry-pack.md` and `pages/equivalent-fact/pantry-pack.md` — the planted inputs your runs apply.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths (only these): `.claude/hooks/tests/fixtures/client-voice-spine/ecommerce/contradict-fact/`, `.claude/hooks/tests/fixtures/client-voice-spine/ecommerce/equivalent-fact/`.

Two commands, through `akrogon run-check`, one at a time in the foreground, timeout ≥1800s:

```bash
akrogon run-check --name capture-ecom-contradict -- bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case ecommerce --page-variant contradict-fact
akrogon run-check --name capture-ecom-equivalent -- bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case ecommerce --page-variant equivalent-fact
```

Cite the printed `check <label>: <exit> <path>` line for each. A failed run keeps `failure-<case>-<ts>/` under the printed evidence root and writes no case dir; on failure report the check line and failure dir, do not commit a partial.

## 5. Do-not, reasons and exceptions

- Do not touch any other path — no driver, fixture, test, or other case dir. Exception: none.
- Do not edit generated recording content by hand — real run output only; a bad run is a failure report.
- Do not stop a run by process pattern — `akrogon stop-run <run-id>` only, and report anything un-stoppable as stuck.
- Do not run both captures at once — foreground, one at a time.

Reasons restated: these recordings are criterion-5 live evidence (omission/contradiction repaired, equivalent wording passed); fabricated or interleaved output is false evidence. The exception to any exclusion is a revised brief from A.

## 6. Ordered steps

1. Setup (once, serialized):
   ```bash
   flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'
   ```
2. Run `contradict-fact` capture (foreground, long timeout). On nonzero exit, report and stop.
3. Run `equivalent-fact` capture.
4. Sanity-read `contradict-fact/review/log.md` `## Edits` for a `pantry-pack.md` row, and `equivalent-fact/review/after/product-pages/pantry-pack.md` equal to the planted page (the review should have left it alone). Note either anomaly in your report — do not fix by hand.
5. `git add` only your two dirs; commit once, `test(purchase-facts): …` style. No `Test-Change:` trailer — A adds the citation commit at landing.

## 7. Commands

Exactly the two `akrogon run-check` commands above, in order, then `git status` to confirm only the two dirs changed.

## 8. Done-when, evidence and report

Both `check <label>: 0 <path>` lines cited, `meta.json` verified per case, one commit, clean tree. Report the four lines below plus commit ID, both check lines, and the `## Edits` outcome notes from step 4.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
