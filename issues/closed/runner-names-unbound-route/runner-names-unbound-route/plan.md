# Plan: runner-names-unbound-route

## What ships

`run-verification-gates.ts` `main` prints one of three truthful lines and exits
0 when zero enabled blocking gates bind the run, replacing today's unconditional
`gates recorded` line:

- `no gate binds route <route> for <skill>; nothing verified by this run` — a
  route resolved and no blocking gate binds it (dev-build-astro `apply-change`).
- `no gate binds phase <phase> for <skill>; nothing verified by this run` — the
  registry resolves no dispatch route (phase-bound registries; an unresolvable
  route on a route-bound registry already errors `GATE_ROUTE_UNRESOLVED`).
- `no gate registry for <skill>; nothing verified by this run` — the skill dir
  has no `verification-gates.json`.

A run where at least one gate applied — whether it executed now or already
held a current attempt-bound record — keeps `gates recorded for attempt …` and
exit 0 exactly as today.

## Read-first

- `.claude/hooks/scripts/run-verification-gates.ts` — `main`, `unrecordedGates`,
  `phaseOf`, `skillFor` (the only product file touched).
- `.claude/hooks/infrastructure/verification-gates.ts` —
  `resolveGateApplicability` (returns `{ok:true, gates, dispatchRoute}`;
  missing registry file ⇒ `gates: []`, `dispatchRoute: null`),
  `gateBindingMatches` (routes › phases › phase › unbound-binds-all),
  `executeVerificationGates`.
- `.claude/hooks/tests/gate-runs-outside-hooks.test.ts` — spawn harness:
  `writeSkill`, `writeGates`, `writeHandoff`, `admitPlain`, `seedGateRun`,
  `runGateRunner`, `markerNames`; the new cases join this file.
- `.claude/workflow/orchestrator/handoff-schema.md` L71 — `route` is a legal
  handoff field; `resolveDispatchRoute` reads `handoff.route` without
  `blueprint`.
- `issues/chart/truthful-gates/forks/runner-truth.md` — locked verdict and the
  review correction (the two extra lines).
- `learnings/LESSONS.md` — no lesson covers this mechanism.

## Decisions

- D1 — The true-line selection lives in `main` after the `unrecordedGates`
  call. `unrecordedGates` already resolves applicability once; it returns its
  applied set beside `missing` so `main` selects the line with no second
  registry parse and no second route parse. Its return becomes
  `{ error } | { missing: string[]; applicable: string[]; dispatchRoute; registry: boolean }`.
  `applicable` = enabled blocking binding-matching gates (any id shape — the
  `typeof gate.id === 'string'` filter stays on `missing` only).
- D2 — `registry` = `fs.existsSync(<skillDir>/verification-gates.json)` in the
  runner (new `fs`/`path` imports). The file-existence read already lives in
  `resolveGateApplicability`; re-checking in the runner keeps
  `verification-gates.ts` untouched (the leaf owns only the two files below;
  sibling leaf one-gate-path will touch the shared executor).
- D3 — Line selection: `!registry` ⇒ registry line; else `dispatchRoute !==
  null` ⇒ route line with `dispatchRoute.route`; else phase line with
  `target.phase`. `route` outranks `phase` because a resolved route means the
  registry was route-bound.
- D4 — Message shape: `console.log('run-verification-gates: ' + <line>)`,
  exit 0, same prefix as every other runner line.
- D5 — Placement: the new check sits after the `result.error` and
  `check.error`/`check.missing` branches and before the success print, so
  refusals, executor errors, and still-unrecorded gates keep their current
  output and exit 1.
- D6 — Sibling leaf one-gate-path edits `main`'s failed-gate verdict and the
  executor's skip test; the overlap is merge order only (locked design). No
  dependency declared.
- D7 — Tests go into the existing
  `.claude/hooks/tests/gate-runs-outside-hooks.test.ts`; no new fixture
  harness. `writeSkill` gains a `routes` frontmatter block for the routed
  fixture via a small `writeRoutedSkill` helper; `writeHandoff` stays
  untouched — the selector form parses the handoff directly and needs no
  admitted record.
