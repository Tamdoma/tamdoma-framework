# Design: forked-decisions

## Binding decisions, verbatim

### Forked decisions (Q1: How does a forked skill get the operator's approvals, secrets and choices, given that a fork cannot ask?)
2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../slots/forks-merged.md) from A's fork notes and [B](../slots/forks-B.md), [B's rebuttal](../slots/forks-rebuttal-B.md).

1. Keep both skills forked. The parent collects choices and approvals before dispatch or the fork reads a current approval record. AskUserQuestion leaves both `tools` and `allowed-tools`, and asking prose becomes a report or a HALT the parent recovers from (A,B). Secrets stay in their holder and only names travel (B).
   1. The workers-setup doctor report is completed work, not a HALT. A mutating step missing an input or approval stops before mutation (B).
   2. One frontmatter check: a skill with `context: fork` cannot list AskUserQuestion in `tools` or `allowed-tools`. No word ban in procedure text (A,B).
   3. Legacy 0.3.0 new-mode purchase: the fork shapes the matrix (`prep/operator-approve.md`) and HALTs with it. The parent records the operator's answer naming each site's domain, account, price, currency and the caps, and the re-dispatched fork refuses a missing or mismatched record before any billable call. The record's file and shape are the plan's, and the 0.4.0 `purchase_approval` schema is not reused unchecked (B Q5).
   Rejected: running the skills inline (A,B).

### Residue verdicts
Excluded: owned by the sibling leaf residue-verdicts.

### Phase reconcile
Excluded: owned by the sibling leaf phase-reconcile.

### Phase zero
Excluded: owned by the sibling leaf manual-phase-close.

### Gate inputs
Excluded: owned by the sibling leaf gate-input-sources.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- Criterion 2 is proven at the frontmatter parser. Criteria 4 and 5 are proven through the legacy registration entry point and the renderer route with the existing registrar stub (`test/purchase-approval.test.ts:193-228`), counting registration requests. (A,B) Criteria 1 and 3 are contract text, checked in review against the done-criteria.
- No billable call, outside account or secret is used in any proof.

## Leaf architecture
Owned surfaces: `.claude/skills/dev-cf-workers-setup/SKILL.md`, `.claude/skills/dev-cf-domain-purchase/SKILL.md`, `subroutines/phases/per-network.md` (legacy contract), `subroutines/prep/operator-approve.md`, `subroutines/connectors/cf-registrar-register.md`, `libraries/purchase-approval.ts` or a sibling library, one legacy registration entry point under the skill's `scripts/`, `test/purchase-approval.test.ts`, and one frontmatter test under `.claude/hooks/tests/`. (A,B)

Literal interfaces: the HALT protocol in `.claude/workflow/orchestrator/halt.md` is used as it is. The 0.4.0 `purchase_approval` record and `checkPurchaseApproval` keep their shape.

States and preconditions this leaf changes:
- The legacy matrix is shaped by `prep/operator-approve.md`. The fork HALTs with it, the parent records the operator's answer, and the re-dispatched fork checks that record before each billable call. Open for the plan: the record's file and shape, written beside the legacy ledger, never reusing the 0.4.0 schema without this check.
- Legacy registration is prose today: `per-network.md:55` sends the run to the registrar connector, whose contract names the POST (`cf-registrar-register.md:7`). The leaf makes that step one executable entry point that checks the recorded approval and then calls the existing `registerDomainRequest` (`purchase-approval.ts:313-319`). The connector contract calls that entry point and never builds the POST itself, so a run that skips a prose step still cannot register without a matching approval. (A,B)
- Availability is re-run right before each billable POST as today (`per-network.md:54`). (B)

Exclusions: no switch to inline execution, no word ban in procedure text, no ledger schema migration.

Dependencies: none.
