---
name: backlink-portfolio-audit
version: "1.0.0"
type: blueprint
workspace_package: seo
workspace_scope: named
artifact_root: seo/
planning_root: .spec/workspaces/seo/
phases:
  - name: backlink-preflight
    skill: test-audit-backlink-portfolio
    checkpoint: true
    scope: setup
  - name: backlink-pull
    skill: test-audit-backlink-portfolio
    checkpoint: false
    scope: pull
  - name: backlink-analysis
    skill: test-audit-backlink-portfolio
    checkpoint: false
    scope: analysis
  - name: backlink-review
    skill: manual
    checkpoint: true
    actor: user
    scope: review
---

# Backlink Portfolio Audit

Four-phase scaffold for backlink portfolio audit work under the SEO workspace. The blueprint creates stable phase boundaries and handoff labels while later implementation issues populate the concrete audit procedures.

## Workflow Diagram

```text
USER REQUEST
  |
  v
BACKLINK PREFLIGHT checkpoint
  |
  v
BACKLINK PULL
  |
  v
BACKLINK ANALYSIS
  |
  v
BACKLINK REVIEW user checkpoint
```

## Communication Flow

```text
USER -> ORCHESTRATOR -> TESTING SKILL -> ORCHESTRATOR -> USER
```

## Phases

### backlink-preflight
- **Skill:** `test-audit-backlink-portfolio`
- **Scope:** `setup`
- **Checkpoint:** Yes
- **Dispatch:** Delegates target selection to `SKILL.md` local planning; omit `subroutines:` in frontmatter.
- **Output:** phase manifest

### backlink-pull
- **Skill:** `test-audit-backlink-portfolio`
- **Scope:** `pull`
- **Checkpoint:** No
- **Dispatch:** Delegates target selection to `SKILL.md` local planning; omit `subroutines:` in frontmatter.
- **Output:** anchor inventory

### backlink-analysis
- **Skill:** `test-audit-backlink-portfolio`
- **Scope:** `analysis`
- **Checkpoint:** No
- **Dispatch:** Delegates target selection to `SKILL.md` local planning; omit `subroutines:` in frontmatter.
- **Output:** domain graph

### backlink-review
- **Skill:** `manual`
- **Actor:** `user`
- **Scope:** `review`
- **Checkpoint:** Yes
- **Dispatch:** Manual review phase; omit `subroutines:` in frontmatter.
- **Output:** review packet

## Agent + Skill Assignments

| Phase | Skill | Type | Output Label |
|-------|-------|------|--------------|
| backlink-preflight | test-audit-backlink-portfolio | artifact | phase manifest |
| backlink-pull | test-audit-backlink-portfolio | artifact | anchor inventory |
| backlink-analysis | test-audit-backlink-portfolio | artifact | domain graph |
| backlink-review | manual | checkpoint | review packet |

## Handoffs

### Preflight -> Pull
- phase manifest

### Pull -> Analysis
- anchor inventory

### Analysis -> Review
- domain graph

## User Checkpoints

1. After `backlink-preflight`: user approves continuing from the scaffold preflight boundary.
2. After `backlink-review`: user approves or rejects the review packet.

## Constraints

- Structural placeholder for later implementation issues.
- No phase declares `subroutines:`.
- No external service, file schema, or procedure body is pinned by this scaffold.

## Prerequisites

- Skill: `test-audit-backlink-portfolio`
- Workspace package: `seo`
- Planning root: `.spec/workspaces/seo/`

## Skill Gap Analysis

### Sufficiency Assessment Table

| Phase | Referenced Skill | Status | Confidence | Manifest | Required Inputs | Gap Type |
|-------|------------------|--------|------------|----------|-----------------|----------|
| backlink-preflight | test-audit-backlink-portfolio | Exists | Medium | Available | scope | None for scaffold |
| backlink-pull | test-audit-backlink-portfolio | Exists | Medium | Available | scope | None for scaffold |
| backlink-analysis | test-audit-backlink-portfolio | Exists | Medium | Available | scope | None for scaffold |
| backlink-review | manual | Exists | High | Not applicable | None | None |

### Recommended New Skills

| Skill Name | Purpose | Phase | Priority | Category |
|------------|---------|-------|----------|----------|
| None | Scaffold dependencies are present | All | None | None |

### Gap Analysis Details

The automated phases reference the newly created scaffold skill. The skill intentionally exposes only scaffold dispatch behavior; later implementation issues own concrete procedures.
