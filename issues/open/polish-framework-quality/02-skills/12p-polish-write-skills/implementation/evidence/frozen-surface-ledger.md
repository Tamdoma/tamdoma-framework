# Frozen-Surface Ledger — polish-write-skills

Subordinate to `implementation/plan.md`. Derived from live surfaces in the worktree at branch point `c36b77207b17f1afbde6742a276973dc423a3cdc`. Every backticked literal below MUST stay byte-identical through the prose polish. Grep each literal against the diff before sign-off.

---

## 1. Humanizer validator thresholds and pattern sources

Source root: `.claude/skills/_shared/libraries/humanizer-validator/`
Rule adapters live in `kit/rules/*.yaml`; the routing table is `INDEX.md`.

### INDEX.md rule table (rule_id → severity → adapter path, all frozen)

- `chatbot-artifacts` — `hard-fail` — `kit/rules/chatbot-artifacts.yaml`
- `knowledge-cutoff` — `hard-fail` — `kit/rules/knowledge-cutoff.yaml`
- `em-dash` — `density-capped` — `kit/rules/em-dash.yaml`
- `banned-words` — `density-capped` — `kit/rules/banned-words.yaml`
- `formulaic-sentences` — `density-capped` — `kit/rules/formulaic-sentences.yaml`
- `promotional-tone` — `density-capped` — `kit/rules/promotional-tone.yaml`
- `vague-attribution` — `density-capped` — `kit/rules/vague-attribution.yaml`
- `hedging` — `density-capped` — `kit/rules/hedging.yaml`
- `formatting-tells` — `density-capped` — `kit/rules/formatting-tells.yaml`
- `paragraph-structure` — `hard-fail` — `kit/rules/paragraph-structure.yaml`
- Family sources (frozen paths): `.claude/skills/_shared/libraries/humanizer-contract/` and `.claude/skills/write-content/subroutines/structure/paragraph-validation.md`

### Threshold numerals exactly as written in the YAML adapters

- em-dash (`kit/rules/em-dash.yaml`): `per_thousand_words: 12` / `per_paragraph: 2` — single pattern `—`
- banned-words (`kit/rules/banned-words.yaml`): `per_thousand_words: 18` / `per_paragraph: 3` — pattern list is exactly 34 entries (from `actually` through `vital`, including both `optimize` and `optimise`); list membership and order are frozen
- formulaic-sentences (`kit/rules/formulaic-sentences.yaml`): `per_thousand_words: 10` / `per_paragraph: 2`
- promotional-tone (`kit/rules/promotional-tone.yaml`): `per_thousand_words: 10` / `per_paragraph: 2`
- hedging (`kit/rules/hedging.yaml`): `per_thousand_words: 8` / `per_paragraph: 2`
- vague-attribution (`kit/rules/vague-attribution.yaml`): `per_thousand_words: 6` / `per_paragraph: 1`
- formatting-tells (`kit/rules/formatting-tells.yaml`): `per_thousand_words: 12` / `per_paragraph: 3`
- paragraph-structure (`kit/rules/paragraph-structure.yaml`): `max_words_per_paragraph: 45` / `long_sentence_word_threshold: 21` / `max_long_sentences_per_paragraph: 1`
- Shared adapter fields frozen on every rule: `binds_to_pass: 1`, `state: seeded` (density rules), `state: not_applicable` (hard-fail rules), and each `contract_source:` path

### Hard-fail phrase lists (frozen verbatim, per adapter)

- chatbot-artifacts (`kit/rules/chatbot-artifacts.yaml`, 24 patterns) — includes `I hope this helps`, `let me know if you'd like`, `of course`, `certainly`, `here is a`, `great question`, `you're absolutely right`, `that's an excellent point`, `let's dive in`, `without further ado`, `here's what you need to know`, `in today's fast-paced`, `in the dynamic world of`, `what if I told you`, `have you ever wondered`, `are you struggling with`, `but here's the truth`, `at its core`, `the real question is`, `fundamentally`, `let's explore`, `let's break this down`, `now let's look at`, `as an AI language model`
- knowledge-cutoff (`kit/rules/knowledge-cutoff.yaml`, 5 patterns): `as of 202`, `based on available information`, `while specific details are limited`, `to the best of my knowledge`, `up to my last training update`

### Validator entry points (frozen paths, wired into package.json)

