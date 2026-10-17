# Cross-skill reads sizing

Repo: /home/ivan/Work/infra/tamdoma/framework @ 1f2201dea. All paths below are relative to `.claude/skills/` unless they start with `.claude/`.

## 1. Summary

```json
{
 "scanned": {
  "subroutines": 540,
  "skillMd": 97,
  "subroutinesNoFrontmatter": 139,
  "yamlParseFailures": [
   ".claude/skills/_template/subroutines/_example.md :: bad indentation of a mapping entry (1:18)",
   ".claude/skills/_template/subroutines/_example-prep.md :: bad indentation of a mapping entry (2:23)",
   ".claude/skills/_template/SKILL.md :: bad indentation of a mapping entry (6:15)"
  ]
 },
 "seeds": {
  "F1": {
   "raw": 122,
   "units": 65,
   "skills": 8,
   "deduped_writer_tail": 80,
   "unresolved": 25,
   "unresolved_by_category": {
    "resolvable from owner": 15,
    "directory": 10
   }
  },
  "F2": {
   "raw": 183,
   "units": 133,
   "skills": 22,
   "deduped_writer_tail": 67,
   "unresolved": 110,
   "unresolved_by_category": {
    "placeholder-only filename": 3,
    "unresolved": 48,
    "execution log (runtime path)": 25,
    "directory": 10,
    "resolvable from owner": 24
   }
  },
  "F3": {
   "raw": 2,
   "units": 1,
   "skills": 1,
   "deduped_writer_tail": 2,
   "unresolved": 0,
   "unresolved_by_category": {}
  },
  "F4": {
   "raw": 40,
   "units": 16,
   "skills": 16,
   "deduped_writer_tail": 33,
   "unresolved": 8,
   "unresolved_by_category": {
    "placeholder-only filename": 1,
    "directory": 4,
    "resolved (extensionless file)": 1,
    "resolvable from owner": 2
   }
  }
 },
 "uniqueResolvedTails": 159,
 "confirmedCrossSkillFiles": 43,
 "confirmedShapeFiles_jsonYaml": 25,
 "confirmedMarkdownOrOther": 18,
 "writerReaderPairs": 120,
 "pairsWithShapeReadingScript": 43,
 "pairsLibraryMediated": 28,
 "pairsHashOnly": 14,
 "pairsProseOnly": 48,
 "proseReaderUnits": 167,
 "schemaKindAllFiles": {
  "json-schema 2020-12": 8,
  "markdown only": 7,
  "both": 0,
  "none": 28
 },
 "schemaKindShapeFiles": {
  "json-schema 2020-12": 8,
  "markdown only": 4,
  "both": 0,
  "none": 13
 },
 "schemaKindPairs": {
  "json-schema 2020-12": 40,
  "markdown only": 29,
  "both": 0,
  "none": 51
 },
 "filesWithMultipleWriters": [
  "04-content/link-plan.json",
  "04-content/dilutors.json",
  "02-schema/schema.json",
  "06-images/image-manifest.json",
  "09-network/network-deploy-readiness.json",
  ".build-published.json",
  "development/offers.yaml",
  "08-review/repairs.json",
  "08-review/site-review.json",
  "orchestrator/state.md",
  "06-images/og-card-template.svg"
 ],
 "filesWithMultipleJsonSchemas": [
  "04-content/link-plan.json",
  "02-schema/schema.json",
  "00-network/providers.json"
 ],
 "writerUnitsToCarryDeclaration": 38,
 "undeclaredWriterLocations": [
  "arch-plan-satellite-network/scripts/network-plan.ts:1141 (staged write)",
  "arch-plan-satellite-network/scripts/network-plan.ts:1142 (staged write)",
  "write-satellite-content/scripts/finalize-network.ts:386,425 (modify)",
  "arch-plan-satellite-network/scripts/network-plan.ts:1140 (staged write)",
  "dev-render-satellite/renderers/*/render.js ~L11007-11110 (bundled copy of the bootstrap writer)",
  "test-audit-satellite-network/scripts/audit-core.ts:450,809 (writes too)",
  "dev-build-emdash/scripts/crawl-compare.ts:328",
  "_shared/libraries/satellite-review-records.ts:148 (path owner)",
  "orchestrator + hooks (outside skills)",
  "dev-render-satellite/renderers/*/render.js ~L10914 (bundled)"
 ],
 "repoSchemaJson": {
  "total": 129,
  "byDraft": {
   "2020-12": 124,
   "draft-07": 5
  },
  "rendererCopies": 61,
  "nonRenderer": 68,
  "externalRefOrUnusualFormat": []
 },
 "residualNames": 47
}
```

## 2. Seed inventory

| Form | Raw | Units | Skills | Deduped writer+tail | Unresolved | Unresolved by category |
|---|---|---|---|---|---|---|
| F1 | 122 | 65 | 8 | 80 | 25 | resolvable from owner: 15; directory: 10 |
| F2 | 183 | 133 | 22 | 67 | 110 | placeholder-only filename: 3; unresolved: 48; execution log (runtime path): 25; directory: 10; resolvable from owner: 24 |
| F3 | 2 | 1 | 1 | 2 | 0 |  |
| F4 | 40 | 16 | 16 | 33 | 8 | placeholder-only filename: 1; directory: 4; resolved (extensionless file): 1; resolvable from owner: 2 |

Unique resolved tails across forms: 159. Subroutines without frontmatter: 139. YAML parse failures (skipped): .claude/skills/_template/subroutines/_example.md :: bad indentation of a mapping entry (1:18); .claude/skills/_template/subroutines/_example-prep.md :: bad indentation of a mapping entry (2:23); .claude/skills/_template/SKILL.md :: bad indentation of a mapping entry (6:15).

### 2.1 Unresolved entries (all forms)

