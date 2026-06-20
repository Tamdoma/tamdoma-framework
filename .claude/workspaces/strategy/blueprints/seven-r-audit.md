---
name: seven-r-audit
version: "1.0.0"
type: blueprint
workspace_package: strategy
workspace_scope: named
artifact_root: strategy/
planning_root: .spec/workspaces/strategy/
phases:
  - name: r0-intake-brief
    skill: test-audit-7r
    checkpoint: false
    scope: intake
  - name: r0-harvest
    skill: test-audit-7r
    checkpoint: false
    scope: harvest
  - name: r0-recon
    skill: test-audit-7r
    checkpoint: false
    scope: recon
  - name: r0-sweep
    skill: test-audit-7r
    checkpoint: false
    scope: sweep
  - name: r0-keywords
    skill: test-audit-7r
    checkpoint: false
    scope: keywords
  - name: r0-substrate
    skill: test-audit-7r
    checkpoint: false
    scope: substrate
  - name: r0-substrate-verify
    skill: test-verify
    checkpoint: true
    scope: substrate-coverage
  - name: r1-reach
    skill: test-audit-7r
    checkpoint: true
    scope: reach
  - name: r2-relevance-ia
    skill: test-audit-7r
    checkpoint: false
    scope: relevance
  - name: r3-relatability
    skill: test-audit-7r
    checkpoint: false
    scope: relatability
  - name: r4-resonance-manifesto
    skill: test-audit-7r
    checkpoint: false
    scope: manifesto
  - name: r4-resonance-identity
    skill: test-audit-7r
    checkpoint: true
    scope: identity
  - name: r5-relationship-nurture
    skill: test-audit-7r
    checkpoint: false
    scope: nurture
  - name: r5-relationship-crm
    skill: test-audit-7r
    checkpoint: false
    scope: crm
  - name: r6-reliance
    skill: test-audit-7r
    checkpoint: false
    scope: reliance
  - name: r7-reality-pr
    skill: test-audit-7r
    checkpoint: false
    scope: reality-pr
  - name: r7-reality-audit
    skill: test-audit-7r
    checkpoint: true
    scope: reality-audit
  - name: report-build
    skill: test-audit-7r
    checkpoint: false
    scope: report
  - name: report-verify
    skill: test-verify
    checkpoint: false
    scope: report-coverage
  - name: report-review
    skill: manual
    checkpoint: true
    actor: user
    scope: review
  - name: promote
    skill: test-audit-7r
    checkpoint: false
    scope: promote
---

# 7R Audit

Re-expresses the R0 to R7 journey canon as a runnable phase list. R0 substrate intelligence runs autonomously after the client brief, then the seven reaches (R1 through R7) execute in canon order behind four commitment gates, a substrate verification gate, and a commercial-close review gate, before the report is built, verified, reviewed, and the curated pack is promoted as shared prior state.

The blueprint is the `strategy` workspace spine that `test-audit-7r` (the 7R audit skill, built in series leaf 09s) executes and that the reference deliverable (10s) is audited against. This leaf authors the workspace shell and this blueprint only; the skill, its subroutines, and the promotion executor are built in 09s.

## Workflow

```text
CLIENT BRIEF
  |
  v
R0 SUBSTRATE INTELLIGENCE (autonomous)
  intake -> harvest -> recon -> sweep -> keywords -> substrate
  |
  v
r0-substrate-verify  checkpoint  (verify-then-approve)        <- R0 commitment gate
  |
  v
r1-reach             checkpoint                               <- R1 commitment gate
  |
  v
r2-relevance-ia -> r3-relatability -> r4-resonance-manifesto
  |
  v
r4-resonance-identity  checkpoint                             <- R4 worldview gate
  |
  v
r5-relationship-nurture -> r5-relationship-crm -> r6-reliance -> r7-reality-pr
  |
  v
r7-reality-audit     checkpoint                               <- R7 category gate
  |
  v
report-build -> report-verify
  |
  v
report-review        checkpoint  (manual, actor: user)        <- commercial close
  |
  v
promote (post-approval shared promotion)
```

