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
outputs:
  - key: repairs
    type: path
    description: Repairs envelope at the directory of outputs.log_path, written by the test-verify SKILL Step 4 repairs epilogue.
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

## Landing branch

When the write handoff's `skill` is `write-draft-landing-copy`, the evidence sources are the evidence inputs the writer declares on the write handoff's `inputs` (`campaign_brief_path`, `testimonials_path`, `voc_research_path`, `approved_copy_path`, `voice_path`), plus the shared files the writer's own contract reads when present — `/.spec/shared/business/customers/testimonials.md`, `/.spec/shared/business/brand/approved-copy.md`, `/.spec/shared/business/brand/voice.md` — plus `proper_noun_evidence_path`. A source that yields no records is skipped.

The landing spec index marks `landing-page.md` as authored and `disclaimer.md` and `privacy-policy.md` as preserved. Landing findings name `page`, `section` and `producer` (`write-draft-landing-copy`) with no `unit_id`, and the batch-unit resolution paragraph below does not apply to them: `copy-verify` is not in `ROUTE_KINDS`, so no repairs file is written. Missing native evidence on a page that carries named proof is a `proper-noun-source`/`violations` finding naming the page, not a `HALT:`.

PASS threshold:
- PASS only when every compared proper-noun surface resolves to evidence and both phases agree on source-record keys, or when one phase has no proper-noun surface to compare.

FAIL threshold:
- FAIL on unresolved names, credential mismatches, affiliation mismatches, or source-record-key divergence.

Fixture coverage:
- `.claude/skills/test-verify/kit/fixtures/proper-noun-consistency/`

coverage_basis: scope=census; surface=every person/credential/affiliation surface on both compared phases; renditions=evidence records

Repairs mapping (route `content-writing-verify`):

| finding | kind | items content |
|---|---|---|
| unresolved proper-noun surface, credential mismatch, affiliation mismatch, or source-record-key divergence | `violations` | the failing surface, the compared keys, and the evidence citation |

Resolve each failing page to its write-content batch unit through the verified phase handoff's manifest/assignments refs: read `inputs.manifest_path` when declared, else derive `<inputs.output_path>/manifest.yaml` per the write-content `manifest_path_pattern` (the live handoff shape carries no manifest ref on the non-batch path, so this derivation is explicit). Read `inputs.batch_assignments_path` when declared, else `_batch-assignments.yaml` in the directory the unit `spec_path`s share. Match the flagged page on the manifest unit's `path` or `route`; the unit supplies `unit_id`, `path`, and `spec_path`.

A FAIL finding that names no batch unit is unmappable: record it with `kind: unmappable`, emit exits 1 with the finding named, and no repairs file is written.
