# Design: batch-startup-permissions

## Binding decisions, verbatim

### Startup permissions (issues/chart/batch-dispatch-lane/forks/startup-permissions.md)
Q3 · Do the three batch worker skills stay directly invocable (declare Bash for their startup line), or become pooled-slot-only?
2026-09-18 operator: `3a`. Direct invocation stays: Bash added to the three worker declarations; direct and pooled startup verified on the real harness; no repo-wide startup-line shape test. Foreclosed: pooled-only.

Leaf review (issues/chart/batch-dispatch-lane/slots/leaf-merged.md): none.

### Excluded here
Q1, Q2, Q4 belong to batch-log-contract and batch-read-inputs. This leaf edits only the three frontmatter lines.

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation: no auth or server path; the user-visible flow is direct invocation, verified on the harness per criterion 3; the negative case is the pre-change prompt; no secrets; agent-owned, no `.env` key.

## Leaf architecture
- Owned: the three SKILL.md frontmatter lines and the report.
- Exclusions: no test infrastructure, no change to `inject-context.ts`, no change to the pooled slots.
- Dependencies: none.
