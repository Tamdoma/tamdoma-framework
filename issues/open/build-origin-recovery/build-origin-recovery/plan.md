# Plan: build-origin-recovery

Seed #677, refusal half. On a pre-record site, `resolveGateDistRootUncached` in
`.claude/hooks/infrastructure/verification-gates.ts` refuses every dist-bound
gate with `GATE_DIST_ROOT_FOREIGN_BUILD` and names no repair. The refusal must
name the missing record, the build-origin integration that writes it, the
`kit/README.md` `Existing-site canonical repair` step 3 install, and a rebuild.
The stale-record refusal stays a separate branch with no install step.

## Decisions

- D1 — Missing-record message content (locked scope: `resolveGateDistRootUncached`
  missing-record branch only). Replace `has no .build-published.json record` with
  one sentence that carries all required tokens; planned form (message only,
  assertions test tokens not exact prose):
  `has no .build-published.json record — the build-origin integration writes it
  when a build finishes; install kit/README.md "Existing-site canonical repair"
  step 3 if missing, then rebuild`.
  The `foreign()` helper prefixes `project <path> … (opened_at <n>)`, unchanged.
- D2 — Stale-record branch unchanged. The `built_at < opened_at` refusal keeps
  `record built_at <n> predates dispatch` and gains no repair text. Shared
  `foreign()` carries no repair token by construction, so adding text to the
  missing branch can never leak into stale; criterion 2's `not.toContain` is a
  negative control only.
- D3 — Kit README `Existing-site canonical repair`: step 3 states the installed
  integration writes `.build-origin.json` inside the built root and
  `.build-published.json` in the project root — the build record the framework's
  dist-bound verification gates read when a build finishes, refusing
  `GATE_DIST_ROOT_FOREIGN_BUILD` while it is missing. Step 4's field list grows
  to `{"site", "base", "format", "trailing_slash", "built_root", "build_id",
  "built_at", "routes", "csp"}` matching `pattern-build-origin.cjs`. Design note:
  this README edit has no brief done-criterion of its own; it is proven by T4's
  section-content assertions (the refusal's cited repair must exist and be
  complete), not by a free-standing doc test.
- D4 — Test location and harness. Design owns
  `.claude/hooks/tests/verification-gates.test.ts` for the new cases (conflict
  noted for review: the existing `GATE_DIST_ROOT_FOREIGN_BUILD` cases live in
  `gate-route-binding.test.ts`; design wins). Each new test builds a
  `createTempProjectRoot` fixture skill (`test-dist-probe`) with one
  `phases: ['*']` blocking script gate bound to `${project_path}`/`${dist_root}`,
  `process.chdir` + `resetRepoRootCache` + `invalidateSkillCache`, calls
  `executeVerificationGates` in-process, and reads `readHookState(true).gate_runs`.
  cwd/env restored in `finally` so earlier tests in the file are unaffected.
  Same shape as `gate-route-binding.test.ts`'s fixture but scoped per-test so
  no `beforeAll` reordering risk.
- D5 — Criterion-3 boundary: the real producer. The test requires
  `pattern-build-origin.cjs` from the source checkout (captured before chdir),
  calls `astro:config:done` then `astro:build:done` with
  `dir = file://` of the fixture `dist/` containing an `index.html`, then runs
  the same gate. `opened_at` is captured before the hook call so the record's
  real `built_at` lands inside the window; the gate script launching (marker
  file with resolved `project_path + built_root`) proves `dist_root` bound.
  `run.build.root` binding asserted equal to `built_root` for the build
  identity the record carried. No `astro build` anywhere (standing design).

## Read-first paths

- `.claude/hooks/infrastructure/verification-gates.ts` — `resolveGateDistRootUncached`
  (the `foreign()` helper and the missing/stale branches, ~lines 320-360).
- `.claude/hooks/infrastructure/published-build.ts` and
  `.claude/skills/dev-build-astro/scripts/lib/dist-dir.js` — `readPublishedBuild`
  resolves `dist-dir.js` through `resolveInRepo`, so the fixture root must hold
  a copy at the same relative path.
