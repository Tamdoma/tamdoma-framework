# Review A: check-defect-statements

Base: 4eb9edec683936980a17d0847b046959c891e41b
Reviewed head: d6a0270eeffbc35b2de66cd39d44a5c89fa18715
Verdict: fix

## Evidence

- `akrogon verify` on d6a0270ee was green in the implement pass (`verify cheap: 0 .../implementation/check-cheap-1792159988080-2080294.log`). No code changed since, so I did not rerun it.
- `c3-comment-only: 0` and `c3-gates-shape: 0` on d6a0270ee (report). Criterion 3 holds: every TS change is a comment, and every gate JSON change is in `description`.
- Block-site coverage, traced by grepping `decision: 'block'`, `exitBlock(` and `emit('BLOCK'` in the four hook files:
  - Every refusal has a statement directly above it, or is a relay of a stated refusal (`main` `exitBlock(outcome.message)`, `index.ts` `exitBlock(failedHook...)`).
  - `runAdmission`'s `runEnforcement` block is the engine (U1).
- Spot-checks against live code:
  - Host floor `HOST_VERSION_FLOOR = '2.1.280'` (`effort-guard.ts:10`) matches the statement.
  - `parallel_mandatory_min_items ?? 10` (`validate-parallel-execution.ts:526`) matches "10+ by default".
  - The dev-build-emdash `schema-conformance` args carry no `--schema-recommendations-path`, and `verifySchemaConformanceResult` returns 0 when it is absent (`verify-schema-conformance.js:367-370`). That confirms the "no recorded defect" entry.
- Docs: no `AREA.md` or doc page in the diff, and no documented behavior changed (comments and descriptions only).
- Test-Change trailers: 4 on 26184ca0c, all comment-only additions, and no expectation changed.

## Fixes

### F1. The report omits the statements for gates, contracts-verify collectors and scripts

- Criterion hit: done-criterion 1's evidence is "The implementation report lists each check with its location and statement, and the review judges each statement."
- Defect: `implementation/report.md` lists each check and its statement for rules, hook blocks, finding kinds and test cases. Three groups lack statements:
  - Section 3 gives only ids for the 37 stated gate entries, plus two examples.
  - Section 5 groups the contracts-verify collectors ("7 cases", "4 cases", "10 cases").
  - Section 5 groups the scripts' refusals by name only.
- Source and consequence today: the reviewer and the operator's later retirement review (check retirement 1.3, 2) cannot judge about 60 checks from the report. The criterion's named outcome is unmet for those checks.
- Repair: add one row per check with location and statement for every gate entry, every contracts-verify collector case and every script refusal. Copy the text from the committed descriptions and comments. This is a report edit only, with no code change.

## Nits

- N1. `index.ts:preWriteValidation` has one statement covering ten write validators. The brief lists "write validation" as one block site, so this meets scope. Promote it only if the operator asks for per-validator statements; the design excludes per-code statements for handoff-schema by the same logic.
- N2. U4's comment on `collectLiveSingularSubroutineReferences` describes the retired field in words because the check scans its own file. Nothing fails today. It would become a Fix only if a reader misidentifies the field.
