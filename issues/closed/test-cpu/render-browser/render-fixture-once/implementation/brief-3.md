# Brief 3 (U3): run-render-sites.test.ts — build the fixture network once per file

Worktree: /home/ivan/.akrogon/worktrees/framework/render-fixture-once-u3

## 1. Goal

Plan decision D3: `run-render-sites.test.ts` builds the upstream fixture network once (a seed), and every spawned `render-fixture-run.ts` child clones it via `--seed`. You own only `.claude/skills/dev-render-satellite/test/run-render-sites.test.ts`.

## 2. Acceptance criteria

1. A `beforeAll` spawns `bun <RUNNER> --prepare-seed <SEED>` once, `SEED` an absolute dir under the existing `RUNS` mkdtemp root (e.g. `join(RUNS, "seed")`), failing loudly on non-zero exit (`proc.status === 0`, stderr tail surfaced).
2. `runChild` passes `--seed <SEED>` to every child spawn; run roots stay per-test.
3. No test body or assertion changes; `afterAll` cleanup unchanged.
4. `beforeAll` imported from `bun:test`.

## 3. Read-first

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/dev-render-satellite/test/run-render-sites.test.ts` — `runChild` is the single spawn site
- `.claude/skills/dev-render-satellite/test/fixture-once.test.ts` — `--prepare-seed`/`--seed` usage reference

## 4. Change list and needed interfaces

- `render-fixture-run.ts` (read-only for you): `--prepare-seed`/`--seed` exist from the U1 commit in your base — `grep -n "prepare-seed" render-fixture-run.ts` first; if absent, return a mismatch.

## 5. Do-not

- Do not edit runner/helper files or other test files; do not change assertions/timeouts/constants; do not add tests.
- Return a mismatch instead of changing scope; exception: a revised brief from A.

Reasons restated: single-file ownership; locked test semantics.

## 6. Ordered steps

1. Confirm `--prepare-seed` exists in the runner.
2. Add `SEED` + `beforeAll` seed spawn with status assertion.
3. `--seed SEED` in `runChild` args.
4. Run section 7 green.

Advisory size: 1 file, ~15 lines, under 8 turns.

## 7. Commands

After `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`:

```
bun test --timeout=30000 ./.claude/skills/dev-render-satellite/test/run-render-sites.test.ts
```

All tests pass; a few minutes wall.

## 8. Done-when, evidence and report

ACs met, command green with pasted tail. Commit on detached HEAD; return commit ID. Message ends with:

`Test-Change: .claude/skills/dev-render-satellite/test/run-render-sites.test.ts leaf plan D3: seed-clone wiring, no assertion changed`

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
