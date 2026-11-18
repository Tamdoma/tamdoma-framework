# Review A: build-origin-recovery

- Base: `d5f0d61912e57cb0bae0419b0f3802f0bcc23345` (AKROGON_BASE, origin/main)
- Reviewed head: `36f9bb77abeb42644bb236db58e2c31c30a58fec`
- Verify receipt: `akrogon verify` green on `36f9bb77`, run
  `55a6c25b-65aa-4e0c-9062-444debd038d4`, `cheap` exit 0
  (`implementation/check-cheap-1794996048317-603939.log`)

## Findings

None.

## Judgment

The diff is one message line, four README lines and the planned test cases —
exactly the plan's file checklist, nothing more.

- C1 (missing record names record, install step, rebuild): the refusal now
  carries `.build-published.json`, `build-origin`, `kit/README.md`,
  `Existing-site canonical repair`, `step 3`, `rebuild`; T1 asserts all of
  them on the recorded GateRun output plus a no-launch marker. Red at head
  before the fix (`check plan-red-tests: 1`), green after
  (`check impl-criteria: 0`).
- C2 (stale branch separate, no install step): the `built_at < opened_at`
  branch is byte-identical to base; T2 asserts `predates` present and both
  repair tokens absent. Deliberate break (repair text on the stale branch)
  went red at planning (`check plan-break-stale: 1`).
- C3 (real producer inside the window binds): T3 requires the committed
  `pattern-build-origin.cjs`, runs `astro:config:done`/`astro:build:done` and
  asserts the gate's marker argv equals `projectPath + ' ' + builtRoot` and
  `run.build.root === builtRoot`. Break-verified (`check plan-break-window:
  1`, `>=` window refusal). Boundary is the gate runner's arg binding, per
  standing design — no `astro build`.
- README edit verified against `pattern-build-origin.cjs`: it writes
  `.build-origin.json` inside the built root and `.build-published.json` at
  the project root with exactly the listed top-level fields
  (`site, base, format, trailing_slash, built_root, build_id, built_at,
  routes, csp`); `format`/`trailing_slash`/`csp` were absent from the section
  at base, so T4's assertions are non-vacuous. `post-build-gate.md` still
  describes `GATE_DIST_ROOT_FOREIGN_BUILD` accurately; no documented behavior
  changed beyond what the design names.
- Test-Change trailer: `4e251a60` carries one `Test-Change:` line naming the
  touched test file and the added cases; format is a single trailer line.
- Fixture hygiene: per-test `createTempProjectRoot`, `chdir` +
  `resetRepoRootCache` + `invalidateSkillCache` restored in `finally`; cwd
  capture `SOURCE_REPO_ROOT` happens at module load before any chdir. The
  repo documents `bun test` running from the repo root, so the constant is
  sound.
- No paid, live or credentialed operations; no grants used; no AREA.md in the
  diff. No `issues/` paths on the branch; worktree clean.
- `runDistProbeGate` returns `error` alongside `runs` but callers ignore it —
  dead return field, no consequence (not raised as Nit: cosmetic, no reader).

Verdict: ready.
