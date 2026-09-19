# Design: batch-read-inputs

## Binding decisions, verbatim

### Read inputs (issues/chart/batch-dispatch-lane/forks/read-inputs.md)
Q2 · Do we fix the missing read paths for all three batch families (writing, wireframe templates, compositions), or for writing only?
2026-09-18 operator: `2a`. All three batch families: each prep records the read paths its units need, the generator validates presence before dispatch, required set per family. Foreclosed: writing only.

### Leaf review resolutions (issues/chart/batch-dispatch-lane/slots/leaf-merged.md)
- Read sets are concrete files, and this leaf owns the injected subroutine text and worker prohibitions (R5).
- Creation, review and repair validated separately; `path` repo-rooted in all modes (R6).
- `batch.reads` parsed through the frontmatter parser (R7). `make-repair-handoffs.sh` read-field preservation belongs here (R8).
- Validation runs inside the preflight stage that batch-log-contract introduces; this leaf is blocked by it (R9).

### Excluded here
Log naming and pending clear (Q1, Q4) belong to batch-log-contract; startup permissions (Q3) to batch-startup-permissions. No log path logic and no `allowed-tools` change.

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation: no auth or server path; the user-visible flow is prep, generate, dispatch, exercised by generator tests on fixture manifests; every failure case in criterion 3 is a mandatory negative test; no secrets; agent-owned, no `.env` key.

## Leaf architecture
- Owned: the three prep subroutines; the three batch SKILL.md files (`batch.reads`, turn-1 text, prohibitions); the batch-injected variants of the unit subroutines under `write-content/subroutines/units/`, `arch-create-wireframe/subroutines/…` and `design-create-compositions/subroutines/build/template-composition.md` as far as their input tables and read steps; `make-batch-handoffs.sh` and `make-repair-handoffs.sh` item validation and field pass-through; `.claude/hooks/infrastructure/skill-registry.ts`; `batch-scripts.test.ts`, `skill-registry.test.ts`.
- Interface: SKILL.md frontmatter `batch: { reads: { create: [key…], review: [key…], repair: [key…] } }`; each key names a work-item field holding a repo-rooted path that must exist at generation time.
- Exclusions: no change to manifest structure beyond the added fields, no shared field required across families.
- Dependencies: batch-log-contract (preflight stage and generator control flow).