- `.claude/skills/_shared/libraries/humanizer-validator/scripts/run-validator.ts`
- `.claude/skills/_shared/libraries/humanizer-validator/scripts/verify-rule-consistency.ts`
- `.claude/skills/_shared/libraries/humanizer-validator/scripts/verify-validator-fixtures.ts`
- Validation boundary prose token (INDEX/SKILL wording may polish, marker itself frozen): `<!-- METADATA -->`

---

## 2. write-pbn-content/scripts/content-weaver-contract.ts

All exported identifiers and their literal values are frozen.

### Exported constants

- `BODY_LINK_SENTINEL` = `[[BODY_LINK_HOST]]`
- `DILUTOR_TOKEN_PATTERN` = `[[DILUTOR_PLACEHOLDER_<N>]]` (runtime regex: `/\[\[DILUTOR_PLACEHOLDER_(\d+)\]\]/g`)
- `CANONICAL_PAGE_KINDS` members, in order: `home`, `service`, `service_city`, `about`, `contact`, `blog_post`, `topn_list`, `provider_review`, `comparison`, `article`, `topic_hub`, `question_detail`, `topic_cluster`, `geo_cluster`

### RefusalReason values

- `no_natural_host`
- `topic_mismatch`
- `anchor_text_mismatch`
- `planned_position_impossible`
- `deterministic_probe_rejected`

### DRIFT_HALT_CODES (axis → code)

- `persona` → `PERSONA_CONTENT_DRIFT`
- `sitemap` → `SITEMAP_DRIFT`
- `link_plan` → `LINK_PLAN_DRIFT`
- `dilutors` → `DILUTORS_DRIFT`
- `model` → `WEAVER_MODEL_DRIFT`
- `voice_seed_schema` → `VOICE_SEED_SCHEMA_DRIFT`

### Thrown error-code prefixes (frozen strings)

- `PAGE_KIND_ALIAS_REJECTED`
- `CROSS_LINKS_NOT_SUPPORTED_V1`
- `QA_BODY_LINK_PLAN_VIOLATION`
- `MULTIPLE_BODY_LINK_HOSTS_EMITTED`
- `DILUTOR_COUNT_MISMATCH`
- `DILUTOR_URL_COLLISION`
- `CLIENT_LINK_SILENTLY_DROPPED`
- `BANNED_WORD_REROLL_EXHAUSTED`
- `WEAVER_REROLL_CEILING_EXCEEDED`
- `BODY_LINK_HOST_INFEASIBLE`
- `FRONTMATTER_NOT_FOUND`
- `FRONTMATTER_NOT_CLOSED`
- `REFUSALS_RENDERING_DRIFT`
- `ANCHOR_PROBE_INVALID_RESPONSE`

### Other frozen exported literals

- Refusal policy values: `halt`, `warn`, `operator_override`; actions `continue`, `halt`
- Link positions: `footer`, `body`
- Failed-content dir pattern: `04-content.failed.` + safe ISO timestamp (colons replaced by `-`)
- Probe response grammar: leading `YES` / `NO` (case-insensitive, regexes `/^\s*YES\b/i`, `/^\s*NO\b/i`)

---

## 3. write-pbn-drip-cadence/scripts/run-drip-cadence.ts

### DripCadenceError codes (direct throws + `assert(...)` helper call sites)

- `MISSING_INPUT`
- `ATOMIC_WRITE_FAILED`
- `PROMPT_TEMPLATE_INVALID`
- `STALE_PAGE_INVENTORY`
- `NETWORK_ID_MISMATCH`
- `AUTHORITY_POOL_EVIDENCE_MISSING`
- `BANNED_DOMAIN_TARGET`
- `CAP_OVERFLOW`
- `SATELLITE_SIBLING_TARGET`
- `SELF_REPLACEMENT_DILUTOR`
- `SELF_TARGET_INTERNAL_LINK`
- `FIXTURE_PROMPT_MISMATCH`
- Error message shape: `` `${code}: ${message}` ``

### Version regex (frozen verbatim)

- `/^# version: (\d+\.\d+\.\d+)$/` — applied to the first line of each prompt template

### CLI flags

- `--network-root` (required; missing flag or value throws `MISSING_INPUT`)
- `--dry-run`
- `--apply`
- `--force`
- `--accept-stale-inventory`

### Output artifacts and summary formats

