# Sub-brief 6: re-record the two prep-only captures (unit U6)

Worktree: `/home/ivan/.akrogon/worktrees/framework/purchase-facts-u6` (all paths below are relative to it)

## 1. Goal

Plan decision D9: re-record the two prep-only live cases — `--records missing-record --prep-only` and `--records missing-fact --prep-only`. These are live `claude -p` runs but shorter than the full cases (prep session only, no writer or review).

## 2. Acceptance criteria

1. `ecommerce/missing-record/` fully re-recorded (driver deletes and rewrites the dir).
2. `ecommerce/missing-fact/` fully re-recorded.
3. Both `meta.json` files carry this run's revision, `recorded_at` and `command`.
4. Exactly one commit touching only those two dirs.
5. Expected outcome to verify and report (do not edit to achieve): each new recording's `pantry-pack.yaml` spec carries `status: failed` with a reason naming the product and, respectively, the missing record / the `sale_quantity` fact, while the other two product specs stay `status: pending`.

## 3. Read-first list

- `.claude/hooks/tests/fixtures/client-voice-spine/ecommerce/README.md` — case layout and recapture commands.
- `.claude/hooks/tests/fixtures/client-voice-spine/ecommerce/records/` — the two variant trees the driver seeds.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths (only these): `.claude/hooks/tests/fixtures/client-voice-spine/ecommerce/missing-record/`, `.claude/hooks/tests/fixtures/client-voice-spine/ecommerce/missing-fact/`.

Two commands, through `akrogon run-check`, one at a time in the foreground, timeout ≥1800s:

```bash
akrogon run-check --name capture-ecom-missing-record -- bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case ecommerce --records missing-record --prep-only
akrogon run-check --name capture-ecom-missing-fact -- bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case ecommerce --records missing-fact --prep-only
```

Cite the printed `check <label>: <exit> <path>` line for each. A failed run keeps `failure-<case>-<ts>/` under the printed evidence root; report the line and dir, do not commit a partial.

## 5. Do-not, reasons and exceptions

- Do not touch any other path — no driver, fixture, test, or other case dir. Exception: none.
- Do not edit generated recording content by hand — if prep did not produce the expected failed spec, report what it actually produced; that is evidence for A, not an editing task.
- Do not stop a run by process pattern — `akrogon stop-run <run-id>` only.
- Do not run both captures at once.

Reasons restated: these recordings are criterion-2 live evidence (prep stops a product with an absent fact or no record); a doctored spec or interleaved run is false evidence. The exception to any exclusion is a revised brief from A.

## 6. Ordered steps

1. Setup (once, serialized):
   ```bash
   flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'
   ```
2. Run `missing-record` capture.
3. Run `missing-fact` capture.
4. Read each new `artifacts/workspaces/website/context/writing/granite-run-supply/unit-specs/pantry-pack.yaml` and the prep session's `return.txt`; record the actual `status`/`reason` and the other specs' `status` in your report.
5. `git add` only your two dirs; commit once, `test(purchase-facts): …` style. No `Test-Change:` trailer — A adds the citation commit at landing.

## 7. Commands

Exactly the two `akrogon run-check` commands above, in order, then `git status` to confirm only the two dirs changed.

## 8. Done-when, evidence and report

Both `check <label>: 0 <path>` lines cited, `meta.json` verified per case, the pantry-pack spec outcome quoted, one commit, clean tree. Report the four lines below plus commit ID and check lines.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
