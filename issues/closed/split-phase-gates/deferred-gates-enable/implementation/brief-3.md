# Brief-3: gate-enablement hook test (U3)

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/deferred-gates-enable-u3

## 1. Goal

Plan D5/D6/D8 and brief C1-C4: one hook test file proving the four gates run and pass on the correct fixture through the hook and through the post-build-gate.md procedure, fail singly on their own functional break, read only the published build, and run after composition coverage. Starts after U1 and U2 have landed.

## 2. Numbered acceptance criteria

1. New file `.claude/hooks/tests/deferred-gates-enable.test.ts` passes under `bun test --isolate` with the `./` path prefix: hook pass on direct `build-verify` with the real scripts and no pending gate (C1 hook); mechanical post-build-gate.md procedure run (parse live list, file order, `${dist_root}` from the published record, one spawn per gate) with all four exiting 0 (C1 doc); static live-entry shape plus composition-before-architecture index assertion (C1/C4).
2. Four single-break cases from U2's `MUTATIONS.md`: each hook run pends exactly the broken gate with its D7 finding (C2); direct runs show 3-green/1-red isolation.
3. Two-build cases through the hook and direct: breaking only the unpublished populated build keeps all green; breaking only the published build fails with the published findings (C3).
4. Temp-copy fidelity: the filtered temp gate file's four entries are entry-wise equal to the live file.
5. `bun test --isolate` passes for the neighboring live-file suites (`gate-route-binding-live-list.test.ts`, `verification-gates.test.ts`, `gate-route-binding-replay.test.ts`).
6. The section 7 command passes.

## 3. Read-first list

- `.claude/hooks/tests/gate-route-binding-live-list.test.ts` (temp-skill pattern to copy: chdir, fresh `.build-published.json` per run, `completeDispatch`, restore in `afterAll`)
- `.claude/hooks/tests/fixtures/deferred-gates-enable/MUTATIONS.md` (U2's verified mutations; landed before this unit starts)
- `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md` (Gate list procedure: file order, skip rules, `${dist_root}` from `built_root`, one spawn per gate)
- `.claude/skills/dev-build-astro/verification-gates.json` (live entries under test)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- Owns: `.claude/hooks/tests/deferred-gates-enable.test.ts` only.
- Chunks that must land first: U1 (enabled flags), U2 (fixture + `MUTATIONS.md`). Shared test resource: none. Wave: 2.
- Temp-skill layout per test: `<tmp>/.claude/skills/dev-build-astro/verification-gates.json` = live file filtered to the four ids; symlink `scripts/`, `kit/` whole from the repo; symlink `<tmp>/.claude/skills/_shared` to the repo `_shared` so `../kit`, `../../_shared`, `./lib` requires resolve; copy the U2 template to `<tmp>/site`, write fresh `.build-published.json` (`built_root` absolute, `built_at` newer than dispatch open).
- Hook entry: `completeDispatch(dispatch, { skillName: 'dev-build-astro', argsPath, handoff })` with direct-mode handoff on route `build-verify`; assert via `getPendingVerificationGate()` null (pass) or gate id plus finding (negatives).
- Doc-procedure run: `spawnSync(process.execPath, [script, ...substitutedArgs])` per gate in file order; substitute `${project_path}` etc. from test inputs and `${dist_root}` from the published record only.

## 5. Do-not, reasons and exceptions

- Do not edit the fixture, gate list, scripts, hook, or any existing test: this unit only adds one file proving wiring. Exception: none.
- Do not mock a verifier or assert on stub launches for the four gates: the point is real scripts on real files. Exception: none.
- Do not add routes, cases, or edge coverage beyond criteria 1-4: route matching and verifier internals belong to other leaves. Exception: a revised brief from A.
- Do not widen scope on surprises: return a mismatch with evidence instead of changing scope or an interface. Exception: a revised brief from A authorizing the change.
- Restated: one new file, real scripts, criteria 1-4 only; anything beyond that needs a revised brief.

## 6. Ordered steps

1. Read the live-list pattern, `MUTATIONS.md`, and the gate-list procedure; sketch the temp layout and case list (all criteria).
2. Write the test file: setup/teardown, static assertions, hook pass, doc-procedure pass, four negatives, two-build cases, fidelity case (criteria 1-4).
3. Run `bun test --isolate` on the new file with `./` prefix from the repo root; iterate until green; paste output (criteria 1-4).
4. Deliberate-break check: confirm at least one negative fails before its fix path is exercised (criterion 2 red evidence); paste the red output.
5. Run the three neighboring suites under `--isolate`; paste outputs (criterion 5).
6. Run the section 7 command; paste output. Commit only the owned file.

Advisory size: 1 file, under 24 turns.

## 7. Commands

```sh
export AKROGON_BASE=0892ca8e2e395504a1bafdbf727d74a50714faa8
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

## 8. Done-when, evidence and report

Done when criteria 1-6 hold and the chunk is committed. Report the commit ID, case list per brief criterion, pasted green outputs plus the deliberate-break red output, neighboring suite outputs, and section 7 output. New test file: no Test-Change trailer.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
