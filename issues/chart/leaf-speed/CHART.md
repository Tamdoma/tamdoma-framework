# Chart: framework

## Destination
Framework leaves run fewer and narrower test rounds: `test:changed` selects the tests a change can affect, and merge ejections not caused by the leaf drop.

Route: lifecycle (debate no)

## Forks taken
- [issue-208-owner](forks/issue-208-owner.md): 1a, flaky-test-fixes owns Tamdoma/tamdoma-framework#208
- Shared [fix-order](/home/ivan/Work/infra/akrogon/issues/chart/leaf-speed/forks/fix-order.md) 1a: fix the test and merge loop first.
- [test-changed-breadth](forks/test-changed-breadth.md): 2a skip list plus file-level shared-file mappings with a reference check, unknown still selects all
- [flaky-tests](forks/flaky-tests.md): 4a, one leaf fixes the named flaky units by cause

## Open forks

## Fog

## Off route
- Missing test-environment packages (markdown-it, typescript, workerd in fixtures): 25 ejections Oct 2 to 7, none among the 8 since Oct 10.

## Pending steps
none

Done: duplicate `parity`, `contracts`, `test` checks removed in 92b9f3131, verified with `akrogon config` 2026-10-12. #87 `test_changed: bun run test:changed` in 66c03e7a8.

Written 2026-10-13: `issues/open/test-changed-breadth/test-changed-shared-files`, `issues/open/flaky-tests/flaky-test-fixes` (sources Tamdoma/tamdoma-framework#208).

Handed off 2026-10-13
