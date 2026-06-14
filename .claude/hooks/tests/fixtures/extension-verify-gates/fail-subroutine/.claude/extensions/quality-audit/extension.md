# Quality Audit

## Phase Contracts

### Blocking

| id | produced_by | consumed_by | source_artifact | consumer_artifact | enforced_by | blocks_at_kind | blocks_at_target | failure_code | evidence |
|---|---|---|---|---|---|---|---|---|---|
| `quality-prep-review` | quality-prep | quality-review | - | - | framework-verify | framework-verify-script | framework:verify | EXT-TST-003 | .claude/hooks/tests/test-extension-verify-gates.ts |

### Advisory

| id | produced_by | consumed_by | reason_blocking_not_owned |
|---|---|---|---|

### No Blocking Cross-Phase Contract

| phase | reason_no_blocking_contract |
|---|---|
