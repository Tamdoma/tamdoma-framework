---
name: technical-seo-fix
version: "1.0.0"
type: blueprint
_schema_version: "1.0.0"
workspace_package: website
workspace_scope: named
artifact_root: website/
planning_root: .spec/workspaces/website/
phases:
  - name: deliverable-discovery
    skill: manual
    checkpoint: true
    actor: system
    scope: discovery
  - name: review-and-plan
    skill: manual
    checkpoint: true
    actor: system
    scope: planning
  - name: apply-approved-fixes
    skill: dev-build-astro
    checkpoint: false
    scope: targeted
    route: apply-change
  - name: verify-applied-fixes
    skill: test-verify
    checkpoint: false
    scope: verification
    route: remediation
  - name: consumption-finalize
    skill: manual
    checkpoint: false
    actor: system
    scope: finalize
extension_points:
  - after_phase: apply-approved-fixes
    extension_ids:
      - redirect-continuity
---

# Technical SEO Fix

Website-side consumer workflow for applying approved technical SEO fixes after the SEO workspace promotes a shared `technical-seo-audit` pack. Use this blueprint when a reviewed remediation plan is ready under `.spec/shared/deliverables/seo/technical-seo-audit/<site-slug>/` and the target project is an Astro site that should receive the approved fixes and record the consumption outcome.

## Workflow

```text
SHARED SEO AUDIT PACK
  |
  v
DELIVERABLE DISCOVERY
  - enumerate promoted packs
  - validate pack completeness
  - operator selects target
  |
  v
REVIEW AND PLAN
  - classify findings
  - collect operator decisions
  - write execution-plan.md
  |
  v
APPLY APPROVED FIXES
  - dev-build-astro
  - targeted/apply-change
  - write execution log
  |
  v
VERIFY APPLIED FIXES
  - test-verify
  - verify/remediation-coverage
  - block finalize on FAIL
  |
  v
CONSUMPTION FINALIZE
  - summarize applied vs deferred
  - append promotion consumer record
  - hand off to SEO re-crawl
```

## Phase Intent

### deliverable-discovery
- Enumerate `.spec/shared/deliverables/seo/technical-seo-audit/*/` and read each candidate `promotion.yaml`
- Require both `remediation-plan.md` and `findings.json` before presenting a candidate
- Show the operator the available site packs, confirm the selected pack, and carry forward the site slug, shared deliverable path, and source `promotion.yaml` path

### review-and-plan
1. Read the selected `remediation-plan.md` and `findings.json`.
2. Read `/.claude/skills/test-audit-technical-seo/docs/consumer-design-notes.md` and use its remediation mapping to classify findings into `auto-fixable`, `review-needed`, and `external`.
3. Present every `review-needed` item and every unmapped category to the operator, then record one decision per item: `approve`, `defer`, `accept-as-is`, or `category-not-mapped`.
4. Exclude `external` items and deferred items from code application while preserving them in the planning notes.
5. Write `.spec/workspaces/website/deliverables/seo/technical-seo-fix/<site-slug>/execution-plan.md` with the approved fix list, deferred items, decision rationale, and a finding-to-plan traceability table.
6. Construct the Phase 3 handoff with a concrete `objective`, the `execution_plan_path`, the website `output_path`, and the `project_name`.
7. Stop at the checkpoint so the operator can confirm the execution plan before any edits begin.

Execution-plan entries must be specific enough for deterministic verification:
- each entry must name the target file or surface
- each entry must describe the expected change in a way that supports file-level verification
- entries affecting shared surfaces should specify affected routes when route-level verification is required

### apply-approved-fixes
- Run `dev-build-astro` with `targeted/apply-change`
- Treat the Phase 2 handoff as authoritative for scope and intent
- Pass these essential fields in the handoff: `objective`, `execution_plan_path`, `output_path`, `project_name`
- Apply only the approved Astro-safe fixes described by the execution plan, emit the required structured `affected_files` output, and write the standard execution log
- Trace each applied change back to its execution plan entry