- `.claude/skills/dev-build-astro/kit/pattern-build-origin.cjs` — the record's
  real fields and both file writes (`astro:build:done` hook).
- `.claude/skills/dev-build-astro/kit/README.md` — `Existing-site canonical
  repair` section (starts ~line 556).
- `.claude/hooks/tests/verification-gates.test.ts` — owning file; `test()`
  wrapper calls `resetState()`, `afterAll` already exists.
- `.claude/hooks/tests/gate-route-binding.test.ts` — reference fixture shape
  (temp root, fixture skill, marker gate, chdir discipline); do not extend.
- `.claude/hooks/tests/harness/temp-project-root.ts` —
  `createTempProjectRoot` rebinds `CLAUDE_PROJECT_DIR` + `TAMDOMA_TEST_SPEC_ROOT`
  and restores them on `cleanup()`.
- `.claude/skills/_shared/libraries/repo-paths/index.ts` — `resetRepoRootCache`,
  `resolveRepoPathField` absolute-path semantics.
- `.claude/hooks/infrastructure/skill-registry.ts` — `invalidateCache` after chdir.
- `learnings/LESSONS.md` — applied: reset cached repo root on chdir
  (2026-09-28, 2026-10-10), `bun test` needs `./` prefix (2026-09-13),
  leaf artifacts live in the registered checkout (2026-09-13),
  `Test-Change:` trailer single-line format (2026-10-24),
  token assertions over prose sentences (2026-09-30).

## Interfaces used (no new interfaces)

- `executeVerificationGates({skillName, handoff, phase: 'direct-mode', attempt: {session, window_key, opened_at}})` → `{ran, error}`.
- `readHookState(true).gate_runs` → `GateRun` with `outcome?: {kind:'passed'}|{kind:'failed'; output:string}` and `build?: TriageBuildBinding`.
- `pattern-build-origin.cjs` hooks `astro:config:done({config})` /
  `astro:build:done({dir, pages})`.
- `createTempProjectRoot(prefix)` → `{root, cleanup()}`.

## File checklist

| File | Change |
|---|---|
| `.claude/hooks/tests/verification-gates.test.ts` | T1-T4 cases + fixture helpers (committed first, fail-first) |
| `.claude/hooks/infrastructure/verification-gates.ts` | missing-record message only (D1) |
| `.claude/skills/dev-build-astro/kit/README.md` | `Existing-site canonical repair` step 3/4 wording (D3) |

Docs: one human doc affected — `kit/README.md` `Existing-site canonical repair`
(D3). No agent doc affected: `post-build-gate.md` still describes
`GATE_DIST_ROOT_FOREIGN_BUILD` accurately (missing/unparseable/stale), the
design excludes it, and no other doc quotes the old message text (verified by
grep on `has no .build-published`).

## Units and waves

- Wave 1, U1 — criterion tests. Owns `.claude/hooks/tests/verification-gates.test.ts`.
  Writes T1-T4 and shows T1/T4 red at head. No shared test resource.
- Wave 2, U2 — product + doc. Owns `verification-gates.ts` (message) and
  `kit/README.md` (D3). Prerequisite: U1's committed fail-first tests.
- Run is serial-solo: one unit per wave, A implements.

## Criterion proofs

- C1 (missing record names record, kit README repair step 3, rebuild):
  T1 in `verification-gates.test.ts` seeds a project with no
  `.build-published.json`, runs the fixture gate in-process, reads the
  recorded `outcome.output`, asserts `GATE_DIST_ROOT_FOREIGN_BUILD`,
  `.build-published.json`, `build-origin`, `Existing-site canonical repair`,
  `step 3`, `rebuild`. Plus T4 asserting the README section exists and carries
  `GATE_DIST_ROOT_FOREIGN_BUILD` + the full `format`/`trailing_slash`/`csp`
  field list so the refusal's cited repair is real and complete.
  Proof command: `bun test --isolate ./.claude/hooks/tests/verification-gates.test.ts`
  via `akrogon run-check`. Boundary: recorded GateRun output (the operator-facing
  refusal the completer derives). Failure caught: old message names no way out.
  Size: seconds. Rerun: any edit to `resolveGateDistRootUncached` message text
  or the README section.
