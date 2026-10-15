# Brief 4 (U4): operator-photos-e2e.test.ts — build the fixture network once per file

Worktree: /home/ivan/.akrogon/worktrees/framework/render-fixture-once-u4

## 1. Goal

Plan decision D3: `operator-photos-e2e.test.ts` builds the upstream fixture network once (a seed), and every spawned `render-fixture-run.ts` child clones it via `--seed`. You own only `.claude/skills/dev-render-satellite/test/operator-photos-e2e.test.ts`.

## 2. Acceptance criteria

1. A `beforeAll` spawns `bun <RUNNER> --prepare-seed <SEED>` once, `SEED` an absolute `mkdtempSync` dir (e.g. `join(tmpdir(), "operator-photos-seed-")`), with `proc.status === 0` asserted and stderr surfaced on failure.
   IMPORTANT: the seed spawn must NOT use the stripped-`PATH` env that `runPhoto` gives render children — it needs real `bun` resolution and repo file access, so spawn with default env (no `env` option or `env: process.env`).
2. `runPhoto` appends `--seed <SEED>` to the child args array; render children keep their stripped `PATH` env and `cwd: REPO` exactly as today.
3. No test body or assertion changes.
4. `beforeAll` imported from `bun:test`.

## 3. Read-first

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/dev-render-satellite/test/operator-photos-e2e.test.ts` — `runPhoto` is the single spawn site; note its env construction (`binDir`, deleted `CLAUDE_PROJECT_DIR`/`TAMDOMA_TEST_SPEC_ROOT`) which must stay child-only
- `.claude/skills/dev-render-satellite/test/fixture-once.test.ts` — `--prepare-seed`/`--seed` usage reference

## 4. Change list and needed interfaces

- `render-fixture-run.ts` (read-only for you): `--prepare-seed`/`--seed` exist from the U1 commit in your base — `grep -n "prepare-seed" render-fixture-run.ts` first; if absent, return a mismatch.

## 5. Do-not

- Do not edit runner/helper files or other test files; do not change assertions/timeouts; do not add tests.
- Do not reuse the photo child's stripped `env` for the seed spawn (AC1).
- Return a mismatch instead of changing scope; exception: a revised brief from A.

Reasons restated: single-file ownership; locked test semantics; env isolation is behavioral.

## 6. Ordered steps

1. Confirm `--prepare-seed` exists in the runner.
2. Add `SEED` mkdtemp + `beforeAll` seed spawn (default env) with status assertion.
3. `--seed SEED` in `runPhoto`'s `args`.
4. Run section 7 green.

Advisory size: 1 file, ~15 lines, under 8 turns.

## 7. Commands

After `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`:

```
bun test --timeout=30000 ./.claude/skills/dev-render-satellite/test/operator-photos-e2e.test.ts
```

All 4 tests pass; a few minutes wall.

## 8. Done-when, evidence and report

ACs met, command green with pasted tail. Commit on detached HEAD; return commit ID. Message ends with:

`Test-Change: .claude/skills/dev-render-satellite/test/operator-photos-e2e.test.ts leaf plan D3: seed-clone wiring, no assertion changed`

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
