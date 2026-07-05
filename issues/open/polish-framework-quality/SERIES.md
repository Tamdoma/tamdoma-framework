# Polish Framework Quality - Series Index

Parent seed: `issues/open/polish-framework-quality.md`

## Execution Legend

- `p` in `<NN>p-...` = parallelizable within its dependency wave.
- `s` in `<NN>s-...` = sequential; run after the prior numbered issue or named dependency.

## Phases

### 01-hooks-and-workflow-code

- Parallelization claim:
  - files_disjoint: each leaf owns disjoint folders under .claude/hooks/ or .claude/workflow/scripts/ with no shared file
  - runtime_independent: behavior-preserving edits with frozen cross-boundary exports keep every other leaf's runtime unchanged
  - acceptance_independent: each leaf's gates and fixture runners execute on its own scope without another leaf's completion
- Dependency barrier before next phase: none

| Order | Mode | Leaf                        | File                                                                |
|-------|------|-----------------------------|---------------------------------------------------------------------|
| 01    | p    | polish-hooks-infrastructure | `01-hooks-and-workflow-code/01p-polish-hooks-infrastructure/`        |
| 02    | p    | polish-hooks-pipeline       | `01-hooks-and-workflow-code/02p-polish-hooks-pipeline/`              |
| 03    | p    | polish-hooks-tests          | `01-hooks-and-workflow-code/03p-polish-hooks-tests/`                 |
| 04    | p    | polish-workflow-scripts     | `01-hooks-and-workflow-code/04p-polish-workflow-scripts/`            |

### 02-skills

- Parallelization claim:
  - files_disjoint: each leaf owns disjoint skill folders under .claude/skills/ grouped by prefix with no shared file
  - runtime_independent: skills execute independently; frozen shared-library exports keep cross-skill contracts unchanged
  - acceptance_independent: each leaf's fixture runners and scans execute on its own skill folders
- Dependency barrier before next phase: none

| Order | Mode | Leaf                 | File                                       |
|-------|------|----------------------|---------------------------------------------|
| 05    | p    | polish-shared-skills | `02-skills/05p-polish-shared-skills/`       |
| 06    | p    | polish-admin-meta    | `02-skills/06p-polish-admin-meta/`          |
| 07    | p    | polish-arch-cast     | `02-skills/07p-polish-arch-cast/`           |
| 08    | p    | polish-design-skills | `02-skills/08p-polish-design-skills/`       |
| 09    | p    | polish-astro-builder | `02-skills/09p-polish-astro-builder/`       |
| 10    | p    | polish-dev-rest      | `02-skills/10p-polish-dev-rest/`            |
| 11    | p    | polish-test-skills   | `02-skills/11p-polish-test-skills/`         |
| 12    | p    | polish-write-skills  | `02-skills/12p-polish-write-skills/`        |

### 03-prose-config-bridges

- Parallelization claim:
  - files_disjoint: leaves own disjoint sets - workflow prose, docs, workspaces+schemas+shared+root strays, and browser bridges
  - runtime_independent: prose and config edits preserve all machine-parsed values; bridge code keeps its external contracts
  - acceptance_independent: each leaf's verification (gates, contracts-verify, browser-core tests) runs on its own scope
- Dependency barrier before next phase: all phase 01-03 leaves merged and no other leaf in flight before phase 04 starts

| Order | Mode | Leaf                     | File                                                        |
|-------|------|--------------------------|--------------------------------------------------------------|
| 13    | p    | polish-workflow-prose    | `03-prose-config-bridges/13p-polish-workflow-prose/`         |
| 14    | p    | polish-framework-docs    | `03-prose-config-bridges/14p-polish-framework-docs/`         |
| 15    | p    | polish-workspaces-config | `03-prose-config-bridges/15p-polish-workspaces-config/`      |
| 16    | p    | polish-browser-bridges   | `03-prose-config-bridges/16p-polish-browser-bridges/`        |

### 04-lifecycle-law

- Parallelization claim:
  - files_disjoint: sole leaf in its wave; owns global issue-skill folders in both mirrors plus repo issues/.scripts sync
  - runtime_independent: runs only when no other leaf is in flight because it edits the series' own state machinery
  - acceptance_independent: lifecycle self-tests, payload sync byte-identity, and mirror parity diffs verify this leaf alone
- Dependency barrier before next phase: all prior leaves merged before closeout begins

| Order | Mode | Leaf                   | File                                            |
|-------|------|------------------------|--------------------------------------------------|
| 17    | s    | polish-issue-lifecycle | `04-lifecycle-law/17s-polish-issue-lifecycle/`   |

### 05-closeout

- Parallelization claim:
  - files_disjoint: sequential single-leaf integration phase
  - runtime_independent: sequential single-leaf integration phase
  - acceptance_independent: sequential single-leaf integration phase
- Dependency barrier before next phase: none

| Order | Mode | Leaf                   | File                                        |
|-------|------|------------------------|----------------------------------------------|
| 18    | s    | verify-series-closeout | `05-closeout/18s-verify-series-closeout/`    |

### 06-followups

- Parallelization claim:
  - files_disjoint: sequential single-leaf follow-up phase; owns global consult/implement/explain/broadcast-issue SKILL.md prose in both mirrors
  - runtime_independent: additive default-off prose edits to operator-invoked skill modes; no lifecycle or repo-script surface touched
  - acceptance_independent: mirror-parity diffs and frozen-surface spot-checks verify this leaf alone
- Dependency barrier before next phase: none (final phase); runs after 17s-polish-issue-lifecycle reaches D-merge because both edit the same global skill files

| Order | Mode | Leaf                 | File                                        |
|-------|------|----------------------|----------------------------------------------|
| 19    | s    | adopt-unknowns-guide | `06-followups/19s-adopt-unknowns-guide/`    |
