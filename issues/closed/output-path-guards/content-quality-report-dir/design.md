# Design: content-quality-report-dir

## Binding decisions, verbatim

### Report directory (issues/chart/output-path-guards/forks/report-dir.md)
Q5 · Fix the derived report directory in place, or require `report_dir` in every content-quality handoff and delete the derivation?
2026-09-18 operator: `5a - make sure to test it`. One shared resolver for report and quarantine directories; tests assert on-disk destinations and logged paths with an absolute content root and with the spec-rooted form, report_dir omitted, plus quarantine. Foreclosed: mandatory report_dir.

### Leaf review resolutions (issues/chart/output-path-guards/slots/leaf-merged.md)
- Quarantine renames the derived directory to its failed-run sibling (`content-quality-core.ts:118-122`) and fires only on `ValidatorHalt` (`run-test-content-quality.ts:10-20`) (R14).

### Excluded here
Bash allow-list (Q6) and impeccable placement (Q7) belong to their own leaves.

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation: no auth or server path; the user-visible flow is the gate run, exercised on a temp repo per criteria 2 and 3; the missing-`home/` assertion and the no-quarantine-on-plain-failure case are the mandatory negative tests; no secrets; agent-owned, no `.env` key.

## Leaf architecture
- Owned: `.claude/skills/test-content-quality/scripts/content-quality-core.ts` (`resolveReportDir`, `resolveQuarantineRunDir`, new shared resolver), its test files under `test/`.
- Exclusions: no change to handoff schema, input precedence, report content or exit codes.
- Dependencies: none.
