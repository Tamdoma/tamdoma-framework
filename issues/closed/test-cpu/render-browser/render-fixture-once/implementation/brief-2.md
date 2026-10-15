# Brief 2 (U2): favicon-e2e.test.ts — build the fixture network once per file

Worktree: /home/ivan/.akrogon/worktrees/framework/render-fixture-once-u2

## 1. Goal

Plan decision D3: `favicon-e2e.test.ts` builds the upstream fixture network once (a seed), and every spawned `render-fixture-run.ts` child clones it via `--seed`. You own only `.claude/skills/dev-render-satellite/test/favicon-e2e.test.ts`.

## 2. Acceptance criteria

1. A `beforeAll` spawns `bun <RUNNER> --prepare-seed <SEED>` once, where `SEED` is an absolute dir under the file's existing `RUNS` mkdtemp root (e.g. `join(RUNS, "seed")`), and fails the suite loudly if the spawn exits non-zero (assert `proc.status === 0` and surface tail of stderr).
2. `runChild` passes `--seed <SEED>` to every child it spawns; child run roots stay per-test as today.
3. No test body's assertions change. The file's `test(` cases, their order, and `afterAll` cleanup of `RUNS` stay identical.
4. `beforeAll` is imported from `bun:test` (extend the existing import).

## 3. Read-first

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/dev-render-satellite/test/favicon-e2e.test.ts` — whole file; `runChild` is the only spawn site (the nested `runChild("fav-mismatch", ...)` call inside test 3 uses the same helper)
- `.claude/skills/dev-render-satellite/test/fixture-once.test.ts` — shows the `--prepare-seed`/`--seed` argument shapes

## 4. Change list and needed interfaces

- `render-fixture-run.ts` (read-only for you): `--prepare-seed` builds the 4-site network at the positional root and exits; `--seed <dir>` clones it instead of building. Both land in the unit-1 commit you are based on — verify they exist in your worktree before editing (`grep -n "prepare-seed\|seed" render-fixture-run.ts`); if absent, return a mismatch.

## 5. Do-not

- Do not edit runner/helper files (`fixture-ctx.ts`, `render-fixture-run.ts`) — U1 owns them.
- Do not edit any other test file; do not change test assertions, timeouts, or the `RUNS`/`NETWORK_ID` constants.
- Do not add new tests.
- Return a mismatch instead of changing scope; exception: a revised brief from A.

Reasons restated: unit owns exactly one file; locked test semantics; mismatches come back to A, never worked around.

## 6. Ordered steps

1. Confirm `--prepare-seed`/`--seed` exist in `render-fixture-run.ts` in your worktree.
2. Add `SEED` const + `beforeAll` seed spawn with status assertion.
3. Thread `--seed` into `runChild`'s spawn args.
4. Run section 7 command green.

Advisory size: 1 file, ~15 lines, under 8 turns.

## 7. Commands

After `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`:

```
bun test --timeout=30000 ./.claude/skills/dev-render-satellite/test/favicon-e2e.test.ts
```

All 12 tests pass. Wall time may be a few minutes.

## 8. Done-when, evidence and report

ACs met, command green with pasted tail. Commit on detached HEAD; return commit ID. Your commit message ends with a `Test-Change:` trailer:

`Test-Change: .claude/skills/dev-render-satellite/test/favicon-e2e.test.ts leaf plan D3: seed-clone wiring, no assertion changed`

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
