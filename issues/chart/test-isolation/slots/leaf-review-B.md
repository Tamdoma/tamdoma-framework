# Slot B Leaf Review: test-run-isolation

Date: 2026-12-02
Reviewed: `ISSUE.md`, `test-run-isolation/brief.md`, `design.md`, `readiness.yaml`, `state.yaml` against `forks/test-isolation.md` (`## Findings`, `## Taken`) and live code.

One disagreement found:

## 1. Wrong fact in `design.md` (`### Q1 re-exec`): `fixture-dispose.test.ts` is not scratch-cwd / no-bunfig across all child runs

- **Quoted line (`design.md` `### Q1 re-exec`):**
  `Nested callers: rerun-named-failures.ts (bun run <script>), parallel-selftest-exit.test.ts and fixture-dispose.test.ts (scratch cwd, no bunfig), and late-case.test.ts (one file at the repo root, re-run, its JUnit output proven intact in charting).`
- **Live code (`.claude/skills/dev-build-astro/test/emdash-kit/fixture-dispose.test.ts`):**
  - Only the first `Bun.spawnSync` (lines 89–95) sets `cwd: scratch`.
  - The second (`the dispose witness removes its scratch after reporting the deliberate leftover`, lines 115–120) and third (`the existing-server case disposes after its first start rejects`, lines 149–154) pass **no `cwd`**, so both inherit the repo root and **do load root `bunfig.toml` and `spec-sandbox-preload.ts`**. They skip re-exec because all three pass `--isolate` explicitly (`[process.execPath, "test", "--isolate", ...]`), not because of a scratch cwd.
  - Why this matters for the implementer: the second test runs a repo-root child with `TMPDIR: scratch` and asserts `expect(readdirSync(scratch)).toEqual([])` (line 122), so it is an active consumer of `spec-sandbox-preload.ts`'s teardown and `--isolate` skip path rather than a no-bunfig caller.

No other disagreements: all five done-criteria are satisfiable inside the owned surfaces without naming test files, assertions, counts or repo health; every binding decision in `forks/test-isolation.md` `## Taken` has a home in `design.md`; and both the Q2 cover list (7 cases in 6 files) and Q3 site list (6 entries across 5 files) match live code.
