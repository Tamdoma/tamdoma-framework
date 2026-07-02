# Freeze Map — polish-arch-cast

Subordinate evidence artifact for `implementation/plan.md` (the execution contract). Every literal, heading, identifier, and prose span below is matched by a runner, scanner, or gate; rewording any of them breaks a verification family with zero script edits. Entries were derived by grepping the assertion sources, not by reading prose. Line numbers refer to the worktree state at baseline commit `6d5676af`.

Targeted-runner mapping (binding rerun invariant, from the plan):

- wireframe prose/scripts → `bun run test:section-traceability` + `bun run skills:scan`
- anything in cast-pbn-status-report → `bun run test:cast-pbn-status-report`
- analytics gate file → `node .claude/skills/arch-create-analytics-config/scripts/verify-analytics-apply.js --self-test`
- generator scripts → `bun .claude/skills/arch-randomize-pbn-anatomy/test/acceptance.test.ts`
- any SKILL.md heading/table structure edit → `bun run skills:scan`

## 1. Cast harness contract (`cast-pbn-status-report/test/run-fixtures.ts`)

### Section IDs (asserted in rendered HTML)

- `section-risk-register` — run-fixtures.ts:280, 340–344, 408 — producers `scripts/render-risk-register.ts:19`, `scripts/post-render.ts:21`
- `section-site-table` — run-fixtures.ts:285, 340–344 — `scripts/render-site-table.ts:24`, `scripts/post-render.ts:18`
- `section-network-header` — run-fixtures.ts:340–344 — `scripts/render-network-header.ts:22`, `scripts/post-render.ts:17`
- `section-per-site-cards` — run-fixtures.ts:340–344 — `scripts/render-per-site-card.ts:10`, `scripts/post-render.ts:19`
- `section-maintenance` — run-fixtures.ts:340–344 — `scripts/render-maintenance-block.ts:12`, `scripts/post-render.ts:20`

Section-ID literals appear in no cast `.md` file — script-only contract.

### Partial-render markers (behavior-frozen branch)

- `partial-render-banner` element id — run-fixtures.ts:299, 304 — `scripts/assemble-html.ts:38` (aside) and `:43` (CSS selector)
- `partial_render_active` risk class — run-fixtures.ts:299 — `scripts/render-risk-register.ts:25`
- `ARTIFACT_VALIDATION_FAILED` rendered in partial output — run-fixtures.ts:304 — `scripts/gather-network-state.ts:233`
- `not yet deployed` — run-fixtures.ts:308 — `scripts/gather-network-state.ts:170`
- The recognized-malformed-artifact partial-render branch in `gather-network-state.ts` is behavior-frozen per the plan.

### Template fragments asserted verbatim

- `` `is ${state}.` `` network vocabulary — run-fixtures.ts:366 — `scripts/render-network-header.ts:24` (`<p><strong>…</strong> is …</p>`)
- `` `${state}</td>` `` site vocabulary — run-fixtures.ts:371 — `scripts/render-site-table.ts:17`
- `marker --&gt; marker` comment-injection escape — run-fixtures.ts:347–348 — via `scripts/lib/escape.ts:14`
- `trigger-typeerror` test-mode synthetic failure trigger — run-fixtures.ts:351, 355, 358 — `scripts/render-per-site-card.ts:36` (guarded by `NODE_ENV === 'test'`)

### State vocabularies (frozen enums)

- Network states (13): `pending planning building audited awaiting_approval approved deploying live halted tearing_down cooldown archived aborted` — run-fixtures.ts:361 — `scripts/lib/state-types.ts:14`
- Site states (14): `planned building built audited awaiting_approval approved domain_ready deploying live handed_off halted tearing_down archived aborted` — run-fixtures.ts:362 — `scripts/lib/state-types.ts:15`
- Rejection probes `invented_network_state` / `invented_site_state` — run-fixtures.ts:376, 382 — validated against `data/network-state.schema.json`

### HALT codes (all from `scripts/lib/halt-codes.ts`)

