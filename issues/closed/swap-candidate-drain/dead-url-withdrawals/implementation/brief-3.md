# Worker brief 3 (unit U3): withdrawal docs

## 1. Goal

Implement plan.md decision D10: document the `withdrawn_dilutors` ledger record and the taint rewrite so the operator-facing text matches the new opener behavior.

## 2. Numbered acceptance criteria

1. `.claude/workspaces/seo/satellite-network/runbook.md` `predeploy_dilutor_swap` paragraph states: the run records `failed_url` in `withdrawn_dilutors` before candidate selection (deduplicated by url; `cycle_id` = the open cycle or `null`); the record survives every later halt including `PREDEPLOY_NO_CANDIDATES` and no-idea runs; rerunning for an already withdrawn URL is accepted; on every opener run a pending `dilutor_refresh` holding a withdrawn URL is rewritten without it (invalidating its old choice files) and an idea drained to no candidate is replanned or halts the run with `PREDEPLOY_NO_CANDIDATES` naming the lost URLs. Gains the legacy-dead-URL rerun step: an existing network records a known dead URL by rerunning the command for it.
2. `runbook.md` `rebalance_dilutors` paragraph states the same taint rewrite applies on its runs and an unreplaned drain halts `REBALANCE_NO_CANDIDATES` naming the lost URLs.
3. `.claude/skills/test-audit-satellite-network/subroutines/validation/check-dilutor-liveness.md` swap step adds that a known dead URL on a network that predates withdrawals is recorded by rerunning `predeploy-dilutor-swap` for it.
4. `.claude/workspaces/seo/satellite-network/README.md` ledger/schema area gains one line for `withdrawn_dilutors` (url, withdrawn_at, cycle_id or null; written only by predeploy-dilutor-swap).

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/swap-candidate-drain/dead-url-withdrawals/plan.md` D10 and the design's 1a/2a/3a corrections.
- `.claude/workspaces/seo/satellite-network/runbook.md` — paragraphs at ~line 47-49.
- `.claude/skills/test-audit-satellite-network/subroutines/validation/check-dilutor-liveness.md` — line ~47.
- `.claude/workspaces/seo/satellite-network/README.md` — schema field list ~line 46.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths (edit only these): the three files above. Keep each paragraph's existing dense one-paragraph style; insert clauses, don't rewrite sections. `predeploy_dilutor_swap`'s exhausted-halt sentence still says the ledger is unchanged — correct it to "only the withdrawal entry is added". No other file may be touched.

## 5. Do-not, reasons and exceptions

- No code, schema, test or issue-file edits — docs only.
- No invented behavior: only what the plan's D1-D9 state (record-first, dedupe, subtraction, in-place drain, post-write halt).
- Conflicts return a mismatch; the exception is a revised brief from A.

## 6. Ordered steps

1. `runbook.md`: amend the two paragraphs.
2. `check-dilutor-liveness.md`: amend the swap step.
3. `README.md`: one ledger line.
4. `git grep -n 'predeploy\|rebalance_dilutors\|withdrawn' .claude/workspaces/seo/satellite-network/runbook.md` to confirm claims consistent.

Advisory size: 3 files, under 15 turns.

## 7. Commands

```text
git diff --check
```

No test runner applies to doc-only edits.

## 8. Done-when, evidence and report

Four criteria met; one commit on the detached HEAD with only owned paths.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
