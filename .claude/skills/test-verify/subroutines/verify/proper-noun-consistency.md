---
name: proper-noun-consistency
parent_skill: test-verify
inputs:
  required:
  - key: phase_handoff_path
    type: path
    description: Handoff JSON for the phase being verified
  - key: previous_phase_handoff_path
    type: path
    description: Previous phase handoff; required because the upstream-comparison read condition is content-dependent.
  - key: proper_noun_evidence_path
    type: path
    description: Active workspace evidence path carrying proper-noun source records.
  optional:
  - key: existing_url_inventory_path
    type: path
    description: Canonical crawled-200 URL inventory.
  - key: approved_redirect_map_path
    type: path
    description: Frozen approved redirect map.
  - key: public_redirects_path
    type: path
    description: Source public/_redirects file.
  - key: dist_root
    type: path
    description: Freshly rebuilt Astro dist directory.
  - key: redirect_coverage_report_path
    type: path
    description: Destination for coverage-report.json.
  - key: wrangler_config_path
    type: path
    description: Optional Wrangler static-assets config when deployment prep already exists.
---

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
