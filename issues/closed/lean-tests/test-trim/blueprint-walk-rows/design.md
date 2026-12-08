# Design

## Binding decisions, verbatim

issues/chart/lean-tests/forks/blueprint-essentials.md `## Taken` (2026-12-07). issues/chart/lean-tests/forks/scoped-verify.md `## Taken` and corrections (L1, L2, K1 to K3). issues/chart/lean-tests/forks/seat-full-verify.md `## Taken` and corrections (named test files only, at most 4 workers, no full verify in a seat). issues/chart/lean-tests/forks/cut-order.md correction 2026-12-07 (no-lifecycle route: implement then merge).

## Owned

The walk's test file and its data folders under `.claude/hooks/tests/`, its `package.json` lane line, its K3 reason file. For `blueprint-walk` also: deleting `.claude/workflow/scripts/test-satellite-network-blueprint.ts`, its `package.json` line and its `verify-on-demand.txt` entry. Its stubs under `.claude/workspaces/seo/satellite-network/test/fixtures/blueprint-integration-fixture/stubs/` are reused, and moved only if nothing else reads them.

Not touched: blueprint files, skills, validators and gates (the walk reads them). The lane list and lane shape outside its own line (verify-scoped-collapse). verify-scope-gate.

Open for the implementer: the test file name and the data folder layout.
