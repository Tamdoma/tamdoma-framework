# Subroutine review — test-* skills

Subroutine manifests carry the complete effective contract (skill inputs merged with declared reads) because the subroutine manifest replaces the skill manifest for that entry. Declared keys below are the path inputs each subroutine reads.

Path | declared keys | rationale
---|---|---
test-audit-backlink-portfolio/subroutines/analysis/ahrefs-spam-signals.md | none | Declares no path inputs.
test-audit-backlink-portfolio/subroutines/analysis/anchor-classification.md | none | Declares no path inputs.
test-audit-backlink-portfolio/subroutines/analysis/anchor-cluster-keywords.md | none | Declares no path inputs.
test-audit-backlink-portfolio/subroutines/analysis/competitor-benchmark.md | none | Declares no path inputs.
test-audit-backlink-portfolio/subroutines/analysis/competitor-discovery.md | required: manifest_path | Pre-existing declaration; verified against doc reads.
test-audit-backlink-portfolio/subroutines/analysis/diff-vs-prior-run.md | none | Declares no path inputs.
test-audit-backlink-portfolio/subroutines/analysis/disavow-tail-build.md | required: run_root, manifest_path, toxic_links_csv; optional: prior_disavow | Pre-existing declaration; verified against doc reads.
test-audit-backlink-portfolio/subroutines/analysis/findings-consolidate.md | required: run_root, manifest_path | Pre-existing declaration; verified against doc reads.
test-audit-backlink-portfolio/subroutines/analysis/patent-branded-share.md | none | Declares no path inputs.
test-audit-backlink-portfolio/subroutines/analysis/patent-context-fingerprint.md | none | Declares no path inputs.
test-audit-backlink-portfolio/subroutines/analysis/patent-source-topicality.md | none | Declares no path inputs.
test-audit-backlink-portfolio/subroutines/analysis/patent-surge-detection.md | none | Declares no path inputs.
test-audit-backlink-portfolio/subroutines/analysis/service-page-coverage.md | optional: shared_pack_root | Pre-existing declaration; verified against doc reads.
test-audit-backlink-portfolio/subroutines/analysis/toxicity-tiering.md | required: run_root, manifest_path | Pre-existing declaration; verified against doc reads.
test-audit-backlink-portfolio/subroutines/data/ahrefs-anchors-pull.md | required: manifest_path | Pre-existing declaration; verified against doc reads.
test-audit-backlink-portfolio/subroutines/data/ahrefs-backlinks-pull.md | required: manifest_path | Pre-existing declaration; verified against doc reads.
test-audit-backlink-portfolio/subroutines/data/ahrefs-competitor-pull.md | required: manifest_path | Pre-existing declaration; verified against doc reads.
test-audit-backlink-portfolio/subroutines/data/ahrefs-referring-domains-pull.md | required: manifest_path | Pre-existing declaration; verified against doc reads.
test-audit-backlink-portfolio/subroutines/data/csv-normalise.md | required: manifest_path | Pre-existing declaration; verified against doc reads.
test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md | required: manifest_path | Pre-existing declaration; verified against doc reads.
test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md | required: manifest_path | Pre-existing declaration; verified against doc reads.
test-audit-backlink-portfolio/subroutines/phases/whole-skill-pull.md | required: manifest_path | Pre-existing declaration; verified against doc reads.
test-audit-backlink-portfolio/subroutines/phases/whole-skill-review.md | required: manifest_path | Pre-existing declaration; verified against doc reads.
test-audit-backlink-portfolio/subroutines/phases/whole-skill-setup.md | none | Declares no path inputs.
test-audit-backlink-portfolio/subroutines/prep/ahrefs-credentials-doctor.md | required: manifest_path | Pre-existing declaration; verified against doc reads.
test-audit-backlink-portfolio/subroutines/prep/csv-ingest-doctor.md | required: manifest_path | Pre-existing declaration; verified against doc reads.
test-audit-backlink-portfolio/subroutines/prep/input-source-select.md | required: manifest_path | Pre-existing declaration; verified against doc reads.
test-audit-backlink-portfolio/subroutines/prep/justification-gate.md | required: manifest_path | Pre-existing declaration; verified against doc reads.
test-audit-backlink-portfolio/subroutines/prep/target-resolution.md | required: manifest_path; optional: target_vocabulary_path | Pre-existing declaration; verified against doc reads.
test-audit-backlink-portfolio/subroutines/report/render-client-report.md | required: manifest_path, toxic_links_csv | Pre-existing declaration; verified against doc reads.
test-audit-backlink-portfolio/subroutines/report/render-team-report.md | required: manifest_path, toxic_links_csv | Pre-existing declaration; verified against doc reads.
test-audit-backlink-portfolio/subroutines/validation/anti-ai-smell.md | required: report_team_path, report_client_path, run_root | Pre-existing declaration; verified against doc reads.
test-audit-backlink-portfolio/subroutines/validation/source-citation-check.md | required: report_team_path, report_client_path, run_root | Pre-existing declaration; verified against doc reads.
test-audit-backlink-portfolio/subroutines/validation/temporal-distribution-sanity.md | none | Declares no path inputs.
test-audit-deliverable/subroutines/checks/category-rules.md | none | Reads no path inputs.
test-audit-deliverable/subroutines/checks/quality-criteria.md | none | Reads no path inputs.
test-audit-deliverable/subroutines/checks/universal.md | optional: execution_log_path | Reads execution_log_path only when supplied.
test-audit-deliverable/subroutines/finalize/check-merge.md | required: manifest_path, output_path | Pre-existing declaration; verified against doc reads.
test-audit-deliverable/subroutines/prep/compute-check-batches.md | none | Declares no path inputs.
test-audit-deliverable/subroutines/reporting/qa-report.md | none | Reads no path inputs.
test-audit-journey-strategy/subroutines/finalize/distill-business-strategy.md | optional: run_path, strategy_output_path | Pre-existing declaration; verified against doc reads.
test-audit-journey-strategy/subroutines/finalize/promote-deliverable.md | required: run_path, approval_path, report_path | Pre-existing declaration; verified against doc reads.
test-audit-journey-strategy/subroutines/phases/build-crm.md | required: run_path | Pre-existing declaration; verified against doc reads.
test-audit-journey-strategy/subroutines/phases/build-diffusion-curve.md | required: run_path | Pre-existing declaration; verified against doc reads.
test-audit-journey-strategy/subroutines/phases/build-identity.md | required: run_path | Pre-existing declaration; verified against doc reads.
test-audit-journey-strategy/subroutines/phases/build-manifesto.md | required: run_path | Pre-existing declaration; verified against doc reads.
test-audit-journey-strategy/subroutines/phases/build-nurture.md | required: run_path | Pre-existing declaration; verified against doc reads.
test-audit-journey-strategy/subroutines/phases/build-reach.md | required: run_path | Pre-existing declaration; verified against doc reads.
test-audit-journey-strategy/subroutines/phases/build-reality-audit.md | required: run_path | Pre-existing declaration; verified against doc reads.
test-audit-journey-strategy/subroutines/phases/build-reality-pr.md | required: run_path | Pre-existing declaration; verified against doc reads.
test-audit-journey-strategy/subroutines/phases/build-relatability.md | required: run_path | Pre-existing declaration; verified against doc reads.
test-audit-journey-strategy/subroutines/phases/build-relevance.md | required: run_path | Pre-existing declaration; verified against doc reads.
test-audit-journey-strategy/subroutines/phases/build-reliance.md | required: run_path | Pre-existing declaration; verified against doc reads.
test-audit-journey-strategy/subroutines/r0/extract-keywords.md | required: run_path | Pre-existing declaration; verified against doc reads.
test-audit-journey-strategy/subroutines/r0/harvest-surfaces.md | required: run_path | Pre-existing declaration; verified against doc reads.
test-audit-journey-strategy/subroutines/r0/pull-ahrefs-data.md | required: run_path | Pre-existing declaration; verified against doc reads.
test-audit-journey-strategy/subroutines/r0/recon-category.md | required: run_path | Pre-existing declaration; verified against doc reads.
test-audit-journey-strategy/subroutines/r0/record-intake.md | required: client_brief_path, run_path | Pre-existing declaration; verified against doc reads.
test-audit-journey-strategy/subroutines/r0/sweep-signals.md | required: run_path | Pre-existing declaration; verified against doc reads.
test-audit-journey-strategy/subroutines/r0/synthesize-substrate.md | required: run_path | Pre-existing declaration; verified against doc reads.
test-audit-journey-strategy/subroutines/report/build-report.md | required: run_path | Pre-existing declaration; verified against doc reads.
test-audit-satellite-network/subroutines/phases/network-comparison.md | required: network_config_path; optional: network_root | Reads network_config_path unconditionally. Reads network_root only when supplied.
test-audit-satellite-network/subroutines/phases/per-site.md | required: site_root, network_config_path | Reads site_root, network_config_path unconditionally.
test-audit-satellite-network/subroutines/validation/check-cross-site-content-overlap-deferred.md | required: site_root, network_config_path | Reads site_root, network_config_path unconditionally.
test-audit-satellite-network/subroutines/validation/check-dilutor-liveness.md | required: site_root, network_config_path | Reads site_root, network_config_path unconditionally.
test-audit-satellite-network/subroutines/validation/check-dom-uniqueness-deferred.md | required: site_root, network_config_path | Reads site_root, network_config_path unconditionally.
test-audit-satellite-network/subroutines/validation/check-generator-metadata.md | required: site_root, network_config_path | Reads site_root, network_config_path unconditionally.
test-audit-satellite-network/subroutines/validation/check-image-slots-and-exif.md | required: site_root, network_config_path | Reads site_root, network_config_path unconditionally.
test-audit-satellite-network/subroutines/validation/check-lighthouse.md | required: site_root, network_config_path | Reads site_root, network_config_path unconditionally.
test-audit-satellite-network/subroutines/validation/check-link-payload.md | required: site_root, network_config_path | Reads site_root, network_config_path unconditionally.
test-audit-satellite-network/subroutines/validation/check-llm-tic.md | required: site_root, network_config_path | Reads site_root, network_config_path unconditionally.
test-audit-satellite-network/subroutines/validation/check-rendered-contrast.md | required: site_root, network_config_path; optional: contrast_recorded_output | Reads site_root, network_config_path unconditionally. Reads contrast_recorded_output only when supplied.
test-audit-satellite-network/subroutines/validation/check-schema-validity.md | required: site_root, network_config_path | Reads site_root, network_config_path unconditionally.
test-audit-satellite-network/subroutines/validation/check-sitemap-and-robots.md | required: site_root, network_config_path | Reads site_root, network_config_path unconditionally.
test-audit-satellite-network/subroutines/validation/network-content-overlap-pairwise.md | required: network_config_path | Reads network_config_path unconditionally.
test-audit-satellite-network/subroutines/validation/network-design-system-uniqueness.md | required: network_config_path | Reads network_config_path unconditionally.
test-audit-satellite-network/subroutines/validation/network-dom-structural-pairwise.md | required: network_config_path | Reads network_config_path unconditionally.
test-audit-satellite-network/subroutines/validation/network-url-slug-jaccard.md | required: network_config_path | Reads network_config_path unconditionally.
test-audit-satellite-network/subroutines/validation/post-audit.md | optional: network_root, ledger_path; variants[mode=per-site].required: site_root | Reads network_root, ledger_path only when supplied. Reads site_root when mode=per-site holds.
test-audit-satellite-network/subroutines/validation/preflight.md | required: network_config_path; variants[mode=per-site].required: site_root | Reads network_config_path unconditionally. Reads site_root when mode=per-site holds.
test-audit-technical-seo/subroutines/finalize/audit-merge.md | required: manifest_path, output_path, ia_path | Pre-existing declaration; verified against doc reads.
test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md | none | Declares no path inputs.
test-audit-technical-seo/subroutines/phases/whole-skill-planning.md | required: scope; variants[scope=planning].required: ia_path | ia_path read unconditionally at step P1, but the skill manifest gates it behind scope=planning; flat required broke scope=setup dispatches on the default route (fix-2).
test-audit-technical-seo/subroutines/phases/whole-skill-setup.md | none | Declares no path inputs.
test-audit-technical-seo/subroutines/phases/whole-skill-validation.md | optional: prior_meta_mapping, analytics_config_path | prior_meta_mapping read only when supplied (V9); analytics_config_path passed through only when supplied (V6).
test-audit-technical-seo/subroutines/planning/content-cluster-mapping.md | required: ia_path | Reads ia_path unconditionally.
test-audit-technical-seo/subroutines/planning/ecommerce-meta-tag-generation.md | required: ia_path | Reads ia_path unconditionally.
test-audit-technical-seo/subroutines/planning/ecommerce-schema-recommendation.md | required: ia_path | Reads ia_path unconditionally.
test-audit-technical-seo/subroutines/planning/meta-tag-generation.md | required: ia_path | Reads ia_path unconditionally.
test-audit-technical-seo/subroutines/planning/national-meta-tag-generation.md | required: ia_path | Reads ia_path unconditionally.
test-audit-technical-seo/subroutines/planning/national-schema-recommendation.md | required: ia_path | Reads ia_path unconditionally.
test-audit-technical-seo/subroutines/planning/schema-recommendation.md | required: ia_path | Reads ia_path unconditionally.
test-audit-technical-seo/subroutines/prep/compute-audit-batches.md | required: ia_path, output_path | Pre-existing declaration; verified against doc reads.
test-audit-technical-seo/subroutines/prep/redirect-inventory.md | required: existing_url_inventory_path | Pre-existing declaration; verified against doc reads.
test-audit-technical-seo/subroutines/validation/content-cluster-validation.md | variants[mode=codebase].required: codebase_path | Reads codebase_path when mode=codebase holds.
test-audit-technical-seo/subroutines/validation/crawling-analysis.md | none | Reads no path inputs.
test-audit-technical-seo/subroutines/validation/ecommerce-seo-validation.md | variants[mode=codebase].required: codebase_path | Reads codebase_path when mode=codebase holds.
test-audit-technical-seo/subroutines/validation/security-audit.md | optional: analytics_config_path | Reads analytics_config_path only when supplied.
test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md | required: manifest_path, deliverable_dir | Pre-existing declaration; verified against doc reads.
test-audit-technical-seo/subroutines/validation/spider-findings-triage.md | required: findings_path, deliverable_dir; optional: project_path | Pre-existing declaration; verified against doc reads.
test-content-quality/subroutines/phases/whole-skill-default.md | none | Reads no path inputs.
test-content-quality/subroutines/validation/proper-noun-source.md | required: unit_specs_path, proper_noun_evidence_path | Reads unit_specs_path, proper_noun_evidence_path unconditionally.
test-content-quality/subroutines/validation/run-content-quality.md | required: unit_specs_path, proper_noun_evidence_path | Reads unit_specs_path, proper_noun_evidence_path unconditionally.
test-verify/subroutines/verify/component-coverage.md | required: phase_handoff_path | Reads phase_handoff_path unconditionally.
test-verify/subroutines/verify/content-extraction-coverage.md | required: phase_handoff_path | Reads phase_handoff_path unconditionally.
test-verify/subroutines/verify/content-writing-coverage.md | required: phase_handoff_path, previous_phase_handoff_path | Reads phase_handoff_path, previous_phase_handoff_path unconditionally.
test-verify/subroutines/verify/css-output-coverage.md | required: phase_handoff_path, previous_phase_handoff_path | Reads phase_handoff_path, previous_phase_handoff_path unconditionally.
test-verify/subroutines/verify/image-coverage.md | required: phase_handoff_path; optional: previous_phase_handoff_path | Reads phase_handoff_path unconditionally. Reads previous_phase_handoff_path only when supplied.
test-verify/subroutines/verify/invariant-adherence.md | required: phase_handoff_path | Reads phase_handoff_path unconditionally.
test-verify/subroutines/verify/meta-content-coverage.md | required: phase_handoff_path, previous_phase_handoff_path | Reads phase_handoff_path, previous_phase_handoff_path unconditionally.
test-verify/subroutines/verify/mockup-content-coverage.md | required: phase_handoff_path | Reads phase_handoff_path unconditionally.
test-verify/subroutines/verify/nav-render-coverage.md | required: phase_handoff_path, previous_phase_handoff_path | Reads phase_handoff_path, previous_phase_handoff_path unconditionally.
test-verify/subroutines/verify/proper-noun-consistency.md | required: phase_handoff_path, previous_phase_handoff_path, proper_noun_evidence_path | Reads phase_handoff_path, previous_phase_handoff_path, proper_noun_evidence_path unconditionally; upstream-comparison condition is content-dependent so previous_phase_handoff_path is required (rule B).
test-verify/subroutines/verify/redirect-continuity.md | required: existing_url_inventory_path, approved_redirect_map_path, public_redirects_path, dist_root, redirect_coverage_report_path; optional: wrangler_config_path | Pre-existing declaration; verified against doc reads.
test-verify/subroutines/verify/remediation-coverage.md | required: phase_handoff_path | Reads phase_handoff_path unconditionally; execution_plan_path is read from the producer handoff's inputs, not declared.
test-verify/subroutines/verify/render-coverage.md | required: phase_handoff_path | Reads phase_handoff_path unconditionally.
test-verify/subroutines/verify/report-coverage.md | required: phase_handoff_path, previous_phase_handoff_path | Reads phase_handoff_path, previous_phase_handoff_path unconditionally.
