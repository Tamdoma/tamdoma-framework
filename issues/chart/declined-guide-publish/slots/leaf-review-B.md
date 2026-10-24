# Slot B leaf review: declined-guide-publish

Draft paths below are relative to the supplied scratchpad `declined-guide-publish/` directory. Evidence checked 2026-10-20. The recorded Q2 scope decision is accepted for this contract review. Existing dissent is already preserved in the design.

## ISSUE.md

no disagreement

## declined-guide-publish/brief.md

- **R5 · Move proof details out of Done-criteria.** Criterion 1 names `analytics-config-contracts.test.ts` and requires the contract test to fail/pass. Criterion 2 refers to the same test. Criterion 3 requires named assertions to pass. The supplied preflight rule explicitly refuses criteria naming a test file or assertion. Keep the observable template properties as the criteria. Put the command, fail-before/pass-after procedure and retained offer-gate checks in a separate proof section. Evidence: governing process, `/home/ivan/.claude/skills/chart-issues/assets/shapes.md`, `## Preflight and validation`, paragraph beginning “Read the briefs as an implementer”; primary draft, `brief.md`, `## Done-criteria`.

## declined-guide-publish/design.md

- **R6 · Remove the unresolved placeholder-table edit.** `## Leaf architecture` owns only the template section and contract-test file, but its consumer paragraph conditionally authorizes changing `subroutines/output/write-deliverables.md`. That leaves the implementer an unresolved scope decision and a third file outside ownership. Remove that optional change from this leaf. The placeholder already exists in the template's Public ID Sink, and the binding scope claims no writer-behavior proof. If concrete evidence requires a writer-instruction change, settle that scope before handoff. Evidence: primary draft, `design.md`, `## Leaf architecture`; recorded decision, `issues/chart/declined-guide-publish/forks/guide-publish-step.md`, `## Taken`, Q1 and Q2; primary repository template, `kit/templates/implementation-guide.md.j2`, `## Public ID Sink` at :28; governing process, `shapes.md`, `## Preflight and validation`, requires fulfillable ownership and resolved material questions.

## declined-guide-publish/readiness.yaml

no disagreement

## declined-guide-publish/state.yaml

no disagreement