- D8 — Fixtures: `test-gate-routed` (SKILL.md `routes:` map +
  `verification-gates.json` whose blocking gate binds route `build`), and
  `test-gate-bare` (SKILL.md only, no registry). No-registry and phase-bound
  cases need no dispatch record at all.
- D9 — No `Open for the plan:` items remain in the design.

## Interfaces

- `unrecordedGates(target)` — extended return (D1); its `missing` semantics
  unchanged.
- `resolveGateApplicability`, `gateBindingMatches`, `getSkillByName`,
  `readHookState`, `gateRunCurrent` — reused unchanged.
- `GateTarget.phase` — the `phaseOf()` value (`direct-mode` for recordless /
  direct dispatches) is the `<phase>` printed in the phase line.

## Units

### Wave 1 — U1 (single unit, serial-solo run)

Everything is one edit site (`main`) plus its tests in one file; splitting
gains nothing.

- Owns: `.claude/hooks/scripts/run-verification-gates.ts`,
  `.claude/hooks/tests/gate-runs-outside-hooks.test.ts`
- Shared test resource: none beyond the suite's own TEMP_ROOT fixture.
- Must land first: nothing.

## Done-criteria → tests

### C1a — Unbound route prints the route line, exit 0

Test: new case `t10a-unbound-route` in `gate-runs-outside-hooks.test.ts`.
Fixture `test-gate-routed` with `routes: { build: […] }` and one blocking gate
`routes: ['build']`; handoff file carries `"route": "apply-change"`; runner via
selector form
`--step test-gate-routed --session sess-x --window <handoff> --opened_at 1`.
Assert `status === 0`, stdout contains
`no gate binds route apply-change for test-gate-routed; nothing verified by this run`,
stdout does not contain `gates recorded`, `markerNames()` empty (nothing ran).
- Observation: process stdout + exit status at the CLI boundary; real boundary =
  spawned runner, state before = route-bound registry, after = same (no runs).
- Catches: the #812 false success.
- Command: `akrogon run-check --name unbound-route -- bun test ./.claude/hooks/tests/gate-runs-outside-hooks.test.ts -t t10a`
- Size: seconds. Rerun trigger: any edit to the runner's `main` or
  `gateBindingMatches`.

### C1b — Phase-bound skill, no gate on the phase

Test: `t10b-unbound-phase`. Rewrite PLAIN's registry to one blocking gate
`phases: ['never-binds']` (legs off `writeGates`, auto-restored by
`clearStateArtifacts`), then the selector form with a handoff carrying no
`phase` (`phaseOf` ⇒ `direct-mode`). Assert exit 0 and stdout contains
`no gate binds phase direct-mode for test-gate-plain; nothing verified by this run`.
- Same boundary/size/trigger as C1a. Catches a false success on phase-bound
  registries (dev-build-emdash shape).

### C1c — Skill with no registry file

Test: `t10c-no-registry`. Fixture `test-gate-bare` (SKILL.md only); selector
form. Assert exit 0 and stdout contains
`no gate registry for test-gate-bare; nothing verified by this run`.
- Same boundary/size/trigger.

### C2 — Applicable-gate routes unchanged (run and already-recorded paths)

Covered by strengthening two existing cases, no new harness:
- `t2-runner` (`--handoff`, gates execute): add assertions that stdout contains
  `gates recorded for attempt` and does not contain `nothing verified`.
- New case `t10d-already-recorded`: `admitPlain` + `seedGateRun` for both
  default gates bound to the dispatch's attempt, then `--handoff`; assert exit
  0, stdout contains `gates recorded for attempt`, does not contain
  `; executed:` and does not contain `nothing verified`, `markerNames()`
  empty (recorded gates did not re-run). This is the "already recorded" leg the
  brief names; today it misprints nothing (still green) but it locks the line
  against regressions the new branch could introduce.