- C2 (stale record, no install step):
  T2 seeds `.build-published.json` with `built_at` before `opened_at`, asserts
  `GATE_DIST_ROOT_FOREIGN_BUILD` + `predates` present and `kit/README.md`,
  `Existing-site canonical repair` absent. Same command and boundary.
  Failure caught: repair text leaking into `foreign()` or the stale branch.
  Deliberate break shown at planning: repair text appended to the stale branch
  reason string flips the `not.toContain` red (verified, reverted).
- C3 (record written by `pattern-build-origin.cjs` `astro:build:done` after the
  window opens passes the `dist_root` binding):
  T3 requires the committed integration module, runs `astro:config:done` +
  `astro:build:done` on a fixture dist, then executes the gate with
  `opened_at` from before the hook call; asserts the gate run is not
  `GATE_DIST_ROOT_FOREIGN_BUILD`, the probe script marker equals
  `projectPath + ' ' + builtRoot` (script actually launched with bound argv),
  and `run.build.root === builtRoot`. Same command; boundary is the gate
  runner's arg binding. Failure caught: record fields the gate needs
  (`built_root`, numeric/ISO `built_at`) missing or outside the window.
  Deliberate break shown at planning: widening `builtAt < openedAt` to `>=`
  turns T3 red on the same-ms record (verified, reverted; a pure `>`
  inversion is a same-ms tie and does not break).
- Condition trace (skill rule): conditions each decision can break —
  (a) record must be written *after* the window opens: D5's hook ordering,
    covered by C2's stale case (pre-window record refuses) and the C3
    deliberate break; (b) refusal must not name the install step on the stale
    branch: D2, covered by T2 negative tokens + deliberate break;
    (c) refusal must name all repair elements on the missing branch only: D1,
    covered by T1 tokens + natural red at head. No loop, retry, or
    multi-call path between record write and gate read — `opened_at` is fixed
    per attempt and `readPublishedBuildRecord` is called once per binding.
- Existing coverage kept: `gate-route-binding.test.ts` cases (absent record,
  stale record, fresh record argv) still pass unchanged; no `merge_checks`
  additions beyond configured `cheap`.

## Env / blockers

None. `akrogon status` shows no `Missing:` env lines; the leaf uses only local
fixtures and in-process runs — no paid, live, or credentialed operations.

## Red-run records

Kept via `akrogon run-check`; cite `check <name>: <exit> <path>` lines:

- T1/T4 natural red at head: `check plan-red-tests: 1`
  `implementation/check-plan-red-tests-1794993552768-3411565.log` — T1 red on
  `build-origin`/`kit/README.md` tokens absent from the old message (output
  shown: `project <path> has no .build-published.json record (opened_at …)`);
  T4 red on `GATE_DIST_ROOT_FOREIGN_BUILD` absent from the README section.
  T2 and T3 green at head (existing refusal path unchanged).
- C2 deliberate break (repair text appended to the stale-branch reason):
  `check plan-break-stale: 1`
  `implementation/check-plan-break-stale-1794993570316-3416097.log` — T2's
  `not.toContain('kit/README.md')` fails on the leaked text. Reverted.
- C3 deliberate break (`builtAt < openedAt` widened to `>=`): `check
  plan-break-window: 1`
  `implementation/check-plan-break-window-1794995889064-452494.log` — T3 fails
  `not.toContain('GATE_DIST_ROOT_FOREIGN_BUILD')` on the same-ms record
  (`built_at == opened_at` refused). Reverted. Note: a pure `>` inversion is
  a same-ms tie, not a deterministic break; `>=` is the kept break.
- Test commit: `3818198e4` `test: build-origin-recovery dist_root refusal
  criteria (fail-first)` with `Test-Change:` trailer.