## Phase Intent

All `test-audit-7r` reach phases write under `.spec/workspaces/strategy/deliverables/audit/7r-audit/<client-slug>/`. The two `test-verify` phases grade the lossy transforms (substrate synthesis and report render) before their checkpoints. Stage methods follow the landed 7R canon (`.claude/skills/_shared/libraries/7r-journey-canon.md`, `.claude/skills/_shared/libraries/7r-methodology.md`).

### r0-intake-brief
- `test-audit-7r` with `scope: intake`. Records the client brief that seeds all of R0. Autonomous (no checkpoint).

### r0-harvest
- `scope: harvest`. Harvests the client's owned surfaces and prior assets.

### r0-recon
- `scope: recon`. Reconnaissance of competitive and category context.

### r0-sweep
- `scope: sweep`. Broad signal sweep across the gathered surfaces.

### r0-keywords
- `scope: keywords`. Keyword and demand-signal extraction.

### r0-substrate
- `scope: substrate`. Synthesizes the audience-concept substrate from the R0 intelligence. This is the lossy R0 producer; it carries no checkpoint so the gate can sit on its verifier.

### r0-substrate-verify
- `test-verify` with `scope: substrate-coverage`. Verifies substrate coverage and integrity before the R0 commitment. Carries the R0 checkpoint (verify-then-approve). No fabricated verifier subroutines are declared; verification intent lives in this body and the skill resolves it at execution time.

### r1-reach
- `scope: reach`. R1 Reach. Carries the R1 commitment checkpoint.

### r2-relevance-ia
- `scope: relevance`. R2 Relevance and information architecture.

### r3-relatability
- `scope: relatability`. R3 Relatability.

### r4-resonance-manifesto
- `scope: manifesto`. R4 Resonance manifesto.

### r4-resonance-identity
- `scope: identity`. R4 Resonance identity. Carries the R4 worldview commitment checkpoint.

### r5-relationship-nurture
- `scope: nurture`. R5 Relationship nurture.

### r5-relationship-crm
- `scope: crm`. R5 Relationship CRM.

### r6-reliance
- `scope: reliance`. R6 Reliance.

### r7-reality-pr
- `scope: reality-pr`. R7 Reality PR.

### r7-reality-audit
- `scope: reality-audit`. R7 Reality category audit. Carries the R7 category commitment checkpoint.

### report-build
- `scope: report`. Fan-in synthesis of all reach deliverables into the client-facing report.

### report-verify
- `test-verify` with `scope: report-coverage`. Verifies report coverage against the produced deliverables. This is the lossy render verifier; it carries no checkpoint because the human commercial close sits on `report-review`.

### report-review
- `skill: manual`, `actor: user`. The operator reviews and approves the client-facing report. Commercial-close checkpoint.

### promote
- `scope: promote`. Post-approval promotion of the curated pack to shared prior state. Executed by `test-audit-7r` in 09s through a promoting subroutine; the blueprint cannot declare promotion itself (see Skill Gap Analysis).

## Handoffs

One output handoff per canon deliverable, in canon order. The set mirrors the 20 adjacent transitions in `## Phase Contracts` (Blocking) one-for-one.

### r0-intake-brief -> r0-harvest
- The client brief is recorded and ready to seed harvesting of the client's owned surfaces.

### r0-harvest -> r0-recon
- The client's owned surfaces and prior assets are gathered and ready for competitive and category reconnaissance.

### r0-recon -> r0-sweep
- Competitive and category context is gathered and ready for the broad signal sweep.

### r0-sweep -> r0-keywords
- The broad signal sweep across the gathered surfaces is complete and ready for keyword and demand-signal extraction.

### r0-keywords -> r0-substrate
- Keyword and demand-signal extraction is complete and ready for audience-concept substrate synthesis.

