# U2 report — posttool close commit

Commit: 42d7b5a97b1d25c863dd9b534aeb0338fe757f0c (feat(phase-close-commit): commit closing roots on posttool advance)

Changed files and reasons: .claude/hooks/posttool/posttool-core.ts — CheckedProgression advanced variant gains closingRoots and commitPhaseEnteredAt; checkedProgression captures the delete/collectClosingRoots result and returns it; processBlueprintProgression runs commitPhaseClose via a guarded commitPhaseCloseProgression helper on both the lease-owner and direct paths before emitCheckedProgression. commitPhaseClose imported from ../infrastructure/step-commit (not re-exported through hook-state.ts); collectClosingRoots via the existing hook-state import.

Tests run:
- bun run hooks:typecheck — clean.
- akrogon run-check --name u2-tests -- bun test --isolate --timeout=30000 ./.claude/hooks/tests/phase-close-commit.test.ts — P1, P2, P3, P4 pass; P5 fails at out-par output_dir assertion (?? out-par/late.md), expected until U3.

Known limitations: none known.

Unverified criteria: P5 (advance-phase --manifest site) — owned by U3; failure matches the brief's expected red assertion.
