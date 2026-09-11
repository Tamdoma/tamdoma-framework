# Which legacy reports count as "reports about hooks", and what happens to the two marked Fixed?

## Question
The operator note says "import the reports about hooks". Eleven reports whose subject is the `.claude/hooks/` subsystem were copied into INTAKE.md. Two of them, async-agent-declared-output-window.md and pending-log-path-mismatch.md, state in their Urgency section that the defect is fixed on main. Is the set right, and are the Fixed reports kept as record only, kept for their residual notes, or dropped?

### Carries
- user-phase-agent-transcription.md is carried by hooks-selftest-green, not here.

## Findings
- (A) Selection rule used: the report names hook files or hook block codes as the defect surface. Reports that only mention hooks as context were excluded (list in CHART.md Out Of Scope).
- (B, F5) Importing a Fixed report as open work would dispatch already-shipped fixes. pending-log-path-mismatch.md leaves a residual observation (duplicated path normalizer in validate-orchestrator-work.ts) that is not the fixed bug.
- (B, Q6) self-test-flake-issue-master-watchdog.md is selftest-adjacent but lives in issues/.scripts; excluded by the rule above.

## Resolution
Operator 2026-09-12: "4a". Keep all eleven reports. The two self-marked Fixed reports stay as record only; the only live item from them is the duplicated path normalizer noted in pending-log-path-mismatch.md. Foreclosed: dropping the Fixed two.
