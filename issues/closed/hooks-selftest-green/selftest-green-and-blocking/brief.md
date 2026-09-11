# Brief: selftest-green-and-blocking

## What
`bun run hooks:selftest` exits 0 on main, and `issues/config.yaml` lists it as a named blocking check. Six failing cases across four test files are fixed by one blueprint revert, one test exemption and one snapshot list refresh. No hook behaviour changes.

## Why
The suite went red with commit 485c6835e (info-gathering actor flip plus a batch/batch-writer declaration) and commit 9df4cffb8 (a new input binding not in the vocabulary sweep list). While red it cannot block leaf merges, so every later leaf can regress the hooks unnoticed. hooks-selftest-green chart, 2026-09-12.

## Done-criteria
1. `.claude/workspaces/website/blueprints/local-business-website.md` phase `info-gathering` declares `actor: user`. The `subroutines: [batch/batch-writer]` entry on `content-writing-execution` stays.
2. `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-phase-actor.ts` and the same for `test-user-phase-gate.ts` pass with their existing assertions unchanged.
3. In `.claude/hooks/tests/test-parallel-execution-mandate.ts`, the test "five shipped blueprints preserve their authored no-evidence unit-skill phase shapes" skips phases whose declared subroutines include a `batch/*` entry, with a one-line comment naming the reason (batch inputs are prep outputs and cannot exist at declaration time). Every other phase is still dispatched and asserted as today.
4. `.claude/hooks/tests/test-input-manifest-vocabulary.ts` reviewed list includes `dev-build-astro/phases/font-setup.inputs.required.project_path`, and no other entry is added or removed.
5. `bun run hooks:selftest` exits 0. `bun run hooks:parity` and `bun run contracts:verify` still exit 0.
6. `issues/config.yaml` has `selftest: bun run hooks:selftest` under `checks` and no `advisory` entry for it. `test` and `test_changed` are byte-identical to before.