- `INVALID_NETWORK_CONFIG` (halt-codes.ts:4), `INVALID_LEDGER` (:5), `OUTPUT_DIR_NOT_WRITABLE` (:6), `OPERATOR_DS_MISSING` (:7), `SIMULATE_LOCKED_WRITE_OUTSIDE_TEST_MODE` (:9), `OPERATOR_DS_TOKEN_VERSION_DRIFT` (:10), `NETWORK_STATE_MODEL_VERSION_DRIFT` (:11), `RULES_VERSION_DRIFT` (:12, raiser `gather-network-state.ts:252`), `STATUS_HTML_FORBIDDEN_ELEMENT` (:16), `STATUS_HTML_FORBIDDEN_ATTRIBUTE` (:17), `STATUS_HTML_EXTERNAL_RESOURCE` (:18), `STATUS_HTML_LOCKED` (:19) — asserted run-fixtures.ts:316–424
- `STATUS_HTML_MISSING_SECTION` appears in prose `subroutines/validation/post-render.md:31` (same vocabulary family; frozen)

### Version constants and schema strings

- DS `schema_version: "1.0.0"` — run-fixtures.ts:89–98, 331 — consumer `scripts/lib/tokens.ts:32`
- `"_rules_version": "1.0.0"` exact JSON substring in `data/risk-register-defaults.json:2` — run-fixtures.ts:416–420 — hard-coded check `gather-network-state.ts:252`
- `"_state_model_version": { "const": "1.0.0" }` in `data/network-state.schema.json:8` — run-fixtures.ts:421–425 — `state-types.ts:8` (`stateModelVersion = '1.0.0'`), state-types.ts:88, gather-network-state.ts:133
- `$schema: 'handoff-v1'` — run-fixtures.ts:200, 218, 237 — prose `SKILL.md:46`
- Fixture-written `_schema_version: '0.5.0'` (config) / `'0.3.0'` (ledger) — run-fixtures.ts:115, 161 — consumed by gather validation

### Output paths, filenames, handoff keys

- `STATUS.html` output filename — run-fixtures.ts:21, 235, 402, 413
- `STATUS.html.tmp.` temp prefix — run-fixtures.ts:389 — `scripts/atomic-write.ts:26`
- `seo/satellite-network/<network_id>` artifact root — run-fixtures.ts:20
- Data files frozen by path: `data/risk-register-defaults.json`, `data/network-state.schema.json`
- Artifact dir names: `01-persona/persona.json`, `09-deploy/deploy_log.json`, `08-audit/deploy-readiness.json`, `09-maintenance/drip-suggestions.json` — run-fixtures.ts:192–195, 292–307
- Handoff keys: inputs `mode`, `network_id`, `network_root`, `ds_root_override`, `operator_ds_root`, `frozen_time_iso`, `simulate_locked_write`, `network_config_path`, `ledger_path`; outputs `output_path`, `log_path`
- Frozen exported names (harness imports): `runDryRun`, `runPerNetwork`, `gatherNetworkState`, `postRender`, `StatusHalt`, `stableJson`, type `StatusHandoff` — run-fixtures.ts:5–13

### Behavioral constants

- 50-site render median < 5000 ms — run-fixtures.ts:310–312
- `NODE_ENV = 'test'` gates: synthetic render failure (`render-per-site-card.ts:36`) and `simulate_locked_write`

## 2. Wireframe traceability contract (`arch-create-wireframe/scripts/verify-section-traceability-fixtures.ts`)

- Halt codes: `SOURCE_MAP_MISSING`, `UNBACKED_SECTION`, `INVALID_SOURCE_TIER`, `UNADDRESSED_CONSENSUS_SECTION` — verify script :9, emitted :151–196
- Verdicts `PASS`/`FAIL` (:7, 201, 216); source tiers `consensus`, `ia_gap`, `opportunity`, `ia_extraction` (:8, 82, 125–134, 191)
- Manifest statuses `pending|in_progress|complete|failed`; filter `status === 'complete'` (:27, 146)
- `## Sections` heading regex `/## Sections[^\n]*\n/` (:99, 107); numbered-item regex `/^\s*(\d+)[.)]\s+(.+)$/gm`; section-id regex `/^[a-z0-9]+(-[a-z0-9]+)*$/` (:101–116)
- Fixture filenames: `manifest.yaml`, `_section-research.yaml`, `ia-sections.yaml`, `_section-source-map/<stem>.yaml`, `wireframes/<stem>.md`, `expected.json`; fixture root `.claude/skills/arch-create-wireframe/test/section-traceability` (:81)
- YAML keys: `templates`, `wireframe_stem`, `template_type`, `consensus_sections`, `ia_gaps`, `opportunity_sections`, `sections`, `section_key`, `id`, `source_tier`, `source_name`, `omission_waivers`, `section_id`, `reason`, `template`, `assert_hook_parse` (:11–67, 131–139)
- Final pass line `[PASS] section traceability fixtures verified` (:237)

