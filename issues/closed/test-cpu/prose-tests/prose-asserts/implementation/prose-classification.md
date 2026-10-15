# Kept committed-markdown assertions — prose-asserts (DC2 record)

Every assertion below reads committed markdown and is KEPT because it checks a frontmatter field (F), a heading/table shape parsed by code (H), or a literal token runtime code reads (L). Per-site detail lives in `prose-inventory-outside-hooks.md` and `prose-inventory-hooks-tests.md` (section B); this file names the kept sites and the code that reads them. Worker-verified deltas are folded in.

## integrations/

- `seo-spider-subroutines.test.ts` — F: `workspace_package`, `ownership: shared`, `path: "[deliverable_dir]"`, `metadata_boundary`, scope variants (`setup`/`crawl`) → `blueprint-resolution.ts`, `shared-promotion.ts`, `deliverable-verification.ts`, `skill-registry.ts`. L: subroutine ids, `findings.json`, `remediation-plan.md`, shared-deliverable path, `seo-spider` command literals, `rank-pagespeed.ts`/`extract-schema-values.ts` paths, `pagespeed`/`schema-review`/`unclassified-finding` tokens → `subroutine-registry.ts`, `inject-context.ts`, `integrations/_runner.ts`. H: Run Artifacts / Tab Exports / Bulk Exports / Output Coverage Rules / Severity / Fixability table shapes + category-set parity → parsed table contract consumed by the fixture corpus.
- `lens.test.ts` — none kept on README (parity test deleted, D6). Remaining tests exercise `review-csp-contract.ts` directly.
- `integrations/verify.ts` — existence/absence checks on `integrations/docs/*.md`, `*/README.md` (L).

## .claude/skills/