- Per-site artifact path: `09-maintenance/drip-suggestions.json`
- Per-network audit log: `drip-cadence.log.jsonl`
- Final stdout summary line: `network_id=... trigger_reason=... sites_processed=... sites_skipped=... ledger_patches=...` (template literal `` `network_id=${config.network_id} trigger_reason=${trigger} sites_processed=${processed.length} sites_skipped=${skipped.length} ledger_patches=${proposedLedgerPatch.length}` ``)
- Note: the `DONE` / `Log:` return format named in the task brief is NOT in run-drip-cadence.ts; it is the SKILL.md return contract of write-content / write-draft-landing-copy / write-draft-pitch-copy (see section 5a). Frozen block:
  - `DONE`
  - `Log: [handoff.outputs.log_path]`
- Schema literals: `_schema_version: "1.0.0"` (drip artifacts), `prompt_template_version: "not_applicable"` (typed-empty bundles), `output_mode: "typed_empty"`

---

## 4. Prompt-template version headers (dual-frozen with leaf 06 admin-pbn-drip)

Directory: `.claude/skills/write-pbn-drip-cadence/kit/prompt-templates/`
First line of every file, verbatim (identical across all five):

- `dilutor-refresh.md` line 1: `# version: 1.0.0`
- `internal-linking.md` line 1: `# version: 1.0.0`
- `new-article.md` line 1: `# version: 1.0.0`
- `outbound-authority-linking.md` line 1: `# version: 1.0.0`
- `refresh-without-rewrite.md` line 1: `# version: 1.0.0`

Template basenames are frozen (hashed as `PromptTemplateName` and used to key canned-LLM fixture files): `new-article`, `refresh-without-rewrite`, `internal-linking`, `outbound-authority-linking`, `dilutor-refresh`. Any byte change to a template body breaks its sha256-keyed fixture (`canned-llm-output/<sha256>.json`) — treat template bodies as frozen too.

### Tokens shared with .claude/skills/admin-pbn-drip/SKILL.md

- Alias: `pbn-drip` (frontmatter `aliases:` entry)
- `intent_id: drip`
- Skill name cross-reference: `write-pbn-drip-cadence` (invocation target named in admin-pbn-drip process step 3)
- Ledger site states referenced by the pass-through gate: `live`, `handed_off` (drip-cadence side additionally: `halted`, `drip_state: "active"`, `drip_last_run_ts`)
- Wrapper-owned artifacts named on both sides: `drip_history`, `STATUS.html`, `--apply` boundary
- No `HALT`/halt-code tokens exist in admin-pbn-drip itself; the shared halt vocabulary is the DripCadenceError code list in section 3 (surfaced through the wrapper).

---

## 5. SKILL.md frontmatter keys — six write-* skills

Rule: every key below is FROZEN (key name AND value), EXCEPT `description` — meaning-preserving edits allowed, target 40-80 words.

### write-content (version `"4.0.0"`, `_schema_version: "3.0.0"`)

Frozen keys: `name`, `version`, `_schema_version`, `model` (`opus`), `tools`, `output-type` (`artifact`), `context` (`fork`), `allowed-tools`, `disable-model-invocation` (`true`), `argument-hint` (`"[handoff-json-path]"`), `workspace` (`writing`), `inputs` (with `required`/`optional`/`variants`), `kit` (`quickref: kit/quickref.md`, `contracts: kit/contracts.md`, `templates: kit/templates.md`), `libraries`, `context_loading`, `unit_execution` (`spec_path_pattern`, `manifest_path_pattern`, `subroutine_path` = `"subroutines/units/"`, `batching` with `units_per_agent_per_round: 15`, `allowed_prep` = `prep/extract-unit-specs`, `prep/init-manifest`), `parallelizable` (`true`), `parallel_dimension` (`pages`), `parallel_max` (`5`), `output_structure` (`per-page`), `output_path_pattern` (`"/.spec/workspaces/[workspace]/deliverables/writing/pages/[project]/[content-type]-pages/[slug].md"`), `shared_inputs`, `unique_inputs`, `parallel_notes`. Editable: `description`.

### write-draft-landing-copy (version `"1.1.0"`, `_schema_version: "3.0.0"`)

Frozen keys: `name`, `version`, `_schema_version`, `model` (`opus`), `tools`, `output-type`, `context`, `allowed-tools`, `disable-model-invocation`, `argument-hint`, `workspace` (`writing`), `kit` (`quickref: kit/quickref.md`), `libraries`, `context_loading` (`mode: legacy_full`), `inputs`. Editable: `description`.

### write-draft-pitch-copy (version `"1.0.0"`, `_schema_version: "3.0.0"`)

