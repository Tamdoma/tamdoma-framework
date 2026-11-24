# U4 report: repair tests pinning the deleted close-time root holds

Commit: 1a680b11b846babe4c00c0d393aa2f3f732cf0d1

Changed files and reasons:
- .claude/hooks/tests/step-commit-baseline.test.ts — C2, C3a, C3b, C3c, C6, C2b: close-time 'commit pending at phase close' assertions replaced with git show / clean git status checks; the step-staged holds (changed since baseline, content drift, baseline-missing) kept; phase-close commit keys asserted at the checkpoint sites.
- .claude/hooks/tests/held-files.test.ts — C2 sweep test asserts deleteBlueprintPhaseRecords returns the swept declared roots and held_files stays empty; C2 auto-advance asserts the sweep commits out-hold/pre.txt and the root is clean.
- .claude/hooks/tests/phase-advance-decisions.test.ts — C2 sweep test asserts the advanced decision's closingRoots ['held-out/a1', 'held-out/a3'] and held_files empty.

Tests run:
- akrogon run-check --name u4-tests -- bun test --isolate --timeout=30000 step-commit-baseline.test.ts held-files.test.ts phase-advance-decisions.test.ts: 162 pass, 0 fail (log: check-u4-tests-1795468538565-3399198.log)
- bun run hooks:typecheck: exit 0
- grep 'commit pending at phase close' across the three files: only seeded-print fixtures remain (held-print-summary C1/C3 group seed + expected print line; the drain-single print seed).

Known limitations: C6 (missing baseline) was not named in the brief's change list but pinned the deleted staging; repaired the same way — step commit adds nothing (HEAD~1 == pre-completion SHA), the sweep commits the file under the declared root, the baseline-missing hold stays listed. C3b's stdout held-line assertion dropped per the brief's verify-empirically instruction: the staged drift hold is pruned by liveness before the print, so stdout is 'advance-phase: par-phase -> after' with no held lines.

Unverified criteria: none.
