# Subroutine ownership record — component-build split

Owner = the blueprint phase whose dev-build-astro route runs the subroutine. Routes: `data-extraction-prep`, `offer-data-extraction-prep`, `component-build`, `data-extraction-finalize`, `page-assembly-prep`, `page-assembly-finalize`, `finalize/forms-declaration`, `default`. `same` means identical to the fresh owner. D&R logs live under `.spec/workspaces/website/logs/development/dev-build-astro/`.

| id | fresh owner | resumed owner | offer-scoped owner | evidence |
|---|---|---|---|---|
| `phases/environment-check` | development-data-extraction-prep | same | same | D&R logs 2026-09-09-dr-maintenance-{data-extraction-prep,component-build-c1,component-build-c2}.md (ran in all three) |
| `phases/setup` | development-data-extraction-prep | guarded self-end (skill text) | guarded self-end (skill text) | D&R log 2026-09-09-dr-maintenance-data-extraction-prep.md (Step 1 scaffold) |
| `phases/tailwind-setup` | development-data-extraction-prep | same | guarded self-end (skill text) | D&R log 2026-09-10-dr-maintenance-page-assembly-prep.md (Step 1 Tailwind binding) |
| `phases/font-setup` | development-data-extraction-prep | guarded self-end (skill text) | guarded self-end (skill text) | D&R logs 2026-09-09-dr-maintenance-{component-build-c1,component-build-c2}.md |
| `phases/content-collections` | development-data-extraction-prep | same | same | skill text |
| `phases/mockup-analysis` | default/direct | same | same | skill text |
| `phases/component-library-analysis` | development-component-build | same | same | D&R logs 2026-09-09-dr-maintenance-{component-library-analysis,component-build-c1,component-build-c2}.md |
| `phases/content-rendering-helpers` | development-component-build | same | same | D&R log 2026-09-09-dr-maintenance-component-build-c1.md (markdown.ts created) |
| `phases/component-build` | development-component-build | same | same | D&R logs 2026-09-09-dr-maintenance-{component-build-c1,component-build-c2}.md |
| `phases/islands` | development-component-build | same | same | skill text |
| `phases/fidelity-gate` | development-component-build | same | same | D&R logs 2026-09-09-dr-maintenance-{component-build-c1,component-build-c2}.md (mechanical fidelity checks) |
| `phases/content-extraction` | development-data-extraction | same | same | skill text |
| `phases/page-assembly` | development-page-assembly | same | same | skill text |
| `phases/plugin-dependency-setup` | development-page-assembly-prep | same | same | D&R log 2026-09-10-dr-maintenance-page-assembly-prep.md (Step 1b plugin check) |
| `phases/layouts` | development-page-assembly-prep | same | guarded self-end (skill text) | D&R log 2026-09-10-dr-maintenance-page-assembly-prep.md (Step 2 BaseLayout) |
| `phases/pre-page-gate` | development-page-assembly-prep | same | same | D&R log 2026-09-10-dr-maintenance-page-assembly-prep.md (component-existence phase gate) |
| `phases/build-mockup` | default/direct | same | same | skill text |
| `phases/media-asset-integration` | development-data-extraction-finalize | same | same | D&R log 2026-09-09-dr-maintenance-data-extraction-finalize.md (Step 2) |
| `phases/image-prop-wiring` | development-data-extraction-finalize | same | same | skill text |
| `phases/team-data-integration` | development-data-extraction-finalize | same | same | D&R log 2026-09-09-dr-maintenance-data-extraction-finalize.md (Step 3 skipped, no team_data_path) |
| `phases/build-verify` | development-page-assembly-finalize and development-build-verify | same | same | D&R log 2026-09-10-dr-maintenance-page-assembly-finalize.md (npx astro build, exit 0) |
| `phases/post-build-gate` | development-page-assembly-finalize | same | same | D&R log 2026-09-10-dr-maintenance-page-assembly-finalize.md (dist verification) |
| `phases/version-migration` | default/direct | same | same | skill text |
| `phases/whole-skill-default` | default route / direct mode | same | same | skill text |
| `prep/offer-reservation` | development-data-extraction-prep (offer route) | same | bound-only contract; requires offer_slug (skill text) | skill text |
| `prep/shared-data-prepass` | development-data-extraction-prep | same | same | D&R log 2026-09-09-dr-maintenance-data-extraction-prep.md (Steps 2.5-2.7 shared data) |
| `prep/compute-content-batch-assignments` | development-data-extraction-prep | same | same | D&R log 2026-09-09-dr-maintenance-data-extraction-prep.md (Step 3) |
| `prep/compute-batch-assignments` | development-page-assembly-prep | same | same | D&R log 2026-09-10-dr-maintenance-page-assembly-prep.md (Step 4) |
| `finalize/completion-check` | development-data-extraction-finalize | same | same | D&R log 2026-09-09-dr-maintenance-data-extraction-finalize.md (Step 1 batch completion) |
| `finalize/coverage` | development-data-extraction-finalize | same | same | D&R log 2026-09-09-dr-maintenance-data-extraction-finalize.md (Step 4 content coverage + hero gate) |
| `finalize/page-assembly-finalize` | development-page-assembly-finalize | same | same | D&R log 2026-09-10-dr-maintenance-page-assembly-finalize.md |
| `finalize/forms-declaration` | development-forms-declaration | same | same | skill text |
| `targeted/apply-change` | default/direct | same | same | skill text |
| `targeted/apply-site-annotations` | default/direct | same | same | skill text |
| `targeted/failing-checks` | default/direct | same | same | skill text |
| `targeted/missing-fields` | default/direct | same | same | skill text |
| `analytics/apply-config` | development-page-assembly-prep | same | guarded self-end (skill text) | D&R log 2026-09-10-dr-maintenance-page-assembly-prep.md (Step 3) |
| `analytics/consent-lifecycle` | development-page-assembly-prep | same | guarded self-end (skill text) | D&R log 2026-09-10-dr-maintenance-page-assembly-prep.md (Step 3) |
| `analytics/ga4-direct` | development-page-assembly-prep | same | guarded self-end (skill text) | skill text |
| `analytics/gtm` | development-page-assembly-prep | same | guarded self-end (skill text) | D&R log 2026-09-10-dr-maintenance-page-assembly-prep.md (Step 3) |
