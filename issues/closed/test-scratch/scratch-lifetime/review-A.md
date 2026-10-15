# Review A: scratch-lifetime

Base: `176e96f2d3a3c4de2fbebd2dcb2bc8d9224c8a77`. Reviewed head: `06805b5d4eef58fde75815b84b8b25e7639938ed`. Verdict: **nits**.

## Verification evidence

- `akrogon verify` on `06805b5d4`: green (`verify cheap: 0`, log `implementation/check-cheap-1792053505349-2528448.log`).
- Criterion proofs re-spot-checked this pass, committed head, clean tree:
  - crit1 test: `bun test ./.claude/hooks/tests/csp-spine.test.ts -t 'no csp-spine'` → 1 pass.
  - crit3 file: `bun test ./.claude/hooks/tests/capture-failure-mode.test.ts` → 3 pass incl. main test at 13.9 s (evidence path, not the refusal branch).
  - crit4 multi-file shared-process run: `bun test probe+spec-sandbox-paths` → 13 pass, 0 leftovers — preload `afterAll` fires once at process end, not per file.
  - `bun test` multi-file with scratch-repo-lifetime → 14 pass, 0 leftovers.

## Findings against plan/design/criteria

- D1 `createScratchRepo` try/catch + rethrow: matches plan; constructor gap closed; callers' `afterAll` untouched.
- D2 csp-spine: `runSpinePrep` catches throws after `createScratchRepo` and calls `scratch.cleanup()`; callers register in `pending` at creation (equivalent to plan's "inside try"); freshness test finally-removes `embedDir`; `afterAll(() => fx.dispose())` added — required because `createFixtureRoot`'s `process.on('exit')` is dead under `bun test` (lesson recorded). Correct and within scope.
- D3: implemented as plan's corrected form — EISDIR in real `runPrep` via `distRoot` whose `_headers` is a directory; no new parameters, real boundary.
- D4: `prepareRun(variant, spec, pending?, preSpawn?)`; `scratch` pushed right after `mkdtempSync`; `preSpawn` before `spawnChild`; main test drains in nested `finally` after `expectNoNewEntries`; wrong comment fixed. The committed 3b test was corrected mid-pass with a `Test-Change:` trailer citing real output — the original form had a real defect (marker dirtied the following main test's tree).
- D5 corrected mechanism (`afterAll` in preload): verified live — `process.on('exit')` markers never wrote under `bun test` in green/red/`--isolate`/multi-file; `afterAll` fired in all. Criterion outcome unchanged: `tamdoma-hooks-spec-*` gone after green and red exits. Plan Implementation notes record it. Design's stated mechanism differs in letter; outcome identical.
- D6/D7: five `afterAll` removals + four `finally` removals match the named sites exactly.
- Design exclusions kept: no guard test, no new allocation API, no mkdtemp migration, `/tmp/swi` and scratch-writer-isolation untouched, `/tmp` default in `prepareRun` unchanged.
- Kept holders: diff contains zero references to `slot-scratch-artifact-*`/`effort-guard-artifact-*`; untouched.
- Trailer audit: every commit touching `src/test-files.ts`-matched paths carries `Test-Change:` trailers (verified all 10 commits; `83da68fba` has an extra preload trailer because the pick folded two worker commits — harmless).
- Docs: no agent/human doc claims affected — nothing documents test-scratch lifetimes; the diff's only non-test files are the two harness helpers and `learnings/` (lesson committed in-leaf per convention). No AREA.md touched.
- Env/credentials: none required; `akrogon status` showed no Missing lines.

## Nits

- **N1** `spec-sandbox-paths.test.ts` "setter normalizes" test creates `tempRoot`/`relativeRoot` before `setTestSpecRoot(relativeRoot)`, which sits before `try` — a setter throw between creation and `try` would leak the root. Unreachable today (`path.relative` of a mkdtemp path cannot throw, `setTestSpecRoot` has no throw path); evidence to promote: a real `setTestSpecRoot` throw path. No consequence now.
- **N2** `capture-failure-mode` 3a test's first `prepareAndRegister('default', ...)` spawns a real child that is never awaited; `drainPending` removes its TMPDIR mid-run so the child dies early (cannot re-create under the deleted parent — no leftover path, verified: 3a green ×5, no dangling-process kills, zero leftovers). Cosmetic only.
- **N3** `scratch-repo-lifetime.test.ts` restores `process.env.PATH` as `''` if it were undefined (same for TMPDIR handled correctly). `PATH` is always set in this environment; promotion needs an env where it is unset.
- **N4** `83da68fba` retains a `Test-Change:` trailer for `spec-sandbox-preload.ts` though the commit touches only `spec-sandbox-paths.test.ts` (cherry-pick fold of two worker commits). Trailer text is accurate about the fix overall; no functional consequence.

## Operator actions

None.
