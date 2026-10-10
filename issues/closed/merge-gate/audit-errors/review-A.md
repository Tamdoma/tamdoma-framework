# Review A: audit-errors

Base: `5cb74c3c6` · Reviewed head: `54b0d964c` (two commits: `eff52f7f1` runner conversion, `54b0d964c` video-intake binaryPath anchor).

## Evidence checked

- Diff `5cb74c3c6...HEAD`: run-fixtures.ts 1094 changed lines, fixture-reporting.test.ts +33, video-intake-optimizer.ts +2/−1.
- Exhaustiveness: `status: 'fail'` appears only in `capture` internals (:100); zero `=> 'fail'` / `return 'fail'` / `'fail' as const` remain; `finally` count 25→25 (every body cleanup preserved); all 128 `results.push` sites route through `capture`/`expect*` helpers which self-wrap in `capture`.
- Verdict fidelity spot-checks: `expectHalt` (:1061) now `capture(name, …)` returning early on the expected `AuditHalt`, `fail()` otherwise — same verdict, and unexpected throws become labeled fails instead of crashing the suite (matches "keeps collecting every failure"). `expectVerifyHalt` (:1923) re-throws `FixtureFail` before inspecting halt errors — preserved. Nested `expectHalt` inside `capture` ('LIGHTHOUSE_RUN_FAILED' :2233) propagates inner `detail` — preserved and improved. advancePhaseCase, expectRepairHalt, validate*, evaluatorCases all self-wrap in `capture` — preserved names.
- `cleanupReviewNets()` call count 41→22: the drop is exactly the deleted duplicate calls inside `.then` rejection handlers; each network's cleanup still runs exactly once in the body's `finally` (probe run at implement showed `gate-menu-peer` dirs removed after a throw).
- Terminal block: `printResults` prints `PASS`/`FAIL <name>` + indented detail; final `throw new Error('fixture failures: …')` kept — non-zero exit naming every failure.
- `fixture-reporting.test.ts` asserts: non-zero exit, `FAIL <name>` lines, `error:` + message + `run-fixtures.ts:` stack frame, `condition failed:` label, non-Error throw rendering, stderr naming all three failed fixtures.
- video-intake-optimizer.ts repair: `PROJECT_ROOT` anchored at 4×`..` from `import.meta.dir` (`.claude/skills/_shared/scripts` → repo root); absolute-path `require_` bypasses ancestor walking — verified mechanism with `createRequire` resolving to the parent checkout's `node_modules` inside a leaf worktree. Out-of-plan-path but sanctioned by the implement-issue check-repair rule (selftest blocker); correct and minimal.
- Test-Change trailer present on `eff52f7f1` naming the changed existing test file and its source.
- Docs: no documented behavior changed — SKILL.md/kit for test-audit-satellite-network describe no runner output format; no AREA.md touched.

## Findings

### F1 — Fix: done-criterion 2 has no committed test

Criterion 2 requires "fixture cleanup still runs after a thrown fixture (no staged temp state left behind)". The only proof is the uncommitted probe at implement time. `--selfcheck` stages nothing and `fixture-reporting.test.ts` exercises only printing/exit; a regression deleting a `finally { cleanupReviewNets(); }` (or reordering cleanup out of the throw path) stays green on every committed test and surfaces only as staged `.temp` litter on the next real failure — exactly the invisible-failure class this leaf exists to remove. Missing-test scenario: a capture-wrapped fixture body that stages then throws without `finally` cleanup. Suggested shape (implementer's choice): extend `--selfcheck`/`fixture-reporting.test.ts` so a synthetic body creates a dir under the worktree `.temp`, throws, `finally`-removes it, and the test asserts the dir is absent — or equivalently assert per-fixture `finally` coverage.

### N1 — Nit: condition-fail labels omit observed values

`expectVerifyHalt`/`expectVerifyGapHalt`/`expectHalt` label fails with the condition expression text but not the observed value (e.g. the actual halt message is discarded by `fail('details.every((detail) => message.includes(detail)) && envelopeAbsent')`). Deferred: criterion 1 requires the failed condition's label, which is printed; promoting evidence = a bounce where the label alone cannot identify which expected detail was missing, at which point embedding the observed value is the fix.

## Verdict

`fix` — one Fix (F1), one Nit (N1).
