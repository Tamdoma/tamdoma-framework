# Reconciliation contract

## Question
Q4 · Does the workspace runtime-state reconciliation implement everything the current prose promises, in code, or keep only what the code does today?

### Carries
- Lock: no fork, no handoff JSON; `validate-handoff-schema.test.ts:1701-1707` provenance removed with it.
- Lock: protected frontmatter fields (`phase`, `current_phase_index`, `active_agent`, checkpoint state) are never rewritten by repair.
- Related: forks/commit-boundary.md.

## Findings
- (B) `run-reconcile.ts:229-232` declares a workspace clean solely from stale skill-name body references; `:260-278` does not execute the phase-table algorithm; `:592-606` writes repaired workspaces even when other buckets hold hard blocks or manual attention. admin-apply-framework-update/SKILL.md:175-178 says frontmatter is preserved, while :180-210 asks the model to update timestamps and reset/revision blocks. A blueprint-only renumbering triggers reconciliation that repairs nothing.
- (A) Rename pairing "unambiguous 1:1 old to new from the skill and blueprint diffs" (SKILL.md:95-142) is computable from the two-tree diff; anything else is MANUAL ATTENTION output, not judgment. Remaining-phase rebuild (SKILL.md:186-196) is a pure algorithm on frontmatter plus blueprint YAML.
- (B rebuttal) Agreed provided "computable" means only genuinely unambiguous mappings; a deleted skill plus an added skill is not proof of a rename.
- (both) Field-level plan for the whole set first, apply only when no blocker remains anywhere in the set.

## Taken
2026-09-18 operator: `4a`. Full set-wide reconciliation plan in code, applied only when no workspace blocks; only unambiguous renames computed, everything else MANUAL ATTENTION. Foreclosed: body-renames-only with prose promises deleted.