Frozen keys: `name`, `version`, `_schema_version`, `model` (`opus`), `output-type`, `workspace` (`writing`), `context`, `allowed-tools`, `disable-model-invocation`, `argument-hint`, `inputs`, `kit`, `libraries`, `context_loading` (`mode: legacy_full`). Editable: `description`.

### write-network-link-plan (version `"0.1.0"`, `_schema_version: "0.1.0"` — note the atypical schema version)

Frozen keys: `name`, `version`, `_schema_version`, `model` (`opus`), `tools` (includes `WebSearch`), `output-type`, `workspace` (`writing`), `context`, `allowed-tools`, `disable-model-invocation`, `argument-hint`, `inputs` (incl. `required_in_production_mode`), `outputs`, `kit`, `context_loading` (`mode: legacy_full`). Editable: `description`.

### write-pbn-content (version `"0.1.0"`, `_schema_version: "3.0.0"`)

Frozen keys: `name`, `version`, `_schema_version`, `model` (`opus`), `tools`, `output-type`, `workspace` (`writing`), `context`, `allowed-tools`, `disable-model-invocation`, `argument-hint`, `inputs`, `kit`, `context_loading` (`mode: legacy_full`). Editable: `description`.

### write-pbn-drip-cadence (version `"0.1.0"`, `_schema_version: "3.0.0"`)

Frozen keys: `name`, `version`, `_schema_version`, `model` (`sonnet` — the only non-opus write skill), `tools`, `output-type`, `workspace` (`development` — not `writing`), `context`, `allowed-tools`, `disable-model-invocation`, `argument-hint`, `kit`, `context_loading` (`mode: legacy_full`). Editable: `description`.

### 5a. Return-format block (frozen verbatim where present)

Present in write-content SKILL.md (~line 396), write-draft-landing-copy SKILL.md (~line 247), write-draft-pitch-copy SKILL.md (~line 64):

- `DONE`
- `Log: [handoff.outputs.log_path]`

---

## 6. package.json verification scripts (names and commands frozen)

- `test:content-quality` → `bun .claude/skills/test-content-quality/test/run-fixtures.ts`
- `validators:rule-consistency` → `bun .claude/skills/_shared/libraries/humanizer-validator/scripts/verify-rule-consistency.ts`
- `validators:verify-fixtures` → `bun .claude/skills/_shared/libraries/humanizer-validator/scripts/verify-validator-fixtures.ts`
- `skills:scan` → `bun .claude/hooks/scripts/scan-skill-shape.ts`
- `framework:verify` → composite chain (includes `validators:rule-consistency`, `validators:verify-fixtures`, `test:content-quality`, `skills:scan`, `test:satellite-network-blueprint`, among others)

---

## 7. Fixture / test files asserting literals

### `.claude/skills/write-network-link-plan/test/fixture.ts`

- Error codes asserted: `MISSING_REQUIRED_INPUT`, `INVALID_MODE_INVOCATION`, `INSUFFICIENT_BODY_LINK_PAGES`
- Anchor distribution literals: `{branded: 0.6, partial_match: 0.25, naked: 0.1, exact_match: 0.05}` and the asserted 100-link split `{branded: 60, partial_match: 25, naked: 10, exact_match: 5}`; direct-mode split `{branded: 6, partial_match: 3, naked: 1, exact_match: 0}`
- Anchor type names: `branded`, `partial_match`, `naked`, `exact_match`
- Position values: `body`, `footer`; per-page dilutor count range 2–4; flag `qa_client_cta`
- Mode values: `direct`, `production`

### `.claude/skills/write-pbn-content/test/content-weaver-contract.test.ts`

- Asserts all six drift codes: `PERSONA_CONTENT_DRIFT`, `SITEMAP_DRIFT`, `LINK_PLAN_DRIFT`, `DILUTORS_DRIFT`, `WEAVER_MODEL_DRIFT`, `VOICE_SEED_SCHEMA_DRIFT`
- Asserts dry-run blocking codes: `BODY_LINK_HOST_INFEASIBLE`, `DILUTOR_URL_COLLISION`
- Asserts sentinel literal: `[[BODY_LINK_HOST]]`
- Test-local halt code `TEST_HALT` (test scaffolding, but grep-visible)

### `.claude/skills/write-pbn-drip-cadence/test/run-fixture.ts`

