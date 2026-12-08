# Brief: verify-pin-unlock

## What

Narrow the cases in `.claude/hooks/tests/verify-aliases.test.ts` that pin lane names, lane members, single-script placement, single named files or a file count, and that refuse a dropped script whose file stays, so that a script can leave `framework:verify` while its runner or test file stays on one on-demand list of file paths, and no case fails because a named test file or script was deleted together with its line. Staged-runner behaviour is unchanged.

## Why

The renderer sweep must leave default verify (flaky 3a) and audit leaves must drop custom-runner lines and delete files that pins name (wiring 2a, cut-rule 1a); today those pins would turn `cheap` red for a valid delete in a leaf that may not edit this file.

## Done-criteria

1. On a scratch copy where `test:renderer-expectations` is out of `framework:verify:rest-d` and `.claude/skills/dev-render-satellite/test/record-expectations.ts` is on the on-demand list, `bun run test:wiring-checks` exits 0 (recorded).
2. On a scratch copy where a script leaves verify while its file is neither deleted nor on the on-demand list, `bun run test:wiring-checks` exits 1 naming that script (deliberate break recorded).
3. On a scratch copy where a file pinned by `test:wiring-checks` is deleted and removed from that script and the `hooks:selftest` ignore arguments, and on one where a lane-order-pinned script is deleted with its file, `bun run test:wiring-checks` exits 0 (recorded).
4. A scratch run of `.claude/hooks/scripts/run-verify-stages.ts` with a failing first stage stops before the second stage and names the failing step (recorded).
5. The on-demand list holds file paths only; a path the tree does not have makes `bun run test:wiring-checks` exit 1 (deliberate break recorded).