## 3. Scanner contract (`.claude/hooks/scripts/scan-skill-shape.ts`) — applies to ALL skill markdown

- Required H2, exact regex `/^##\s+Subroutines\s*$/` (:343); H3 `### Subroutines` does NOT match. Missing/empty catalog → findings :410/:412
- Catalog table: header row, then separator `/^:?-{3,}:?$/`; must contain `id` column (:346–359); id shape `/^[a-z0-9-]+\/[a-z0-9_-]+$/` (:377); table ends at blank line or `##` (:371)
- Catalog ids ↔ on-disk `subroutines/<partition>/<name>.md` surjection (:417–436); `_shared` exempt
- SKILL.md must contain literal `handoff.subroutines` (:440)
- Forbidden anywhere in skill markdown: singular `handoff.subroutine` (regex `\bhandoff.subroutine\b(?!s)`, :446–471), `subroutine:` key inside yaml/yml/json fences (:471); in subroutine files: `Task(`, `Agent(`, `subroutines:` + list item (:487–493)
- `HARD_THRESHOLD = 500` lines per SKILL.md (:128)

## 4. Analytics gate contract (`arch-create-analytics-config/scripts/verify-analytics-apply.js`)

- Gate line `analytics-apply-output: ok` (:74, 109); declined variant `analytics-apply-output: ok (declined — operator elected to ship un-configured)` (:74, em-dash); gate name in prose `kit/contracts.md:280`, `SKILL.md:217`
- Artifact filenames: `analytics-apply-branch.json` (:26; prose `kit/contracts.md:63`, `subroutines/api/check-credentials.md:258–268`), `outputs.json` (:27; prose `kit/contracts.md:61, 280–281, 310`, `check-credentials.md:260, 394`)
- Decision vocabulary `apply-elected` / `declined` (:73, 78) — prose `SKILL.md:208–218`, `kit/contracts.md:286`, `check-credentials.md:222–395`
- Error vocabulary (gate-only): `ANALYTICS_APPLY_BRANCH_MISSING` (:66), `ANALYTICS_APPLY_BRANCH_INVALID` (:79), `ANALYTICS_APPLY_OUTPUTS_MISSING` (:85), `ANALYTICS_APPLY_INCOMPLETE` (:104)
- outputs.json keys: `version.published_version`, `variables_created`, `triggers_created`, `tags_created` (:92–96)
- Self-test fixtures + exits: `configured-pass`→0, `empty-fail`→1, `plan-only-pass`→0, `declined-pass`→0, `existing-incomplete-pass`→0 (:127–133); pass line `[PASS] analytics apply output fixtures verified` (:140); CLI flags `--self-test`, `--deliverable-dir` (:37–44)

## 5. Randomize acceptance contract (`arch-randomize-pbn-anatomy/test/acceptance.test.ts`)

