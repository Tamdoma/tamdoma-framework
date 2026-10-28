# Review A: verify-fail-blocks

Base: `8d960a461` (origin/main at review). Reviewed head: `f15307e29` (3 commits: `a80dff0` tests, `a11dd69` implementation, `f15307e` citation-only).

## Scope reviewed

`git diff 8d960a461...HEAD`: `gate-repairs.ts` (+27), `test-verify/SKILL.md` (+12/−12), `receipt.json` (sha), plus four test files (1 new). Judged against plan.md decisions D1–D7, the brief's 4 done-criteria, design exclusions (`ROUTE_KINDS` stays kind table; `_template.md` untouched), and implementation/report.md.

## Judgment

Product diff implements the design exactly:

- D1: `runDir` validates id first (kept bad-id refusal), resolves via `resolveHandoffPhaseDetailed(handoff, handoff.skill)`, `fail(resolution.reason)` (never-silent; `gate-repairs:` exit 1) on any non-`resolved` status. `GateHandoffLike` widened to the `HandoffRouteCarrier` fields.
- D2: gate = `phase.repairs_with !== undefined`, nothing else. `ROUTE_KINDS` untouched as the finding-kind table; `emit`/`write-findings` unchanged.
- D4: SKILL.md Step 4 replaces the "whatever the verdict" sentence with FAIL→`result: FAILED` + `coverage: complete` on non-repairs phases (matches `log-facts-contract.md`'s ran-everything-but-failed wording); epilogue runs `run-dir` first on every route, `NOT_REPAIRS_GATE` ends it, a printed dir continues the epilogue verbatim. `ROUTE_KINDS` no longer names applicability.
- D5: `epilogue_sha256` re-pinned; `check-gate-run-receipts` passes (`check gate-receipts: 0`).
- D6: refit callers (`foundation-split` comp lane, adapter `run-dir` fixtures) carry real blueprint-mode handoff shapes; all green.
- D7: `parallel.md` untouched — its only `run-dir` call is on `repairs_with` gate handoffs (grep-verified: sole programmatic caller outside tests), output unchanged.

Verified on live surfaces: `phaseAdmitsSkill` covers the phase's own skill and `repairs_with` skill, so gate handoffs carrying `skill: test-verify` resolve on both shapes; `readEffectivePhases` honors `CLAUDE_PROJECT_DIR`/`TAMDOMA_TEST_SPEC_ROOT`, so the spawned scratch CLIs resolve the seeded state. A direct-mode or stale handoff exits 1 loudly — the locked design choice.

Criteria evidence (logs under `implementation/`, all on head): criterion 1 → `check gate-repairs-adapter: 0` (28 tests; `NOT_REPAIRS_GATE` for `test-vfb-gate` `development-render-verify` — a `ROUTE_KINDS` key without `repairs_with` — and `mockups-content-verify`; dirs for `content-writing-verify`/`development-render-verify` `repairs_with` gates; loud exit-1 unresolvable). Criterion 2 → `vfb c2` green (FAILED+complete blocks `LOG_RESULT_FAILED`, DONE rerun advances). Criterion 3 → `vfb c3` green (`did not accept` + `1 repair unit`; PASS rerun closes). Criterion 4 → `check verify-fail-blocks: 0` (3 pins). `check cheap: 0`; `akrogon verify` green on `f15307e`. Deliberate `ROUTE_KINDS` break shown red at plan time. `Test-Change:` trailers present and truthful after the message rewrite.

Docs: SKILL.md is the only doc naming the contract; no `AREA.md` in the diff; `docs/reference-index.md` has no `run-dir`/verdict pointer — none stale.

## Findings

No Fixes.

### Nits

- N1 — `gate-repairs-adapter.test.ts` seeds the `test-vfb-gate` fixture by writing `test-vfb-gate.md` into the real `.claude/workspaces/global/blueprints/` through the scratch `.claude` symlink, relying on `afterAll` for removal. Reproduction of the concern: a SIGKILLed test run leaves the file behind; it is an untracked test-named file, never committed, and `readBlueprint` only resolves it when a state names `test-vfb-gate`, so today's consequence is a stray untracked file. Deferred because the alternative (a scratch-local `.claude` tree or new fixture harness) is larger machinery than one test case justifies, and other tests in the file already write into the symlinked tree indirectly via spawned CLIs. Promote to a Fix if a second test needs this pattern or if a leftover ever shadows a real blueprint name.

## Verdict

`nits`
