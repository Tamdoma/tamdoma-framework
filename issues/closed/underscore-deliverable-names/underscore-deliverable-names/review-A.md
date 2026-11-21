# Review A: underscore-deliverable-names

Base: `7556d9d9b87339faf32d317eaeb876aaab4a84d1`. Reviewed head: `6954b1e5aa682c3e6a199954cfdc1c928b16036e`.

## Diff

- `.claude/hooks/validation/validate-spec-path.ts:112`: the third capture is now `(_?[a-z0-9-]+)`. This matches the #735 diff in `design.md` character for character. The category (root) and shared patterns are unchanged, as the design excludes them.
- `.claude/hooks/tests/validate-spec-path.test.ts`: one added case in commit `4dc9fdcb0`, before the fix. It carries a `Test-Change` trailer, and no existing expectation changed.

## Criteria

1. Finalize names pass in flat `mockups/` and `mockups/<project>/`. The case checks all four recorded names (both `.ext` and `/path` forms) in both folders against the exact `Valid workspace deliverable path` message, so the unmatched-path advisory allow cannot pass it. The boundary is right: `.claude/hooks/index.ts:83` calls this same `validateSpecPath` in PreToolUse. Red on base: `check-c1-red-main-1795096197513-4106286.log`. Green on head: `check-c12-green-1795096260106-4126893.log`, 13/13. That run was on `6954b1e5a`, after the test's last change.
2. `..` stays refused. Same case. The traversal check at `decideSpecPath` runs before pattern matching. The deliberate break was shown red in `check-c2-red-break-1795096204378-4106935.log`.

## Other readers (design open question)

The plan's D2 trace holds against the live code. `validate-handoff-schema.ts:331` checks `!== 'context'` and `batch-lane.ts:82` checks `=== 'logs'`, so neither result changes. `validate-write-lane-reachability.ts` uses only `.allowed`.

## Checks

`akrogon verify` is green on `6954b1e5a` and `hooks:typecheck` exits 0. Repo `checks` is empty. No covered operation ran and no grant applies.

## Docs

No documented behavior changed. The `displayPattern` `[name][.ext|/path]` stays accurate, and no AREA.md is in the diff.

## Findings

None.

Verdict: ready