- Asserts failure codes: `MISSING_INPUT`, `NETWORK_ID_MISMATCH`, `AUTHORITY_POOL_EVIDENCE_MISSING`, `BANNED_DOMAIN_TARGET`, `CAP_OVERFLOW`, `SATELLITE_SIBLING_TARGET`, `SELF_REPLACEMENT_DILUTOR`, `SELF_TARGET_INTERNAL_LINK`, `STALE_PAGE_INVENTORY`
- Asserts no-write invariants on failure: absence of `drip-cadence.log.jsonl` and `sites/site-1/09-maintenance/drip-suggestions.json`
- Keys canned fixtures by prompt-template file hash: `canned-llm-output/<sha256(template)>.json` — template bytes frozen (see section 4)
- Fixture roots: `.spec/workspaces/seo/fixtures/satellite-network/drip-cadence-fixture/network`, `ledger.json`
- `output_mode: "typed_empty"` and `prompt_template_version` provenance asserted

### Humanizer validator fixtures (guarded by `validators:verify-fixtures`)

- `kit/fixtures/{known-pass,known-fail,edge,safe-skip,drift}/` — `expected.json` / `expected-error.json` files bind rule IDs and thresholds; any adapter or INDEX drift fails `index-vs-rule` / `adapter-vs-rule` / `adapter-bad-contract-source` fixtures

---

## 8. Template spans and section-marker vocabulary

### Whole-file frozen template spans

- `.claude/skills/write-content/kit/templates.md` — entire file (906 lines) is frozen template spans (unit skeletons copied verbatim by write-content)
- `.claude/skills/write-draft-landing-copy/kit/landing-page-copy.template.md` — entire file frozen (Rule of One table, Hero/Problem/etc. section scaffolding)
- `.claude/skills/write-pbn-drip-cadence/kit/prompt-templates/*.md` — entire files frozen (sha256-hashed; see sections 4 and 7)

### Marker vocabulary used across write-content unit files (64 distinct markers; all frozen)

- `<!-- METADATA -->`
- `<!-- section: {id} -->` (placeholder form)
- Concrete `<!-- section: ... -->` ids: `about-the-customer`, `account-hero`, `benefits`, `cart-hero`, `case-study-highlight`, `category-description`, `challenge`, `checkout-hero`, `comparison-criteria`, `comparison-table`, `compliance`, `cross-sell`, `cta`, `customer-quote`, `detailed-analysis`, `detailed-reviews`, `enterprise`, `faq`, `feature-matrix`, `features-benefits`, `features-capabilities`, `filter-and-sort`, `final-verdict`, `head-to-head`, `hero`, `industry-challenges`, `industry-features`, `integration`, `introduction`, `key-takeaways`, `local-trust`, `location-intro`, `main-content-pillar`, `main-content-spoke`, `order-tracking-hero`, `pricing-tiers`, `process-steps`, `product-description`, `product-grid`, `product-title`, `quick-verdict`, `related-categories`, `related-resources`, `results`, `reviews`, `service-intro`, `services-available`, `social-proof`, `solution`, `solution-fit`, `solution-overview`, `specifications`, `subcategory-links`, `support`, `top-picks`, `trust-signals`, `usage`, `use-cases`, `verdict`, `wishlist-hero`
- Also present in write-content docs: `<!-- Schema guidance for developer handoff -->` and an empty-id form `<!-- section:  -->` (both appear in the corpus; do not normalize them during polish)

---

## 9. write-content SKILL.md — context_loading block and version pins

### context_loading + libraries block (SKILL.md lines 143-152, frozen)

- `context_loading:` / `mode: legacy_full`
- `libraries:` / `required:` entries with `default_load: true` each:
  - `path: libraries/seo-conversion-blueprint.md`
  - `path: ../_shared/libraries/humanizer-contract/INDEX.md`
  - `path: libraries/humanizer-seo-reconciliation.md`

### Version pins (frozen)

- `humanizer-contract@2.5.1` — pinned in `.claude/skills/write-content/libraries/humanizer-seo-reconciliation.md` line 3
- `seo-conversion-blueprint@6.0` — pinned in the same line; the blueprint file itself declares `Version: 6.0` at the top of `.claude/skills/write-content/libraries/seo-conversion-blueprint.md`
- Note: the pins live in the library file, not in SKILL.md frontmatter — the reconciliation library's binding sentence is a frozen span.

---

## Blanket rules

1. Any string in this ledger appearing in a polish diff hunk (either side) requires byte-identity verification on the post-polish side.
2. `description` frontmatter values are the ONLY sanctioned frontmatter edits (40-80 words, meaning-preserving).
3. Run before sign-off: `bun run validators:rule-consistency && bun run validators:verify-fixtures && bun run test:content-quality && bun run skills:scan && bun run framework:verify`.
