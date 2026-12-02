# Map rebuttal, slot C

Loops, dispositions, pitfalls, external operations: none.

## Charts

- R1. Chart 3 mixes outcomes. #968 (lint hides an error), #971 (release publisher ref), #976 (dead test case, machine path) and #960 (zero cases exit 0) are not test-process isolation. A chart has one observable outcome. Change: move those four to small-truths. Chart 3 keeps #997, #974, #988, #984, #987.
- R2. Chart 2 holds six reports with two outcomes (a walk reaches its gate, a check tells the truth). Signpost 4a ranks #1000 and #975 in the first tier and #998, #999, #990, #994 in the third, behind the test harness. Change: take B's split, satellite-walk-gates second and satellite-truth after test-isolation.

## Forks

- R3. F1.1: take a, plus only B's second part. Part two is a separate true defect: `record-residue-acceptance.ts` answered `recorded` while the disposition stayed void (seed #957, step 5), and `artifactCurrent` (`residue-triage.ts:336`) can still void after a is done. Reject B's part three. Narrowing `verification-gate-failure.ts` for direct mode adds a branch to cover a state that a removes.
- R4. F1.4: disagree with B's keep-or-convert list. `verification-gates.test.ts:582-609` are four tests that each do `fs.readFileSync(<source>).includes('<word>')` for `skipVerificationGates`, `execSync`, `spawnSync` and `process.execPath`. That is the exact form signpost 2a deletes. A rename of an import fails them with behavior unchanged, which is #996 again. Change: delete all four with no conversion.
- R5. F2.2: disagree with B. `checkpoint: true` adds an operator stop to every walk to fix a dispatch that ends early. Halting inside `loadPhotosFile` also hits its four review callers (`satellite-review-records.ts:492,566,637,1658`) and the fixtures B's own pitfall names. Hold: halt in network-build only.
- R6. F3.1: disagree with B's preload. The preload already restores `CLAUDE_PROJECT_DIR` and the spec root around every case (`.claude/hooks/tests/harness/spec-sandbox-preload.ts`, `beforeEach` and `afterEach`), and #974 still happens, because the leak is a module-top assignment at file load, outside any case. More restore code repeats what failed. A fail-fast on non-isolated multi-file runs is a new guard (L1) on a state the `test` script already removes. Hold: script plus one `CLAUDE.md` line.
- R7. F3.2: disagree with B's preload placement. A preload sets `process.env` after startup, and #978 records that a default `Bun.spawnSync` child on bun 1.4.5 does not see such changes. The fix would reach some children and not others. `step-commit.test.ts:10,81-87` spawns git with `execFileSync` and explicit options, so the one fixture can pass the variable directly. Hold: the one fixture.
- R8. F3.3: I withdraw my own pick. `createFixtureRoot` is also imported by scripts that run under node and Playwright, where the exit handler does fire: `dev-build-astro/test/mpa-navigation/run.js`, `run-e2e.mjs`, `lead-trigger/run.js`, `version-migration/run.js`, `action-activation/run.js`, `emdash-kit/e2e.spec.ts`, `declared-surfaces/e2e.spec.ts` (command: `grep -rl 'fixture-install/index.mjs' .claude`, non-test files). Deleting the handler would leak roots there. I also do not take B's afterAll switch, which adds a runner-detection branch to a library with two runners. Change: leave `index.mjs` alone, fix only its false comment at `:64-65`, and move the two creations in `emdash-build-site.test.ts:122-125` inside the `try`.
- R9. F4.1: I move to B. Flattening `variants[].optional` into `inputs.optional` deletes a shape instead of modelling it, and an optional input loses nothing by being unconditional. Condition: `scan-skill-shape.ts:595` reads the same shape in subroutine frontmatter, so the leaf must flatten or keep both places together, never one.
- R10. F4.4: hold the launch. B's route widens tool permissions on four skills with no evidence they fail today. `.claude/settings.json:13` allows `Bash(bun:*)`, and the 2026-09-18 failure predates what the current CLI does. One launch settles it. If it fails, B's fix follows unchanged.
- R11. F5.1: split B's reap. Reaping an owner whose pid is dead is safe and I accept it. Reaping an idle live owner contradicts the framework's own rule, "this invocation never quits a browser it did not launch" (`arch-discover-providers/subroutines/discovery/search-providers.md:13`), and can close an operator's headed login session. Change: report, plus reap dead owners only.

## Attribution

- R12. F1.1a cites the write site as `verification-gates.ts:233`. Confirmed: `if (ctx.manifest !== undefined) bindings.manifest = ctx.manifest;`. Lines `:234-236` write the attempt, evaluator and build bindings the same way, which supports settling the siblings in one leaf.