| Form | At | Key/raw | Category | Resolved file | Evidence |
|---|---|---|---|---|---|
| F2 | _shared/subroutines/prep/unit-spec-generation.md:25 | unit_spec_files | placeholder-only filename | [output_path]/[unit_id].yaml |  |
| F2 | arch-create-analytics-config/subroutines/prep/load-handoff.md:31 | privacy_context_path | unresolved |  |  |
| F2 | arch-create-analytics-config/subroutines/prep/load-handoff.md:43 | log_path | execution log (runtime path) |  |  |
| F2 | arch-create-analytics-config/subroutines/prep/load-handoff.md:46 | deliverable_dir | directory |  |  |
| F4 | arch-create-ia/SKILL.md:153 | ia_path | placeholder-only filename | /.spec/workspaces/[workspace]/deliverables/architecture/ia/[project].md |  |
| F1 | arch-create-wireframe/subroutines/extraction/ia-deliverable.md:51 | [ia_sections_path] | resolvable from owner | parsed.json | arch-create-wireframe/scripts/verify-section-traceability.ts:215 |
| F2 | arch-create-wireframe/subroutines/finalize/wireframe-merge.md:26 | log | execution log (runtime path) |  |  |
| F2 | arch-create-wireframe/subroutines/finalize/section-traceability.md:26 | log | execution log (runtime path) |  |  |
| F1 | arch-create-wireframe/subroutines/prep/compute-template-batches.md:21 | [manifest_path] | resolvable from owner (corrected by hand) | context/architecture/[project]/unit-specs/manifest.yaml | arch-create-wireframe/subroutines/prep/compute-template-batches.md:88 |
| F2 | arch-create-wireframe/subroutines/prep/compute-template-batches.md:27 | manifest | resolvable from owner | context/architecture/[project]/unit-specs/manifest.yaml | arch-create-wireframe/subroutines/prep/compute-template-batches.md:88 |
| F1 | arch-create-wireframe/subroutines/research/page-section-intelligence.md:54 | [section_research_path] | directory |  |  |
| F4 | arch-create-wireframe/SKILL.md:118 | wireframes_path | directory |  |  |
| F1 | design-bootstrap-image-slots/subroutines/targeted/regenerate-manifest-only.md:30 | [output_path]/06-images/pages/ | directory |  |  |
| F2 | design-create-components/subroutines/phases/whole-skill-default.md:57 | execution_log | execution log (runtime path) |  |  |
| F4 | design-create-compositions/SKILL.md:74 | composition_maps_path | directory |  |  |
| F1 | design-create-design-system/subroutines/finalize/brand-tokens.md:11 | [output_path] | directory |  |  |
| F2 | design-create-design-system/subroutines/finalize/brand-tokens.md:15 | deliverable_dir | directory |  |  |
| F1 | design-create-design-system/subroutines/finalize/satellite-tokens.md:11 | [output_path]/05-design-system | directory |  |  |
| F2 | design-create-design-system/subroutines/finalize/satellite-tokens.md:15 | deliverable_dir | directory |  |  |
| F2 | design-create-mockup/subroutines/finalize/page-assembler.md:38 | execution_log | execution log (runtime path) |  |  |
| F2 | design-create-mockup/subroutines/finalize/variant-assembler.md:44 | execution_log | execution log (runtime path) |  |  |
| F2 | design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md:49 | execution_log | execution log (runtime path) |  |  |
| F2 | design-create-mockup/subroutines/phases/whole-skill-page-mockups.md:49 | page_files | placeholder-only filename | [page-type].html |  |
| F2 | design-create-mockup/subroutines/phases/whole-skill-page-mockups.md:52 | execution_log | execution log (runtime path) |  |  |
| F2 | design-create-mockup/subroutines/prep/page-planner.md:29 | execution_log | execution log (runtime path) |  |  |
| F2 | design-create-mockup/subroutines/prep/variant-planner.md:62 | execution_log | execution log (runtime path) |  |  |
| F2 | dev-build-astro/subroutines/finalize/coverage.md:25 | log_path | execution log (runtime path) |  |  |
| F2 | dev-build-astro/subroutines/finalize/forms-declaration.md:27 | log_path | execution log (runtime path) |  |  |
| F2 | dev-build-astro/subroutines/phases/build-mockup.md:14 | mockup_dist | directory |  |  |
| F2 | dev-build-astro/subroutines/phases/content-extraction.md:43 | data_directory | directory |  |  |
| F2 | dev-build-astro/subroutines/phases/site-media-publish.md:41 | site_media_map_path | resolvable from owner | <output_path>/public/site-media-map.json | dev-build-astro/subroutines/phases/site-media-publish.md:65 |
| F2 | dev-build-astro/subroutines/phases/setup.md:26 | project_path | unresolved |  |  |
| F2 | dev-build-astro/subroutines/phases/whole-skill-default.md:105 | project_path | unresolved |  |  |
| F2 | dev-build-astro/subroutines/phases/whole-skill-default.md:108 | execution_log | execution log (runtime path) |  |  |
| F2 | dev-build-astro/subroutines/targeted/apply-site-annotations.md:19 | applied_annotations_path | unresolved |  |  |
| F2 | dev-build-redirects/subroutines/phases/emit-map.md:16 | public-redirects | unresolved |  |  |
| F2 | dev-build-redirects/subroutines/phases/propose-map.md:26 | mapping-decisions | resolvable from owner (corrected by hand) | deliverables/development/redirect-continuity/[project]/mapping-decisions.json | dev-build-redirects/SKILL.md:16 |
| F2 | dev-build-redirects/subroutines/phases/propose-map.md:28 | proposed-redirect-map | resolvable from owner (corrected by hand) | deliverables/development/redirect-continuity/[project]/proposed-redirect-map.json | dev-build-redirects/SKILL.md:20 |
| F2 | dev-build-redirects/subroutines/phases/review-and-freeze.md:28 | mapping-decisions | resolvable from owner (corrected by hand) | deliverables/development/redirect-continuity/[project]/mapping-decisions.json | dev-build-redirects/SKILL.md:16 |
| F2 | dev-build-redirects/subroutines/phases/review-and-freeze.md:30 | proposed-redirect-map | resolvable from owner (corrected by hand) | deliverables/development/redirect-continuity/[project]/proposed-redirect-map.json | dev-build-redirects/SKILL.md:20 |
| F2 | dev-build-redirects/subroutines/phases/review-and-freeze.md:32 | approved-redirect-map | resolvable from owner (corrected by hand) | deliverables/development/redirect-continuity/[project]/approved-redirect-map.json | dev-build-redirects/SKILL.md:24 |
| F4 | dev-build-redirects/SKILL.md:27 | public-redirects | resolved (extensionless file) | public/_redirects |  |
| F2 | dev-cf-workers-deploy/subroutines/phases/review-deploy.md:27 | review_deploy_evidence | unresolved |  |  |
| F2 | dev-lens-connector/subroutines/connectors/register-site-host.md:12 | domain_artifact | unresolved |  |  |
| F2 | meta-create-skill/subroutines/phases/whole-skill-default.md:9 | skill_folder | directory |  |  |
| F2 | meta-create-skill/subroutines/phases/whole-skill-default.md:12 | log_path | execution log (runtime path) |  |  |
| F1 | test-audit-backlink-portfolio/subroutines/analysis/competitor-discovery.md:17 | [manifest_path] | resolvable from owner (corrected by hand) | seo/[site_slug]/backlink-pulls/[run_id]/manifest.json | test-audit-backlink-portfolio/subroutines/phases/whole-skill-setup.md:45 |
| F1 | test-audit-backlink-portfolio/subroutines/analysis/toxicity-tiering.md:28 | [manifest_path] | resolvable from owner (corrected by hand) | seo/[site_slug]/backlink-pulls/[run_id]/manifest.json | test-audit-backlink-portfolio/subroutines/phases/whole-skill-setup.md:45 |
| F1 | test-audit-backlink-portfolio/subroutines/analysis/disavow-tail-build.md:36 | seo/[site_slug]/disavow/ | directory |  |  |
| F1 | test-audit-backlink-portfolio/subroutines/analysis/disavow-tail-build.md:38 | [manifest_path] | resolvable from owner (corrected by hand) | seo/[site_slug]/backlink-pulls/[run_id]/manifest.json | test-audit-backlink-portfolio/subroutines/phases/whole-skill-setup.md:45 |
| F1 | test-audit-backlink-portfolio/subroutines/data/ahrefs-anchors-pull.md:22 | [manifest_path] | resolvable from owner (corrected by hand) | seo/[site_slug]/backlink-pulls/[run_id]/manifest.json | test-audit-backlink-portfolio/subroutines/phases/whole-skill-setup.md:45 |
| F1 | test-audit-backlink-portfolio/subroutines/data/ahrefs-backlinks-pull.md:22 | [manifest_path] | resolvable from owner (corrected by hand) | seo/[site_slug]/backlink-pulls/[run_id]/manifest.json | test-audit-backlink-portfolio/subroutines/phases/whole-skill-setup.md:45 |
| F1 | test-audit-backlink-portfolio/subroutines/data/ahrefs-competitor-pull.md:20 | [manifest_path] | resolvable from owner (corrected by hand) | seo/[site_slug]/backlink-pulls/[run_id]/manifest.json | test-audit-backlink-portfolio/subroutines/phases/whole-skill-setup.md:45 |
| F2 | test-audit-backlink-portfolio/subroutines/data/ahrefs-competitor-pull.md:23 | manifest_path | resolvable from owner (corrected by hand) | seo/[site_slug]/backlink-pulls/[run_id]/manifest.json | test-audit-backlink-portfolio/subroutines/phases/whole-skill-setup.md:45 |
| F1 | test-audit-backlink-portfolio/subroutines/data/ahrefs-referring-domains-pull.md:22 | [manifest_path] | resolvable from owner (corrected by hand) | seo/[site_slug]/backlink-pulls/[run_id]/manifest.json | test-audit-backlink-portfolio/subroutines/phases/whole-skill-setup.md:45 |
| F1 | test-audit-backlink-portfolio/subroutines/data/csv-normalise.md:22 | [manifest_path] | resolvable from owner (corrected by hand) | seo/[site_slug]/backlink-pulls/[run_id]/manifest.json | test-audit-backlink-portfolio/subroutines/phases/whole-skill-setup.md:45 |
| F1 | test-audit-backlink-portfolio/subroutines/phases/whole-skill-setup.md:43 | seo/[site_slug]/backlink-pulls/[run_id]/ | directory |  |  |
| F2 | test-audit-backlink-portfolio/subroutines/phases/whole-skill-setup.md:48 | run_workspace | directory |  |  |
| F2 | test-audit-backlink-portfolio/subroutines/phases/whole-skill-setup.md:51 | manifest_path | resolvable from owner (corrected by hand) | seo/[site_slug]/backlink-pulls/[run_id]/manifest.json | test-audit-backlink-portfolio/subroutines/phases/whole-skill-setup.md:45 |
| F1 | test-audit-backlink-portfolio/subroutines/phases/whole-skill-review.md:18 | .spec/shared/deliverables/seo/backlink-portfolio-audit/[site_slug]/ | directory |  |  |
| F1 | test-audit-backlink-portfolio/subroutines/prep/ahrefs-credentials-doctor.md:17 | [manifest_path] | resolvable from owner (corrected by hand) | seo/[site_slug]/backlink-pulls/[run_id]/manifest.json | test-audit-backlink-portfolio/subroutines/phases/whole-skill-setup.md:45 |
| F2 | test-audit-backlink-portfolio/subroutines/prep/ahrefs-credentials-doctor.md:20 | manifest_path | resolvable from owner (corrected by hand) | seo/[site_slug]/backlink-pulls/[run_id]/manifest.json | test-audit-backlink-portfolio/subroutines/phases/whole-skill-setup.md:45 |
| F1 | test-audit-backlink-portfolio/subroutines/prep/input-source-select.md:21 | [manifest_path] | resolvable from owner (corrected by hand) | seo/[site_slug]/backlink-pulls/[run_id]/manifest.json | test-audit-backlink-portfolio/subroutines/phases/whole-skill-setup.md:45 |
| F2 | test-audit-backlink-portfolio/subroutines/prep/input-source-select.md:24 | manifest_path | resolvable from owner (corrected by hand) | seo/[site_slug]/backlink-pulls/[run_id]/manifest.json | test-audit-backlink-portfolio/subroutines/phases/whole-skill-setup.md:45 |
| F1 | test-audit-backlink-portfolio/subroutines/prep/csv-ingest-doctor.md:14 | [manifest_path] | resolvable from owner (corrected by hand) | seo/[site_slug]/backlink-pulls/[run_id]/manifest.json | test-audit-backlink-portfolio/subroutines/phases/whole-skill-setup.md:45 |
| F2 | test-audit-backlink-portfolio/subroutines/prep/csv-ingest-doctor.md:17 | manifest_path | resolvable from owner (corrected by hand) | seo/[site_slug]/backlink-pulls/[run_id]/manifest.json | test-audit-backlink-portfolio/subroutines/phases/whole-skill-setup.md:45 |
| F1 | test-audit-backlink-portfolio/subroutines/prep/justification-gate.md:23 | [manifest_path] | resolvable from owner (corrected by hand) | seo/[site_slug]/backlink-pulls/[run_id]/manifest.json | test-audit-backlink-portfolio/subroutines/phases/whole-skill-setup.md:45 |
| F2 | test-audit-backlink-portfolio/subroutines/prep/justification-gate.md:26 | manifest_path | resolvable from owner (corrected by hand) | seo/[site_slug]/backlink-pulls/[run_id]/manifest.json | test-audit-backlink-portfolio/subroutines/phases/whole-skill-setup.md:45 |
| F1 | test-audit-backlink-portfolio/subroutines/prep/target-resolution.md:18 | [manifest_path] | resolvable from owner (corrected by hand) | seo/[site_slug]/backlink-pulls/[run_id]/manifest.json | test-audit-backlink-portfolio/subroutines/phases/whole-skill-setup.md:45 |
| F2 | test-audit-backlink-portfolio/subroutines/prep/target-resolution.md:23 | manifest_path | resolvable from owner (corrected by hand) | seo/[site_slug]/backlink-pulls/[run_id]/manifest.json | test-audit-backlink-portfolio/subroutines/phases/whole-skill-setup.md:45 |
| F2 | test-audit-backlink-portfolio/subroutines/prep/target-resolution.md:26 | target_vocabulary_template_path | resolvable from owner | seo/[site_slug]/target-vocabulary.template.yaml | test-audit-backlink-portfolio/subroutines/prep/target-resolution.md:66 |
| F2 | test-audit-backlink-portfolio/subroutines/report/render-client-report.md:51 | report_client_path | resolvable from owner | seo/[site_slug]/backlink-pulls/[run_id]/report-client.md | test-audit-backlink-portfolio/subroutines/report/render-client-report.md:117 |
| F2 | test-audit-backlink-portfolio/subroutines/report/render-team-report.md:50 | report_team_path | resolvable from owner | seo/[site_slug]/backlink-pulls/[run_id]/report-team.md | test-audit-backlink-portfolio/subroutines/report/render-team-report.md:120 |
| F2 | test-audit-deliverable/subroutines/finalize/check-merge.md:23 | qa_report | unresolved |  |  |
| F2 | test-audit-deliverable/subroutines/finalize/check-merge.md:26 | log | execution log (runtime path) |  |  |
| F2 | test-audit-deliverable/subroutines/prep/compute-check-batches.md:27 | manifest | resolvable from owner | context/testing/[project]/unit-specs/manifest.yaml | test-audit-deliverable/subroutines/prep/compute-check-batches.md:87 |
| F2 | test-audit-design-impeccable/subroutines/phases/whole-skill-default.md:21 | execution_log | execution log (runtime path) |  |  |
| F2 | test-audit-design-impeccable/subroutines/phases/composition-slot-audit.md:24 | execution_log | execution log (runtime path) |  |  |
| F2 | test-audit-design-impeccable/subroutines/phases/rendered-variant-review.md:23 | execution_log | execution log (runtime path) |  |  |
| F1 | test-audit-journey-strategy/subroutines/finalize/promote-deliverable.md:24 | .spec/workspaces/strategy/deliverables/audit/journey-strategy/[client_slug]/ | directory |  |  |
| F1 | test-audit-journey-strategy/subroutines/finalize/distill-business-strategy.md:21 | [strategy_output_path]/ | directory |  |  |
| F2 | test-audit-journey-strategy/subroutines/finalize/distill-business-strategy.md:24 | strategy_path | directory |  |  |
| F2 | test-audit-journey-strategy/subroutines/phases/build-crm.md:20 | crm_path | unresolved |  |  |
| F2 | test-audit-journey-strategy/subroutines/phases/build-identity.md:20 | identity_path | unresolved |  |  |
| F2 | test-audit-journey-strategy/subroutines/phases/build-nurture.md:20 | nurture_path | unresolved |  |  |
| F2 | test-audit-journey-strategy/subroutines/phases/build-reality-audit.md:20 | reality_audit_path | unresolved |  |  |
| F2 | test-audit-journey-strategy/subroutines/phases/build-reality-pr.md:20 | reality_pr_path | unresolved |  |  |
| F2 | test-audit-journey-strategy/subroutines/phases/build-relatability.md:20 | relatability_path | unresolved |  |  |
| F2 | test-audit-journey-strategy/subroutines/phases/build-relevance.md:20 | relevance_path | unresolved |  |  |
| F2 | test-audit-journey-strategy/subroutines/phases/build-reliance.md:20 | reliance_path | unresolved |  |  |
| F2 | test-audit-journey-strategy/subroutines/phases/build-diffusion-curve.md:27 | diffusion_curve_path | unresolved |  |  |
| F2 | test-audit-journey-strategy/subroutines/phases/build-diffusion-curve.md:30 | diffusion_curve_bundle_path | unresolved |  |  |
| F2 | test-audit-journey-strategy/subroutines/phases/build-reach.md:20 | reach_path | unresolved |  |  |
| F2 | test-audit-journey-strategy/subroutines/phases/build-manifesto.md:20 | manifesto_path | unresolved |  |  |
| F2 | test-audit-journey-strategy/subroutines/r0/extract-keywords.md:20 | keywords_path | unresolved |  |  |
| F2 | test-audit-journey-strategy/subroutines/r0/pull-ahrefs-data.md:28 | pull_output_path | unresolved |  |  |
| F2 | test-audit-journey-strategy/subroutines/r0/recon-category.md:20 | recon_path | unresolved |  |  |
| F2 | test-audit-journey-strategy/subroutines/r0/record-intake.md:23 | intake_path | unresolved |  |  |
| F2 | test-audit-journey-strategy/subroutines/r0/sweep-signals.md:20 | sweep_path | unresolved |  |  |
| F2 | test-audit-journey-strategy/subroutines/r0/synthesize-substrate.md:20 | substrate_path | unresolved |  |  |
| F2 | test-audit-journey-strategy/subroutines/r0/harvest-surfaces.md:20 | harvest_path | unresolved |  |  |
| F2 | test-audit-journey-strategy/subroutines/report/build-report.md:20 | report_path | unresolved |  |  |
| F2 | test-audit-satellite-network/subroutines/phases/rendered-review-prep.md:22 | handoffs | resolvable from owner | 08-review/review-manifest.yaml | test-audit-satellite-network/subroutines/phases/rendered-review-prep.md:46 |
| F2 | test-audit-technical-seo/subroutines/finalize/audit-merge.md:33 | log | execution log (runtime path) |  |  |
| F2 | test-audit-technical-seo/subroutines/phases/whole-skill-planning.md:19 | planning_deliverables | directory |  |  |
| F2 | test-audit-technical-seo/subroutines/phases/whole-skill-planning.md:22 | log_path | execution log (runtime path) |  |  |
| F2 | test-audit-technical-seo/subroutines/phases/whole-skill-setup.md:13 | log_path | execution log (runtime path) |  |  |
| F2 | test-audit-technical-seo/subroutines/phases/whole-skill-validation.md:16 | audit_report | unresolved |  |  |
| F2 | test-audit-technical-seo/subroutines/phases/whole-skill-validation.md:19 | log_path | execution log (runtime path) |  |  |
| F2 | test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md:9 | crawl_dir | directory |  |  |
| F2 | test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md:12 | log_path | execution log (runtime path) |  |  |
| F2 | test-audit-technical-seo/subroutines/prep/redirect-inventory.md:16 | existing-url-inventory | resolvable from owner (corrected by hand) | existing-url-inventory.json | test-audit-technical-seo/subroutines/prep/redirect-inventory.md:14 |
| F2 | test-audit-technical-seo/subroutines/prep/compute-audit-batches.md:24 | manifest | resolvable from owner | context/testing/[project]/unit-specs/manifest.yaml | test-audit-technical-seo/subroutines/prep/compute-audit-batches.md:83 |
| F1 | test-audit-technical-seo/subroutines/validation/spider-findings-triage.md:22 | [deliverable_dir] | directory |  |  |
| F4 | test-audit-technical-seo/SKILL.md:17 | schema-recommendations | resolvable from owner | schema-recommendations.md | test-audit-technical-seo/subroutines/finalize/audit-merge.md:24,27 |
| F4 | test-audit-technical-seo/SKILL.md:21 | meta-mapping | resolvable from owner | meta-mapping.md | test-audit-technical-seo/subroutines/finalize/audit-merge.md:24,27 |
| F2 | test-verify/subroutines/verify/proper-noun-consistency.md:35 | repairs | execution log (runtime path) |  |  |
| F2 | test-verify/subroutines/verify/redirect-continuity.md:29 | redirect-coverage-report | resolvable from owner (corrected by hand) | deliverables/testing/redirect-continuity/[project]/coverage-report.json | test-verify/SKILL.md:14 |
| F2 | test-verify/subroutines/verify/content-writing-coverage.md:32 | repairs | execution log (runtime path) |  |  |
| F2 | write-content/subroutines/prep/init-manifest.md:30 | output_directories | unresolved |  |  |
| F2 | write-content/subroutines/prep/extract-unit-specs.md:48 | unit_spec_files | placeholder-only filename | [spec_output_path]/[unit_id].yaml |  |
| F4 | arch-discover-providers/SKILL.md:44 | pools_dir | directory |  |  |
| F4 | dev-render-satellite/SKILL.md:32 | site_dist_path | directory |  |  |
| F2 | dev-build-emdash/subroutines/import.md:18 | import-receipt | resolvable from owner | import-receipt.json | dev-build-emdash/scripts/import.ts:10 |
| F2 | dev-build-emdash/subroutines/launch/acceptance.md:18 | acceptance_path | unresolved |  |  |
| F2 | dev-build-emdash/subroutines/launch/client-acceptance.md:21 | client_acceptance_path | unresolved |  |  |
| F2 | dev-build-emdash/subroutines/launch/first-boot.md:21 | first_boot_path | unresolved |  |  |
| F2 | dev-build-emdash/subroutines/launch/gate-close-recovery.md:18 | launch_path | unresolved |  |  |
| F2 | dev-build-emdash/subroutines/launch/go-live-checks.md:24 | go_live_checks_path | unresolved |  |  |
| F2 | dev-build-emdash/subroutines/launch/go-live-ready.md:21 | launch_path | unresolved |  |  |
| F2 | dev-build-emdash/subroutines/launch/launch-preflight.md:24 | preflight_path | unresolved |  |  |
| F2 | dev-build-emdash/subroutines/launch/launch.md:27 | launch_path | unresolved |  |  |
| F2 | dev-build-emdash/subroutines/upgrade.md:37 | upgrade_path | unresolved |  |  |
| F2 | dev-build-emdash/subroutines/add-offer/add-offer-check.md:24 | check_path | unresolved |  |  |
| F2 | dev-build-emdash/subroutines/add-offer/add-offer-publish.md:24 | receipt_path | unresolved |  |  |
| F2 | dev-build-emdash/subroutines/add-offer/add-offer-routes.md:24 | receipt_path | unresolved |  |  |
| F2 | dev-build-emdash/subroutines/add-offer/add-offer-schema.md:27 | receipt_path | unresolved |  |  |
| F2 | dev-build-emdash/subroutines/end-offer/end-offer.md:24 | end_receipt_path | unresolved |  |  |
| F2 | dev-build-emdash/subroutines/convert.md:34 | conversion-receipt | resolvable from owner | conversion-receipt.json | dev-build-emdash/scripts/lib/step-record.ts:10 |
| F2 | admin-emdash-fleet/subroutines/phases/register.md:15 | fleet_file | unresolved |  |  |
| F2 | admin-emdash-fleet/subroutines/phases/register.md:17 | backup_run_record | unresolved |  |  |
| F2 | admin-emdash-fleet/subroutines/phases/restore-drill.md:16 | restore_drill_evidence_path | unresolved |  |  |
| F2 | admin-emdash-fleet/subroutines/phases/setup.md:15 | setup_record_path | unresolved |  |  |

