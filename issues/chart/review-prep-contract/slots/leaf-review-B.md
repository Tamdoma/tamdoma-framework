## review-prep-log

### B1. Own the existing CLI consumers

Target: `brief.md:5` adds the required `<handoff_path>` argument, but `design.md:25` through `:31` owns no workflow callers and `design.md:39` names only log readers.

Correction: add the workflow callers to ownership and name how each supplies its review-prep handoff. Preserve their working invocation as an observable result. This is required interface migration, not an open implementation choice.

Evidence on main `6a8e5a85b`: `.claude/workflow/scripts/run-satellite-live-replay.ts:1594`, `.claude/workflow/scripts/run-satellite-update-replay.ts:1437` and `:1763`, and `.claude/workflow/scripts/run-satellite-cadence-capture.ts:1037` all invoke this CLI with only the network ID. The existing parser accepts that shape at `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts:450`. Requiring the second argument breaks these consumers unless they change too.

### B2. Define the successful no-work resume

Target: `brief.md:5` and `design.md:5` put the log write after successful `batch-lane.ts create`, while `brief.md:14` promises a log for a matching-fingerprint resume.

Correction: explicitly require the script to write its DONE log when the request is already complete and no batch is created. Inventory existing request artifacts and no newly created handoffs. Make this an observable resume criterion rather than leaving the success condition to the plan.

Evidence on main `6a8e5a85b`: `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts:346` returns `{ units: 0, handoffs: [] }` before assignments, objective and `batch-lane.ts create`. `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts:3831` documents the completed-request case and `:3848` exercises its successful zero-work return. A log write reached only after create misses this existing success path, leaving the worker without the script-owned log.

## audit-route-steps

### B3. Own removal of the schema-test rows

Target: `brief.md:13` requires no references to the removed subroutines, but `design.md:23` through `:30` excludes their schema-test consumer. `design.md:40` leaves its existence as an `Open for the plan:` question.

Correction: add `.claude/hooks/tests/validate-handoff-schema.test.ts` to owned surfaces for removal of the two obsolete `LEAF_DECLARED_INPUTS` rows. Name this consumer and the required change in the contract now.

Evidence on main `6a8e5a85b`: `.claude/hooks/tests/validate-handoff-schema.test.ts:4115` and `:4116` explicitly list `test-audit-satellite-network`'s `validation/post-audit` and `validation/preflight`. The test at `:4176` loads every listed subroutine and requires a non-null manifest at `:4180`. Deleting the subroutine files while retaining these rows fails that consumer and cannot satisfy criterion 1 within the listed ownership.