- Command: `akrogon run-check --name bound-route -- bun test ./.claude/hooks/tests/gate-runs-outside-hooks.test.ts -t 't2-runner|t10d'`
- Size: seconds. Rerun trigger: edits to `unrecordedGates`/executor skip.

### C3 — Suite green

`bun test ./.claude/hooks/tests/gate-runs-outside-hooks.test.ts` passes with
the new cases. Proof command:
`akrogon run-check --name suite -- bun test ./.claude/hooks/tests/gate-runs-outside-hooks.test.ts`
(also the criterion's own named command; ~2-4 min today per charting proof:
23 pass on 9c9a9f63d7).

## Condition check (per plan-issue rule)

- D1-D3 can break C1's three conditions: the message selects on
  `registry`/`dispatchRoute`/`phase`, so the three t10 cases each violate one
  branch and would fail on the old line (shown red below).
- Condition "never gates recorded when zero applied": each t10 asserts the
  absence of `gates recorded` in stdout.
- Condition "exit 0": asserted via `run.status`.
- Condition "applicable gate keeps today's output": C2 asserts both the run
  and recorded legs; a `missing` non-empty (still-unrecorded) path keeps exit
  1, guarded by unchanged ordering (D5) and the existing t3/t5 cases.
- No time-dependent expectations; no credential/env needs (`env_names: []`).
- No model-choice criterion: line selection is mechanical (`dispatchRoute`,
  file existence) with one right answer — the standing-design line does not
  apply.

## Docs affected

None. The runner's output contract is not repeated in docs (`map-B.md`:
nothing parses the line; recorded logs keep the old text).

## Grant count lines

No paid or live operations. `grants: []` in readiness.yaml. All proof commands
are local `bun test` spawns.

## Red evidence (recorded 2026-11-22 against the unmodified runner)

Each `check <label>: <exit> <path>` line is the kept log (`akrogon log
<path>`); the command ran through `akrogon run-check`.

- `check unbound-route: 1 …/check-unbound-route-1795355106977-2478852.log` —
  t10a red: runner printed `run-verification-gates: test-gate-routed gates
  recorded for attempt sess-unbound-route/1` where the route line is required.
- `check unbound-phase: 1 …/check-unbound-phase-1795355108857-2478986.log` —
  t10b red: runner printed `… test-gate-plain gates recorded for attempt
  sess-unbound-phase/2` where the phase line is required.
- `check no-registry: 1 …/check-no-registry-1795355110461-2479131.log` —
  t10c red: runner printed `… test-gate-bare gates recorded for attempt
  sess-no-registry/3` where the registry line is required.
- `check bound-route: 0 …/check-bound-route-1795355112482-2479242.log` —
  t2 (strengthened assertions) and t10d green today, locking the preserved
  success lines before the new branch lands.
- Full-suite green check is C3's proof command and runs after
  implementation, not as planning red.

Tests committed on the leaf branch ahead of product code:
`429e064b4 test: cover the unbound-route runner lines`.

## Implementation notes

- 2026-11-22 (check.fix): review-B.md F1 handed to A the retry-instruction
  defect B found — SKILL.md's "repeat until it reports the complete set"
  never terminates on a no-gate dispatch. The repair adds a `nothing
  verified`-is-terminal clause to the instruction in the seven skills that
  carry it. This conflicts with standing-design's `No model-facing input
  changes` line for the chart; B judged the exception met because the
  worker's retry contract is the defect the truthful line exposes. The
  locked runner messages and exit codes are unchanged.

## Note for review

`t2-runner`'s new `'; executed: gate-a, gate-b'` assertion pins the executed
list order (registry file order), which the existing suite already relies on
for marker order; brittle only if gate ordering semantics change.

Criterion-proof commands each name their criterion in the Done-criteria
section above; `bun test … -t t10x` filters by test-name substring, bun's
standard flag.
