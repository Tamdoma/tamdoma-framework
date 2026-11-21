# Report: repeat-evidence-list (implement)

Mode: serial-solo (one unit, one wave). A implemented with no workers.
Base `7556d9d9b87339faf32d317eaeb876aaab4a84d1`. Head `020860c4e9bd8f51ef95f1615ee17bf64a2e27e8`.
Refresh: fetched origin, rebased onto `origin/main`. The branch was already current (head `2bc663469` unchanged), so the branch did not move.

## Changed files

- `.claude/skills/test-verify/scripts/find-repeated-passages.ts` (new, commit `020860c4e`): the evidence CLI per plan D1-D9. It is the plan sketch with a header comment and one change: the file-read catch now wraps only file-system errors (those with `code`) as exit 2 input errors, and rethrows anything else.
- `.claude/hooks/tests/find-repeated-passages.test.ts` (new, planning commit `2bc663469`). Not edited here.
- No doc changed. Per the plan, the wiring docs belong to repeats-move-to-verify.

## Proof

| Criterion | Test | Command | Commit | Result |
| --- | --- | --- | --- | --- |
| C1-C5 | `find-repeated-passages.test.ts` C1-C5 | `akrogon run-check --name find-repeated-passages-head -- bun test --isolate ./.claude/hooks/tests/find-repeated-passages.test.ts` | `020860c4e` | 5 pass, 0 fail. `check find-repeated-passages-head: 0 implementation/check-find-repeated-passages-head-1795098616270-1462119.log` |

- Deliberate break on the real script: removing the route-depth sort turned C1 red. `check product-break-depth-sort: 1 implementation/check-product-break-depth-sort-1795098612311-1461025.log`. The file was then restored, and the restored file was committed.
- The per-condition breaks for C1-C5 were run at planning. They are recorded in `plan.md`.
- `bun run skills:typecheck` on the uncommitted script, which was committed unchanged as `020860c4e`: `check skills-typecheck: 0 implementation/check-skills-typecheck-1795098605964-1445951.log`.
- `akrogon verify` on `020860c4e`: `verify leaf 020860c4e9bd8f51ef95f1615ee17bf64a2e27e8: green`. Wall time 28s.

## Limits

- Evidence thresholds (12 words, 5-word runs, share 0.5) are not tuned on real pages here. Their fit is judged downstream (plan Limits).
- The sentence splitter breaks on abbreviations such as "Dr.". This is accepted. It shifts only the evidence boundaries.
- No grants, no paid or live launches, no credentials.
