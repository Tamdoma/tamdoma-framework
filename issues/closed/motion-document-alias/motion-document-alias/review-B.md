# Slot B review

Base `7556d9d9b87339faf32d317eaeb876aaab4a84d1`.
Reviewed head `d41b0f13b1df5e31637c7bd4974725774eeeb6ab`.

Verdict: `fix`.

## Fixes

- **F1. A const alias with an attempted reassignment passes both analysis paths.** Mockup finalize passes authored variant HTML directly to `run-mockup-coverage.js` (variant-assembler.md, step 6). The CLI reads the inline script and reaches `collectBindingContext` at `motion-vocabulary/index.js:525-532`, which adds every matching const declaration to the alias set regardless of writes to that binding. Given a hidden `[data-animate]` element, the probe used `const d = document; d = document.body; Array.from(d.querySelectorAll('[data-animate]')).forEach(element => element.classList.add('shown'));`. The real finalize CLI exited 0, and `extractObserverContract` returned the selector. JavaScript threw `Assignment to constant variable.` before the reveal, leaving that content hidden. Brief “What” and plan D4 exclude reassigned aliases. Retain the declaration-kind check and reject attempted writes to the same binding. The existing reassigned-let case catches a widened declaration-kind check but cannot catch this bug. See `check review-b-alias-cli-probe: 0` in [the diagnostic log](implementation/check-review-b-alias-cli-probe-1795096548194-208596.log). The diagnostic exit records the observed outputs.

## Verification

- C1–C3 use the planned `bun run validators:verify-motion-vocabulary-fixtures` command. The test-only commit changes two test inputs and preserves all existing cases. The final diff changes neither the runner configuration nor which cases execute. I read the [red run](implementation/check-plan-red-motion-fixtures-1795096259360-4126419.log), the deliberate-break logs named in the plan, and the [green run on the reviewed head](implementation/check-motion-fixtures-head-1795096392276-50176.log). The latter ran after both test edits and the library change and passed 75 corpus and 9 drift cases. The direct CLI probe also passed the unmodified alias through `Array.from` and extracted its selector.
- Configured `cheap` check exited 0 in [the verify log](implementation/check-cheap-1795096424201-51519.log). Both consumers passed [the setup-backed retry](implementation/check-motion-consumers-1795096391622-48785.log). The optional [initial attempt](implementation/check-motion-consumers-1795096381333-47641.log) could not resolve `node-html-parser` before the configured install.
- No documented behavior changed. The library README describes static reveal coverage, the mockup finalizer points to the existing CLI, and the Astro mount guide points to the existing library README. No AREA or index paths changed.
- No live or paid operations and no grant activity. The leaf timing ledger matches all 18 completed check logs. The empty first review probe used stdin, which did not reach the run process. Only the argument-backed probe supplied diagnostic evidence.

## Test-Change trailers

Both trailers appear in `8e96239e12e454143d97ce874a22bc4cf3b47f23`. The product commit has none.

- `Test-Change: .claude/skills/_shared/libraries/motion-vocabulary/fixtures/corpus.json adds 9 document-alias cases for brief criteria 1 and 3 and the plan's exclusion conditions; red on 7556d9d9b in check-plan-red-motion-fixtures-1795096259360-4126419.log`. The fixture path matches the test-file rule. The cited red run identifies all three newly accepted corpus forms. The exclusion cases are additive and the plan's deliberate breaks show their failure detection.
- `Test-Change: .claude/skills/_shared/libraries/motion-vocabulary/scripts/verify-fixtures.ts adds observer/const-document-alias-selector for brief criterion 2; red on 7556d9d9b in check-plan-red-motion-fixtures-1795096259360-4126419.log`. The runner filename sits outside the automatic test-file patterns. The cited run confirms this added record failed with the alias selector missing, and the green run used the same runner.

## 2026-11-19 check.repair

- **F1 repaired.** `96533510f87865a6b52c1e4d0c8b4a9d73751ef1` adds one fail-first corpus case with a `Test-Change` trailer citing the finalize path. `c12a8c8e0ff5fe6376436c18352bbc4dffdc8108` keeps the declaration-kind check and uses the existing constant-binding set to exclude writes by binding identity. Both analysis paths share this alias set.
- `check repair-motion-alias-red: 1` reproduced F1 on the original product code. The new case expected `MOTION_HIDE_WITHOUT_DRIVER` and got a pass. [Red log](implementation/check-repair-motion-alias-red-1795096656518-330236.log).
- `check repair-motion-alias-green: 0` ran the planned `bun run validators:verify-motion-vocabulary-fixtures` on the repaired commit. All 76 corpus and 9 drift cases passed, including the original C1–C3 proofs. [Green log](implementation/check-repair-motion-alias-green-1795096683365-342162.log).
- `check repair-motion-alias-observer: 0` confirmed selector extraction for the intact alias and an absent selector for the reassigned alias. `check repair-motion-alias-consumers: 0` passed the Astro and pitch motion coverage and runtime suites. [Observer log](implementation/check-repair-motion-alias-observer-1795096682867-342161.log), [consumer log](implementation/check-repair-motion-alias-consumers-1795096702860-352338.log).
- `akrogon verify` returned green on `c12a8c8e0ff5fe6376436c18352bbc4dffdc8108`. The configured check exited 0. [Cheap check log](implementation/check-cheap-1795096735573-343903.log).