## 3. Confirmed cross-skill files

Ops: read = parses shape, modify = rewrites or deletes, hash = bytes only (shape-insensitive), lib = through one typed shared module. `via` names the `_shared` unit; it counts once per invoking skill.

### C1 04-content/link-plan.json (json)

- Declared by: write-network-link-plan/SKILL.md:65 (F3)
- Writer unit to carry the declaration: write-network-link-plan SKILL.md (body/scripts write it). Writers/modifiers: 2.
- Other writers: arch-plan-satellite-network/scripts/network-plan.ts:1141 (staged write)
- Shape description: json-schema 2020-12. JSON Schema: write-network-link-plan/link-plan.schema.json (2020-12); arch-plan-satellite-network/schemas/link-plan.schema.json (2020-12). Markdown: none.
- Script reader admin-satellite-network-decommission: admin-satellite-network-decommission/scripts/link-resolution.ts:186 [read, high]
- Script reader arch-plan-satellite-network: arch-plan-satellite-network/scripts/network-plan.ts:287 [read, high]
- Script reader dev-render-satellite: dev-render-satellite/scripts/site-dist.ts:226 (+renderers/*/render.js ~L17459, 15 frozen bundles) [read, high]
- Script reader test-audit-satellite-network: test-audit-satellite-network/scripts/audit-core.ts:1010 (+:580 hash) [read, high]
- Script reader write-satellite-content: write-satellite-content/scripts/prepare-briefs.ts:242; verify-network.ts:299; finalize-network.ts:385 [read, high]
- Script reader admin-satellite-approve: _shared/libraries/build-record.ts:84 [hash, via _shared/libraries/build-record.ts, medium]
- Script reader admin-satellite-reject: _shared/libraries/build-record.ts:84 [hash, via _shared/libraries/build-record.ts, medium]
- Script reader dev-cf-domain-purchase: _shared/libraries/build-record.ts:84 [hash, via _shared/libraries/build-record.ts, medium]
- Script reader dev-cf-pages-deploy: _shared/libraries/build-record.ts:84 [hash, via _shared/libraries/build-record.ts, medium]
- Script reader write-satellite-publish-cadence: _shared/libraries/build-record.ts:84 [hash, via _shared/libraries/build-record.ts, medium]
- Prose reader admin-satellite-network-decommission (1 refs): admin-satellite-network-decommission/subroutines/connectors/deploy-link-removed.md:17
- Prose reader test-audit-satellite-network (1 refs): test-audit-satellite-network/SKILL.md:61
- Prose reader write-satellite-content (1 refs): write-satellite-content/subroutines/phases/finalize.md:32
- Prose reader arch-plan-satellite-network (1 refs): arch-plan-satellite-network/SKILL.md:80

### C2 04-content/dilutors.json (json)

- Declared by: write-network-link-plan/SKILL.md:62 (F3)
- Writer unit to carry the declaration: write-network-link-plan SKILL.md. Writers/modifiers: 3.
- Other writers: arch-plan-satellite-network/scripts/network-plan.ts:1142 (staged write); write-satellite-content/scripts/finalize-network.ts:386,425 (modify)
- Shape description: json-schema 2020-12. JSON Schema: write-network-link-plan/dilutors.schema.json (2020-12). Markdown: none.
- Script reader test-audit-satellite-network: test-audit-satellite-network/scripts/audit-core.ts:1091 (known `urls` bug) [read, high]
- Script reader write-satellite-content: write-satellite-content/scripts/prepare-briefs.ts:243; finalize-network.ts:386 [modify, high]
- Script reader admin-satellite-approve: _shared/libraries/build-record.ts:85 [hash, via _shared/libraries/build-record.ts, medium]
- Script reader admin-satellite-reject: _shared/libraries/build-record.ts:85 [hash, via _shared/libraries/build-record.ts, medium]
- Script reader dev-cf-domain-purchase: _shared/libraries/build-record.ts:85 [hash, via _shared/libraries/build-record.ts, medium]
- Script reader dev-cf-pages-deploy: _shared/libraries/build-record.ts:85 [hash, via _shared/libraries/build-record.ts, medium]
- Script reader write-satellite-publish-cadence: _shared/libraries/build-record.ts:85 [hash, via _shared/libraries/build-record.ts, medium]
- Prose reader test-audit-satellite-network (1 refs): test-audit-satellite-network/SKILL.md:56
- Prose reader write-satellite-content (1 refs): write-satellite-content/subroutines/phases/finalize.md:32
- Prose reader arch-plan-satellite-network (1 refs): arch-plan-satellite-network/SKILL.md:80

### C3 02-schema/schema.json (json)

- Declared by: arch-discover-page-schema/SKILL.md:48 (F4)
- Writer unit to carry the declaration: arch-discover-page-schema SKILL.md. Writers/modifiers: 2.
- Other writers: arch-plan-satellite-network/scripts/network-plan.ts:1140 (staged write)
- Shape description: json-schema 2020-12. JSON Schema: arch-discover-page-schema/schema.schema.json (2020-12) + 13 vendored copies under dev-render-satellite/renderers/*/assets/. Markdown: none.
- Script reader dev-render-satellite: dev-render-satellite/scripts/site-dist.ts:225 (+renderers/*/render.js ~L17458) [read, high]
- Script reader test-audit-satellite-network: test-audit-satellite-network/scripts/audit-core.ts:1530 [read, high]
- Note: write-satellite-content passes the path to session briefs (prepare-briefs.ts:853), agent reads it

### C4 06-images/image-manifest.json (json)

- Declared by: design-bootstrap-image-slots/subroutines/targeted/regenerate-manifest-only.md:24 (F1)
- Writer unit to carry the declaration: design-bootstrap-image-slots subroutine regenerate-manifest-only (+ SKILL.md body for the full run). Writers/modifiers: 2.
- Other writers: dev-render-satellite/renderers/*/render.js ~L11007-11110 (bundled copy of the bootstrap writer)
- Shape description: json-schema 2020-12. JSON Schema: design-bootstrap-image-slots/schemas/image-manifest.schema.json (2020-12). Markdown: none.
- Script reader dev-build-astro: dev-build-astro/scripts/verify-composition-coverage.js:248 [read, medium]
- Script reader test-audit-satellite-network: test-audit-satellite-network/scripts/audit-core.ts:579 [hash, high]
- Script reader test-verify: _shared/libraries/image-slot-coverage/scripts/lib/slot-discovery.ts:158 [read, via _shared/libraries/image-slot-coverage, medium]
- Prose reader test-verify (3 refs): _shared/libraries/image-slot-coverage/extract-image-slots.md:7; _shared/libraries/image-slot-coverage/INDEX.md:36; test-verify/subroutines/verify/image-coverage.md:52
- Prose reader dev-build-astro (1 refs): dev-build-astro/subroutines/phases/image-prop-wiring.md:96

### C5 00-network/providers.json (json)

- Declared by: arch-discover-providers/SKILL.md:32 (F4)
- Writer unit to carry the declaration: arch-discover-providers SKILL.md (scripts/build-providers.ts). Writers/modifiers: 1.
- Shape description: json-schema 2020-12. JSON Schema: arch-discover-providers/schemas/providers.schema.json (2020-12); arch-differentiate-satellite-anatomy/data/providers.schema.json (2020-12). Markdown: none.
- Script reader arch-plan-satellite-network: arch-plan-satellite-network/scripts/network-plan.ts:619-621 [read, high]
- Script reader write-satellite-content: write-satellite-content/scripts/prepare-briefs.ts:664-667; verify-network.ts:268 (loadProvidersDossier) [read, high]

### C6 00-network/citations.json (json)

- Declared by: arch-discover-providers/SKILL.md:48 (F4)
- Writer unit to carry the declaration: arch-discover-providers SKILL.md (scripts/build-pools.ts). Writers/modifiers: 1.
- Shape description: json-schema 2020-12. JSON Schema: arch-discover-providers/schemas/citations.schema.json (2020-12). Markdown: none.
- Script reader arch-plan-satellite-network: arch-plan-satellite-network/scripts/network-plan.ts:620-622 [read, high]

### C7 09-network/network-deploy-readiness.json (json)

- Declared by: dev-render-satellite/SKILL.md:40 (F4)
- Writer unit to carry the declaration: dev-render-satellite SKILL.md. Writers/modifiers: 2.
- Other writers: test-audit-satellite-network/scripts/audit-core.ts:450,809 (writes too)
- Shape description: none. JSON Schema: none. Markdown: none.
- Script reader test-audit-satellite-network: test-audit-satellite-network/scripts/audit-core.ts:1406-1422 [modify, high]

### C8 _component-map.json (json)

- Declared by: design-create-components/subroutines/phases/whole-skill-default.md:51 (F2)
- Writer unit to carry the declaration: design-create-components subroutine phases/whole-skill-default. Writers/modifiers: 1.
- Shape description: markdown only. JSON Schema: none. Markdown: design-create-components/kit/contracts.md; design-create-compositions/kit/contracts.md; dev-build-astro/kit/contracts.md.
- Script reader dev-build-astro: dev-build-astro/scripts/lib/component-map.js:12; lib/composition/component-map.js:15; lib/architecture/composition-checks.js:257; lib/architecture/project-setup-checks.js:59; verify-mockup-fidelity.js:342 [read, high]
- Prose reader test-verify (4 refs): _shared/libraries/image-slot-coverage/extract-image-slots.md:6; _shared/libraries/image-slot-coverage/INDEX.md:35; test-verify/subroutines/verify/finished-site-review.md:51; test-verify/subroutines/verify/image-coverage.md:52
- Prose reader design-create-compositions (20 refs): design-create-compositions/kit/contracts.md:73; design-create-compositions/kit/contracts.md:357; design-create-compositions/subroutines/build/page-composition.md:52; design-create-compositions/subroutines/build/page-composition.md:225; design-create-compositions/subroutines/build/template-composition.md:52; design-create-compositions/subroutines/build/template-composition.md:57; design-create-compositions/subroutines/build/template-composition.md:134; design-create-compositions/subroutines/build/template-composition.md:267; +12 more
- Prose reader design-create-mockup (4 refs): design-create-mockup/subroutines/build/page-builder.md:183; design-create-mockup/subroutines/phases/whole-skill-page-mockups.md:124; design-create-mockup/subroutines/phases/whole-skill-page-mockups.md:150; design-create-mockup/subroutines/prep/page-planner.md:95
- Prose reader dev-build-astro (13 refs): dev-build-astro/kit/contracts.md:332; dev-build-astro/subroutines/phases/component-library-analysis.md:58; dev-build-astro/subroutines/phases/component-build.md:77; dev-build-astro/subroutines/phases/fidelity-gate.md:84; dev-build-astro/subroutines/phases/fidelity-gate.md:85; dev-build-astro/subroutines/phases/image-prop-wiring.md:19; dev-build-astro/subroutines/phases/image-prop-wiring.md:198; dev-build-astro/subroutines/phases/media-asset-integration.md:66; +5 more
- Prose reader test-audit-deliverable (3 refs): test-audit-deliverable/libraries/rules/design.md:148; test-audit-deliverable/libraries/rules/design.md:159; test-audit-deliverable/libraries/rules/design.md:184
- Prose reader test-audit-design-impeccable (1 refs): test-audit-design-impeccable/subroutines/phases/composition-slot-audit.md:57
- Note: in-file tag $schema: component-map-v1 checked at verify-mockup-fidelity.js:353

### C9 _vocabulary-manifest.json (json)

- Declared by: design-create-compositions/subroutines/finalize/composition-validator.md:30 (F2)
- Writer unit to carry the declaration: design-create-compositions subroutine finalize/composition-validator. Writers/modifiers: 1.
- Shape description: markdown only. JSON Schema: none. Markdown: _shared/schemas/section-shape-contract.md; dev-build-astro/kit/contracts.md.
- Script reader dev-build-astro: dev-build-astro/scripts/verify-composition-coverage.js:266 [read, high]
- Prose reader design-create-components (1 refs): _shared/schemas/section-shape-contract.md:76
- Prose reader dev-build-astro (6 refs): _shared/schemas/section-shape-contract.md:76; dev-build-astro/kit/contracts.md:63; dev-build-astro/libraries/content-separation-patterns.md:338; dev-build-astro/subroutines/phases/content-extraction.md:161; dev-build-astro/subroutines/phases/post-build-gate.md:304; dev-build-astro/subroutines/prep/shared-data-prepass.md:151
- Prose reader write-content (1 refs): _shared/schemas/section-shape-contract.md:76

### C10 .build-published.json (json)

- Declared by: dev-build-astro/subroutines/phases/build-verify.md:99 (F2)
- Writer unit to carry the declaration: dev-build-astro subroutine phases/build-verify. Writers/modifiers: 2.
- Other writers: dev-build-emdash/scripts/crawl-compare.ts:328
- Shape description: none. JSON Schema: none. Markdown: none.
- Script reader dev-cf-workers-deploy: dev-cf-workers-deploy/scripts/deploy-core.ts:3383 [read, high]
- Script reader test-verify: _shared/libraries/finished-site-review/site-capture.ts:39,84 [read, via _shared/libraries/finished-site-review, high]
- Prose reader test-audit-technical-seo (1 refs): test-audit-technical-seo/subroutines/validation/security-audit.md:155
- Prose reader dev-build-emdash (3 refs): dev-build-emdash/kit/quickref.md:15; dev-build-emdash/subroutines/convert.md:82; dev-build-emdash/SKILL.md:67

### C11 page-entry-map.json (json)

- Declared by: dev-build-emdash/SKILL.md:23 (F4)
- Writer unit to carry the declaration: dev-build-emdash SKILL.md. Writers/modifiers: 1.
- Shape description: none. JSON Schema: none. Markdown: none.
- Script reader dev-build-astro: dev-build-astro/scripts/verify-sitemap.js:377 [read, high]

### C12 shared/site-chrome.json (json)

- Declared by: dev-build-astro/subroutines/prep/shared-data-prepass.md:38 (F2)
- Writer unit to carry the declaration: dev-build-astro subroutine prep/shared-data-prepass. Writers/modifiers: 1.
- Shape description: none. JSON Schema: none. Markdown: none.
- Script reader dev-build-emdash: dev-build-emdash/scripts/build-seed.ts:413; write-profile.ts:443 [read, high]

### C13 shared/navigation.json (json)

- Declared by: dev-build-astro/subroutines/prep/shared-data-prepass.md:35 (F2)
- Writer unit to carry the declaration: dev-build-astro subroutine prep/shared-data-prepass. Writers/modifiers: 1.
- Shape description: none. JSON Schema: none. Markdown: none.
- Script reader dev-build-emdash: dev-build-emdash/scripts/build-seed.ts:437 [read, high]

### C14 forms/forms.yaml (yaml)

- Declared by: dev-build-astro/subroutines/finalize/forms-declaration.md:22 (F1)
- Writer unit to carry the declaration: dev-build-astro subroutine finalize/forms-declaration. Writers/modifiers: 1.
- Shape description: markdown only. JSON Schema: none. Markdown: _shared/schemas/forms-config.md.
- Script reader dev-cf-workers-deploy: dev-cf-workers-deploy/scripts/deploy-core.ts:341-350 [read, high]
- Prose reader meta-update-skill-subroutines (2 refs): _shared/subroutines/forms/formspark.md:124; _shared/subroutines/forms/formspark.md:159
- Prose reader design-create-compositions (5 refs): _shared/subroutines/validation/form-integration.md:8; _shared/subroutines/validation/form-integration.md:94; _shared/subroutines/validation/form-integration.md:99; design-create-compositions/subroutines/finalize/composition-validator.md:323; design-create-compositions/subroutines/finalize/composition-validator.md:326

### C15 development/offers.yaml (yaml)

- Declared by: dev-build-astro/subroutines/finalize/forms-declaration.md:24 (F1); dev-build-astro/subroutines/prep/offer-reservation.md:29 (F1); dev-build-astro/subroutines/prep/offer-reservation.md:32 (F2)
- Writer unit to carry the declaration: dev-build-astro subroutines prep/offer-reservation + finalize/forms-declaration. Writers/modifiers: 3.
- Shape description: none. JSON Schema: none. Markdown: none.
- Script reader dev-cf-workers-deploy: dev-cf-workers-deploy/scripts/deploy-core.ts:1561-1586 [read, high]
- Script reader arch-create-analytics-config: arch-create-analytics-config/scripts/verify-offer-tracking.ts:9 [read, low]

### C16 analytics-config.yaml (yaml)

- Declared by: arch-create-analytics-config/SKILL.md:133 (F4)
- Writer unit to carry the declaration: arch-create-analytics-config SKILL.md. Writers/modifiers: 1.
- Shape description: markdown only. JSON Schema: none. Markdown: arch-create-analytics-config/kit/contracts.md.
- Script reader dev-build-astro: dev-build-astro/scripts/verify-analytics-id.js:166; verify-consent-lifecycle.js:348 (fixtureRoot-based) [read, low]
- Prose reader dev-build-astro (25 refs): dev-build-astro/subroutines/analytics/apply-config.md:114; dev-build-astro/subroutines/analytics/ga4-direct.md:18; dev-build-astro/subroutines/analytics/ga4-direct.md:114; dev-build-astro/subroutines/analytics/gtm.md:18; dev-build-astro/subroutines/analytics/gtm.md:111; dev-build-astro/subroutines/analytics/consent-lifecycle.md:18; dev-build-astro/subroutines/phases/build-verify.md:35; dev-build-astro/subroutines/phases/build-verify.md:94; +17 more
- Note: dev-build-emdash/scripts/spine.ts:182,210 passes the path to a child command (other)

### C17 _variant-assignments.yaml (yaml)

- Declared by: design-create-mockup/subroutines/prep/variant-planner.md:53 (F2)
- Writer unit to carry the declaration: design-create-mockup subroutine prep/variant-planner. Writers/modifiers: 1.
- Shape description: none. JSON Schema: none. Markdown: none.
- Script reader test-audit-design-impeccable: test-audit-design-impeccable/kit/scripts/review-variants.mjs:574 [read, high]
- Script reader dev-lens-connector: _shared/scripts/active-set.ts:61,66 [read, via _shared/scripts/active-set.ts, medium]
- Script reader test-audit-design-impeccable: _shared/scripts/active-set.ts:61,66 [read, via _shared/scripts/active-set.ts, medium]
- Script reader test-verify: _shared/libraries/mockup-paragraph-coverage/scripts/lib/coverage-core.ts:37 [read, via _shared/libraries/mockup-paragraph-coverage, medium]
- Prose reader test-verify (1 refs): _shared/libraries/mockup-paragraph-coverage/INDEX.md:38

### C18 08-review/repairs.json (json)

- Declared by: test-audit-satellite-network/subroutines/phases/rendered-review-verify.md:20 (F2)
- Writer unit to carry the declaration: test-audit-satellite-network subroutine phases/rendered-review-verify. Writers/modifiers: 2.
- Other writers: _shared/libraries/satellite-review-records.ts:148 (path owner)
- Shape description: none. JSON Schema: none. Markdown: none.
- Script reader cast-satellite-status-report: cast-satellite-status-report/scripts/gather-network-state.ts:172 [read, high]
- Script reader admin-satellite-discard: admin-satellite-discard/scripts/discard-update.ts:131 (rm) [modify, high]
- Script reader admin-satellite-approve: _shared/libraries/satellite-review-records.ts:148 [lib, via _shared/libraries/satellite-review-records.ts, low]
- Script reader dev-render-satellite: _shared/libraries/satellite-review-records.ts:148 [lib, via _shared/libraries/satellite-review-records.ts, low]
- Script reader test-audit-design-impeccable: _shared/libraries/satellite-review-records.ts:148 [lib, via _shared/libraries/satellite-review-records.ts, low]
- Prose reader admin-satellite-discard (1 refs): admin-satellite-discard/SKILL.md:38
- Note: envelope shape also coded in _shared/scripts/repairs-envelope.ts (code contract, no JSON Schema)

### C19 08-review/site-review.json (json)

- Declared by: test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md:21 (F2); test-audit-design-impeccable/subroutines/repairs/rendered-satellite-repair.md:19 (F2)
- Writer unit to carry the declaration: test-audit-design-impeccable subroutines (via _shared satellite-review-records). Writers/modifiers: 2.
- Shape description: json-schema 2020-12. JSON Schema: _shared/libraries/site-review.schema.json (2020-12). Markdown: none.
- Script reader test-audit-satellite-network: test-audit-satellite-network/scripts/verify-rendered-review.ts:178,270 [read, medium]
- Script reader admin-satellite-approve: _shared/libraries/satellite-review-records.ts:141 [lib, via _shared/libraries/satellite-review-records.ts, low]
- Script reader cast-satellite-status-report: _shared/libraries/satellite-review-records.ts:141 [lib, via _shared/libraries/satellite-review-records.ts, low]
- Script reader dev-render-satellite: _shared/libraries/satellite-review-records.ts:141 [lib, via _shared/libraries/satellite-review-records.ts, low]
- Script reader dev-build-astro: _shared/scripts/unit-outcomes.ts:250 (parseSiteReviewValue) [lib, via _shared/scripts/unit-outcomes.ts, low]
- Script reader write-content: _shared/scripts/unit-outcomes.ts:250 (parseSiteReviewValue) [lib, via _shared/scripts/unit-outcomes.ts, low]
- Script reader write-satellite-content: _shared/scripts/unit-outcomes.ts:250 (parseSiteReviewValue) [lib, via _shared/scripts/unit-outcomes.ts, low]

### C20 capture/manifest.json (json)

- Declared by: test-audit-satellite-network/subroutines/phases/rendered-review-prep.md:16 (F2)
- Writer unit to carry the declaration: test-audit-satellite-network subroutine phases/rendered-review-prep (via _shared satellite-site-capture). Writers/modifiers: 1.
- Shape description: none. JSON Schema: none. Markdown: none.
- Script reader write-satellite-content: _shared/scripts/unit-outcomes.ts:258 [hash, via _shared/scripts/unit-outcomes.ts, low]
- Script reader dev-build-astro: _shared/scripts/unit-outcomes.ts:258 [hash, via _shared/scripts/unit-outcomes.ts, low]
- Script reader write-content: _shared/scripts/unit-outcomes.ts:258 [hash, via _shared/scripts/unit-outcomes.ts, low]
- Prose reader test-audit-design-impeccable (1 refs): test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md:38
- Prose reader test-rendered-satellite-batch (1 refs): test-rendered-satellite-batch/SKILL.md:56

### C21 07-build/build-record.json (json)

- Declared by: dev-render-satellite/SKILL.md:36 (F4)
- Writer unit to carry the declaration: dev-render-satellite SKILL.md (via _shared build-record.ts). Writers/modifiers: 1.
- Shape description: json-schema 2020-12. JSON Schema: _shared/libraries/build-record.schema.json (2020-12). Markdown: none.
- Script reader admin-satellite-approve: _shared/libraries/build-record.ts:66 [lib, via _shared/libraries/build-record.ts, medium]
- Script reader admin-satellite-reject: _shared/libraries/build-record.ts:66 [lib, via _shared/libraries/build-record.ts, medium]
- Script reader dev-cf-domain-purchase: _shared/libraries/build-record.ts:66 [lib, via _shared/libraries/build-record.ts, medium]
- Script reader dev-cf-pages-deploy: _shared/libraries/build-record.ts:66 [lib, via _shared/libraries/build-record.ts, medium]
- Script reader test-audit-satellite-network: _shared/libraries/build-record.ts:66 [lib, via _shared/libraries/build-record.ts, medium]
- Script reader write-satellite-publish-cadence: _shared/libraries/build-record.ts:66 [lib, via _shared/libraries/build-record.ts, medium]
- Prose reader dev-cf-pages-deploy (1 refs): dev-cf-pages-deploy/subroutines/validation/preflight.md:86
- Prose reader test-audit-design-impeccable (1 refs): test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md:53

### C22 meta-mapping.md (md)

- Declared by: test-audit-technical-seo/subroutines/finalize/audit-merge.md:24 (F2)
- Writer unit to carry the declaration: test-audit-technical-seo subroutine finalize/audit-merge. Writers/modifiers: 1.
- Shape description: markdown only. JSON Schema: none. Markdown: test-audit-technical-seo/kit/schema-recommendations-template.md; _shared/libraries/meta-slice/meta-slice.md.
- Script reader dev-build-astro: _shared/libraries/meta-slice/meta-mapping.js [read, via _shared/libraries/meta-slice, medium]
- Script reader dev-lens-connector: _shared/libraries/meta-slice/meta-mapping.js [read, via _shared/libraries/meta-slice, medium]
- Script reader test-verify: _shared/libraries/meta-slice/meta-mapping.js [read, via _shared/libraries/meta-slice, medium]
- Prose reader dev-build-astro (16 refs): _shared/libraries/meta-slice/meta-slice.md:16; dev-build-astro/subroutines/analytics/apply-config.md:49; dev-build-astro/subroutines/analytics/ga4-direct.md:49; dev-build-astro/subroutines/analytics/gtm.md:49; dev-build-astro/subroutines/analytics/consent-lifecycle.md:49; dev-build-astro/subroutines/phases/build-verify.md:47; dev-build-astro/subroutines/phases/content-extraction.md:28; dev-build-astro/subroutines/phases/content-extraction.md:86; +8 more
- Prose reader dev-lens-connector (1 refs): _shared/libraries/meta-slice/meta-slice.md:16
- Prose reader test-verify (7 refs): _shared/libraries/meta-slice/meta-slice.md:16; test-verify/subroutines/verify/meta-content-coverage.md:45; test-verify/subroutines/verify/meta-content-coverage.md:51; test-verify/subroutines/verify/meta-content-coverage.md:53; test-verify/subroutines/verify/meta-content-coverage.md:58; test-verify/subroutines/verify/meta-content-coverage.md:99; test-verify/subroutines/verify/meta-content-coverage.md:100
- Prose reader write-content (20 refs): write-content/kit/contracts.md:72; write-content/subroutines/prep/extract-unit-specs.md:194; write-content/subroutines/prep/extract-unit-specs.md:341; write-content/subroutines/prep/extract-unit-specs.md:451; write-content/subroutines/prep/extract-unit-specs.md:569; write-content/subroutines/units/buying-guide.md:87; write-content/subroutines/units/case-study-page.md:87; write-content/subroutines/units/category-page.md:87; +12 more

### C23 schema-recommendations.md (md)

- Declared by: test-audit-technical-seo/subroutines/finalize/audit-merge.md:27 (F2)
- Writer unit to carry the declaration: test-audit-technical-seo subroutine finalize/audit-merge. Writers/modifiers: 1.
- Shape description: markdown only. JSON Schema: none. Markdown: _shared/libraries/schema-plan/schema-plan.md.
- Script reader dev-build-astro: _shared/libraries/schema-plan/index.js:1 (single shared reader of the plan block) [read, via _shared/libraries/schema-plan, high]
- Prose reader dev-build-astro (15 refs): _shared/libraries/schema-plan/schema-plan.md:3; _shared/libraries/schema-plan/schema-plan.md:7; dev-build-astro/libraries/schema-graph-rendering.md:30; dev-build-astro/subroutines/analytics/apply-config.md:52; dev-build-astro/subroutines/analytics/ga4-direct.md:52; dev-build-astro/subroutines/analytics/gtm.md:52; dev-build-astro/subroutines/analytics/consent-lifecycle.md:52; dev-build-astro/subroutines/phases/build-verify.md:50; +7 more

### C24 facts/local.md (md)

- Declared by: write-research-voc/SKILL.md:30 (F4)
- Writer unit to carry the declaration: write-research-voc SKILL.md. Writers/modifiers: 1.
- Shape description: none. JSON Schema: none. Markdown: none.
- Script reader write-content: write-content/scripts/allocate-area-facts.ts:1 [read, medium]
- Prose reader write-content (4 refs): write-content/subroutines/prep/extract-unit-specs.md:411; write-content/subroutines/prep/extract-unit-specs.md:708; write-content/subroutines/prep/extract-unit-specs.md:713; write-content/subroutines/prep/extract-unit-specs.md:794

### C25 orchestrator/state.md (md+fm)

- Declared by: admin-select-blueprint/SKILL.md:17 (F4); admin-create-resume-state/SKILL.md:36 (F4)
- Writer unit to carry the declaration: admin-select-blueprint SKILL.md, admin-create-resume-state SKILL.md. Writers/modifiers: 3.
- Other writers: orchestrator + hooks (outside skills)
- Shape description: none. JSON Schema: none. Markdown: none.
- Script reader dev-lens-connector: _shared/scripts/active-set.ts:112,147 (specPath = workspace .spec) [read, via _shared/scripts/active-set.ts, medium]
- Script reader test-audit-design-impeccable: _shared/scripts/active-set.ts:112,147 [read, via _shared/scripts/active-set.ts, medium]
- Prose reader admin-select-extensions (6 refs): _shared/subroutines/mapping/extension-selection.md:30; _shared/subroutines/mapping/extension-selection.md:31; _shared/subroutines/mapping/extension-selection.md:36; _shared/subroutines/mapping/extension-selection.md:65; admin-select-extensions/SKILL.md:41; admin-select-extensions/SKILL.md:59
- Prose reader admin-satellite-publish-cadence (1 refs): admin-satellite-publish-cadence/SKILL.md:49
- Note: tail collides with root /.spec/orchestrator/state.md (admin-project-status SKILL.md:20, admin-activate-workspace SKILL.md:76, _shared sanctions-register/index.js:41 read the root file, not this one)

### C26 06-images/og-card-template.svg (svg)

- Declared by: design-bootstrap-image-slots/subroutines/targeted/regenerate-svg-only.md:30 (F1)
- Writer unit to carry the declaration: design-bootstrap-image-slots subroutine targeted/regenerate-svg-only. Writers/modifiers: 2.
- Other writers: dev-render-satellite/renderers/*/render.js ~L10914 (bundled)
- Shape description: none. JSON Schema: none. Markdown: none.
- Script reader dev-render-satellite: dev-render-satellite/scripts/site-dist.ts:467 [read, high]

### C27 styles/app.css (css)

- Declared by: dev-build-astro/subroutines/phases/tailwind-setup.md:19 (F2)
- Writer unit to carry the declaration: dev-build-astro subroutine phases/tailwind-setup. Writers/modifiers: 1.
- Shape description: none. JSON Schema: none. Markdown: none.
- Script reader dev-create-pitch: dev-create-pitch/scripts/verify-pitch-motion-mount.js:48 [read, medium]
- Prose reader dev-create-pitch (1 refs): dev-create-pitch/subroutines/finalize/assemble-pitch-page.md:13
- Note: pitch project's own app.css, likely a different instance

### C28 final.html (html)

- Declared by: design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md:43 (F2)
- Writer unit to carry the declaration: design-create-mockup subroutine phases/whole-skill-mockup-refine. Writers/modifiers: 1.
- Shape description: none. JSON Schema: none. Markdown: none.
- Script reader dev-lens-connector: dev-lens-connector/scripts/stage-publish-set.ts:28 [read, high]
- Script reader test-verify: _shared/libraries/mockup-paragraph-coverage/scripts/lib/pairing.ts:18 [read, via _shared/libraries/mockup-paragraph-coverage, medium]
- Prose reader test-verify (1 refs): _shared/libraries/mockup-paragraph-coverage/INDEX.md:40
- Prose reader dev-lens-connector (1 refs): dev-lens-connector/subroutines/connectors/publish.md:61

### P1 voc/research.md (md)

- Declared by: write-research-voc/SKILL.md:26 (F4)
- Writer unit to carry the declaration: write-research-voc SKILL.md. Writers/modifiers: 1.
- Shape description: markdown only. JSON Schema: none. Markdown: write-content/kit/contracts.md.
- Prose reader test-audit-journey-strategy (3 refs): _shared/libraries/r0-intel-method/voc-mining.md:76; test-audit-journey-strategy/subroutines/r0/harvest-surfaces.md:37; test-audit-journey-strategy/subroutines/r0/harvest-surfaces.md:47
- Prose reader test-verify (1 refs): _shared/libraries/r0-intel-method/voc-mining.md:76
- Prose reader arch-create-ia (2 refs): _shared/business-data-discovery.md:13; _shared/business-data-discovery.md:33
- Prose reader arch-create-wireframe (2 refs): _shared/business-data-discovery.md:13; _shared/business-data-discovery.md:33
- Prose reader design-create-components (2 refs): _shared/business-data-discovery.md:13; _shared/business-data-discovery.md:33
- Prose reader design-create-compositions (2 refs): _shared/business-data-discovery.md:13; _shared/business-data-discovery.md:33
- Prose reader design-create-design-system (2 refs): _shared/business-data-discovery.md:13; _shared/business-data-discovery.md:33
- Prose reader dev-build-astro (2 refs): _shared/business-data-discovery.md:13; _shared/business-data-discovery.md:33
- Prose reader meta-create-skill (2 refs): _shared/business-data-discovery.md:13; _shared/business-data-discovery.md:33
- Prose reader write-content (6 refs): _shared/business-data-discovery.md:13; _shared/business-data-discovery.md:33; write-content/kit/contracts.md:80; write-content/subroutines/prep/extract-unit-specs.md:137; write-content/subroutines/prep/extract-unit-specs.md:138; write-content/subroutines/prep/extract-unit-specs.md:145
- Prose reader write-draft-landing-copy (4 refs): write-draft-landing-copy/subroutines/extraction/voc-phrases.md:15; write-draft-landing-copy/subroutines/prep/voc-research-synthesis.md:17; write-draft-landing-copy/SKILL.md:41; write-draft-landing-copy/SKILL.md:122

### P2 infrastructure/partner.yaml (yaml)

- Declared by: admin-activate-partner/SKILL.md:20 (F4, lists consumer dev-lens-connector)
- Writer unit to carry the declaration: admin-activate-partner SKILL.md. Writers/modifiers: 1.
- Shape description: none. JSON Schema: none. Markdown: none.
- Prose reader dev-lens-connector (2 refs): dev-lens-connector/subroutines/connectors/doctor.md:26; dev-lens-connector/SKILL.md:170

### P3 _applied-annotations.json (json)

- Declared by: design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md:46 (F2)
- Writer unit to carry the declaration: design-create-mockup subroutine phases/whole-skill-mockup-refine. Writers/modifiers: 1.
- Shape description: none. JSON Schema: none. Markdown: none.
- Prose reader dev-lens-connector (3 refs): dev-lens-connector/subroutines/connectors/resolve.md:6; dev-lens-connector/SKILL.md:82; dev-lens-connector/SKILL.md:146

### P4 impeccable-audit.json (json)

- Declared by: test-audit-design-impeccable/subroutines/phases/whole-skill-default.md:18 (F2)
- Writer unit to carry the declaration: test-audit-design-impeccable subroutine phases/whole-skill-default. Writers/modifiers: 1.
- Shape description: none. JSON Schema: none. Markdown: none.
- Prose reader design-create-components (2 refs): design-create-components/subroutines/validation/visual-validation.md:136; design-create-components/subroutines/validation/visual-validation.md:166
- Prose reader design-create-mockup (2 refs): design-create-mockup/subroutines/validation/visual-validation.md:105; design-create-mockup/subroutines/validation/visual-validation.md:139

### P5 import-receipt.json (json)

- Declared by: dev-build-emdash/SKILL.md:19 (F4)
- Writer unit to carry the declaration: dev-build-emdash SKILL.md (+subroutines/import.md:18 F2). Writers/modifiers: 1.
- Shape description: none. JSON Schema: none. Markdown: none.
- Prose reader test-verify (1 refs): test-verify/subroutines/verify/remediation-coverage.md:74

### P6 _component-library.html (html)

- Declared by: design-create-components/subroutines/phases/whole-skill-default.md:48 (F2)
- Writer unit to carry the declaration: design-create-components subroutine phases/whole-skill-default. Writers/modifiers: 1.
- Shape description: none. JSON Schema: none. Markdown: none.
- Prose reader design-create-compositions (3 refs): design-create-compositions/subroutines/build/template-composition.md:121; design-create-compositions/subroutines/prep/page-planner.md:197; design-create-compositions/SKILL.md:183
- Prose reader design-create-mockup (5 refs): design-create-mockup/subroutines/build/page-builder.md:126; design-create-mockup/subroutines/phases/whole-skill-page-mockups.md:116; design-create-mockup/subroutines/phases/whole-skill-page-mockups.md:204; design-create-mockup/subroutines/phases/whole-skill-page-mockups.md:224; design-create-mockup/subroutines/prep/page-planner.md:90
- Prose reader dev-build-astro (5 refs): dev-build-astro/subroutines/phases/component-build.md:76; dev-build-astro/subroutines/phases/fidelity-gate.md:105; dev-build-astro/subroutines/phases/post-build-gate.md:216; dev-build-astro/subroutines/phases/whole-skill-default.md:291; dev-build-astro/subroutines/phases/whole-skill-default.md:1215
- Prose reader test-audit-deliverable (3 refs): test-audit-deliverable/libraries/rules/design.md:143; test-audit-deliverable/libraries/rules/design.md:154; test-audit-deliverable/libraries/rules/design.md:184
- Prose reader test-verify (1 refs): test-verify/subroutines/verify/finished-site-review.md:51

### P7 .spec/config.md (md+fm)

- Declared by: admin-select-blueprint/SKILL.md:13 (F4)
- Writer unit to carry the declaration: admin-select-blueprint SKILL.md (admin-project-init also writes it from template). Writers/modifiers: 1.
- Shape description: none. JSON Schema: none. Markdown: none.
- Prose reader admin-project-status (3 refs): admin-project-status/SKILL.md:5; admin-project-status/SKILL.md:13; admin-project-status/SKILL.md:19

### P8 _mockup-notes.md (md)

- Declared by: design-create-mockup/subroutines/finalize/variant-assembler.md:38 (F2)
- Writer unit to carry the declaration: design-create-mockup subroutine finalize/variant-assembler. Writers/modifiers: 1.
- Shape description: none. JSON Schema: none. Markdown: none.
- Prose reader test-audit-deliverable (3 refs): test-audit-deliverable/libraries/rules/design.md:100; test-audit-deliverable/libraries/rules/design.md:119; test-audit-deliverable/libraries/rules/design.md:124

### P9 _wireframe-notes.md (md)

- Declared by: arch-create-wireframe/subroutines/finalize/wireframe-merge.md:20 (F1)
- Writer unit to carry the declaration: arch-create-wireframe subroutine finalize/wireframe-merge. Writers/modifiers: 1.
- Shape description: none. JSON Schema: none. Markdown: none.
- Prose reader test-audit-deliverable (1 refs): test-audit-deliverable/libraries/rules/architecture.md:79

### P10 substrate.md (md)

- Declared by: test-audit-journey-strategy/subroutines/r0/synthesize-substrate.md:17 (F1)
- Writer unit to carry the declaration: test-audit-journey-strategy r0/* subroutines. Writers/modifiers: 1.
- Shape description: none. JSON Schema: none. Markdown: none.
- Prose reader test-verify (3 refs): test-verify/subroutines/verify/substrate-coverage.md:23; test-verify/subroutines/verify/substrate-coverage.md:24; test-verify/subroutines/verify/substrate-coverage.md:46

### P11 intake.md (md)

- Declared by: test-audit-journey-strategy/subroutines/r0/record-intake.md:20 (F1)
- Writer unit to carry the declaration: test-audit-journey-strategy r0/record-intake. Writers/modifiers: 1.
- Shape description: none. JSON Schema: none. Markdown: none.
- Prose reader test-verify (1 refs): test-verify/subroutines/verify/substrate-coverage.md:25

### P12 harvest.md (md)

- Declared by: test-audit-journey-strategy/subroutines/r0/harvest-surfaces.md:17 (F1)
- Writer unit to carry the declaration: test-audit-journey-strategy r0/harvest-surfaces. Writers/modifiers: 1.
- Shape description: none. JSON Schema: none. Markdown: none.
- Prose reader test-verify (1 refs): test-verify/subroutines/verify/substrate-coverage.md:25

### P13 recon.md (md)

- Declared by: test-audit-journey-strategy/subroutines/r0/recon-category.md:17 (F1)
- Writer unit to carry the declaration: test-audit-journey-strategy r0/recon-category. Writers/modifiers: 1.
- Shape description: none. JSON Schema: none. Markdown: none.
- Prose reader test-verify (1 refs): test-verify/subroutines/verify/substrate-coverage.md:25

### P14 sweep.md (md)

- Declared by: test-audit-journey-strategy/subroutines/r0/sweep-signals.md:17 (F1)
- Writer unit to carry the declaration: test-audit-journey-strategy r0/sweep-signals. Writers/modifiers: 1.
- Shape description: none. JSON Schema: none. Markdown: none.
- Prose reader test-verify (2 refs): test-verify/subroutines/verify/substrate-coverage.md:25; test-verify/subroutines/verify/substrate-coverage.md:34

### P15 keywords.md (md)

- Declared by: test-audit-journey-strategy/subroutines/r0/extract-keywords.md:17 (F1)
- Writer unit to carry the declaration: test-audit-journey-strategy r0/extract-keywords. Writers/modifiers: 1.
- Shape description: none. JSON Schema: none. Markdown: none.
- Prose reader test-verify (3 refs): test-verify/subroutines/verify/substrate-coverage.md:25; test-verify/subroutines/verify/substrate-coverage.md:32; test-verify/subroutines/verify/substrate-coverage.md:34

## 4. Per-skill table (sorted by work = 2 x files written + owned prose units + own script reads)

| Skill | Writes, read by others | Reader skills | Prose units owned | Prose via _shared | Own script reads |
|---|---|---|---|---|---|
| dev-build-astro | 6 (.build-published.json, shared/site-chrome.json, shared/navigation.json, forms/forms.yaml, development/offers.yaml, styles/app.css) | 8 | 23 | 4 | 5 |
| write-content | 0 () | 0 | 17 | 2 | 1 |
| test-audit-satellite-network | 3 (09-network/network-deploy-readiness.json, 08-review/repairs.json, capture/manifest.json) | 10 | 1 | 0 | 6 |
| test-audit-journey-strategy | 6 (substrate.md, intake.md, harvest.md, recon.md, sweep.md, keywords.md) | 1 | 1 | 1 | 0 |
| design-create-mockup | 4 (_variant-assignments.yaml, final.html, _applied-annotations.json, _mockup-notes.md) | 4 | 4 | 0 | 0 |
| dev-build-emdash | 3 (.build-published.json, page-entry-map.json, import-receipt.json) | 5 | 3 | 0 | 2 |
| arch-plan-satellite-network | 3 (04-content/link-plan.json, 04-content/dilutors.json, 02-schema/schema.json) | 10 | 1 | 0 | 3 |
| design-create-compositions | 1 (_vocabulary-manifest.json) | 3 | 6 | 2 | 0 |
| dev-render-satellite | 2 (09-network/network-deploy-readiness.json, 07-build/build-record.json) | 7 | 0 | 0 | 3 |
| test-audit-design-impeccable | 2 (08-review/site-review.json, impeccable-audit.json) | 9 | 2 | 0 | 1 |
| write-satellite-content | 1 (04-content/dilutors.json) | 8 | 1 | 0 | 3 |
| test-verify | 0 () | 0 | 5 | 5 | 0 |
| design-create-components | 2 (_component-map.json, _component-library.html) | 6 | 1 | 2 | 0 |
| test-audit-technical-seo | 2 (meta-mapping.md, schema-recommendations.md) | 4 | 1 | 0 | 0 |
| dev-lens-connector | 0 () | 0 | 4 | 1 | 1 |
| write-network-link-plan | 2 (04-content/link-plan.json, 04-content/dilutors.json) | 10 | 0 | 0 | 0 |
| design-bootstrap-image-slots | 2 (06-images/image-manifest.json, 06-images/og-card-template.svg) | 4 | 0 | 0 | 0 |
| arch-discover-providers | 2 (00-network/providers.json, 00-network/citations.json) | 2 | 0 | 0 | 0 |
| write-research-voc | 2 (facts/local.md, voc/research.md) | 11 | 0 | 0 | 0 |
| admin-select-blueprint | 2 (orchestrator/state.md, .spec/config.md) | 5 | 0 | 0 | 0 |
| dev-cf-workers-deploy | 0 () | 0 | 0 | 0 | 3 |
| arch-create-analytics-config | 1 (analytics-config.yaml) | 1 | 0 | 0 | 1 |
| write-draft-landing-copy | 0 () | 0 | 3 | 0 | 0 |
| admin-satellite-network-decommission | 0 () | 0 | 1 | 0 | 1 |
| arch-discover-page-schema | 1 (02-schema/schema.json) | 2 | 0 | 0 | 0 |
| test-audit-deliverable | 0 () | 0 | 2 | 0 | 0 |
| admin-satellite-discard | 0 () | 0 | 1 | 0 | 1 |
| admin-create-resume-state | 1 (orchestrator/state.md) | 4 | 0 | 0 | 0 |
| dev-create-pitch | 0 () | 0 | 1 | 0 | 1 |
| arch-create-wireframe | 1 (_wireframe-notes.md) | 1 | 0 | 1 | 0 |
| admin-activate-partner | 1 (infrastructure/partner.yaml) | 1 | 0 | 0 | 0 |
| dev-cf-pages-deploy | 0 () | 0 | 1 | 0 | 0 |
| cast-satellite-status-report | 0 () | 0 | 0 | 0 | 1 |
| test-rendered-satellite-batch | 0 () | 0 | 1 | 0 | 0 |
| admin-select-extensions | 0 () | 0 | 1 | 1 | 0 |
| admin-satellite-publish-cadence | 0 () | 0 | 1 | 0 | 0 |
| admin-project-status | 0 () | 0 | 1 | 0 | 0 |
| admin-satellite-approve | 0 () | 0 | 0 | 0 | 0 |
| admin-satellite-reject | 0 () | 0 | 0 | 0 | 0 |
| dev-cf-domain-purchase | 0 () | 0 | 0 | 0 | 0 |
| write-satellite-publish-cadence | 0 () | 0 | 0 | 0 | 0 |
| meta-update-skill-subroutines | 0 () | 0 | 0 | 1 | 0 |
| arch-create-ia | 0 () | 0 | 0 | 1 | 0 |
| design-create-design-system | 0 () | 0 | 0 | 1 | 0 |
| meta-create-skill | 0 () | 0 | 0 | 1 | 0 |

## 5. Most-read cross-skill files

| File | Writers | Reader skills |
|---|---|---|
| voc/research.md | write-research-voc | 11: test-audit-journey-strategy, test-verify, arch-create-ia, arch-create-wireframe, design-create-components, design-create-compositions, design-create-design-system, dev-build-astro, meta-create-skill, write-content, write-draft-landing-copy |
| 04-content/link-plan.json | write-network-link-plan (+undeclared arch-plan-satellite-network) | 10: admin-satellite-network-decommission, arch-plan-satellite-network, dev-render-satellite, test-audit-satellite-network, write-satellite-content, admin-satellite-approve, admin-satellite-reject, dev-cf-domain-purchase, dev-cf-pages-deploy, write-satellite-publish-cadence |
| 04-content/dilutors.json | write-network-link-plan (+undeclared arch-plan-satellite-network, write-satellite-content) | 8: test-audit-satellite-network, write-satellite-content, admin-satellite-approve, admin-satellite-reject, dev-cf-domain-purchase, dev-cf-pages-deploy, write-satellite-publish-cadence, arch-plan-satellite-network |
| 08-review/site-review.json | test-audit-design-impeccable | 7: test-audit-satellite-network, admin-satellite-approve, cast-satellite-status-report, dev-render-satellite, dev-build-astro, write-content, write-satellite-content |
| 07-build/build-record.json | dev-render-satellite | 7: admin-satellite-approve, admin-satellite-reject, dev-cf-domain-purchase, dev-cf-pages-deploy, test-audit-satellite-network, write-satellite-publish-cadence, test-audit-design-impeccable |
| _component-map.json | design-create-components | 6: dev-build-astro, test-verify, design-create-compositions, design-create-mockup, test-audit-deliverable, test-audit-design-impeccable |
| 08-review/repairs.json | test-audit-satellite-network | 5: cast-satellite-status-report, admin-satellite-discard, admin-satellite-approve, dev-render-satellite, test-audit-design-impeccable |
| capture/manifest.json | test-audit-satellite-network | 5: write-satellite-content, dev-build-astro, write-content, test-audit-design-impeccable, test-rendered-satellite-batch |
| _component-library.html | design-create-components | 5: design-create-compositions, design-create-mockup, dev-build-astro, test-audit-deliverable, test-verify |
| .build-published.json | dev-build-astro (+undeclared dev-build-emdash) | 4: dev-cf-workers-deploy, test-verify, test-audit-technical-seo, dev-build-emdash |

## 6. Schemas

*.schema.json under .claude/skills: 129 total. By draft: 2020-12 124, draft-07 5. Absent $schema: 0. Vendored renderer copies (dev-render-satellite/renderers/*/assets): 61. Source schemas: 68.

draft-07 files: dev-build-redirects/schemas/approved-redirect-map.schema.json; dev-build-redirects/schemas/mapping-decisions.schema.json; dev-build-redirects/schemas/proposed-redirect-map.schema.json; test-audit-technical-seo/schemas/existing-url-inventory.schema.json; test-verify/schemas/redirect-coverage-report.schema.json.

External-file `$ref` or `format` outside date-time/uri/email/date: none in any of the 129 files.

Markdown contract docs used as shape descriptions: _shared/schemas/forms-config.md, _shared/schemas/section-shape-contract.md, design-create-components/kit/contracts.md, design-create-compositions/kit/contracts.md, dev-build-astro/kit/contracts.md, arch-create-analytics-config/kit/contracts.md, _shared/libraries/schema-plan/schema-plan.md, _shared/libraries/meta-slice/meta-slice.md, write-content/kit/contracts.md. Code contracts: _shared/scripts/repairs-envelope.ts, _shared/libraries/satellite-review-records.ts, _shared/libraries/build-record.ts.

## 7. Reader-side residual (read by scripts, matches no seed)

| Name | Readers (path:line) | Reader skills | Likely writer | Schema | Cross candidate |
|---|---|---|---|---|---|
| persona.json | _shared/libraries/build-record.ts:81; design-create-design-system/scripts/generate-satellite-tokens.ts:351; design-create-design-system/scripts/generate-satellite-tokens.ts:370 | _shared, design-create-design-system, test-audit-satellite-network, write-satellite-content, write-satellite-publish-cadence, arch-plan-satellite-network, dev-render-satellite | arch-plan-satellite-network (network-plan.ts:1135 staged) | arch-define-entity/data/persona.schema.json | yes |
| sitemap.json | _shared/libraries/build-record.ts:82; _shared/libraries/satellite-site-capture.ts:141; test-audit-satellite-network/scripts/audit-core.ts:872 | _shared, test-audit-satellite-network, write-satellite-content, arch-plan-satellite-network, dev-render-satellite | arch-plan-satellite-network (network-plan.ts:1137 staged) | arch-differentiate-satellite-anatomy/data/sitemap.schema.json | yes |
| chrome.json | _shared/libraries/build-record.ts:91; test-audit-satellite-network/scripts/chrome-repeat.ts:57; write-satellite-content/scripts/verify-network.ts:669 | _shared, test-audit-satellite-network, write-satellite-content, dev-render-satellite | write-satellite-content | write-satellite-content/data/chrome.schema.json | yes |
| tokens.yaml | _shared/libraries/build-record.ts:88; design-create-design-system/scripts/generate-satellite-tokens.ts:375; test-audit-satellite-network/scripts/audit-core.ts:1373 | _shared, design-create-design-system, test-audit-satellite-network, dev-render-satellite | design-create-design-system (generate-satellite-tokens.ts) | none found | yes |
| weave-manifest.json | _shared/libraries/build-record.ts:87; test-audit-satellite-network/scripts/audit-core.ts:547; test-audit-satellite-network/scripts/audit-core.ts:1687 | _shared, test-audit-satellite-network, write-satellite-content, write-satellite-publish-cadence | write-satellite-content | present (write-satellite-content) | yes |
| .page-map.json | _shared/libraries/page-map/index.ts:35; dev-build-astro/scripts/verify-page-map.js:88; dev-build-emdash/scripts/fill-local.ts:277 | _shared, dev-build-astro, dev-build-emdash | dev-build-astro (page-map-writer.cjs) | dev-build-astro/kit/page-map.schema.json | yes |
| chrome-plan.json | _shared/libraries/build-record.ts:92; arch-plan-satellite-network/scripts/network-plan.ts:748; dev-render-satellite/scripts/site-dist.ts:259 | _shared, arch-plan-satellite-network, dev-render-satellite | arch-plan-satellite-network | present | yes |
| deploy.yaml | cast-draft-changelog/scripts/derive-canonical.ts:32; dev-build-emdash/scripts/spine.ts:506; dev-build-emdash/scripts/spine.ts:524 | cast-draft-changelog, dev-build-emdash | dev-build-emdash (spine.ts) / dev-cf-workers-deploy | none found | yes |
| per-site-comparison-payload.json | admin-satellite-approve/scripts/resolve-gate.ts:28; test-audit-satellite-network/scripts/audit-core.ts:448; test-audit-satellite-network/scripts/audit-core.ts:731 | admin-satellite-approve, test-audit-satellite-network | test-audit-satellite-network (audit-core.ts:448) | none found | yes |
| photos.json | test-audit-satellite-network/scripts/audit-core.ts:1105; dev-render-satellite/scripts/site-dist.ts:552 | test-audit-satellite-network, dev-render-satellite | dev-render-satellite / design-bootstrap-image-slots (unverified) | renderer copies only | yes |
| _content-manifest.yaml | write-satellite-content/scripts/finalize-network.ts:365; write-satellite-content/scripts/prepare-briefs.ts:762 | write-satellite-content | same skill (intra) | - | no |
| _navigation-spec.json | dev-build-astro/scripts/verify-nav-closure.js:119 | dev-build-astro | design-create-compositions (unverified) | none found | yes |
| .bootstrap-stamp.json | dev-render-satellite/scripts/site-dist.ts:751 | dev-render-satellite | same skill (intra) | - | no |
| .build-origin.json | test-verify/scripts/measure-text-contrast.ts:369; test-verify/scripts/measure-text-contrast.ts:370 | test-verify | dev-build-emdash (unverified) | none found | yes |
| .compare-report.json | dev-build-emdash/scripts/verify-emdash-compare.ts:28 | dev-build-emdash | same skill (intra) | - | no |
| .render-coverage-report.json | dev-build-astro/scripts/verify-astro-architecture.js:730 | dev-build-astro | same skill (intra) | - | no |
| .text-contrast-report.json | test-verify/scripts/measure-text-contrast.ts:31 | test-verify | same skill (intra) | - | no |
| assignment-manifest.json | dev-build-astro/scripts/lib/composition/image-prop-wiring.js:150 | dev-build-astro | unknown | none found | yes |
| chosen-ds.json | test-audit-satellite-network/scripts/audit-core.ts:937 | test-audit-satellite-network | unknown | none found | yes |
| csp-policy.json | dev-build-emdash/scripts/write-profile.ts:480; dev-build-emdash/scripts/write-profile.ts:480 | dev-build-emdash | dev-build-astro via _shared/libraries/csp/scripts/write-policy.ts | none found | yes |
| default.json | arch-plan-satellite-network/scripts/network-plan.ts:729 | arch-plan-satellite-network | same skill (intra) | - | no |
| deploy_log.json | admin-satellite-network-decommission/scripts/teardown-core.ts:652 | admin-satellite-network-decommission | dev-cf-pages-deploy (unverified) | none found | yes |
| deploy-accounts.yaml | dev-build-emdash/scripts/write-profile.ts:118 | dev-build-emdash | dev-cf-workers-setup (unverified) | none found | yes |
| deploy-readiness.json | test-audit-satellite-network/scripts/audit-core.ts:447; test-audit-satellite-network/scripts/audit-core.ts:1396 | test-audit-satellite-network | same skill (intra) | - | no |
| deploy-registry.json | dev-build-emdash/scripts/spine.ts:523 | dev-build-emdash | unknown (dev-cf-workers-deploy?) | none found | yes |
| drip-history.json | write-satellite-publish-cadence/scripts/run-drip-cadence.ts:404 | write-satellite-publish-cadence | same skill (intra) | - | no |
| drip-suggestions.json | write-satellite-publish-cadence/scripts/validate-schemas.ts:57 | write-satellite-publish-cadence | same skill (intra) | - | no |
| expected.json | design-create-components/scripts/verify-stem-sampling.ts:197 | design-create-components | same skill (intra) | - | no |
| favicon-assignment.json | test-audit-satellite-network/scripts/audit-core.ts:625 | test-audit-satellite-network | unknown | none found | yes |
| handoff.json | design-create-components/scripts/verify-stem-sampling.ts:196 | design-create-components | same skill (intra) | - | no |
| home.json | dev-build-astro/scripts/verify-composition-coverage.js:128; dev-build-astro/scripts/verify-composition-coverage.js:542 | dev-build-astro | same skill (intra) | - | no |
| latest.json | test-audit-technical-seo/scripts/build-redirect-inventory.ts:147 | test-audit-technical-seo | seo-spider integration (outside skills) | n/a | no |
| ledger.json | admin-satellite-network-decommission/scripts/teardown-core.ts:424 | admin-satellite-network-decommission | arch-plan-satellite-network / write-satellite-publish-cadence (unverified) | none found | yes |
| media-plan.json | dev-build-emdash/scripts/fill-local.ts:276 | dev-build-emdash | unknown | none found | yes |
| network-config.json | admin-satellite-network-decommission/scripts/teardown-core.ts:423 | admin-satellite-network-decommission | write-satellite-publish-cadence (unverified) | none found | yes |
| page-records.json | arch-plan-satellite-network/scripts/network-plan.ts:795 | arch-plan-satellite-network | unknown | none found | yes |
| pagespeed.json | test-audit-technical-seo/scripts/rank-pagespeed.ts:75 | test-audit-technical-seo | integration (outside skills) | n/a | no |
| persona-log.json | arch-plan-satellite-network/scripts/network-plan.ts:844 | arch-plan-satellite-network | same skill (intra) | - | no |
| plugin-class-catalogue.json | dev-build-astro/scripts/lib/architecture/project-setup-checks.js:42 | dev-build-astro | same skill (intra) | - | no |
| pnpm-lock.yaml | dev-build-astro/scripts/migrate-to-baseline.js:325; dev-build-astro/scripts/migrate-to-baseline.js:737 | dev-build-astro | same skill (intra) | - | no |
| purchase_log.json | admin-satellite-network-decommission/scripts/teardown-core.ts:777 | admin-satellite-network-decommission | dev-cf-domain-purchase (unverified) | none found | yes |
| redirect-sources.json | dev-build-emdash/scripts/crawl-compare.ts:211 | dev-build-emdash | unknown | none found | yes |
| review-link.latest.json | dev-lens-connector/scripts/libraries/review-state.ts:268 | dev-lens-connector | same skill (intra) | - | no |
| seed.json | dev-build-emdash/scripts/fill-local.ts:274; dev-build-emdash/scripts/fill-local.ts:275; dev-build-emdash/scripts/crawl-compare.ts:231 | dev-build-emdash | same skill (intra) | - | no |
| seo-plan.json | dev-build-emdash/scripts/fill-local.ts:292 | dev-build-emdash | unknown | none found | yes |
| static-routes.json | dev-build-astro/scripts/verify-sitemap.js:379 | dev-build-astro | unknown | none found | yes |
| variant-assignment.json | _shared/libraries/build-record.ts:90 | _shared | unknown | none found | yes |

## 8. Excluded name matches

- manifest.json
- manifest.yaml
- _batch-assignments.yaml
- unit-specs/_batch-assignments.yaml
- _batch-assignments.candidate.yaml
- _content-batch-assignments.yaml
- findings.json
- repairs.json (test-verify run envelope)
- site-review.json (test-verify run dir)
- robots.txt / public/robots.txt (satellites write their own)
- 06-images/logo.svg, background.svg, helper-prompt.md (only the bundled writer copy touches them)
- pages/404.astro
- mapping-decisions.json (fixture-only reads)
- approved-redirect-map.json (path pass-through only)
- media/media-manifest.json, site-media-map.json (only reader _shared/subroutines/media/resolve-assets.md has no invoker)

## 9. Method and limits

- Seeds parsed from YAML frontmatter with CRLF normalized. Fixture subroutines under test/fixtures excluded.
- Script readers: string-literal match of tail or distinctive basename in production scripts (test/, *.test.*, fixtures/, verify-*-fixtures, *-cases.ts, self-test blocks excluded), op classified from the surrounding variable use, then hand-checked for every row in section 3.
- dev-render-satellite/renderers/<version>/render.js (15 frozen bundles) collapsed to one unit. They bundle design-bootstrap-image-slots code, so their 06-images writes are a writer copy.
- Prose readers: .md lines that name the file with a read verb or an input description. Generic basenames require the full tail in the text. _shared units are attributed to every skill that invokes them; invokers found by grepping skill prose for the shared path.
- orchestrator/state.md tail collides with root /.spec/orchestrator/state.md; root-state readers (admin-project-status, admin-activate-workspace, admin-project-init, _shared/libraries/sanctions-register) are excluded.
- Residual writers marked (unverified) were inferred from skill purpose and nearby code, not traced.
