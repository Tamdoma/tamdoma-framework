# Report: ledger-fact-order

Mode: serial-solo (one unit), A implemented inline.
Base: 34b0efd19f41bb15bc33701e17fcfb9b052d7048 (origin/main, refresh at pass start did not move the branch).
Head: aab7479d98f0b5cd1ece648f32ae3ea0c1938feb.

## Changed files

- `.claude/hooks/tests/agent-ledger.test.ts:101`: `factNames` returns `.sort()`ed names (plan D1). Commit carries the `Test-Change:` trailer.

## Criterion 1

Command: `akrogon run-check --name ledger-tmpfs-N -- env TMPDIR=/tmp bun test --isolate ./.claude/hooks/tests/agent-ledger.test.ts`

- Red on base 34b0efd19 (planning): `check red-base-ledger-tmpfs-1: 1 .../implementation/check-red-base-ledger-tmpfs-1-1795100729949-2395832.log`, `-2: 1 ...-1795100730213-2395993.log`. Fails at `agent-ledger.test.ts:211`.
- Green with the fix (working tree identical to aab7479d9): `check ledger-tmpfs-1: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/review-cost-groundwork/ledger-fact-order/implementation/check-ledger-tmpfs-1-1795100796237-2470286.log` (17 pass, 0 fail), `check ledger-tmpfs-2: 0 .../check-ledger-tmpfs-2-1795100805988-2478619.log` (17 pass, 0 fail).
- Deliberate break: removing `.sort()` is the base, red above.

## Checks

- `akrogon verify` on aab7479d9: `verify leaf aab7479d98f0b5cd1ece648f32ae3ea0c1938feb: green`. Wall time 46s.

## Limitations

None. No docs affected. No lesson written.
