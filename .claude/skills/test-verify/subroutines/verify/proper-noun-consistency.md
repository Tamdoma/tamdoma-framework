# Proper Noun Consistency

Read:
- `phase_handoff_path`
- `previous_phase_handoff_path` when the verification compares a writing phase to an upstream design or composition phase
- the active workspace evidence path named by `proper_noun_evidence_path`

Cross-reference:
- Load proper-noun evidence records and derive source-record keys from source-relative path, heading or label, display name, aliases, credentials, and affiliations.
- Resolve design-phase person, credential, and affiliation surfaces to source-record keys.
- Resolve writing-phase person, credential, and affiliation surfaces to source-record keys.
- PASS when both phases are silent or every resolved key on one phase is present on the other phase.
- FAIL when a surface is unresolved or the resolved source-record-key sets diverge.
- HALT with `NO_ACTIVE_WORKSPACE` when Blueprint-mode workspace context is required and cannot be resolved.

PASS threshold:
- PASS only when every compared proper-noun surface resolves to evidence and both phases agree on source-record keys, or when one phase has no proper-noun surface to compare.

FAIL threshold:
- FAIL on unresolved names, credential mismatches, affiliation mismatches, or source-record-key divergence.

Fixture coverage:
- `.claude/skills/test-verify/kit/fixtures/proper-noun-consistency/`

coverage_basis: scope=census; surface=every person/credential/affiliation surface on both compared phases; renditions=evidence records
