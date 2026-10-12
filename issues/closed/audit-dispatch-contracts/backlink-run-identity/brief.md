# Brief: backlink-run-identity

## What
Add a deterministic resolver script to test-audit-backlink-portfolio that, before each backlink phase dispatch, gives the orchestrator the run's `site_slug` and `run_id`: a new audit gets the site slug from the target URL (existing backlink normalization plus accepted override) and a freshly minted run ID; a resume reads both from the existing run manifest. It also checks the site's vocabulary file before setup. All per-run `outputs_written` in the skill use `seo/[site_slug]/backlink-pulls/[run_id]/...`; setup records the bound identity instead of minting a run ID; the blueprint and skill dispatch instructions run the resolver before every backlink phase handoff.

Consumes from audit-phase-inputs: the backlink phase subroutines no longer declare a required nested `handoff` input, so a resolver-built handoff can be admitted.

## Why
Admission substitutes only flat `[key]` handoff inputs and refuses unresolved ones (`subroutine-registry.ts:67-73`, `validate-handoff-schema.ts:327-337`), while setup mints its run ID after it starts and the skill writes `<site-slug>`, `<run_id>`, `<timestamp>`, `<run_root>` placeholders that never resolve (#222). One script owning the derivation keeps the site slug identical for every phase.

## Done-criteria
1. For a new audit the resolver prints `site_slug` and `run_id` for a target URL, with `site_slug` equal to the backlink normalization for that URL (and to an accepted override when given); two calls for the same URL give the same `site_slug` and different `run_id`s.
2. A setup handoff built from resolver output is admitted by handoff validation and every setup route `outputs_written` path resolves to `seo/<site_slug>/backlink-pulls/<run_id>/...`; on the base commit (after audit-phase-inputs) the same handoff is refused with `output-parity-mismatch`, because the literal angle paths are not covered by its `deliverable_dir`. (A,B)
3. Pull, analysis and review handoffs carrying the resolver's resume output and `manifest_path` are admitted with every declared output resolved; no `outputs_written` path in test-audit-backlink-portfolio contains an angle-bracket placeholder.
4. A setup handoff missing `site_slug` or `run_id` is refused at admission naming the missing key.
5. Setup's manifest initialization, run against a run folder that already holds a manifest, refuses and leaves that manifest byte-identical unless the handoff sets explicit resume; with explicit resume it keeps the recorded identity. (A,B)
6. For a new audit, the resolver refuses a run folder that already holds a manifest; in resume mode it returns the identity recorded in the manifest at the given path and refuses a manifest whose recorded `site_slug` or `run_id` disagree with its path.
7. When `seo/<site_slug>/target-vocabulary.yaml` is missing, the resolver exits non-zero before any dispatch, prints that path and the template content, and leaves the working tree unchanged.
8. Setup, pull and analysis declare `site_slug` and `run_id` as required inputs, review binds its declared shared destination, and the real contracts checker accepts those declarations. (A,B)
