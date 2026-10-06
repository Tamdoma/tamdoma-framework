# Base checks — write-content-contradictions

Base: e612d10ee07104ad28aa51abe8a1a6520b4dad76 (worktree HEAD, = AKROGON_BASE)
Ran 2026-10-05 in the leaf worktree after `bun install` (599 packages; node_modules was absent).

| Command | Result | Log |
|---|---|---|
| `bun run hooks:parity` | exit 0 (17 pass, 0 fail) | $TMPDIR/base-parity.log |
| `bun run contracts:verify` | exit 0 (`contracts: ok`; unrelated warnings in test-audit-backlink-portfolio) | $TMPDIR/base-contracts.log |
| `bun run hooks:selftest` | exit 0 (2196 pass, 0 fail, 146 files, ~119s) | $TMPDIR/base-selftest.log |

TMPDIR = /tmp/akrogon-1000/write-content-contra-2c7bdf006033