### r0-substrate -> r0-substrate-verify
- The audience-concept substrate exists at the run path and is ready for coverage verification.

### r0-substrate-verify -> r1-reach
- Substrate coverage has cleared and the R0 commitment is approved before any reach begins.

### r1-reach -> r2-relevance-ia
- The R1 Reach deliverable exists and the R1 commitment is approved.

### r2-relevance-ia -> r3-relatability
- The R2 Relevance and information-architecture deliverable exists and is ready for relatability work.

### r3-relatability -> r4-resonance-manifesto
- The R3 Relatability deliverable exists and is ready for the resonance manifesto.

### r4-resonance-manifesto -> r4-resonance-identity
- The R4 Resonance manifesto deliverable exists and is ready for the resonance identity.

### r4-resonance-identity -> r5-relationship-nurture
- The R4 identity deliverable exists and the R4 worldview commitment is approved.

### r5-relationship-nurture -> r5-relationship-crm
- The R5 Relationship nurture deliverable exists and is ready for CRM design.

### r5-relationship-crm -> r6-reliance
- The R5 Relationship CRM deliverable exists and is ready for reliance work.

### r6-reliance -> r7-reality-pr
- The R6 Reliance deliverable exists and is ready for reality PR.

### r7-reality-pr -> r7-reality-audit
- The R7 Reality PR deliverable exists and is ready for the category reality audit.

### r7-reality-audit -> report-build
- All seven reach deliverables exist and the R7 category commitment is approved before fan-in.

### report-build -> report-verify
- The built client-facing report exists and is ready for coverage verification.

### report-verify -> report-review
- The built report has cleared coverage verification and is ready for operator review.

### report-review -> promote
- Operator approval of the client-facing report is recorded before any promotion runs.

## Constraints

1. R0 runs autonomously after the client brief: every R0 producer phase (`r0-intake-brief` through `r0-substrate`) carries `checkpoint: false`. Enforced by this blueprint frontmatter.
2. Canon order is preserved with no phase skipped or merged; each canon deliverable is its own producer phase so its handoff is visible to the verifier. Enforced by this blueprint frontmatter and Phase Contracts.
3. Each commitment gate sits verify-then-approve: the R0 checkpoint is on `r0-substrate-verify` (not `r0-substrate`) and the commercial close is on `report-review` (not `report-build`). Enforced by this blueprint frontmatter.
4. The blueprint reuses the existing `validate-handoff-schema` hook for blocking handoff enforcement; no new hook is introduced. Enforced by `.claude/hooks/validation/validate-handoff-schema.ts`.
5. Shared promotion is owned by the promoting subroutine at execution time, not declared in blueprint frontmatter. Enforced by `.claude/hooks/infrastructure/shared-promotion.ts` and the 09s skill contract.

## Phase Contracts

### Blocking

