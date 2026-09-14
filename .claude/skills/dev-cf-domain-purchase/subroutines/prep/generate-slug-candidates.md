---
parent_skill: dev-cf-domain-purchase
inputs:
  required:
  - key: network_config_path
    type: path
    description: Satellite-network config with infra.cf_hosting_pool and domain settings.
  - key: ledger_path
    type: path
    description: Network ledger path.
  optional:
  - key: mode
    type: enum
    values:
    - per-network
    - per-site
    - rollback
    - dry-run-availability
    - account-status-report
    description: Top-level mode when local planning is delegated.
  - key: site_id
    type: string
    description: Single site id for per-site repair or resume.
  - key: operator_candidates_path
    type: path
    description: Optional operator-supplied candidate file.
---

# Generate Slug Candidates

Generate deterministic exact-match, partial-match, branded, and operator-supplied candidates.

- Seed exact/partial/branded generation from `sha256(network_id|site_id|"slug-gen-v1")`.
- Advance regeneration with `slug-gen-v1-regen-N`.
- Preserve `slug_generation_seed` in the purchase log.
- Parse operator-supplied candidates through the schema boundary before merging.
- Send format-invalid candidates to `candidates_filtered_pre_approval[]` with `reason: "format_invalid"`.