### verify-applied-fixes
- Run `test-verify` with `verify/remediation-coverage`
- Treat the execution plan as truth, project files on disk as proof, and the execution log as a claim ledger only
- Run two ordered checks: coverage first, then integrity
- FAIL the phase if any execution-plan entry lacks deterministic proof, any route mapping is ambiguous without explicit targets, the build fails, or rendered routes fail content checks
- Proceed to `consumption-finalize` only on PASS

### consumption-finalize
- Read the apply and verification logs, summarize applied changes, deferred items, and manual follow-up
- Append a structured consumer record to the selected pack's `promotion.yaml`
- Record the website consumer artifact directory, timestamp, and applied status only after verification PASS, then direct the operator back to the SEO workspace for verification re-crawl through `bun run integration seo-spider resolve`

```yaml
consumers:
  - workspace: website
    blueprint: technical-seo-fix
    consumed_at: <ISO8601>
    consumer_artifact_dir: .spec/workspaces/website/deliverables/seo/technical-seo-fix/<site-slug>/
    status: applied
```

## Handoffs

### Discovery -> Review and Plan
- Selected site slug, shared deliverable path, and source `promotion.yaml` path

### Review and Plan -> Apply Approved Fixes
- `.spec/workspaces/website/deliverables/seo/technical-seo-fix/<site-slug>/execution-plan.md`
- Concrete `objective`, website `output_path`, and `project_name`

### Apply Approved Fixes -> Verify Applied Fixes
- Phase 3 handoff path carrying `execution_plan_path`, `output_path`, `log_path`, and the required `affected_files` contract serialized in the apply-phase execution log

### Verify Applied Fixes -> Consumption Finalize
- Verification PASS log path proving the approved fixes were applied and the affected routes still pass integrity checks

### Traceability
- Source finding in the audit pack
- Matching execution plan entry in `execution-plan.md`
- Applied code change recorded in the execution log

## Phase Contracts

### Blocking

| id | produced_by | consumed_by | source_artifact | consumer_artifact | enforced_by | blocks_at_kind | blocks_at_target | failure_code | evidence |
|---|---|---|---|---|---|---|---|---|---|
| `technical-seo-fix-discovery-review-handoff` | deliverable-discovery | review-and-plan | - | - | handoff-schema | hook | validate-handoff-schema | PCC-TSF-001 | .claude/hooks/validation/validate-handoff-schema.ts |
| `technical-seo-fix-review-apply-handoff` | review-and-plan | apply-approved-fixes | - | - | handoff-schema | hook | validate-handoff-schema | PCC-TSF-002 | .claude/hooks/validation/validate-handoff-schema.ts |
| `technical-seo-fix-apply-verify-remediation` | apply-approved-fixes | verify-applied-fixes | - | - | test-verify | verification-phase | verify-applied-fixes | PCC-TSF-003 | .claude/skills/test-verify/subroutines/verify/remediation-coverage.md |
| `technical-seo-fix-verify-finalize-handoff` | verify-applied-fixes | consumption-finalize | - | - | handoff-schema | hook | validate-handoff-schema | PCC-TSF-004 | .claude/hooks/validation/validate-handoff-schema.ts |

### Advisory

| id | produced_by | consumed_by | reason_blocking_not_owned |
|---|---|---|---|

### No Blocking Cross-Phase Contract

| phase | reason_no_blocking_contract |
|---|---|

## Constraints

- V1 targets Astro-based sites through `dev-build-astro` only
- This blueprint does not modify the SEO workspace or its skills
- This blueprint does not modify `shared-promotion.ts`
- This blueprint does not automate the verification re-crawl; the operator switches back to the SEO workspace manually
- This blueprint does not alter existing website build blueprints

## EmDash branch

EmDash branch: when deploy.yaml has `worker.runtime: emdash` and L7's `import-receipt.json` exists at `.spec/workspaces/<ws>/deliverables/development/emdash/<project>/import-receipt.json`, `review-and-plan` runs `scripts/run-content-fix-plan.ts` before its checkpoint with `owner: emdash` rows and `apply-approved-fixes` runs `scripts/run-content-fix-apply.ts` for those rows; stored values never touch `src/data` while code and generator fixes stay on the file path.