| id | produced_by | consumed_by | source_artifact | consumer_artifact | enforced_by | blocks_at_kind | blocks_at_target | failure_code | evidence |
|---|---|---|---|---|---|---|---|---|---|
| `seven-r-audit-intake-harvest-handoff` | r0-intake-brief | r0-harvest | - | - | handoff-schema | hook | validate-handoff-schema | PCC-7RA-001 | .claude/hooks/validation/validate-handoff-schema.ts |
| `seven-r-audit-harvest-recon-handoff` | r0-harvest | r0-recon | - | - | handoff-schema | hook | validate-handoff-schema | PCC-7RA-002 | .claude/hooks/validation/validate-handoff-schema.ts |
| `seven-r-audit-recon-sweep-handoff` | r0-recon | r0-sweep | - | - | handoff-schema | hook | validate-handoff-schema | PCC-7RA-003 | .claude/hooks/validation/validate-handoff-schema.ts |
| `seven-r-audit-sweep-keywords-handoff` | r0-sweep | r0-keywords | - | - | handoff-schema | hook | validate-handoff-schema | PCC-7RA-004 | .claude/hooks/validation/validate-handoff-schema.ts |
| `seven-r-audit-keywords-substrate-handoff` | r0-keywords | r0-substrate | - | - | handoff-schema | hook | validate-handoff-schema | PCC-7RA-005 | .claude/hooks/validation/validate-handoff-schema.ts |
| `seven-r-audit-substrate-verify-handoff` | r0-substrate | r0-substrate-verify | - | - | handoff-schema | hook | validate-handoff-schema | PCC-7RA-006 | .claude/hooks/validation/validate-handoff-schema.ts |
| `seven-r-audit-substrate-reach-handoff` | r0-substrate-verify | r1-reach | - | - | handoff-schema | hook | validate-handoff-schema | PCC-7RA-007 | .claude/hooks/validation/validate-handoff-schema.ts |
| `seven-r-audit-reach-relevance-handoff` | r1-reach | r2-relevance-ia | - | - | handoff-schema | hook | validate-handoff-schema | PCC-7RA-008 | .claude/hooks/validation/validate-handoff-schema.ts |
| `seven-r-audit-relevance-relatability-handoff` | r2-relevance-ia | r3-relatability | - | - | handoff-schema | hook | validate-handoff-schema | PCC-7RA-009 | .claude/hooks/validation/validate-handoff-schema.ts |
| `seven-r-audit-relatability-manifesto-handoff` | r3-relatability | r4-resonance-manifesto | - | - | handoff-schema | hook | validate-handoff-schema | PCC-7RA-010 | .claude/hooks/validation/validate-handoff-schema.ts |
| `seven-r-audit-manifesto-identity-handoff` | r4-resonance-manifesto | r4-resonance-identity | - | - | handoff-schema | hook | validate-handoff-schema | PCC-7RA-011 | .claude/hooks/validation/validate-handoff-schema.ts |
| `seven-r-audit-identity-nurture-handoff` | r4-resonance-identity | r5-relationship-nurture | - | - | handoff-schema | hook | validate-handoff-schema | PCC-7RA-012 | .claude/hooks/validation/validate-handoff-schema.ts |
| `seven-r-audit-nurture-crm-handoff` | r5-relationship-nurture | r5-relationship-crm | - | - | handoff-schema | hook | validate-handoff-schema | PCC-7RA-013 | .claude/hooks/validation/validate-handoff-schema.ts |
| `seven-r-audit-crm-reliance-handoff` | r5-relationship-crm | r6-reliance | - | - | handoff-schema | hook | validate-handoff-schema | PCC-7RA-014 | .claude/hooks/validation/validate-handoff-schema.ts |
| `seven-r-audit-reliance-reality-pr-handoff` | r6-reliance | r7-reality-pr | - | - | handoff-schema | hook | validate-handoff-schema | PCC-7RA-015 | .claude/hooks/validation/validate-handoff-schema.ts |
| `seven-r-audit-reality-pr-reality-audit-handoff` | r7-reality-pr | r7-reality-audit | - | - | handoff-schema | hook | validate-handoff-schema | PCC-7RA-016 | .claude/hooks/validation/validate-handoff-schema.ts |
| `seven-r-audit-reality-audit-report-build-handoff` | r7-reality-audit | report-build | - | - | handoff-schema | hook | validate-handoff-schema | PCC-7RA-017 | .claude/hooks/validation/validate-handoff-schema.ts |
| `seven-r-audit-report-build-verify-handoff` | report-build | report-verify | - | - | handoff-schema | hook | validate-handoff-schema | PCC-7RA-018 | .claude/hooks/validation/validate-handoff-schema.ts |
| `seven-r-audit-report-verify-review-handoff` | report-verify | report-review | - | - | handoff-schema | hook | validate-handoff-schema | PCC-7RA-019 | .claude/hooks/validation/validate-handoff-schema.ts |
| `seven-r-audit-report-review-promote-handoff` | report-review | promote | - | - | handoff-schema | hook | validate-handoff-schema | PCC-7RA-020 | .claude/hooks/validation/validate-handoff-schema.ts |

