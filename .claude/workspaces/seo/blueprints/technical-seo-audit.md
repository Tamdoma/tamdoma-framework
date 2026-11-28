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
    route: setup
  - name: seo-spider-crawl
    skill: test-audit-technical-seo
    checkpoint: false
    scope: crawl
    route: crawl
  - name: seo-analysis
    skill: test-audit-technical-seo
    checkpoint: false
    scope: validation
    route: analysis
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
- Run `bun run integration pagespeed doctor`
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

### Into Preflight
- Bind `outputs.deliverable_dir` to `/.spec/workspaces/seo/deliverables/seo/technical-seo-audit/`.

### Preflight -> Crawl
- Doctor passes all required checks
- Target URL is known
- Bind `outputs.deliverable_dir` to `/.spec/workspaces/seo/deliverables/seo/technical-seo-audit/`.

### Crawl -> Analysis
- `manifest.json` exists
- Raw exports exist under `raw/`
- `.spec/workspaces/seo/deliverables/seo/technical-seo-audit/<site-slug>/` exists before analysis dispatch
- Bind `inputs.deliverable_dir` and `outputs.deliverable_dir` to the folder `scripts/prepare-analysis-directory.ts` printed at crawl step C4.

### Analysis -> Review
- `findings.json` exists
- `remediation-plan.md` exists
- the canonical deliverable directory is eligible for shared promotion

## Constraints

- This blueprint stops at diagnosis and review
- Website-side fixes belong in a separate website workspace flow
- Verification re-crawls happen through a later SEO run using `bun run integration seo-spider resolve`