- Frozen exports of `scripts/generate-sitemap.ts`: `generateSitemap`, `readProductionJaccardThreshold`, `SitemapGenerationError`, `validateSitemap` (test :4)
- Error codes: `SCHEMA_VALIDATION_FAILED` (:110; raisers generate-sitemap.ts:310–338), `SLUG_POOL_MISSING` (:190; generate-sitemap.ts:261; prose `SKILL.md:83, 105`), `JACCARD_THRESHOLD_UNAVAILABLE` (generate-sitemap.ts:344)
- Schema literals: `_schema_version: '0.1.0'` (:7); site types `fake_business|review_or_comparison|info_or_blog|local_qa` (:9, 49, 167); page fields `url_path, slug, page_kind, parent_url_path, display_title, depth, provider_name, city, question_text, topic_slug, geo_scope` (:17–29); page kinds `home`, `provider_review`, `service_city` (:79–99)
- Data paths + pool floors: `data/slug-pools` ≥50, `data/neighborhoods/phoenix-az.json` ≥20, `data/topic-pools/hvac.json` ≥50, `data/provider-pools/phoenix-az.json` ≥100; examples files; `data/llm-tic-bans.json` keys `banned_tokens`, `phrase_patterns`, `phrase_repetition_threshold`
- Smell message substrings: `phrase repetition above threshold`, `banned token`, `formulaic pattern` (:136–138)
- Persona key `brand_archetype`; probe `not_in_pool` (:187)
- Canonical handoff: `$schema: 'handoff-v1'`, input `persona_path`, output `sitemap_path`, script path literal `.claude/skills/arch-randomize-pbn-anatomy/scripts/generate-sitemap.ts` (:210–221)
- Anti-coupling: production source must NOT contain `jaccard-threshold.fixture` (:192–193)
- Determinism: byte-identical output for same input (:177); Jaccard pairwise < production threshold across seeds (:225–243)
- Final pass line: `arch-randomize-pbn-anatomy acceptance passed with v1 archetype pools and production Jaccard threshold contract.` (:258)

## 6. `resolveRepoPathField` drift detector (`.claude/hooks/infrastructure/paths.ts`)

Current signatures (verbatim; if these move under a main rebase, re-run randomize acceptance):

- `paths.ts:127`: `export function resolveRepoPathField(inputPath: string): string {` — `REPO_ROOT_MARKERS = new Set(['.spec', '.claude', '.temp'])` at :122
- Siblings: `:100` `resolveInClaude(...segments: string[]): string`; `:108` `resolveInWorkspacePackage(workspace = activeWorkspace(), ...segments: string[]): string | null`; `:118` `resolveInRepo(...segments: string[]): string`
- Consumer import: `arch-randomize-pbn-anatomy/scripts/generate-sitemap.ts:5` — `import { resolveRepoPathField } from '../../../hooks/infrastructure/paths';`

## 7. Scanner heading fix target (`arch-create-wireframe/SKILL.md`)

- Duplicate H3 `### Subroutines` at SKILL.md:120 (description-only table, lines 120–132, under `## Orchestrator Contract`) — the one to REMOVE
- Canonical H2 `## Subroutines` at SKILL.md:147 (full catalog with `id` column, lines 147–159) — the one the scanner parses; must stay byte-compatible
- Between them: BLOCKING PREREQUISITE note :133 and "Supported partitions" :136 — keep

## 8. Prose-is-contract spans (first-class freeze entries)

### arch-create-wireframe

- `subroutines/finalize/section-traceability.md:48–123` — halt-code prose and validation steps the fixtures mirror (Step 1 `SOURCE_MAP_MISSING` :48–60; Step 2 `UNBACKED_SECTION` + `## Sections` parse :62–70; Step 3 `INVALID_SOURCE_TIER` :72–81; Step 4 resolution table :83–94; Step 5 waiver shape `UNADDRESSED_CONSENSUS_SECTION` :96–110; checklist :112–123)
- `kit/process-wireframing.md:148, 191–194, 293` — `## Sections` heading, all four HALT codes, numbered-list shape
- `kit/contracts.md:21, 33`; `kit/wireframe-template.md:11` — `## Sections`
- `SKILL.md:130, 154` — HALT code listings in both tables
- Fixture wireframes under `test/section-traceability/` — fixture corpus, untouched per plan

### cast-pbn-status-report

- `SKILL.md:46` (`handoff-v1`), `SKILL.md:88` (banner + `partial_render_active` checklist)
- `kit/quickref.md:45` (`partial_render_active`), `kit/quickref.md:50–59` (HALT vocabulary)
- `subroutines/validation/preflight.md:35–39`; `subroutines/mapping/render-risk-register.md:24, 33`; `subroutines/validation/post-render.md:31–34`; `subroutines/finalize/atomic-write.md:33–34`; `subroutines/prep/gather-network-state.md:35–36` — HALT/risk vocabulary

### arch-create-analytics-config

- `SKILL.md:208–218` — decision-branch pseudocode (gate semantics, `MISSING_CREDENTIALS`, `plan_only_continue=true`)
- `kit/contracts.md:61–63, 280–286, 310`; `subroutines/api/check-credentials.md:222–268, 333, 394–395` — artifact names and decision vocabulary