### Advisory

| id | produced_by | consumed_by | reason_blocking_not_owned |
|---|---|---|---|

### No Blocking Cross-Phase Contract

| phase | reason_no_blocking_contract |
|---|---|

## User Checkpoints

1. After `r0-substrate-verify`: R0 substrate commitment. The operator approves the verified audience-concept substrate before any reach runs. The lossy producer is `r0-substrate`; the gate sits on its verifier (verify-then-approve).
2. After `r1-reach`: R1 Reach commitment. The producer phase carries the gate because no separate verifier intervenes.
3. After `r4-resonance-identity`: R4 worldview commitment. The producer phase carries the gate.
4. After `r7-reality-audit`: R7 category commitment. The producer phase carries the gate.
5. After `report-review`: commercial close. The operator approves the client-facing report before promotion. This is a manual review gate (`actor: user`), distinct from the four commitment gates above.

## Skill Gap Analysis

### Sufficiency Assessment Table

| Phase | Referenced Skill | Status | Confidence | Required Inputs | Gap Type |
|---|---|---|---|---|---|
| r0-intake-brief through r0-substrate | test-audit-7r | Build (09s) | High | scope, client brief | Missing skill |
| r0-substrate-verify | test-verify | Exists | High | scope, substrate run path | None |
| r1-reach through r7-reality-audit | test-audit-7r | Build (09s) | High | scope, verified substrate | Missing skill |
| report-build | test-audit-7r | Build (09s) | High | scope, all reach deliverables | Missing skill |
| report-verify | test-verify | Exists | High | scope, built report | None |
| report-review | manual | Exists | High | review approval | None |
| promote | test-audit-7r | Build (09s) | High | scope, operator approval | Missing skill |

### Gap Notes

- `test-audit-7r` does not exist yet; it is built in 09s. This blueprint references it as the contract 09s fulfils. Every R-identity phase shares the skill and is disambiguated by its `scope:`.
- `test-verify` exists. No new 7R-specific verifier subroutines (`substrate-coverage` / `report-coverage` as `handoff.subroutines`) are claimed; the verify phases carry `scope:` only and describe verification intent in the body. Adding real verifier subroutines, if ever wanted, is a 09s decision.
- `manual` exists by actor convention; `report-review` uses `actor: user`.
- Promotion is executed by `test-audit-7r` in 09s, not by this blueprint. The promoting subroutine must declare an `outputs_written[]` entry with `ownership: shared` whose `path` lands under `.spec/workspaces/strategy/deliverables/audit/7r-audit/<client-slug>/` (`.claude/hooks/infrastructure/shared-promotion.ts`).

### Promotion Granularity (09s contract note)

`deriveSharedDeliverableRoots` slices only the first two segments after `deliverables/` (`const [category, name] = segments`) and writes the `promoted-to.txt` marker at the name level; `promoteSharedDeliverableForHandoff` then short-circuits as `alreadyPromoted` once that name-level marker matches or the shared root exists (`.claude/hooks/infrastructure/shared-promotion.ts`). Consequence: infrastructure promotion fires once per deliverable name (`audit/7r-audit`), so a second client run never re-promotes through the infrastructure path. This is correct and safe for the single reference client (10s). Any future per-client shared promotion needs a bespoke skill-owned `finalize/promote-deliverable` subroutine (the backlink skill's pattern), not the infrastructure path.

### Gitignore Exception (10s contract note)

The single reference client's promoted pack needs a narrow `.gitignore` `!` exception scoped to the reference client slug under `.spec/shared/deliverables/audit/7r-audit/`, mirroring the `!.spec/shared/infrastructure/deploy-accounts.yaml` idiom, not a blanket `!.spec/shared/deliverables/audit/`. This exception is designed here and applied in 10s; it is not edited in this leaf.
