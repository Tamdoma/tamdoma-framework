---
name: technical-seo-audit
version: "1.0.0"
type: blueprint
workspace_package: seo
workspace_scope: named
artifact_root: seo/
planning_root: .spec/workspaces/seo/
phases:
  - name: seo-spider-preflight
    skill: test-audit-technical-seo
    checkpoint: true
    scope: setup
    subroutines: [phases/whole-skill-setup]
  - name: seo-spider-crawl
    skill: test-audit-technical-seo
    checkpoint: false
    scope: crawl
  - name: seo-analysis
    skill: test-audit-technical-seo
    checkpoint: false
    scope: validation
    subroutines:
      - validation/spider-findings-ingest
      - validation/spider-findings-triage
  - name: seo-review
    skill: manual
    checkpoint: true
    actor: user
    scope: review
---

# Technical SEO Audit

Four-phase workflow for running remote Screaming Frog crawls, turning the exported evidence into a reviewed remediation plan, and handing that plan off to other workspaces without mixing diagnosis and code changes.

## Workflow

```text
USER TARGET URL
  |
  v
PRE-FLIGHT
  |
  v
REMOTE CRAWL
  |
  v
INGEST + TRIAGE
  |
  v
USER REVIEW
  |
  v
PROMOTE REMEDIATION PLAN
```

## Phase Intent

### seo-spider-preflight
- Run `bun run integration seo-spider doctor`
- Collect the target URL
- Block until required setup checks pass

### seo-spider-crawl
- Run `bun run integration seo-spider pull --url <target>`
- Write raw evidence to `seo/<site-slug>/crawls/<timestamp>/`
- After crawl verification, establish the site-scoped analysis deliverable directory

### seo-analysis
- Run `validation/spider-findings-ingest`
- Run `validation/spider-findings-triage`
- Write the canonical audit pack to `.spec/workspaces/seo/deliverables/seo/technical-seo-audit/<site-slug>/`
- Let the framework promote that pack to `.spec/shared/deliverables/seo/technical-seo-audit/<site-slug>/` through shared output ownership

### seo-review
- User reviews the remediation plan
- Approved findings and remediation instructions become the shared deliverable consumed by other workspaces

## Handoffs

### Preflight -> Crawl
- Doctor passes all required checks
- Target URL is known

### Crawl -> Analysis
- `manifest.json` exists
- Raw exports exist under `raw/`
- `.spec/workspaces/seo/deliverables/seo/technical-seo-audit/<site-slug>/` exists before analysis dispatch

### Analysis -> Review
- `findings.json` exists
- `remediation-plan.md` exists
- the canonical deliverable directory is eligible for shared promotion

## Phase Contracts

### Blocking

| id | produced_by | consumed_by | source_artifact | consumer_artifact | enforced_by | blocks_at_kind | blocks_at_target | failure_code | evidence |
|---|---|---|---|---|---|---|---|---|---|
| `technical-seo-audit-preflight-crawl-handoff` | seo-spider-preflight | seo-spider-crawl | - | - | handoff-schema | hook | validate-handoff-schema | PCC-SEOA-001 | .claude/hooks/validation/validate-handoff-schema.ts |
| `technical-seo-audit-crawl-analysis-handoff` | seo-spider-crawl | seo-analysis | - | - | handoff-schema | hook | validate-handoff-schema | PCC-SEOA-002 | .claude/hooks/validation/validate-handoff-schema.ts |
| `technical-seo-audit-analysis-directory-owner` | seo-spider-crawl | seo-analysis | - | - | skill-gate-script | skill-gate-script | .claude/skills/test-audit-technical-seo/scripts/prepare-analysis-directory.ts | PCC-SEOA-004 | .claude/skills/test-audit-technical-seo/scripts/prepare-analysis-directory.ts |
| `technical-seo-audit-analysis-review-handoff` | seo-analysis | seo-review | - | - | handoff-schema | hook | validate-handoff-schema | PCC-SEOA-003 | .claude/hooks/validation/validate-handoff-schema.ts |

### Advisory

| id | produced_by | consumed_by | reason_blocking_not_owned |
|---|---|---|---|

### No Blocking Cross-Phase Contract

| phase | reason_no_blocking_contract |
|---|---|

## Constraints

- This blueprint stops at diagnosis and review
- Website-side fixes belong in a separate website workspace flow
- Verification re-crawls happen through a later SEO run using `bun run integration seo-spider resolve`
