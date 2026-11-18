# Brief 3 (U3): re-record the Buffalo, national and e-commerce keyword runs

## 1. Goal

Re-record one real `arch-research-keywords` run per fixture case on the landed U1 and U2 code, so the spine stage 2 replay reads current plans, candidates, groups and phrases. Plan unit U3 and grants in `/home/ivan/Work/infra/tamdoma/framework/issues/open/ia-revamp/keyword-intent-geo/plan.md` (sections "Units", "Grants and count lines").

## 2. Numbered acceptance criteria

1. Each case (buffalo, national, ecommerce, in that order) has one capture that exits 0, and its fixture folder `.claude/hooks/tests/fixtures/ia-spine/phrases/<case>/` is committed.
2. After each commit, `bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t '<case filter>'` shows that case's replay cases green. The filters are `Buffalo recording` for buffalo, `national` for national and `e-commerce` for ecommerce.
3. When all three are done, the whole file is green: `bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts`.
4. Spend stays inside the grants. Total DataForSEO cost for the leaf must stay at or under $5.00 and 80 requests, with $0.18 and 2 requests already used. Only buffalo is expected to make new paid calls: 3 city-phrase volume tasks plus 24 geo tasks in 3 files, about $2.43. National and e-commerce are expected at $0.

## 3. Read-first list

- `/home/ivan/.claude/skills/implement-issue/ponytail.md`
- `.claude/hooks/tests/fixtures/ia-spine/scripts/capture-phrases.ts`, header comment
- `.claude/hooks/tests/fixtures/ia-spine/README.md`, the stage 2 capture and re-record text
- `git log -1 --format=%B 75e6a69d1c`, the pattern for fixture commit trailers

## 4. Change list and needed interfaces

You own only `.claude/hooks/tests/fixtures/ia-spine/phrases/{buffalo,national,ecommerce}/**`, as written by the driver.

Shared test resources: the operator DataForSEO account and the recorded skill run grant. Prerequisites (U1 scripts, U2 docs) are already committed at your HEAD.

Launch command, from your worktree root, through run-check so output is kept:

```
akrogon run-check --name u3-<case> -- bun --env-file=/home/ivan/Work/infra/tamdoma/framework/.env .claude/hooks/tests/fixtures/ia-spine/scripts/capture-phrases.ts --case <case>
```

The driver archives committed HEAD, so the worktree must be clean before each launch. It seeds saved answers from `phrases/<case>/answers/`, so reused tasks cost $0.

Fixture commit message: `test: re-record <case> keyword run for provider head terms and geo areas`.
- Add one trailer line per added, changed or deleted path under that case folder, from `git status --porcelain -- <case folder>`.
- Each line reads `Test-Change: <path> real <case> arch-research-keywords capture on the provider head term and geo area contract; required by plan U3, saved answers reused`.
- Put all trailer lines in one final trailer block.

## 5. Do-not, reasons and exceptions

- Never open, print, cat, grep or copy the `.env` file. Credentials are only passed with `--env-file` to the process.
- Run each launch exactly once. Do not retry a failed capture. Return the failure instead, with its exit, the kept log path and the meta or manifest cost. Each launch counts against a 6-run grant and a $5.00 cap, and A decides on retries and writes their count lines first.
- Run nothing that reaches DataForSEO besides the three launches. That means no manual `search-volume` and no `keyword-ideas`.
- Edit no script, skill doc, settings or test. Hand-edit no recorded file. A wrong product output or a wrong test comes back as a mismatch with the failing assertion and the recorded value.
- Do not stop a run by pattern (`pkill -f`). Stop it with `akrogon stop-run <run-id>` from its `run` line.
- Commit messages carry no `Co-Authored-By` line. Do not use git stash.

Reasons restated: paid, counted launches; secrets; locked tests and code. The only exception is a revised brief from A.

## 6. Ordered steps

1. Install dependencies: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.
2. Check that `git status --porcelain` is empty.
3. For each case in order (buffalo, national, ecommerce):
   1. Launch the case in the foreground with a 600000 ms tool timeout, and wait for exit. The exit status is the result. Note the wall time.
   2. On exit 0, read `phrases/<case>/meta.json`, then record `dataforseo.cost_usd`, `dataforseo.requests`, `total_cost_usd`, `wall_ms` and `session_id`.
   3. Before committing, check that the cumulative DataForSEO cost plus $0.18 stays at or under $5.00. Stop and return if it would not.
   4. Commit with the trailers from section 4.
   5. Run the criterion-2 filter through `akrogon run-check --name u3-replay-<case> -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t '<filter>'`.
   6. If it is red, stop and return the failing assertions.
4. Run `akrogon run-check --name u3-spine -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts`.

Advisory size: 3 slow launches of about 3 minutes each, under 30 turns.

## 7. Commands

Use only the launch command, the replay filters and the whole-file run above, each through `akrogon run-check`.

## 8. Done-when, evidence and report

Done when criteria 1-4 hold, with each `check <label>: <exit> <path>` line cited.

Return the three commit IDs and, per launch: the case, the run-check line, the exit, the wall time, the DataForSEO cost and requests, the model cost and the session ID. Then:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
