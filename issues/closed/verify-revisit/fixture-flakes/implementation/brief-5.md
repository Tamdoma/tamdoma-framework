# Brief 5 — stale-axis template restore (leaf fixture-flakes, unit U5, plan D5)

Worktree: `/home/ivan/.akrogon/worktrees/framework/fixture-flakes-u5` (detached at leaf HEAD cfc9a1aee). Edit and commit only there.

## 1. Goal

The criterion-3 test in `.claude/skills/arch-plan-satellite-network/test/dilutor-fit.test.ts` ("a missing artifact or a stale config, citations or pages hash fails naming the stale axis") re-runs the full `stage()` + `buildInputs()` + `runInit()` + `writeEligibility()` pipeline five times (~5 s, timed out at 5 s under load — its recorded flake). Rework it to prepare one valid evidence template and give each arm private state, per brief criterion 3. The committed `stageCalls` guard (delta 1 per test) must pass.

## 2. Numbered acceptance criteria

1. `bun test ./.claude/skills/arch-plan-satellite-network/test/dilutor-fit.test.ts` fully green including the committed `stageCalls - stageBase === 1` assert inside criterion-3.
2. All existing refusal diagnostics kept: missing artifact names missing/MISSING; tampered `config_sha256`/`citations_sha256`/`pages_sha256` halt naming their axis; changed `citations.json` halts naming citations.
3. Deliberate-break evidence (never committed): inside the template's seeded eligibility, e.g. write `binding.citations_sha256 = '0'.repeat(64)` *into the template itself* (or the equivalent plant that breaks the stale-axis check's input) → criterion-3 red; paste the red line, revert. The plant proves the check reads the seeded evidence.
4. `stageCalls` counter usage stays: the counter is file-scoped and other tests still call `stage()` normally.
5. Record the criterion-3 test's measured ms (bun prints it) in your report.

## 3. Read-first list

- Your file: `.claude/skills/arch-plan-satellite-network/test/dilutor-fit.test.ts` (all of it — note `stage()`, `buildInputs()`, `runInit`, `writeEligibility`, `controlRoot`/`artifactRoot` layout, `eligibilityPath`).
- `/.claude/skills/arch-plan-satellite-network/scripts/` — `init.ts` (`runInit`), `network-plan.ts` (`runPlan`), `dilutor-contract.ts` (`loadDilutorEligibility`) — the stale-axis check site.
- `/.claude/workspaces/seo/satellite-network/lib/network-paths.ts` — `networkControlRoot`/`networkArtifactRoot` (what the template snapshot covers).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Shape (deviations need a reason in the report):

- In the criterion-3 test, build once: `stage(); await buildInputs(); await runInit(...);` then `cpSync` a template of `controlRoot` + `artifactRoot` (paths are `join(..., controlRoot)`/`artifactRoot` — snapshot both). The arms that need bound eligibility also need `await writeEligibility(...)` once before the template snapshot, or a second snapshot after it — the missing-artifact arm needs the pre-eligibility state, so snapshot twice (`tplPreEligibility`, `tplEligible`) or copy eligibility in/out per arm; pick whichever is less code.
- Per arm: restore template (`rmSync` roots + `cpSync` back — this is private state, not a re-`stage()`), apply the arm's mutation, `await planError()`, assert the diagnostic. `stageCalls` delta must be 1.
- Watch out: `runInit`/`runPlan` may carry in-memory or path-derived state (hosting ledger seeding, cache resets) — if a pure file-restore breaks an arm (e.g. the seeded draw identity differs), fall back to per-arm `runInit`+`writeEligibility` on the restored template and explain in the report; the `stage()`-once assert still holds since only `stage()` is counted.
- Keep `Date.now` or bun's printed `[N ms]` for the report.

## 5. Do-not

- Do not edit files outside `dilutor-fit.test.ts`. Mismatch otherwise.
- Do not weaken or rename any diagnostic assert, and do not touch other tests in the file (they keep their own `stage()` calls — the committed assert is per-test via `stageBase`).
- Do not commit the deliberate break.

Restated: one owned file, one template + private arm state, all diagnostics kept, guard green; conflicts return as mismatch.

## 6. Ordered steps

1. `cd /home/ivan/.akrogon/worktrees/framework/fixture-flakes-u5 && flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`
2. Rework criterion-3 per section 4.
3. `bun test ./.claude/skills/arch-plan-satellite-network/test/dilutor-fit.test.ts` — all green (acceptance 1–2); paste criterion-3's `[N ms]`.
4. Deliberate break per acceptance 3, record, revert.
5. Commit with trailer `Test-Change: .claude/skills/arch-plan-satellite-network/test/dilutor-fit.test.ts leaf fixture-flakes plan D5: stale-axis arms restore one prepared evidence template`. Report the commit id.

Advisory: 1 file, ~20 turns.

## 7. Commands

- Setup: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`
- Tests: `bun test ./.claude/skills/arch-plan-satellite-network/test/dilutor-fit.test.ts`
- Keep output only via `akrogon run-check --name <label> -- <cmd>`; cite the `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

All 8 tests pass; criterion-3's stage-delta assert holds; measured ms pasted; deliberate-break red line pasted (reverted); commit id reported; worktree clean.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
