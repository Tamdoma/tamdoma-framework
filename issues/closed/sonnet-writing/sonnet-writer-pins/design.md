# Design: sonnet-writer-pins

## Binding decisions, verbatim

### Evidence gate (G1-C)
Operator 2026-09-29: "1c | Note: we will use Sonnet 5.5 high for this. Nothing below it."
- G1-C: switch now as an operator-named exception to W4-A, checked along the way, like W3/S-A on 2026-09-23. No paired check precedes the switch.
- Reason: operator call.
- Foreclosed: in-chart paired check (1a), evaluation leaf first (1b), staying on Opus (1d).

### Sonnet effort (E1)
Operator 2026-09-29 (with evidence-gate): "we will use Sonnet 5.5 high for this. Nothing below it."
- E1: every skill moved to `claude-sonnet-5-5` pins `effort: high`. No moved skill runs at medium or low, including those at low or medium on Opus today (write-satellite-content low, write-batch medium, write-satellite-batch medium).
- Reason: operator call.
- Foreclosed: keeping current labels, re-picking per skill from measurement.

### Writing scope (S1-A)
Operator 2026-09-29: "1a"
- S1-A: 9 skills move to `claude-sonnet-5-5` / `high`: write-content, write-batch, write-draft-landing-copy, write-draft-pitch-copy, write-satellite-content, write-satellite-batch, write-network-link-plan, write-satellite-publish-cadence, test-meta-tag-batch.
- Reason: matches the operator's "all writing skills and batches".
- Accepted cost: test-audit-technical-seo direct meta routes, design-create-mockup refine and dev-build-astro annotation edits stay on Opus. write-network-link-plan rises from medium to high and write-satellite-publish-cadence from low to high, with no measured gain for those planning tasks. (A,B)
- Foreclosed: 7-skill set (1b), mixed-purpose parents (1c), all batch workers (1d).

This leaf owns 6 of the 9. write-batch, write-satellite-batch and test-meta-tag-batch belong to sonnet-slot-group, because moving a batch worker before Sonnet slots exist fails `slot-worker-pin-mismatch` (`contracts-verify.ts:431-436`) and admission (`effort-guard.ts:99`).

Excluded: batch routing X2-A (owned by sonnet-slot-group).

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md
- No auth or secrets are touched. The live trace uses the operator's real Claude Code login, never a mock host.
- No vanity tests: every new test fails on a real wrong pin. Negative cases in done-criterion 3 are mandatory.
- The flow is not browser-facing. The end-to-end check is the real `claude -p` batch-lane trace with its receipt as the artifact.

## Leaf architecture
- Owned: `.claude/workflow/scripts/contracts-verify.ts` (Effort/AssignmentBasis types, per-skill expected model, EFFORT_ORACLE, operator lists, `collectEffortOracleFindings`), `.claude/hooks/tests/skill-effort-pins.test.ts`, contracts-verify fixture tests, frontmatter of the 6 skills.
- Interface for sonnet-slot-group: a per-skill expected model that slot and worker entries can use, and the `operator-2026-09-29` basis kind. sonnet-slot-group adds its 3 workers and slots 6-10 to it.
- Keep: `slot-worker-pin-mismatch`, runtime admission and completion evidence unchanged. No global `CLAUDE_CODE_EFFORT_LEVEL` change. Do not rewrite unrelated Opus fixtures.
- Overlap only, not dependency: open leaves inline-effort-unpin and effort-failure-heal also edit `contracts-verify.ts`. Rebase and keep their boundaries.
- Also owned: `.claude/workflow/scripts/run-batch-lane-trace.ts`, `.claude/workflow/scripts/check-batch-lane-trace.ts`, their receipt interface, `.claude/workflow/scripts/lib/session-trace.ts` where required for lease-safe invocation, and their focused tests. Replace the single global expected tier with declared expectations attributable to each dispatched skill. Leaf 1 must verify write-content prep/finalize at Sonnet/high and initial/repair write-batch runs at Opus/medium. Expected values come from the tested committed skill definitions, never from observed transcript values. Preserve rejection of a wrong observed model or effort. (A,B)
- The new operator basis supports `S1-A/E1` for selected writing skills and `X2-A/E1` for the later slot entries. Leaf 1 adds only its six assignments. Operator authorization is validated in the shipped contract and does not require reading or creating `issues/` records at runtime. (A,B)
- Out: `_template` and meta-create-skill templates, `provider-capabilities.json`, all non-writing skills.
- No implementation changes to chart, closed-issue history or unrelated `issues/` files. Normal lifecycle-owned state/report updates remain separate from runtime configuration. Run live checks from an isolated clean checkout of the tested commit, with artifacts in a scratch location, and run the checker against that same revision. Do not stash, reset or commit another agent's issue changes to satisfy the clean-tree precondition. (A,B)
