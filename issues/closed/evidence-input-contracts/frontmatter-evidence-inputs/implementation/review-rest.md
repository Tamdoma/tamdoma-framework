# Subroutine review — non-test skills

Subroutine manifests carry the complete effective contract (skill inputs merged with declared reads) because the subroutine manifest replaces the skill manifest for that entry. Declared keys below are the path inputs each subroutine reads.

Path | declared keys | rationale
---|---|---
admin-bootstrap-operator-ds/subroutines/connectors/spawn-design-skill.md | required: handoff_path, output_path | Reads handoff_path and output_path unconditionally.
admin-bootstrap-operator-ds/subroutines/finalize/write-bootstrap-log.md | required: log_path | Appends to log_path unconditionally.
admin-bootstrap-operator-ds/subroutines/phases/bootstrap.md | optional: _persona_path | Reads _persona_path only when supplied.
admin-bootstrap-operator-ds/subroutines/prep/compose-handoff.md | none | Reads no path inputs.
admin-bootstrap-operator-ds/subroutines/prep/load-operator-persona.md | optional: _persona_path | Reads _persona_path only when supplied.
admin-bootstrap-operator-ds/subroutines/validation/idempotency-check.md | required: output_path | Reads output_path unconditionally.
admin-bootstrap-operator-ds/subroutines/validation/post-bootstrap.md | required: output_path | Reads output_path unconditionally.
admin-bootstrap-operator-ds/subroutines/validation/preflight.md | required: output_path, lock_path | Reads output_path and lock_path unconditionally.
admin-satellite-network-decommission/subroutines/analytics/summarize-stage.md | none | Reads no path inputs.
admin-satellite-network-decommission/subroutines/connectors/archive-cf-pages-project.md | none | Reads no path inputs.
admin-satellite-network-decommission/subroutines/connectors/deploy-link-removed.md | none | Reads no path inputs.
admin-satellite-network-decommission/subroutines/connectors/retire-domain.md | none | Reads no path inputs.
admin-satellite-network-decommission/subroutines/connectors/snapshot-to-archive.md | required: network_root, archive_root | Reads network_root and archive_root unconditionally; archive_path derives from ledger.
admin-satellite-network-decommission/subroutines/finalize/append-log.md | none | Reads no path inputs.
admin-satellite-network-decommission/subroutines/finalize/update-ledger.md | none | Reads no path inputs.
admin-satellite-network-decommission/subroutines/finalize/write-report.md | none | Reads no path inputs.
admin-satellite-network-decommission/subroutines/phases/abort.md | required: network_root | Reads network_root unconditionally; ledger/site paths derive from it.
admin-satellite-network-decommission/subroutines/phases/cancel-pending.md | required: network_root, archive_root | Reads network_root and archive_root unconditionally.
admin-satellite-network-decommission/subroutines/phases/full-teardown.md | required: network_root | Reads network_root unconditionally; all artifact paths derive from it.
admin-satellite-network-decommission/subroutines/phases/stage-1.md | required: network_root, archive_root | Reads network_root and archive_root unconditionally.
admin-satellite-network-decommission/subroutines/phases/stage-2.md | required: network_root | Reads network_root unconditionally.
admin-satellite-network-decommission/subroutines/prep/check-cooldown.md | none | Reads no path inputs.
admin-satellite-network-decommission/subroutines/prep/enumerate-deliverables.md | required: network_root | Reads network_root unconditionally.
admin-satellite-network-decommission/subroutines/prep/load-defaults.md | none | Reads no path inputs.
admin-satellite-network-decommission/subroutines/prep/load-purchase-records.md | none | Reads no path inputs.
admin-satellite-network-decommission/subroutines/prep/resolve-network.md | required: network_root | Reads network_root unconditionally.
admin-satellite-network-decommission/subroutines/validation/post-deploy-live-verify.md | none | Reads no path inputs.
admin-satellite-network-decommission/subroutines/validation/post-deploy.md | none | Reads no path inputs.
admin-satellite-network-decommission/subroutines/validation/post-snapshot.md | none | Reads no path inputs.
admin-satellite-network-decommission/subroutines/validation/post-stage-2.md | none | Reads no path inputs.
admin-satellite-network-decommission/subroutines/validation/preflight.md | required: archive_root | Reads archive_root unconditionally.
arch-create-analytics-config/subroutines/api/check-credentials.md | optional: deliverable_dir | Pre-existing declaration; verified against doc reads.
arch-create-analytics-config/subroutines/api/fetch-docs.md | none | Declares no path inputs.
arch-create-analytics-config/subroutines/api/gsc-site-check.md | none | Declares no path inputs.
arch-create-analytics-config/subroutines/api/resolve-target.md | none | Declares no path inputs.
arch-create-analytics-config/subroutines/api/workspace-resolver.md | none | Declares no path inputs.
arch-create-analytics-config/subroutines/apply/execute-api-sequence.md | none | Declares no path inputs.
arch-create-analytics-config/subroutines/decisions/clarity-decision.md | none | Declares no path inputs.
arch-create-analytics-config/subroutines/decisions/container-type.md | none | Declares no path inputs.
arch-create-analytics-config/subroutines/output/clarity-config.md | none | Declares no path inputs.
arch-create-analytics-config/subroutines/output/security-hints.md | none | Declares no path inputs.
arch-create-analytics-config/subroutines/output/write-deliverables.md | none | Declares no path inputs.
arch-create-analytics-config/subroutines/planning/generate-desired-state.md | none | Declares no path inputs.
arch-create-analytics-config/subroutines/planning/plan-summary.md | none | Declares no path inputs.
arch-create-analytics-config/subroutines/prep/analyze-requirements.md | optional: analytics_requirements | Pre-existing declaration; verified against doc reads.
arch-create-analytics-config/subroutines/prep/load-handoff.md | required: handoff_path | Pre-existing declaration; verified against doc reads.
arch-create-analytics-config/subroutines/targeted/apply-change.md | none | Declares no path inputs.
arch-create-ia/subroutines/detection/business-model.md | none | Reads no path inputs.
arch-create-ia/subroutines/detection/business-scope.md | none | Reads no path inputs.
arch-create-ia/subroutines/detection/business-type.md | none | Reads no path inputs.
arch-create-ia/subroutines/detection/ecommerce-model.md | none | Reads no path inputs.
arch-create-ia/subroutines/mapping/buying-guides.md | none | Reads no path inputs.
arch-create-ia/subroutines/mapping/commerce-pages.md | none | Reads no path inputs.
arch-create-ia/subroutines/mapping/content-hub.md | none | Reads no path inputs.
arch-create-ia/subroutines/mapping/industry-verticals.md | none | Reads no path inputs.
arch-create-ia/subroutines/mapping/plb-locations.md | none | Reads no path inputs.
arch-create-ia/subroutines/mapping/product-catalog.md | none | Reads no path inputs.
arch-create-ia/subroutines/mapping/sab-service-areas.md | none | Reads no path inputs.
arch-create-ia/subroutines/mapping/solution-hierarchy.md | none | Reads no path inputs.
arch-create-ia/subroutines/output/site-tree-diagram.md | none | Reads no path inputs.
arch-create-ia/subroutines/structure/url-design.md | none | Reads no path inputs.
arch-create-ia/subroutines/targeted/apply-change.md | required: ia_path | Pre-existing declaration; verified against doc reads.
arch-create-wireframe/subroutines/definition/section-skeleton.md | none | Reads no path inputs.
arch-create-wireframe/subroutines/extraction/ia-deliverable.md | required: ia_path, navigation_path | Reads ia_path and navigation_path unconditionally.
arch-create-wireframe/subroutines/finalize/section-traceability.md | required: manifest_path, output_path, section_research_path, ia_sections_path | Pre-existing declaration; verified against doc reads.
arch-create-wireframe/subroutines/finalize/wireframe-merge.md | required: manifest_path, output_path, section_research_path | Pre-existing declaration; verified against doc reads.
arch-create-wireframe/subroutines/patterns/section-referencing.md | none | Reads no path inputs.
arch-create-wireframe/subroutines/prep/compute-template-batches.md | required: output_path, section_research_path | Pre-existing declaration; verified against doc reads.
arch-create-wireframe/subroutines/research/page-section-intelligence.md | optional: business_data_path | Reads business_data_path only when supplied.
arch-create-wireframe/subroutines/targeted/apply-change.md | required: wireframes_path | Pre-existing declaration; verified against doc reads.
arch-design-landing-wireframe/subroutines/ascii/wireframe-generation.md | none | Reads no path inputs.
arch-design-landing-wireframe/subroutines/conversion/path-mapping.md | none | Reads no path inputs.
arch-design-landing-wireframe/subroutines/layout/above-fold-strategy.md | none | Reads no path inputs.
arch-design-landing-wireframe/subroutines/social/proof-placement.md | none | Reads no path inputs.
cast-draft-changelog/subroutines/finalize/atomic-write.md | none | Reads no path inputs.
cast-draft-changelog/subroutines/mapping/render-changelog.md | none | Reads no path inputs.
cast-draft-changelog/subroutines/phases/draft-changelog.md | required: workspace_root | Reads workspace_root unconditionally.
cast-draft-changelog/subroutines/phases/dry-run.md | required: workspace_root | Reads workspace_root unconditionally.
cast-draft-changelog/subroutines/prep/gather-change-proof.md | required: workspace_root | Reads workspace_root unconditionally.
cast-draft-changelog/subroutines/validation/post-render.md | none | Reads no path inputs.
cast-draft-changelog/subroutines/validation/preflight.md | required: workspace_root | Reads workspace_root unconditionally.
cast-satellite-status-report/subroutines/finalize/assemble-html.md | optional: operator_ds_root | Reads operator_ds_root only when supplied.
cast-satellite-status-report/subroutines/finalize/atomic-write.md | none | Declares no path inputs.
cast-satellite-status-report/subroutines/mapping/render-maintenance-block.md | none | Declares no path inputs.
cast-satellite-status-report/subroutines/mapping/render-network-header.md | none | Declares no path inputs.
cast-satellite-status-report/subroutines/mapping/render-per-site-card.md | none | Declares no path inputs.
cast-satellite-status-report/subroutines/mapping/render-risk-register.md | none | Declares no path inputs.
cast-satellite-status-report/subroutines/mapping/render-site-table.md | none | Declares no path inputs.
cast-satellite-status-report/subroutines/phases/dry-run.md | required: network_root | Reads network_root unconditionally.
cast-satellite-status-report/subroutines/phases/per-network.md | required: network_root | Reads network_root unconditionally.
cast-satellite-status-report/subroutines/prep/gather-network-state.md | required: network_root; optional: ledger_path, network_config_path | network_root unconditional; ledger_path/network_config_path are optional overrides defaulting under network_root (state-types.ts).
cast-satellite-status-report/subroutines/validation/post-render.md | none | Declares no path inputs.
cast-satellite-status-report/subroutines/validation/preflight.md | required: network_root; optional: ledger_path, network_config_path, operator_ds_root | network_root unconditional; ledger_path/network_config_path/operator_ds_root optional overrides.
design-bootstrap-image-slots/subroutines/targeted/regenerate-manifest-only.md | required: persona_path, page_schema_path, design_tokens_path, output_path | Pre-existing declaration; verified against doc reads.
design-bootstrap-image-slots/subroutines/targeted/regenerate-svg-only.md | required: persona_path, page_schema_path, design_tokens_path, output_path | Pre-existing declaration; verified against doc reads.
design-create-components/subroutines/analysis/gap-analysis.md | optional: design_system_path, composition_maps_path | Reads design_system_path and composition_maps_path only when supplied.
design-create-components/subroutines/analysis/section-extraction.md | required: chosen_variant_path; optional: ia_path | chosen_variant_path unconditional; ia_path read only when supplied.
design-create-components/subroutines/analysis/shape-merge.md | none | Reads no path inputs.
design-create-components/subroutines/build/component-construction.md | required: chosen_variant_path, design_system_path, content_path | Reads chosen_variant_path, design_system_path, content_path unconditionally.
design-create-components/subroutines/phases/whole-skill-default.md | optional: media_path, business_data_path | media_path and business_data_path read only when supplied.
design-create-components/subroutines/prep/compute-batch-assignments.md | required: content_path, output_path | Pre-existing declaration; verified against doc reads.
design-create-components/subroutines/prep/content-shape-extraction.md | required: content_path | Pre-existing declaration; verified against doc reads.
design-create-components/subroutines/targeted/apply-change.md | required: component_library_path | Pre-existing declaration; verified against doc reads.
design-create-components/subroutines/validation/markdown-field-coverage.md | required: component_map_path, component_library_path | Reads component_map_path and component_library_path unconditionally.
design-create-components/subroutines/validation/visual-validation.md | required: component_library_path; optional: design_system_path, media_path | component_library_path unconditional; design_system_path/media_path read only when supplied.
design-create-compositions/subroutines/build/page-composition.md | required: content_path; optional: media_path, mockup_path, wireframes_path | content_path unconditional; media_path/mockup_path/wireframes_path read only when supplied. wireframes_path used in doc but absent from SKILL.md inputs (gap noted).
design-create-compositions/subroutines/build/template-composition.md | required: content_path | Reads content_path unconditionally.
design-create-compositions/subroutines/finalize/composition-validator.md | required: output_path, component_map, ia_pages, content_path; optional: unit_specs_path | Pre-existing declaration; verified against doc reads.
design-create-compositions/subroutines/prep/page-planner.md | required: ia_path, content_path, component_map | Pre-existing declaration; verified against doc reads.
design-create-compositions/subroutines/targeted/apply-change.md | required: composition_maps_path | Pre-existing declaration; verified against doc reads.
design-create-compositions/subroutines/targeted/missing-slots.md | required: path, spec_path | Reads path and spec_path unconditionally.
design-create-design-system/subroutines/finalize/brand-tokens.md | required: output_path | Pre-existing declaration; verified against doc reads.
design-create-design-system/subroutines/finalize/satellite-tokens.md | required: output_path | Pre-existing declaration; verified against doc reads.
design-create-design-system/subroutines/targeted/apply-change.md | required: design_system_path | Pre-existing declaration; verified against doc reads.
design-create-design-system/subroutines/tokens/color-system.md | none | Reads no path inputs.
design-create-design-system/subroutines/tokens/typography-scale.md | none | Reads no path inputs.
design-create-mockup/subroutines/build/page-builder.md | required: assignments_path, master_handoff_path, content_path, design_system_path; optional: reference_site_path, reference_url | assignments_path/master_handoff_path/content_path/design_system_path unconditional; reference_site_path/reference_url one_of optional.
design-create-mockup/subroutines/build/variant-builder.md | required: assignments_path, master_handoff_path, content_path, design_system_path; optional: ia_path, media_path, reference_site_path, reference_url | Same required set as page-builder plus optional ia_path/media_path and reference one_of.
design-create-mockup/subroutines/finalize/page-assembler.md | required: assignments_path, output_path, master_handoff_path, design_system_path; optional: reference_site_path | Pre-existing declaration; verified against doc reads.
design-create-mockup/subroutines/finalize/variant-assembler.md | required: assignments_path, output_path, master_handoff_path, design_system_path; optional: reference_site_path | Pre-existing declaration; verified against doc reads.
design-create-mockup/subroutines/phases/whole-skill-homepage-variants.md | optional: business_data_path | business_data_path read only when supplied.
design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md | required: chosen_variant_path, annotations_path, content_path, output_path, design_system_path; optional: media_path, reference_site_path | Pre-existing declaration; verified against doc reads.
design-create-mockup/subroutines/phases/whole-skill-page-mockups.md | required: component_library_path, chosen_variant_path, composition_maps_path, output_path, design_system_path, content_path; optional: ia_path, media_path, reference_site_path | Pre-existing declaration; verified against doc reads.
design-create-mockup/subroutines/prep/page-planner.md | optional: reference_site_path | Pre-existing declaration; verified against doc reads.
design-create-mockup/subroutines/prep/variant-planner.md | optional: reference_site_path | Pre-existing declaration; verified against doc reads.
design-create-mockup/subroutines/research/industry-trends.md | none | Reads no path inputs.
design-create-mockup/subroutines/targeted/apply-change.md | required: mockup_path; optional: reference_site_path | Pre-existing declaration; verified against doc reads.
design-create-mockup/subroutines/validation/above-the-fold.md | none | Reads no path inputs.
design-create-mockup/subroutines/validation/mobile-first.md | none | Reads no path inputs.
design-create-mockup/subroutines/validation/visual-validation.md | none | Reads no path inputs.
design-pick-from-pool/subroutines/discovery/dry-run-pool-check/SKILL.md | none | Declares no path inputs.
design-pick-from-pool/subroutines/targeted/regenerate-layout-only/SKILL.md | required: output_path | Reads chosen-ds.json from output_path; output_path is a read input here despite its name.
dev-anonymize-dom/subroutines/phases/full-pipeline.md | required: dist_path, network_config_path | Reads dist_path and network_config_path unconditionally.
dev-anonymize-dom/subroutines/targeted/css-classes-only-diagnostic.md | required: dist_path, network_config_path | Reads dist_path and network_config_path unconditionally.
dev-anonymize-dom/subroutines/validation/post-anonymization.md | required: dist_path, network_config_path | Reads dist_path and network_config_path unconditionally.
dev-build-astro/subroutines/analytics/apply-config.md | required: project_path, analytics_config_path | Reads project_path and analytics_config_path unconditionally.
dev-build-astro/subroutines/analytics/consent-lifecycle.md | required: project_path | Reads project_path unconditionally.
dev-build-astro/subroutines/analytics/ga4-direct.md | required: project_path | Reads project_path unconditionally.
dev-build-astro/subroutines/analytics/gtm.md | required: project_path | Reads project_path unconditionally.
dev-build-astro/subroutines/finalize/content-extraction-finalize.md | required: manifest_path, output_path; optional: media_manifest_path, media_path, team_data_path | Pre-existing declaration; verified against doc reads.
dev-build-astro/subroutines/finalize/page-assembly-finalize.md | required: manifest_path, output_path; optional: composition_maps_path, component_map, schema_recommendations_path | Pre-existing declaration; verified against doc reads.
dev-build-astro/subroutines/phases/build-mockup.md | required: project_path | Pre-existing declaration; verified against doc reads.
dev-build-astro/subroutines/phases/build-verify.md | optional: composition_maps_path | composition_maps_path read only when supplied.
dev-build-astro/subroutines/phases/component-build.md | required: component_library_path, component_map, design_system_path | Pre-existing declaration; verified against doc reads.
dev-build-astro/subroutines/phases/component-library-analysis.md | required: component_library_path; optional: composition_maps_path | Pre-existing declaration; verified against doc reads.
dev-build-astro/subroutines/phases/content-extraction.md | optional: mockup_path, writer_content_path, composition_maps_path, meta_mapping_path, media_manifest_path, media_path, team_data_path | Pre-existing declaration; verified against doc reads.
dev-build-astro/subroutines/phases/environment-check.md | required: output_path | Pre-existing declaration; verified against doc reads.
dev-build-astro/subroutines/phases/font-setup.md | required: design_system_path, project_path | Pre-existing declaration; verified against doc reads.
dev-build-astro/subroutines/phases/image-prop-wiring.md | required: data_files_path, composition_maps_path; optional: media_manifest_path, image_slots_path, media_path | Pre-existing declaration; verified against doc reads.
dev-build-astro/subroutines/phases/media-asset-integration.md | optional: media_manifest_path, component_library_path, media_path, design_system_path | Pre-existing declaration; verified against doc reads.
dev-build-astro/subroutines/phases/mockup-analysis.md | required: mockup_path | Pre-existing declaration; verified against doc reads.
dev-build-astro/subroutines/phases/page-assembly.md | required: composition_maps_path, data_files_path, design_system_path | Pre-existing declaration; verified against doc reads.
dev-build-astro/subroutines/phases/plugin-dependency-setup.md | required: output_path | Pre-existing declaration; verified against doc reads.
dev-build-astro/subroutines/phases/team-data-integration.md | optional: team_data_path | Reads team_data_path only when supplied.
dev-build-astro/subroutines/phases/verification-gates.md | required: project_path; optional: mockup_path, component_library_path, composition_maps_path | project_path unconditional; mockup_path/component_library_path/composition_maps_path read only when supplied.
dev-build-astro/subroutines/phases/whole-skill-default.md | optional: business_data_path, team_data_path, schema_recommendations_path | business_data_path/team_data_path/schema_recommendations_path read only when supplied; site_url promoted to required (whole-build route contract).
dev-build-astro/subroutines/prep/compute-batch-assignments.md | required: output_path; optional: composition_maps_path | Pre-existing declaration; verified against doc reads.
dev-build-astro/subroutines/prep/compute-content-batch-assignments.md | required: output_path, component_map; optional: composition_maps_path, writer_content_path | Pre-existing declaration; verified against doc reads.
dev-build-astro/subroutines/prep/shared-data-prepass.md | required: output_path; optional: composition_maps_path, ia_path, meta_mapping_path, design_system_path | Pre-existing declaration; verified against doc reads.
dev-build-astro/subroutines/targeted/apply-change.md | required: output_path | Pre-existing declaration; verified against doc reads.
dev-build-astro/subroutines/targeted/apply-site-annotations.md | required: output_path, annotations_path | Pre-existing declaration; verified against doc reads.
dev-build-astro/subroutines/targeted/failing-checks.md | required: path, spec_path | Reads path and spec_path unconditionally.
dev-build-astro/subroutines/targeted/missing-fields.md | required: path, spec_path | Reads path and spec_path unconditionally.
dev-build-redirects/subroutines/phases/emit-map.md | required: approved_redirect_map_path, public_redirects_path | Pre-existing declaration; verified against doc reads.
dev-build-redirects/subroutines/phases/propose-map.md | required: existing_url_inventory_path, mapping_decisions_path, mapping_decisions_authoring_path, pages_root, proposed_redirect_map_path | Pre-existing declaration; verified against doc reads.
dev-build-redirects/subroutines/phases/review-and-freeze.md | required: existing_url_inventory_path, mapping_decisions_path, mapping_decisions_authoring_path, pages_root, proposed_redirect_map_path, approved_redirect_map_path | Pre-existing declaration; verified against doc reads.
dev-cf-domain-purchase/subroutines/connectors/cf-registrar-register.md | none | Declares no path inputs.
dev-cf-domain-purchase/subroutines/connectors/cf-zone-list.md | none | Declares no path inputs.
dev-cf-domain-purchase/subroutines/connectors/cf-zone-resolve.md | none | Declares no path inputs.
dev-cf-domain-purchase/subroutines/phases/account-status-report.md | none | Declares no path inputs.
dev-cf-domain-purchase/subroutines/phases/dry-run-availability.md | required: network_config_path, ledger_path; optional: operator_candidates_path | network_config_path/ledger_path unconditional; operator_candidates_path read only when supplied.
dev-cf-domain-purchase/subroutines/phases/per-network.md | required: network_config_path, ledger_path | Reads network_config_path and ledger_path unconditionally.
dev-cf-domain-purchase/subroutines/phases/per-site.md | required: network_config_path, ledger_path | Reads network_config_path and ledger_path unconditionally.
dev-cf-domain-purchase/subroutines/phases/rollback.md | none | Declares no path inputs.
dev-cf-domain-purchase/subroutines/prep/adopt-existing-zone.md | required: ledger_path | Reads ledger_path unconditionally.
dev-cf-domain-purchase/subroutines/prep/check-availability.md | none | Declares no path inputs.
dev-cf-domain-purchase/subroutines/prep/generate-slug-candidates.md | optional: operator_candidates_path | Reads operator_candidates_path only when supplied.
dev-cf-domain-purchase/subroutines/prep/operator-approve.md | none | Declares no path inputs.
dev-cf-domain-purchase/subroutines/validation/post-purchase.md | none | Declares no path inputs.
dev-cf-domain-purchase/subroutines/validation/preflight.md | required: network_config_path, ledger_path | Reads network_config_path and ledger_path unconditionally.
dev-cf-domain-purchase/subroutines/validation/verify-activation.md | none | Declares no path inputs.
dev-cf-pages-deploy/subroutines/connectors/cf-custom-domain.md | none | Reads no path inputs.
dev-cf-pages-deploy/subroutines/connectors/wrangler-deploy.md | none | Reads no path inputs.
dev-cf-pages-deploy/subroutines/connectors/wrangler-project.md | none | Reads no path inputs.
dev-cf-pages-deploy/subroutines/phases/per-pitch.md | required: pitch_root; optional: pitch_ledger_path | pitch_root unconditional; pitch_ledger_path read only when supplied.
dev-cf-pages-deploy/subroutines/phases/per-site.md | required: site_root, network_config_path, ledger_path | Reads site_root, network_config_path, ledger_path unconditionally.
dev-cf-pages-deploy/subroutines/prep/pick-hosting-account.md | required: network_config_path, ledger_path | Reads network_config_path and ledger_path unconditionally.
dev-cf-pages-deploy/subroutines/prep/pick-pitch-hosting-account.md | required: pitch_root; optional: pitch_ledger_path | pitch_root unconditional; pitch_ledger_path read only when supplied.
dev-cf-pages-deploy/subroutines/validation/liveness.md | required: network_config_path | Reads network_config_path unconditionally.
dev-cf-pages-deploy/subroutines/validation/pitch-preflight.md | required: pitch_root | Reads pitch_root unconditionally.
dev-cf-pages-deploy/subroutines/validation/post-deploy.md | required: site_root, ledger_path; optional: network_root | site_root/ledger_path unconditional; network_root read only when supplied for deploy-index derivation.
dev-cf-pages-deploy/subroutines/validation/preflight.md | required: site_root, network_config_path, ledger_path | Reads site_root, network_config_path, ledger_path unconditionally.
dev-cf-workers-deploy/subroutines/connectors/builds-wiring.md | none | Reads no path inputs.
dev-cf-workers-deploy/subroutines/connectors/canonical-redirect.md | none | Reads no path inputs.
dev-cf-workers-deploy/subroutines/connectors/custom-domain-attach.md | none | Reads no path inputs.
dev-cf-workers-deploy/subroutines/connectors/worker-establish.md | none | Reads no path inputs.
dev-cf-workers-deploy/subroutines/connectors/zone-resolve.md | none | Reads no path inputs.
dev-cf-workers-deploy/subroutines/phases/bring-up.md | required: project_root, project_config_path, registry_path | Reads project_root, project_config_path, registry_path unconditionally.
dev-cf-workers-deploy/subroutines/phases/go-live.md | required: project_root, project_config_path, registry_path | Reads project_root, project_config_path, registry_path unconditionally.
dev-cf-workers-deploy/subroutines/phases/review-deploy.md | required: project_root, project_config_path, registry_path | Pre-existing declaration; verified against doc reads.
dev-cf-workers-deploy/subroutines/prep/emit-deploy-config.md | required: project_root, project_config_path; optional: analytics_config_path | project_root/project_config_path unconditional; analytics_config_path read only when supplied.
dev-cf-workers-deploy/subroutines/prep/resolve-deploy-target.md | required: project_config_path | Reads project_config_path unconditionally; output_dir is a string descriptor, not a path.
dev-cf-workers-deploy/subroutines/validation/build-poll.md | none | Reads no path inputs.
dev-cf-workers-deploy/subroutines/validation/custom-domain-liveness.md | none | Reads no path inputs.
dev-cf-workers-deploy/subroutines/validation/dns-cutover-preview.md | none | Reads no path inputs.
dev-cf-workers-deploy/subroutines/validation/preflight.md | required: project_root, registry_path, project_config_path | project_root needed by assertArtifactAuthority; registry_path/project_config_path unconditional.
dev-cf-workers-deploy/subroutines/validation/workers-dev-liveness.md | none | Reads no path inputs.
dev-cf-workers-setup/subroutines/connectors/browser-automation.md | none | Reads no path inputs.
dev-cf-workers-setup/subroutines/phases/doctor.md | required: registry_path | Reads registry_path unconditionally.
dev-cf-workers-setup/subroutines/prep/provision-handoff.md | required: registry_path | Reads registry_path unconditionally.
dev-cf-workers-setup/subroutines/prep/registry-repair.md | required: registry_path | Reads registry_path unconditionally.
dev-cf-workers-setup/subroutines/prep/smoke-handoff.md | none | Reads no path inputs.
dev-cf-workers-setup/subroutines/validation/guarded-smoke.md | required: deploy_handoff_path | Reads deploy_handoff_path unconditionally.
dev-create-pitch/subroutines/composition/author-bespoke-clip.md | none | Reads no path inputs.
dev-create-pitch/subroutines/composition/clip-before-after-comparison.md | none | Reads no path inputs.
dev-create-pitch/subroutines/composition/clip-cta-outro.md | none | Reads no path inputs.
dev-create-pitch/subroutines/composition/clip-data-viz.md | none | Reads no path inputs.
dev-create-pitch/subroutines/composition/clip-hook-intro.md | none | Reads no path inputs.
dev-create-pitch/subroutines/composition/clip-site-walkthrough.md | none | Reads no path inputs.
dev-create-pitch/subroutines/composition/clip-talking-points-reveal.md | none | Reads no path inputs.
dev-create-pitch/subroutines/composition/draft-pitch-outline.md | none | Reads no path inputs.
dev-create-pitch/subroutines/composition/emit-tailwind-token-block.md | none | Reads no path inputs.
dev-create-pitch/subroutines/finalize/assemble-pitch-page.md | none | Reads no path inputs.
dev-create-pitch/subroutines/finalize/atomic-publish.md | none | Reads no path inputs.
dev-create-pitch/subroutines/finalize/build-deploy-handoff.md | none | Reads no path inputs.
dev-create-pitch/subroutines/media/render-clip.md | none | Reads no path inputs.
dev-create-pitch/subroutines/media/synthesize-narration.md | none | Reads no path inputs.
dev-create-pitch/subroutines/phases/per-pitch.md | none | Reads no path inputs.
dev-create-pitch/subroutines/prep/discover-pitch-sources.md | none | Reads no path inputs.
dev-create-pitch/subroutines/prep/estimate-narration-cost.md | none | Reads no path inputs.
dev-create-pitch/subroutines/prep/resolve-voice-engine.md | none | Reads no path inputs.
dev-create-pitch/subroutines/prep/select-mode.md | none | Reads no path inputs.
dev-index-urls/subroutines/phases/index-from-sitemap.md | none | Reads no path inputs.
dev-index-urls/subroutines/phases/whole-skill-default.md | none | Reads no path inputs.
dev-lens-connector/subroutines/connectors/doctor.md | none | Declares no path inputs.
dev-lens-connector/subroutines/connectors/open-site-round.md | required: deliverable_dir, built_dist_path, deployment_evidence_path | Pre-existing declaration; verified against doc reads.
dev-lens-connector/subroutines/connectors/provision.md | optional: deliverable_dir | deliverable_dir read only when supplied; existing required keys retained.
dev-lens-connector/subroutines/connectors/publish.md | required: variants_dir, deliverable_dir | Pre-existing declaration; verified against doc reads.
dev-lens-connector/subroutines/connectors/pull.md | required: deliverable_dir | Pre-existing declaration; verified against doc reads.
dev-lens-connector/subroutines/connectors/register-site-host.md | none | Declares no path inputs.
dev-lens-connector/subroutines/connectors/resolve.md | required: deliverable_dir, applied_annotations_path, annotations_path | Pre-existing declaration; verified against doc reads.
dev-lens-connector/subroutines/connectors/verify-closures.md | required: deliverable_dir, applied_annotations_path | Pre-existing declaration; verified against doc reads.
meta-create-blueprint/subroutines/analysis/semantic-matching.md | required: skill_path | Reads skill_path unconditionally.
meta-create-blueprint/subroutines/analysis/skill-gap.md | none | Reads no path inputs.
meta-create-blueprint/subroutines/detection/subroutine-scanning.md | required: skill_path | Reads skill_path unconditionally.
meta-create-blueprint/subroutines/validation/skill-existence.md | none | Reads no path inputs.
meta-create-extension/subroutines/analysis/intent-normalization.md | none | Reads no path inputs.
meta-create-extension/subroutines/finalize/routed-report.md | none | Reads no path inputs.
meta-create-extension/subroutines/finalize/write-definition.md | none | Reads no path inputs.
meta-create-extension/subroutines/validation/sufficiency-analysis.md | none | Reads no path inputs.
meta-create-skill/subroutines/phases/whole-skill-default.md | none | Declares no path inputs.
meta-create-skill/subroutines/semantic/description-generation.md | none | Reads no path inputs.
meta-create-skill/subroutines/validation/placeholder-scanning.md | none | Reads no path inputs.
meta-update-skill-subroutines/subroutines/migration/legacy-structure.md | required: target_skill_path | Reads target_skill_path unconditionally.
meta-update-skill-subroutines/subroutines/spec/validate-schema.md | none | Reads no path inputs.
meta-update-skill-subroutines/subroutines/updater/skill-table.md | required: target_skill_path | Reads target_skill_path unconditionally.
meta-update-skill-subroutines/subroutines/writer/subroutine-file.md | required: target_skill_path | Reads target_skill_path unconditionally.
_shared/subroutines/connectors/browser-automation.md | none | Declares no path inputs.
_shared/subroutines/connectors/context7.md | none | Declares no path inputs.
_shared/subroutines/connectors/ga4-admin-api.md | none | Declares no path inputs.
_shared/subroutines/connectors/gsc-api-cookbook.md | none | Declares no path inputs.
_shared/subroutines/connectors/gsc-api.md | none | Declares no path inputs.
_shared/subroutines/connectors/gtm-api.md | none | Declares no path inputs.
_shared/subroutines/connectors/_principles.md | none | Declares no path inputs.
_shared/subroutines/connectors/setup/google-oauth.md | none | Declares no path inputs.
_shared/subroutines/conventions/deliverable-metadata-boundary.md | none | Declares no path inputs.
_shared/subroutines/detection/placeholder-scanning.md | none | Declares no path inputs.
_shared/subroutines/discovery/semantic-search.md | none | Declares no path inputs.
_shared/subroutines/forms/formspark.md | none | Declares no path inputs.
_shared/subroutines/invoke/browser-pack.md | none | Declares no path inputs.
_shared/subroutines/loading/context-files.md | none | Declares no path inputs.
_shared/subroutines/loading/kit-quickref.md | none | Declares no path inputs.
_shared/subroutines/logging/execution-log.md | none | Declares no path inputs.
_shared/subroutines/mapping/extension-selection.md | none | Declares no path inputs.
_shared/subroutines/mapping/goal-to-gtm.md | none | Declares no path inputs.
_shared/subroutines/media/resolve-assets.md | required: media_path, target_base_path; optional: content_data_path | media_path/target_base_path unconditional; content_data_path read only when supplied.
_shared/subroutines/prep/manifest-init.md | required: unit_specs_path, output_path | Pre-existing declaration; verified against doc reads.
_shared/subroutines/prep/media-asset-preparation.md | required: source_photos_path, target_base_path; optional: source_brand_path | Pre-existing declaration; verified against doc reads.
_shared/subroutines/prep/parse-team-csv.md | required: csv_path; optional: team_members_path, photos_dir | csv_path unconditional; team_members_path/photos_dir read only when supplied.
_shared/subroutines/prep/unit-spec-generation.md | required: input_path, output_path; optional: unit_type_map, shared_context | Pre-existing declaration; verified against doc reads.
_shared/subroutines/README.md | none | Reads no path inputs.
_shared/subroutines/targeted/apply-change.md | none | Declares no path inputs.
_shared/subroutines/validation/blocking-input.md | none | Declares no path inputs.
_shared/subroutines/validation/build-check.md | none | Declares no path inputs.
_shared/subroutines/validation/form-integration.md | none | Declares no path inputs.
_shared/subroutines/validation/message-match.md | none | Declares no path inputs.
_shared/subroutines/validation/no-navigation.md | none | Declares no path inputs.
_shared/subroutines/validation/page-speed.md | none | Declares no path inputs.
_template/subroutines/_example.md | none | Declares no path inputs.
_template/subroutines/_example-prep.md | none | Declares no path inputs.
_template/subroutines/_example-targeted-apply-change.md | required: <artifact_path> | Pre-existing declaration; verified against doc reads.
write-content/subroutines/conversion/cta-vectorization.md | none | Reads no path inputs.
write-content/subroutines/finalize/sync-manifest.md | required: manifest_path | Pre-existing declaration; verified against doc reads.
write-content/subroutines/prep/extract-unit-specs.md | required: ia_path, business_data_path, spec_output_path, output_path, meta_mapping_path, wireframes_path; optional: brand_voice_path, content_research_path, word_count_targets | Pre-existing declaration; verified against doc reads.
write-content/subroutines/prep/init-manifest.md | required: spec_path, output_path, batch_assignments_path | Pre-existing declaration; verified against doc reads.
write-content/subroutines/research/competitor-analysis.md | none | Reads no path inputs.
write-content/subroutines/research/entity-extraction.md | optional: user_files_path | Reads user_files_path only when supplied.
write-content/subroutines/research/page-section-intelligence.md | optional: business_data_path | Reads business_data_path only when supplied.
write-content/subroutines/seo/blueprint-application.md | none | Reads no path inputs.
write-content/subroutines/structure/paragraph-validation.md | none | Reads no path inputs.
write-content/subroutines/targeted/apply-change.md | required: content_path | Pre-existing declaration; verified against doc reads.
write-content/subroutines/targeted/missing-sections.md | required: path, spec_path | Reads path and spec_path unconditionally.
write-content/subroutines/targeted/violations.md | required: path, spec_path | Reads path and spec_path unconditionally.
write-content/subroutines/units/buying-guide.md | required: unit_spec_path, manifest_path | unit_spec_path and manifest_path read unconditionally; when:subroutines variants never fire (array vs array), so subroutine-level required is the only enforcement.
write-content/subroutines/units/case-study-page.md | required: unit_spec_path, manifest_path | unit_spec_path and manifest_path read unconditionally; when:subroutines variants never fire (array vs array), so subroutine-level required is the only enforcement.
write-content/subroutines/units/category-page.md | required: unit_spec_path, manifest_path | unit_spec_path and manifest_path read unconditionally; when:subroutines variants never fire (array vs array), so subroutine-level required is the only enforcement.
write-content/subroutines/units/commerce-functional.md | required: unit_spec_path, manifest_path | unit_spec_path and manifest_path read unconditionally; when:subroutines variants never fire (array vs array), so subroutine-level required is the only enforcement.
write-content/subroutines/units/comparison-page.md | required: unit_spec_path, manifest_path | unit_spec_path and manifest_path read unconditionally; when:subroutines variants never fire (array vs array), so subroutine-level required is the only enforcement.
write-content/subroutines/units/core-about.md | required: unit_spec_path, manifest_path | unit_spec_path and manifest_path read unconditionally; when:subroutines variants never fire (array vs array), so subroutine-level required is the only enforcement.
write-content/subroutines/units/core-contact.md | required: unit_spec_path, manifest_path | unit_spec_path and manifest_path read unconditionally; when:subroutines variants never fire (array vs array), so subroutine-level required is the only enforcement.
write-content/subroutines/units/core-homepage.md | required: unit_spec_path, manifest_path | unit_spec_path and manifest_path read unconditionally; when:subroutines variants never fire (array vs array), so subroutine-level required is the only enforcement.
write-content/subroutines/units/core-pricing.md | required: unit_spec_path, manifest_path | unit_spec_path and manifest_path read unconditionally; when:subroutines variants never fire (array vs array), so subroutine-level required is the only enforcement.
write-content/subroutines/units/industry-page.md | required: unit_spec_path, manifest_path | unit_spec_path and manifest_path read unconditionally; when:subroutines variants never fire (array vs array), so subroutine-level required is the only enforcement.
write-content/subroutines/units/legal-page.md | required: unit_spec_path, manifest_path | unit_spec_path and manifest_path read unconditionally; when:subroutines variants never fire (array vs array), so subroutine-level required is the only enforcement.
write-content/subroutines/units/location-page.md | required: unit_spec_path, manifest_path | unit_spec_path and manifest_path read unconditionally; when:subroutines variants never fire (array vs array), so subroutine-level required is the only enforcement.
write-content/subroutines/units/product-page.md | required: unit_spec_path, manifest_path | unit_spec_path and manifest_path read unconditionally; when:subroutines variants never fire (array vs array), so subroutine-level required is the only enforcement.
write-content/subroutines/units/resource-page.md | required: unit_spec_path, manifest_path | unit_spec_path and manifest_path read unconditionally; when:subroutines variants never fire (array vs array), so subroutine-level required is the only enforcement.
write-content/subroutines/units/service-page.md | required: unit_spec_path, manifest_path | unit_spec_path and manifest_path read unconditionally; when:subroutines variants never fire (array vs array), so subroutine-level required is the only enforcement.
write-content/subroutines/units/solution-page.md | required: unit_spec_path, manifest_path | unit_spec_path and manifest_path read unconditionally; when:subroutines variants never fire (array vs array), so subroutine-level required is the only enforcement.
write-draft-landing-copy/subroutines/extraction/voc-phrases.md | none | Reads no path inputs.
write-draft-landing-copy/subroutines/framework/rule-of-one.md | none | Reads no path inputs.
write-draft-landing-copy/subroutines/prep/awareness-stage-classifier.md | none | Reads no path inputs.
write-draft-landing-copy/subroutines/prep/section-sequence-planner.md | none | Reads no path inputs.
write-draft-landing-copy/subroutines/prep/trust-signal-planner.md | none | Reads no path inputs.
write-draft-landing-copy/subroutines/prep/voc-research-synthesis.md | none | Reads no path inputs.
write-draft-landing-copy/subroutines/sections/benefits.md | none | Reads no path inputs.
write-draft-landing-copy/subroutines/sections/hero.md | none | Reads no path inputs.
write-draft-landing-copy/subroutines/targeted/apply-change.md | required: landing_copy_path | Pre-existing declaration; verified against doc reads.
write-draft-landing-copy/subroutines/validation/rule-of-one.md | none | Reads no path inputs.
write-draft-landing-copy/subroutines/validation/seven-sweeps.md | none | Reads no path inputs.
write-network-link-plan/subroutines/connectors/browser-core-verify.md | none | Reads no path inputs.
write-network-link-plan/subroutines/discovery/source-dilutor-candidates.md | none | Reads no path inputs.
write-network-link-plan/subroutines/prep/anchor-allocator.md | none | Reads no path inputs.
write-network-link-plan/subroutines/prep/select-eligible-pages.md | required: sitemap_path | Reads sitemap_path unconditionally.
write-network-link-plan/subroutines/validation/preflight.md | none | Reads no path inputs.
write-satellite-content/subroutines/finalize/dilutor-injection.md | required: network_config_path | Reads network_config_path unconditionally.
write-satellite-content/subroutines/finalize/link-plan-injection.md | none | Reads no path inputs.
write-satellite-content/subroutines/phases/dry-run-feasibility.md | required: persona_path, sitemap_path, link_plan_path, dilutors_path, layout_plan_path, network_config_path | Reads persona_path/sitemap_path/link_plan_path/dilutors_path/layout_plan_path/network_config_path unconditionally; banned token reads delegated to validation/preflight.
write-satellite-content/subroutines/phases/per-site.md | required: persona_path, sitemap_path | Reads persona_path (proper_noun_allowlist) and sitemap_path unconditionally.
write-satellite-content/subroutines/prep/banned-word-system-prompt.md | required: banned_token_path, universal_voice_bans_path | Reads banned_token_path and universal_voice_bans_path unconditionally.
write-satellite-content/subroutines/prep/persona-prompt-fragment.md | none | Reads no path inputs.
write-satellite-content/subroutines/targeted/page-kind-about.md | none | Reads no path inputs.
write-satellite-content/subroutines/targeted/page-kind-article.md | none | Reads no path inputs.
write-satellite-content/subroutines/targeted/page-kind-blog_post.md | none | Reads no path inputs.
write-satellite-content/subroutines/targeted/page-kind-comparison.md | none | Reads no path inputs.
write-satellite-content/subroutines/targeted/page-kind-contact.md | none | Reads no path inputs.
write-satellite-content/subroutines/targeted/page-kind-geo_cluster.md | none | Reads no path inputs.
write-satellite-content/subroutines/targeted/page-kind-home.md | none | Reads no path inputs.
write-satellite-content/subroutines/targeted/page-kind-provider_review.md | none | Reads no path inputs.
write-satellite-content/subroutines/targeted/page-kind-question_detail.md | none | Reads no path inputs.
write-satellite-content/subroutines/targeted/page-kind-service_city.md | none | Reads no path inputs.
write-satellite-content/subroutines/targeted/page-kind-service.md | none | Reads no path inputs.
write-satellite-content/subroutines/targeted/page-kind-topic_cluster.md | none | Reads no path inputs.
write-satellite-content/subroutines/targeted/page-kind-topic_hub.md | none | Reads no path inputs.
write-satellite-content/subroutines/targeted/page-kind-topn_list.md | none | Reads no path inputs.
write-satellite-content/subroutines/validation/anchor-text-probe.md | none | Reads no path inputs.
write-satellite-content/subroutines/validation/banned-word-paragraph-scan.md | none | Reads no path inputs.
write-satellite-content/subroutines/validation/post-weave.md | required: output_dir, sitemap_path, network_config_path, banned_token_path | Reads output_dir, sitemap_path, network_config_path, banned_token_path unconditionally.
write-satellite-content/subroutines/validation/preflight.md | required: persona_path, sitemap_path, link_plan_path, dilutors_path, layout_plan_path, network_config_path, banned_token_path, universal_voice_bans_path | Reads all 8 declared path inputs unconditionally.
write-satellite-publish-cadence/subroutines/analytics/summarize-run.md | none | Reads no path inputs.
write-satellite-publish-cadence/subroutines/finalize/append-log.md | none | Reads no path inputs.
write-satellite-publish-cadence/subroutines/finalize/atomic-write-per-site.md | none | Reads no path inputs.
write-satellite-publish-cadence/subroutines/mapping/suggest-dilutor-refresh.md | none | Reads no path inputs.
write-satellite-publish-cadence/subroutines/mapping/suggest-internal-linking.md | none | Reads no path inputs.
write-satellite-publish-cadence/subroutines/mapping/suggest-new-article.md | none | Reads no path inputs.
write-satellite-publish-cadence/subroutines/mapping/suggest-outbound-authority-linking.md | none | Reads no path inputs.
write-satellite-publish-cadence/subroutines/mapping/suggest-refresh-without-rewrite.md | none | Reads no path inputs.
write-satellite-publish-cadence/subroutines/phases/dry-run.md | required: network_root | Reads network_root unconditionally; site_root/persona_path/ledger_path/network_config_path all derive via siteArtifactRoot/resolve.
write-satellite-publish-cadence/subroutines/phases/per-network.md | required: network_root | Reads network_root unconditionally; site_root/persona_path/ledger_path/network_config_path all derive via siteArtifactRoot/resolve.
write-satellite-publish-cadence/subroutines/phases/per-site.md | required: network_root | Reads network_root unconditionally; site_root/persona_path/ledger_path/network_config_path all derive via siteArtifactRoot/resolve.
write-satellite-publish-cadence/subroutines/prep/load-approved-pools.md | required: network_root | Reads network_root unconditionally; site_root/persona_path/ledger_path/network_config_path all derive via siteArtifactRoot/resolve.
write-satellite-publish-cadence/subroutines/prep/load-drip-history.md | required: network_root | Reads network_root unconditionally; site_root/persona_path/ledger_path/network_config_path all derive via siteArtifactRoot/resolve.
write-satellite-publish-cadence/subroutines/prep/load-ledger.md | required: network_root | Reads network_root unconditionally; site_root/persona_path/ledger_path/network_config_path all derive via siteArtifactRoot/resolve.
write-satellite-publish-cadence/subroutines/prep/load-network-config.md | required: network_root | Reads network_root unconditionally; site_root/persona_path/ledger_path/network_config_path all derive via siteArtifactRoot/resolve.
write-satellite-publish-cadence/subroutines/prep/load-page-inventory.md | required: network_root | Reads network_root unconditionally; site_root/persona_path/ledger_path/network_config_path all derive via siteArtifactRoot/resolve.
write-satellite-publish-cadence/subroutines/prep/load-persona-state.md | required: network_root | Reads network_root unconditionally; site_root/persona_path/ledger_path/network_config_path all derive via siteArtifactRoot/resolve.
write-satellite-publish-cadence/subroutines/validation/post-suggest.md | none | Reads no path inputs.
write-satellite-publish-cadence/subroutines/validation/preflight.md | required: network_root | Reads network_root unconditionally; site_root/persona_path/ledger_path/network_config_path all derive via siteArtifactRoot/resolve.