- `test-audit-satellite-network/test/run-fixtures.ts` — F: `model:`/`effort:` pins, `batch.parent`, `batch.units`, `batch.reads` on `test-rendered-satellite-batch/SKILL.md` → `skill-registry.ts`, `inject-context.ts`.
- `write-satellite-content/test/content-weaver-contract.test.ts` — H: SKILL.md catalog-row parity with disk subroutine set → `inject-context.ts` routing; L: `dilutor_placeholder_count`/`dilutor_link_count`, anatomy `required_sections` ids, `[[BODY_LINK_HOST]]`/`body_link_host` → `content-weaver-contract.ts` BODY_LINK_SENTINEL, page-kind anatomy fixtures.
- `write-satellite-content/test/page-kind-brief-fields.test.ts` — L: `editorial_identity.*`/`supplied_facts.*` tokens vs `page-brief.schema.json` → `prepare-briefs.ts`; RETIRED_LITERALS absence (code-misread tokens).
- `write-satellite-content/test/batch-sentinel-instruction.test.ts` — L: `[[BODY_LINK_HOST]]` absence in meta-batch SKILL.mds → `content-weaver-contract.ts`.
- `write-satellite-content/test/review-page-contracts.test.ts` — L: `content-weaver:<slot>` ids parsed from `slots.md` cover template `$ref`s → schema + renderTemplate.
- `write-satellite-publish-cadence/scripts/verify-shape.ts` — L: SKILL.md/quickref.md existence, subroutine enumeration (kept after P removal).
- `write-satellite-publish-cadence/scripts/verify-prompts.ts`, `verify-canned-prompts.ts` — L: `# version:` first-line, template path literals, sha256(template)==canned filename → `run-drip-cadence.ts:325,593` FIXTURE_PROMPT_MISMATCH (design kept-by-decision).
- `write-satellite-publish-cadence/test/run-fixture.ts` — F/H blueprint first-phase name + state.md equality → `blueprint-resolution.ts`; L canned hash.
- `dev-cf-pages-deploy/test/deploy-core.test.ts` — L: HALT_CODES ⊆ quickref.md → `halt-codes.ts`; F: `key: deploy_mode`/`values:`/`deploy_mode:` lines → `deploy-core.ts` dispatch; L subroutine ids; `:359` rewritten to `deploying`/`domain_ready` ledger-state tokens.
- `dev-cf-workers-deploy/test/deploy-core.test.ts` — L: HALT_CODES ⊆ quickref.md.
- `dev-build-astro/scripts/verify-canonical-data-source-fixtures.js` — H/L: doc table rows for `flat-link-list`/`county-grouped-cities`/`related-page-routes`, `cities:` type literal → composition data-source projections; service-area-grid `label:`/`href:` shape + stale `name:`/`url:` absence → `section-contract.js`/`content-authority.js`.
- `test-verify/test/spec-contracts.test.ts` — H/L: corpus contract (SOCIAL_LAYER_MISSING, `coverage_basis`, `gate:` field, corpus path) → `verify-spec-contracts.ts`; META_ code parity vs `verify-h1-meta-content.js` emitters; `artifact-*` kind parity vs `operator-invariants.ts`; `INV_UNSUPPORTED_RECIPE_KIND`. Reword-tolerance probes deleted (check.fix): `renditions=` is unparsed by `verify-spec-contracts.ts`, so no parsed anchor existed; D5 second arm.
- `test-verify/scripts/verify-spec-contracts.ts` — F/L: `coverage_basis` census/declared values, `gate:` parse, '60/160 characters' caps, `meta-plan-summary.js`/`extract-meta-slice.js` paths, `noindex`, `kind: unmappable` → the script itself parses these from spec md (D9).
- `test-verify/scripts/verify-report-coverage-fixtures.ts` — same corpus contract.
- `design-bootstrap-image-slots/test/scaffold.test.js` — F: `name`/`workspace`/`output_scope`/`argument-hint` → `skill-registry.ts`; F: input keys → `validate-handoff-schema.ts`; L: `targeted/regenerate-*` ids, `06-images/*` paths, `PAGE_SCHEMA_DRIFT` halt code.
- `arch-create-analytics-config/test/run-fixtures.ts` — L: `privacy-context`/`consent_scope`/`HANDOFF_CONFLICT`/`RETIRED_INPUT` presence + `AskUserQuestion`/`info.md`/`audience.md`/`segments.md` absence in subroutine mds.
- `test-audit-backlink-portfolio/scripts/verify-canonical-pull-fixture.py` — H/L: required-columns blocks, INDEX row counts, endpoint tokens (`manifest.target_url`, `raw/*.csv`, `data/ahrefs-*-pull`, `CompetitorInvocationContext`, `<endpoint>@competitor:[slug]`), `pull_bounds`, `discovery_rank`, `competitor_pull_cap`, `target_clustered_anchors`, `BacklinkPull` table, `cumulative_quota_cost` absence, `traffic`/`snippet_left`/`snippet_right`/`ungraded`/`BucketDistribution` tokens (re-asserted from deleted sentences per D2) → subroutine-registry/validate-handoff-schema + ahrefs cost/analysis code.
- `test-audit-backlink-portfolio/scripts/verify-toxicity-and-spam-signals-kits.py` — H/F/L: INDEX parses, patent keys, EVALUATION-ORDER tiers, citation frontmatter, tiering inputs/outputs/halts → kit INDEX resolution, halt codes.
- `test-audit-backlink-portfolio/scripts/verify-validation-fixtures.py` — H/F: '## Detection list' parse, `binds_to_pass`, `rule_id`, `severity` → kit resolution.
- `test-audit-backlink-portfolio/scripts/kit-smoke-check.py` — H/F/L: INDEX rows, citation frontmatter, 'Citation string'/'Caveats' sections → kit INDEX.
- `test-audit-design-impeccable/test/run-fixtures.ts` — H/F: INDEX.md yaml block → ContractDocument; rules/*.md frontmatter parity; blueprint phases parse.
- `design-create-components/scripts/verify-ecommerce-coverage.ts`, `verify-local-business-coverage.ts`, `verify-stem-sampling.ts` — H/L: contract-row parses, component/field tokens, stem rules → coverage runners.
- `dev-build-astro/scripts/verify-analytics-id.js` — L: `scripts/analytics-id-rules.js` citation.
- `dev-lens-connector/scripts/verify-connector-fixtures.ts` — L: CONNECTOR_HALT_CODES ⊆ SKILL.md → `connector-halt-codes.ts`.
- `.claude/workspaces/seo/satellite-network/test/satellite-ledger-instructions.test.ts` — kept by design decision (writer rule: no manual ledger writes).
- `v2-parallel.test.ts`, `v2-resume.test.ts`, `satellite-update-replay/fixtures-verify.test.ts`, `test-satellite-network-blueprint.ts` — F/L: blueprint frontmatter phases, model/effort pins, registry resolution, `--from-phase`/`force-reset` absence, canned-template hashes → `blueprint-resolution.ts`, `skill-registry.ts`, `run-drip-cadence.ts`.

## .claude/hooks/

- `.claude/hooks/scripts/scan-skill-shape.ts` — kept: `## Subroutines` catalog presence + surjection, `routes:` frontmatter, `handoff.subroutine(s)` residue, `Agent(` ban, `inputs:` shape, tracker table — all F/L/H. Deleted: `checkCrossSkillLane` exact-sentence enforcement (D7).
- `.claude/hooks/scripts/scan-section-shape-alignment.ts` — L: `section-shape-alignment` + script path + skill ids in blueprint Phase Contracts rows.
- `.claude/hooks/tests/` kept committed-md asserts (all F/L/H, consumers in `prose-inventory-hooks-tests.md` section B): frontmatter pins (model/effort/routes/unit_execution/inputs/batch/argument-kind/project_binding) → `skill-registry.ts`, `validate-parallel-execution.ts`, `validate-handoff-schema.ts`, `checkChildTier`; `## Subroutine:`/`## Library:`/`## Unit brief:` emitted-heading asserts → `inject-context.ts`; blueprint parse/phase/checkpoint/invokes asserts → `blueprint-resolution.ts`; generated-output equality `log-facts-contract.md` → `log-facts.ts`; `posttool-skill` inject-line shape; `verification-gates` routes↔gates json; `write-lane-reachability` over copied committed tree; `checkpoint-skip` approval_required frontmatter.

## Deleted (P-class, committed markdown)

- Deleted asserts: ~25 sites in `seo-spider-subroutines.test.ts`; CSP-table test in `lens.test.ts`; :3089+:3552+:3577-3585 in `run-fixtures.ts` (satellite-network); voice/'Do not emit' sentences in `content-weaver-contract.test.ts`; `:348`+`:359` wording in `deploy-core.test.ts`; wording pins in `verify-canonical-pull-fixture.py`; `validationChecks`+word-count in `verify-shape.ts`; `/Files Touched/` in `scaffold.test.js`; 'navigation-residency obligation' tail in `verify-canonical-data-source-fixtures.js`; `checkCrossSkillLane` machinery + its tests; P sites in 12 hooks tests.
- Deleted files: `.claude/hooks/tests/workflow-forbidden-phrases.test.ts`, `.claude/hooks/tests/media-manifest-relocation.test.ts` (single P-class corpus scans each).

## Scope notes for review

- `data-led-pr-campaign` tests: out of scope — asserts read generated `prompt.txt`, not committed md (D8).
- `client-voice-spine` FORBIDDEN_WRITER_TEXT asserts restored (check.fix, B-F2): they read generated briefs/recorded transcripts, not committed md — outside the leaf's delete mandate.
- `website-writer-context` `seo-conversion-manual.md` existsSync check restored (check.fix, B-F2): filesystem existence, not a wording assertion.
- `research-route.test.ts` `inputs.area_facts` assert restored (check.fix, B-F3): literal input-field token consumed by `allocate-area-facts.ts`; inventory had misclassified it P.
- `page-assembly-fidelity-carrier` 'HOME, CUSTOM, and named-template pages' and `analytics-config-contracts` 'Integrations file exists' line selector reclassified P and removed (check.fix, B-F1); the integrations line is now located by the `gtm.container_public_id` literal it asserts.
- Byte-identity exclusion class recorded in `dc1-wording-probe.md`: `log-facts-contract.md` (renderer freshness), `fidelity-gate.md`/`pre-page-gate.md` (sha256 in committed recordings), `*/fixtures/*`, `*/recordings/*` — these are hash/freshness pins, not English assertions.
- No package.json lanes emptied; `verify-aliases` stayed green (D10).
