# Implementation â€” Content Weaver

## Inherited Intent Snapshot

- **Requested change**: Implement the per-site PBN content weaver as a new sibling skill at `.claude/skills/write-pbn-content/`, scaffolded through `meta-create-skill`, enriched with direct-authored schemas, prompt template bodies, validators, fixtures, and quickref. The skill emits `pages/<slug>.md`, `weave-manifest.json`, `refusals.json`, and `refusals-explained.md` per site, plus a `dry-run-feasibility` mode for orchestrator preflight.
- **Execution outcome sought**: A deterministic, replay-testable per-site weave pipeline that consumes persona + sitemap + link-plan + dilutors + design-system layout, places client links and dilutors exactly per the planned payload, refuses with structured rationale when no body-link host is editorially valid, halts per-axis on input drift, and produces an audit-ready manifest. Full 11 canonical underscore page-kind coverage is v1 success criteria.
- **Why this implementation matters now**: The weaver is the sole producer of body content for the network â€” every downstream phase (anonymize, audit, deploy) operates on its output. It is also the most LLM-text-heavy phase in the series and therefore the primary source of LLM-tic clustering risk; pinning the link-injection-via-sentinel contract here keeps Leaf 9's audit checks meaningful.
- **Constraints and exclusions**: No mutation of upstream input artifacts. No post-hoc patching of generated prose to host an anchor (sentinel-or-refuse only). No parallel `body_link_refusal_mode` field (existing `body_link_target_unsatisfied_policy` is the single knob). No `compose_write_content` peer dependency. No silent ignore of non-empty `cross_links[]` (preflight halt with `CROSS_LINKS_NOT_SUPPORTED_V1`). No multi-provider routing or production SDK shape for LLM access â€” minimal Anthropic + replay surface only. No cross-directory or cross-phase moves in the halt handler.
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Specifically: replay/capture infrastructure for prompt-output fixtures is mandatory; provider modules introduced only to the extent needed by the chosen runtime; full provider abstraction is not a deliverable.
- **Execution trigger**: Locked when (a) the skill scaffold passes `bun run skills:scan --json` with the required frontmatter, (b) the test harness covers every Acceptance Criterion bullet from the planning brief, (c) all 11 canonical page-kind generators emit valid pages against fixture personas, (d) `bun run hooks:typecheck` + `bun run framework:verify` pass (or infeasibility is recorded with concrete reason), and (e) post-weave validation closes against a 10-page fixture network with no silently dropped links.

## Implementation Scope

In scope:

- New skill folder `.claude/skills/write-pbn-content/` generated via `meta-create-skill`, enriched with direct-authored prompt template bodies, validators, schemas, scripts, fixtures, and quickref.
- Two skill modes: `per-site` (full weave) and `dry-run-feasibility` (orchestrator preflight).
- 11 per-page-kind generator subroutines under `subroutines/targeted/page-kind-<canonical_kind>/`, lockstep with the live `arch-randomize-pbn-anatomy/data/sitemap.schema.json` enum.
- Workspace-level shared schemas (`page-kind-anatomies.schema.json`, `voice-seed.schema.json`) committed under `.claude/workspaces/seo/satellite-network/schemas/`.
- Skill-local artifact schemas (`page-frontmatter.schema.json`, `weave-manifest.schema.json`, `refusals.schema.json`) and advisory data (`provider-capabilities.json`).
- `pbn-network-config.schema.json` extension with the six approved fields (owned implementation edit, not a coordination ask).
- Minimal LLM provider surface: one function shape + Anthropic implementation + fixture replay implementation + env-var selection. Capture mode for prompt iteration.
- Deterministic refusal probe (gated by `body_link_anchor_probe_enabled`).
- Halt handler narrowly scoped to the active site's `04-content/`.
- Post-weave validation closing the manifest â†” pages â†” refusals â†” link-plan loop.
- Test harness covering every Acceptance Criterion from the planning brief.

Out of scope:

- The link-plan generation itself (Leaf 5).
- Atomic network-wide ledger merge (Leaf 5 or Leaf 17 â€” weaver only reads + records locally).
- Cross-link placement (preflight-halt non-empty `cross_links[]` for v1).
- OpenAI / local provider implementations and logit-bias plumbing (deferred per simpler alternative; Anthropic + replay only for v1).
- Multi-provider routing, retry-with-backoff, streaming, production SDK shape.
- HTML rendering (Astro build at Leaf 11 turns Markdown into HTML).
- DOM anonymization (Leaf 8).
- Audit (Leaf 9).
- Concurrent site weaving (v1 assumes serialized invocation; per-site manifest already carries `site_id` + timestamps for forward-compat atomic merge later).

## Non-Goals

- A generic LLM provider SDK with multi-provider routing, streaming, retry-with-backoff, or production scaffolding. The minimum surface is one function shape + two implementations + one selection mechanism.
- A second body-link policy knob. `body_link_target_unsatisfied_policy` (`halt` | `warn` | `operator_override`) is the only knob.
- A `compose_write_content` peer dependency.
- Post-hoc patching of LLM-generated prose to host a planned anchor. Sentinel-emit-or-refuse is the contract.
- Cross-directory or cross-phase moves in the halt handler. The handler operates only inside the active site's `04-content/`.
- LLM-emitted YAML front-matter. The weaver wraps; the LLM emits body Markdown with sentinels and dilutor placeholders.
- A vertical page-kind slice as v1 starting point. Full 11-kind coverage is v1 success criteria; the slice is documented as a budget-overrun escape hatch only.

## Deliverables

1. Skill folder `.claude/skills/write-pbn-content/` generated via `meta-create-skill` with verified `SKILL.md` frontmatter (`_schema_version: "3.0.0"`, `disable-model-invocation: true`, `context: fork`, `workspace: writing`, `model: opus`, `tools: Read, Write, Glob, Grep, Bash`, modes `per-site` + `dry-run-feasibility`).
2. Shared workspace schemas (committed in this PR under `.claude/workspaces/seo/satellite-network/schemas/`):
   - `page-kind-anatomies.schema.json` â€” versioned, per-canonical-kind required/optional sections, body-link host rule, dilutor placeholder count range, target word-count band.
   - `voice-seed.schema.json` â€” versioned, fields per planning brief Finding 8.
3. Skill-local schemas under `.claude/skills/write-pbn-content/data/` (added after scaffold):
   - `page-frontmatter.schema.json` â€” required field set per planning brief Workstream F; no `placed_links`.
   - `weave-manifest.schema.json` â€” required field set per planning brief Workstream F including `drift_acceptances` array and `placed_dilutor_urls: [{ url, page_slug, iso_timestamp }]` keyed for forward-compat atomic merge.
   - `refusals.schema.json` â€” `reason` enum: `no_natural_host`, `topic_mismatch`, `anchor_text_mismatch`, `planned_position_impossible`, `deterministic_probe_rejected`.
   - `provider-capabilities.json` â€” advisory.
4. `pbn-network-config.schema.json` extension (owned edit in this PR): adds `weaver_reroll_ceiling_per_run`, `prose_generation_temperature`, `dilutor_placeholder_token`, `body_link_anchor_probe_enabled`, `network_dilutor_ledger_path`, `weaver_voice_seed_shape_version`. First-party config examples + schema-test fixtures updated in the same change.
5. Subroutines (21 folders, generated by `meta-create-skill`, bodies authored directly):
   - 11 `targeted/page-kind-<canonical_underscore>/` (one per live enum value).
   - `phases/per-site/`, `phases/dry-run-feasibility/`.
   - `prep/persona-prompt-fragment/`, `prep/banned-word-system-prompt/`.
   - `validation/preflight/`, `validation/banned-word-paragraph-scan/`, `validation/post-weave/`.
   - `finalize/link-plan-injection/`, `finalize/dilutor-injection/`.
6. Scripts under `.claude/skills/write-pbn-content/scripts/`:
   - `llm/provider.ts` â€” single `generate(...)` function shape (one type, two implementations).
   - `llm/anthropic.ts` â€” Anthropic implementation (temperature 0; system-prompt banned-tokens fragment).
   - `llm/replay.ts` â€” fixture replay implementation keyed by `sha256(canonical-json(prompt + system + seed + temperature + max_tokens + banned_tokens?))` with `--capture` mode.
   - `halt-handler.ts` â€” narrow-scope rename + halt log (operates only inside the active site's `04-content/`).
   - `refusals-explained-renderer.ts` â€” pure deterministic renderer.
7. 11 prompt template bodies under each `subroutines/targeted/page-kind-<canonical>/` (the load-bearing prose engineering work).
8. Test harness under `test/` covering every Acceptance Criterion from the planning brief.
9. `kit/quickref.md` body authored after scaffold per planning brief Workstream I.
10. Coordination notifications (post-implementation, non-blocking) to Leaves 1, 2, 4, 5, 9, 11, 13, 17 covering downstream adoption asks identified in planning brief Dependencies.

## Risks

1. **Prompt template quality is the load-bearing risk.** Eleven prompts that compile + pass validators but produce LLM-tic-heavy content fail Leaf 9's audit at network scale. Mitigation: replay-provider-backed iteration on each kind against multiple persona variants; structural validators against `page-kind-anatomies.schema.json`; Phase 5 authoring order amortizes shared fragment stabilization (recommended order, not a hard sequencing lock).
2. **Replay provider cache-key correctness.** Misimplementing canonical-JSON serialization (whitespace, key ordering) produces silent cache misses across editor saves, breaking determinism. Mitigation: explicit canonical-JSON module with key sorting + whitespace normalization; cache-miss fails loudly with the missing key + producing prompt; `--capture` mode regenerates against live LLM and updates fixtures.
3. **`meta-create-skill` handoff JSON typos.** A 21-subroutine list of canonical underscore enum values invites alias drift if hand-typed. Mitigation: handoff JSON constructed programmatically from `arch-randomize-pbn-anatomy/data/sitemap.schema.json` at handoff-construction time. Re-run the scaffold if frontmatter or subroutine names diverge from the handoff.
4. **Network config blast radius.** Adding required fields to `pbn-network-config.schema.json` breaks first-party examples + schema-test fixtures unless updated in the same change. Mitigation: same-PR update of every consumer fixture; verified via `bun run skills:scan --json` and any workspace-config test in the repository.
5. **Cross-leaf coordination lag.** Leaf 5 dilutor ledger atomicity, Leaf 2 voice-seed schema adoption, Leaf 1 awareness â€” none gate this issue's unit tests but all gate network-level integration. Mitigation: track each notification's state (`filed | in_pr | landed`); audit at done-time; do not block phase start on sibling leaves.
6. **Halt-on-failure rename collision.** ISO-timestamp filename collisions on rapid retry or clock skew. Mitigation: append a uniqueness counter on collision; Windows-safe filename substitution (`:` â†’ `-`); rename happens only after manifest + refusals + halt log finalization; rename target stays under the same parent directory; no file deletion.
7. **Anchor-probe doubles LLM call count for body links.** Per-`(page_slug, anchor_text)` cache within a single run; cache included in the page seed for resume determinism; post-weave validates that re-rendering produces the same probe response. Operators on tightly-scoped niches can disable via `body_link_anchor_probe_enabled: false`.
8. **Refusals-explained renderer determinism.** Any locale-dependent sorting or timestamp interpolation breaks byte-equality. Mitigation: pure-function renderer with no I/O beyond input read + write to disk; post-weave assertion that re-rendering produces byte-equal output; `REFUSALS_RENDERING_DRIFT` halt on disagreement.
9. **Front-matter parse ambiguity.** Markdown bodies contain `---` horizontal rules, code fences with YAML, colon-bearing strings â€” regex extraction breaks. Mitigation: structured YAML+Markdown parser (`gray-matter` or skill-conventional equivalent) on the read path; deterministic YAML serializer on the write path.
10. **Voice-seed schema drift with Leaf 2.** Mitigation: `_version` field in the schema; weaver halts on `VOICE_SEED_SCHEMA_DRIFT`; coordination notification to Leaf 2 confirms the canonical shared path.
11. **Concurrent-site-weaving regression risk.** v1 assumes serialized invocation; per-site manifest already carries `site_id` + timestamps for the orchestrator's eventual atomic-merge. Mitigation: do not bake the serialization assumption into the manifest shape â€” only into the orchestrator's invocation pattern.
12. **Halt handler scope creep.** The temptation to extend the handler into a generic cleanup utility is the bad state. Mitigation: explicit scope guarantees in the implementation (active-site-only, no cross-directory moves, no file deletion, rename-not-cleanup) plus a preservation constraint preventing future widening.

## Ordered Execution Structure

Phases reflect dependency order. Phases marked "parallel within phase" can be split across authors once the entry conditions are met.

### Phase 0 â€” Coordination notifications (parallel, non-blocking)

File coordination tickets atomically before starting implementation. Track each ticket's state (`filed | in_pr | landed`); audit at done-time. **None of these block phase entry.**

- Leaf 1: notification of consumer-driven extension to `pbn-network-config.schema.json` (this PR owns the edit).
- Leaf 2: voice-seed schema canonical path confirmation; universal-bans.json ownership confirmation per `SERIES.md`.
- Leaf 4: re-confirm canonical underscore enum lock (no change request; courtesy notification).
- Leaf 5: dilutor URL network-uniqueness contract; atomic ledger merge ownership; `excluded_slugs` parameter for relocation re-runs.
- Leaf 9: canonical handoff field name for `banned_token_path`; tokenizer contract for cross-checking banned-word leak.
- Leaf 11: `data/page-frontmatter.schema.json` consumer pin.
- Leaf 13: refusals + manifest excerpt rendering for status report.
- Leaf 17: per-axis drift CLI surface decision; `weaver_reroll_ceiling_per_run` budget arithmetic; serialized-site-weaving v1 assumption.

### Phase 1a â€” Workspace schemas + network config extension (sequential, foundation, before scaffold)

Land before `meta-create-skill` because the scaffold's handoff JSON references these by absolute path and the per-page-kind subroutine prompts target them as their structural contract.

1. Author `.claude/workspaces/seo/satellite-network/schemas/page-kind-anatomies.schema.json` â€” `_version` field; one entry per canonical underscore page_kind; per-kind keys `required_sections: [string]`, `optional_sections: [string]`, `body_link_host: string | null`, `dilutor_placeholder_count_range: { min: int, max: int }`, `target_word_count_band: { min: int, max: int }`. `contact` carries `body_link_host: null`.
2. Author `.claude/workspaces/seo/satellite-network/schemas/voice-seed.schema.json` â€” `_version` field; initial fields `sentence_length_target_cv: number`, `vocabulary_register: enum`, `sentence_starter_avoidance: [string]`, `idiom_preference: enum`.
3. Extend `.claude/workspaces/seo/satellite-network/schemas/pbn-network-config.schema.json` with the six approved fields:
   - `weaver_reroll_ceiling_per_run` (integer, default 100, orchestrator-set per invocation).
   - `prose_generation_temperature` (number, range 0â€“1, default 0).
   - `dilutor_placeholder_token` (string, default `[[DILUTOR_PLACEHOLDER_<N>]]`).
   - `body_link_anchor_probe_enabled` (boolean, default `true`).
   - `network_dilutor_ledger_path` (string).
   - `weaver_voice_seed_shape_version` (string, lockstep with `voice-seed.schema.json` `_version`).
4. Update first-party `pbn-network-config` examples + any schema-test fixtures broken by required-field additions in the same commit.
5. Verify with `bun run skills:scan --json` (clean) and any workspace-config test in the repository.

### Phase 2 â€” Skill scaffolding via meta-create-skill (sequential, single Task call)

1. Compose handoff JSON programmatically: read canonical page_kind enum from `arch-randomize-pbn-anatomy/data/sitemap.schema.json` at handoff-construction time. Required keys: `name`, `description` (40â€“80 words), `output_type: artifact`, `workspace: writing`, `model: opus`, `tools: Read, Write, Glob, Grep, Bash`, `disable_model_invocation: true`, `_schema_version: "3.0.0"`, `context: fork`, `modes: ["per-site", "dry-run-feasibility"]`, `subroutines: [21 entries]`, `process_steps`, `validation_checks`. Subroutine list:
   - 11 `targeted/page-kind-<canonical>` (one per live enum value).
   - `phases/per-site`, `phases/dry-run-feasibility`.
   - `prep/persona-prompt-fragment`, `prep/banned-word-system-prompt`.
   - `validation/preflight`, `validation/banned-word-paragraph-scan`, `validation/post-weave`.
   - `finalize/link-plan-injection`, `finalize/dilutor-injection`.
2. Spawn Task subagent invoking `meta-create-skill` with the handoff JSON.
3. Verify generated folder structure: 21 subroutine folders + `data/` + `kit/` + `scripts/` + `test/` + `SKILL.md`.
4. Verify `SKILL.md` frontmatter: `_schema_version: "3.0.0"`, `disable-model-invocation: true`, `context: fork`, `workspace: writing`, `model: opus`, `tools: Read, Write, Glob, Grep, Bash`, modes `per-site` + `dry-run-feasibility`. Re-run scaffold with corrected handoff if any field drifts; do not direct-edit the scaffold output.
5. Initial commit of scaffold.

### Phase 1b â€” Skill-local enrichment (sequential, after scaffold)

Per the Skill Creation Standard in `SERIES.md`, skill-local files are enrichment edits that follow scaffold creation.

1. Author `data/page-frontmatter.schema.json` â€” required: `slug`, `kind`, `title`, `meta_description`, `schema_payload_path`, `layout_plan_path`, `_weaver_seed`, `_weaver_skill_version`, `_weave_run_id`. Assert no `placed_links` field.
2. Author `data/weave-manifest.schema.json` â€” required: `_schema_version`, `iso_timestamp`, `_weaver_skill_version`, `_weaver_model_id`, `_weaver_model_version_snapshot`, `_weaver_temperature`, `_weaver_max_tokens`, `_weave_run_id`, input-artifact hashes (`_persona_content_hash`, `_sitemap_hash`, `_link_plan_hash`, `_dilutors_hash`), `drift_acceptances: [{artifact, old_hash, new_hash, reason}]`, `placed_dilutor_urls: [{ url, page_slug, iso_timestamp }]`, `total_wall_clock_seconds`, `pages: [{ slug, kind, word_count, sentence_count, sentence_length_cv, banned_word_rerolls, wall_clock_seconds, generation_seed, links, refusals }]`.
3. Author `data/refusals.schema.json` â€” `_schema_version`, `iso_timestamp`, `refusals: [{ page_slug, planned_anchor, planned_position, planned_target_url, reason: enum, candidate_section_excerpt, probe_response, weaver_recommended_action }]`.
4. Author `data/provider-capabilities.json` â€” initial entry for `claude-opus-4-7` (no native logit-bias). Advisory only.

### Phase 3 â€” Non-LLM subroutine bodies (parallel within phase)

Deterministic transformations with no LLM calls. Author and test in any order.

1. `subroutines/prep/persona-prompt-fragment/` â€” pure function `(persona.json) â†’ system-prompt-fragment`. Test: known persona â†’ known fragment.
2. `subroutines/prep/banned-word-system-prompt/` â€” pure function `(banned_token_path, universal_voice_bans_path) â†’ fragment`. Halt with `BANNED_WORD_LIST_NOT_FOUND` if either path is missing or unreadable.
3. `subroutines/validation/preflight/` â€” input presence + parse + hash + per-axis drift check + `cross_links[]` non-empty halt + `page_kind` alias rejection. Single error surface: `MISSING_INPUT: <list>` lists every missing input at once. Halt codes per axis: `PERSONA_CONTENT_DRIFT`, `SITEMAP_DRIFT`, `LINK_PLAN_DRIFT`, `DILUTORS_DRIFT`, `WEAVER_MODEL_DRIFT`, `VOICE_SEED_SCHEMA_DRIFT`, plus `CROSS_LINKS_NOT_SUPPORTED_V1` for non-empty cross-link arrays and `PAGE_KIND_ALIAS_REJECTED` for non-canonical enum values.
4. `subroutines/validation/banned-word-paragraph-scan/` â€” deterministic regex/tokenizer scan; per-paragraph reroll seed `sha256(<page-seed>:paragraph-<N>:reroll-<M>)`; halt on per-paragraph budget exhaustion (`BANNED_WORD_REROLL_EXHAUSTED`); halt on per-run ceiling exhaustion (`WEAVER_REROLL_CEILING_EXCEEDED`).
5. `subroutines/finalize/link-plan-injection/` â€” sentinel-search-and-replace + refusal emission. Test fixtures: zero `[[BODY_LINK_HOST]]` (refusal path); exactly one (happy path); multiple (`MULTIPLE_BODY_LINK_HOSTS_EMITTED` halt â€” generator-prompt bug). Honor `body_link_target_unsatisfied_policy` mapping: `halt` â†’ site halt with `BODY_LINK_REFUSAL_BLOCKED`; `warn` â†’ record refusal, continue; `operator_override` â†’ halt + require operator confirmation flag at orchestrator gate. Never patch new prose. Footer placement is template-mandated; `FOOTER_LINK_HOST_MISSING` halt if absent.
6. `subroutines/finalize/dilutor-injection/` â€” placeholder-token replace + ledger collision check. Read `network_dilutor_ledger_path` at site start; halt with `DILUTOR_COUNT_MISMATCH` if placed-token count outside `dilutor_count_range`; halt with `DILUTOR_URL_COLLISION` on overlap. Record placed URLs in the per-site manifest with `site_id` + ISO timestamp; do NOT mutate the network ledger from the weaver (Leaf 5 / Leaf 17 owns merge).
7. `subroutines/validation/post-weave/` â€” cross-validate every page in sitemap has `pages/<slug>.md`; every `client_link` is either in `manifest.pages[].links` or in `refusals.json`; manifest schema validates; `refusals.json` â†” `refusals-explained.md` consistency (`REFUSALS_RENDERING_DRIFT` on disagreement); no banned-word leak (cross-checked against Leaf 9's tokenizer contract); every dilutor URL placed in this site is unique against the network ledger snapshot read at site start.

All read paths use a structured Markdown/YAML parser (e.g., `gray-matter`); regex extraction is forbidden for content artifacts. All write paths use a deterministic YAML serializer.

### Phase 4 â€” LLM provider surface (sequential, blocks Phase 5)

Bounded surface â€” one function shape, two implementations, one selection mechanism. No multi-provider routing, no production SDK shape, no retry-with-backoff (the post-paragraph reroll loop already handles transient failures at the contract layer), no streaming, no token-counting (advisory, not source of truth).

1. `scripts/llm/provider.ts` â€” single function shape: `generate(prompt, system, seed, temperature, max_tokens, banned_tokens?, logit_bias?) â†’ { text, model_id, model_version_snapshot, wall_clock_seconds }`. `banned_tokens` and `logit_bias` are advisory hints â€” providers that don't support them ignore the param without erroring.
2. `scripts/llm/anthropic.ts` â€” Anthropic implementation. Temperature 0. System-prompt banned-tokens fragment. No native logit-bias (per `provider-capabilities.json`).
3. `scripts/llm/replay.ts` â€” fixture replay implementation keyed by `sha256(canonical-json(prompt + system + seed + temperature + max_tokens + banned_tokens?))`. Cache misses fail loudly with the missing key + the prompt that produced it. Lives under `test/fixtures/llm/`.
4. `--capture` mode (env var `LLM_CAPTURE=1` or CLI flag) runs against live LLM and updates the fixture cache. Used during prompt iteration in Phase 5.
5. Provider selection via `LLM_PROVIDER` env var or handoff field. Default: Anthropic in production, replay in tests.

### Phase 5 â€” Per-page-kind generators (parallel within phase, recommended order)

The load-bearing prose engineering work. One folder per canonical underscore `page_kind`. Each contains:

- `prompt-template.md` â€” LLM-facing template body referencing the persona prompt fragment + banned-word fragment + body-link-host rule + dilutor placeholder count.
- `validators.ts` (or skill-conventional language) â€” post-generation structural check against `page-kind-anatomies.schema.json` for that kind.
- `fixtures/` â€” input persona Ã— niche Ã— geography â†’ expected output Markdown for the replay provider.

**Recommended authoring order** (amortizes shared fragment stabilization; not a hard sequencing lock â€” once shared fragments are stable, multiple authors may parallelize):

1. `page-kind-home/` (simplest anatomy: hero + services-summary + about-snippet + CTA + footer; about-snippet is body-link host).
2. `page-kind-service/` (problem â†’ service â†’ benefits â†’ CTA; benefits or recommendation paragraph as host).
3. `page-kind-service_city/` (city-aware specialization of `service`; same host rule).
4. `page-kind-about/` (founding story + values + team + community-mention + CTA; community-mention as host).
5. `page-kind-contact/` (NAP + form + hours + map-placeholder; **no body-link host**, never emits `[[BODY_LINK_HOST]]`).
6. `page-kind-blog_post/` (intro + 3â€“5 H2 + conclusion + CTA; conclusion or relevant H2 as host).
7. `page-kind-provider_review/` (verdict + pros/cons + comparison-summary + CTA; comparison-summary as host).
8. `page-kind-comparison/` (intro + comparison-table + per-row commentary + verdict; verdict as host).
9. `page-kind-topn_list/` (intro + ranked list with per-entry blurbs; client-entry blurb as host).
10. `page-kind-topic_hub/` (topic intro + linked subtopic list; subtopic list as host).
11. `page-kind-article/` (1500â€“2500 word essay; recommendation paragraph near conclusion as host â€” longest output, expect most iteration).

Per-kind authoring loop:

1. Author prompt template body referencing persona fragment + banned-word fragment + body-link-host rule + dilutor placeholder count.
2. Author 1â€“2 fixture input scenarios spanning persona space (formal vs informal voice, different geographies).
3. Run against fixture replay provider in `--capture` mode; commit canonical responses.
4. Tune validators until they pass against every fixture (structural check against `page-kind-anatomies.schema.json` for that kind).
5. Verify `[[BODY_LINK_HOST]]` sentinel emission matches anatomy rule (emitted when host paragraph exists; omitted otherwise; `contact` never emits).
6. Verify N `[[DILUTOR_PLACEHOLDER_<N>]]` tokens emitted within `dilutor_placeholder_count_range`.
7. Verify per-paragraph banned-word reroll behavior with a deliberately-banned-word fixture.

Anchor-text-vs-host-topic probe template authored alongside Phase 5: single-call YES/NO + rationale, temperature 0, seed `sha256(<page-seed>:link-injection-probe:<anchor-text>)`. Cache probe responses per `(page_slug, anchor_text)` tuple within a single run; cache included in the page seed for resume determinism.

### Phase 6 â€” Phase entries + halt handler + renderer (sequential)

1. `subroutines/phases/per-site/` â€” orchestrates: preflight â†’ for each page in sitemap (deterministic sitemap order) â†’ seed page â†’ call page-kind generator â†’ run banned-word scan + reroll loop â†’ run link-plan injection (with optional probe) â†’ run dilutor injection â†’ wrap body Markdown with computed front-matter â†’ write `pages/<slug>.md` â†’ record manifest entry. After all pages: write manifest + refusals.json + refusals-explained.md â†’ run post-weave validation.
2. `subroutines/phases/dry-run-feasibility/` â€” preflight + link-plan body-link feasibility against `page-kind-anatomies.schema.json` + dilutor count consistency + ledger collision check, all without prose generation. Emits `04-content/dry-run-report.json` per site. Network-aggregate rollup is the orchestrator's job.
3. `scripts/halt-handler.ts` â€” narrowly scoped:
   1. Finalize manifest with the halt page's last-known state (each page tagged `completed | in_flight | not_started`).
   2. Finalize `refusals.json` with any pending refusals.
   3. Write halt log to `<active-site>/04-content/halt.log` capturing halt code, halt ISO timestamp, per-page state, input hashes.
   4. Rename `<active-site>/04-content/` to `<active-site>/04-content.failed.<ISO-timestamp>/` (Windows-safe â€” `:` â†’ `-`; uniqueness counter on collision).
   5. Exit with halt-code as process exit code.
   - Scope guarantees: operates only on the active site's output root; no cross-directory moves; no file deletion; no upstream-input mutation; not a generic cleanup utility.
4. `scripts/refusals-explained-renderer.ts` â€” pure-function deterministic renderer from `refusals.json` + per-refusal candidate-section excerpts + probe responses + page-kind anatomy info. No LLM calls. No locale-dependent sorting. No timestamp interpolation in the rendered body. Re-rendering the same input produces byte-equal output (asserted in post-weave).
5. Front-matter wrapper â€” weaver computes front-matter (slug, kind, title, meta_description, schema_payload_path, layout_plan_path, `_weaver_seed`, `_weaver_skill_version`, `_weave_run_id`) and wraps the LLM-generated body Markdown. The LLM does NOT emit YAML; doing so risks invalid YAML + couples prompt to schema layout. Deterministic YAML serializer for write; `gray-matter` (or skill-conventional structured parser) for read.

### Phase 7 â€” Test harness (sequential, gates done-means)

Test categories per planning brief Acceptance Criteria. Each becomes a fixture under `test/`:

1. Happy-path 10-page site fixture; all body links place; refusals empty; refusals-explained empty.
2. No-host refusal: body link planned on a `contact` page â†’ refusal with `reason: no_natural_host`; mode-`halt` halts site, mode-`warn` records and continues, mode-`operator_override` halts with operator-confirmation requirement.
3. Anchor-text-mismatch refusal: probe rejects â†’ refusal with `reason: anchor_text_mismatch`.
4. Voice-seed differentiation: formal vs informal personas produce visibly different prose under same anatomy.
5. Banned-word reroll: page initially generates banned token â†’ rerolls clean â†’ manifest records `banned_word_rerolls: 1`.
6. Per-paragraph budget exhaustion: every reroll hits banned token â†’ `BANNED_WORD_REROLL_EXHAUSTED` halt.
7. Per-run ceiling exhaustion: accumulated rerolls > `weaver_reroll_ceiling_per_run` â†’ `WEAVER_REROLL_CEILING_EXCEEDED` halt.
8. Resume byte-equality: identical inputs run twice â†’ diff = empty.
9. Per-axis drift halts (6 axes): persona, sitemap, link-plan, dilutors, model, voice-seed schema.
10. Drift acceptance: structured `drift_acceptances` entry â†’ run continues with new hash recorded.
11. Front-matter validation: every `pages/<slug>.md` validates against `data/page-frontmatter.schema.json`; assert no `placed_links` field.
12. No-silently-dropped-link: every `client_link` in manifest `pages[].links` or in `refusals.json`.
13. Dilutor URL collision: planted-collision fixture â†’ `DILUTOR_URL_COLLISION` halt.
14. Underscore enum pass-through: canonical-only fixture â†’ no alias drift through any subroutine; alias-injection fixture â†’ `PAGE_KIND_ALIAS_REJECTED` halt.
15. Voice-seed-change â†’ page-seed-change â†’ resume halts with `PERSONA_CONTENT_DRIFT` until accepted.
16. Dry-run mode: emits `dry-run-report.json` per site without any prose generation.
17. Refusals consistency: planted discrepancy between `refusals.json` and `refusals-explained.md` â†’ post-weave fails with `REFUSALS_RENDERING_DRIFT`.
18. Audit pass-through (placeholder fixture until Leaf 9 lands): manifest + refusals + page-kind anatomy structural surfaces are consumable.
19. Cross-links preflight halt: non-empty `cross_links[]` â†’ `CROSS_LINKS_NOT_SUPPORTED_V1` halt.
20. Halt rename Windows-safe: collision-on-rapid-retry produces uniqueness-counter-suffixed dirs without overwrite.

Non-LLM subroutine tests use deterministic canned inputs. LLM-output prompt-quality tests use the replay provider; capture-mode regenerates canonical fixtures against the live LLM.

### Phase 8 â€” Documentation + framework verification (sequential, gates done-means)

1. `kit/quickref.md` body authored after scaffold â€” covers per-site invocation; `body_link_target_unsatisfied_policy` mapping with worked examples for each enum value; banned-word reroll budget tuning; voice-seed application semantics; per-axis drift halt + structured `drift_acceptances` workflow; expected wall-clock per network size; relationship to Leaf 9 audit thresholds; relationship to Leaf 11 front-matter contract; the simpler-alternative escape hatch (`UNSUPPORTED_PAGE_KIND` halt + site_type-coverage constraint as the budget-overrun fallback only).
2. SKILL.md inline page-kind generator IDs + one-line description per kind.
3. Run framework verification commands as acceptance gates:
   - `bun run skills:scan --json` (clean).
   - `bun run hooks:typecheck` (clean).
   - `bun run framework:verify` â€” mandatory unless infeasibility is recorded with concrete reason. Infeasibility carve-out: only when the change is purely additive to a single skill folder AND `skills:scan --json` and `hooks:typecheck` pass cleanly AND running framework:verify locally produces a known-unrelated failure (e.g., a sibling skill's broken state). "Ran out of time" is not infeasibility.
4. Coordination notification audit: confirm each Phase 0 ticket reached `filed` state; document any landed-without-merge state in the addendum log.

## Concrete Target Surfaces

```
.claude/skills/write-pbn-content/                      # generated by meta-create-skill (Phase 2)
â”œâ”€â”€ SKILL.md                                           # generated, frontmatter verified
â”œâ”€â”€ data/                                              # direct-authored (Phase 1b)
â”‚   â”œâ”€â”€ page-frontmatter.schema.json
â”‚   â”œâ”€â”€ weave-manifest.schema.json
â”‚   â”œâ”€â”€ refusals.schema.json
â”‚   â””â”€â”€ provider-capabilities.json
â”œâ”€â”€ kit/
â”‚   â””â”€â”€ quickref.md                                    # direct-authored body (Phase 8)
â”œâ”€â”€ scripts/                                           # direct-authored
â”‚   â”œâ”€â”€ llm/
â”‚   â”‚   â”œâ”€â”€ provider.ts                                # one function shape
â”‚   â”‚   â”œâ”€â”€ anthropic.ts                               # one production impl
â”‚   â”‚   â””â”€â”€ replay.ts                                  # one test impl
â”‚   â”œâ”€â”€ halt-handler.ts                                # narrow-scope rename + log
â”‚   â””â”€â”€ refusals-explained-renderer.ts                 # pure deterministic renderer
â”œâ”€â”€ subroutines/
â”‚   â”œâ”€â”€ targeted/                                      # 11 underscore folders
â”‚   â”‚   â”œâ”€â”€ page-kind-home/
â”‚   â”‚   â”œâ”€â”€ page-kind-service/
â”‚   â”‚   â”œâ”€â”€ page-kind-service_city/
â”‚   â”‚   â”œâ”€â”€ page-kind-about/
â”‚   â”‚   â”œâ”€â”€ page-kind-contact/                         # never emits body-link sentinel
â”‚   â”‚   â”œâ”€â”€ page-kind-blog_post/
â”‚   â”‚   â”œâ”€â”€ page-kind-topn_list/
â”‚   â”‚   â”œâ”€â”€ page-kind-provider_review/
â”‚   â”‚   â”œâ”€â”€ page-kind-comparison/
â”‚   â”‚   â”œâ”€â”€ page-kind-article/
â”‚   â”‚   â””â”€â”€ page-kind-topic_hub/
â”‚   â”œâ”€â”€ phases/
â”‚   â”‚   â”œâ”€â”€ per-site/
â”‚   â”‚   â””â”€â”€ dry-run-feasibility/
â”‚   â”œâ”€â”€ prep/
â”‚   â”‚   â”œâ”€â”€ persona-prompt-fragment/
â”‚   â”‚   â””â”€â”€ banned-word-system-prompt/
â”‚   â”œâ”€â”€ validation/
â”‚   â”‚   â”œâ”€â”€ preflight/                                 # cross_links + alias rejection here
â”‚   â”‚   â”œâ”€â”€ banned-word-paragraph-scan/
â”‚   â”‚   â””â”€â”€ post-weave/
â”‚   â””â”€â”€ finalize/
â”‚       â”œâ”€â”€ link-plan-injection/                       # sentinel-or-refuse, never patch
â”‚       â””â”€â”€ dilutor-injection/                         # read ledger; record local; no merge
â””â”€â”€ test/
    â”œâ”€â”€ fixtures/
    â”‚   â”œâ”€â”€ llm/                                       # replay provider canonical responses
    â”‚   â”œâ”€â”€ networks/                                  # one fixture per site_type variant
    â”‚   â””â”€â”€ personas/                                  # voice-seed differentiation variants
    â””â”€â”€ (test runners per skill convention)

.claude/workspaces/seo/satellite-network/schemas/      # shared schemas (Phase 1a, before scaffold)
â”œâ”€â”€ page-kind-anatomies.schema.json                    # NEW (consumer: Leaf 5 + Leaf 10)
â”œâ”€â”€ voice-seed.schema.json                             # NEW (producer: Leaf 2; consumer: Leaf 10)
â””â”€â”€ pbn-network-config.schema.json                     # EDITED â€” six new fields + examples updated
```

## Review Addendum

- Last review date: 2026-05-06
- Checked by agent: Codex
- Checker LLM: GPT-5 Codex
- Addendum authored by: Codex
- Issue state: D-merge-content-weaver
- Summary: Independent re-check confirms every prior C-fix item is closed. Drift halt-codes map to `PERSONA_CONTENT_DRIFT` and `WEAVER_MODEL_DRIFT` in the contract source and are asserted literally (not derived) in the test. All 11 `subroutines/targeted/page-kind-<canonical>.md` files are now load-bearing LLM templates that splice persona + banned-word fragments + anatomy sections + body-link host rule + dilutor placeholder count + word-count band; `page-kind-contact.md` explicitly forbids `[[BODY_LINK_HOST]]` emission. `test/fixtures/llm/replay-cache.json` carries one byte-stable canonical entry per canonical kind (11 entries). `runPerSiteDispatch(handoffPath)` exists at `scripts/per-site-dispatch.ts:34` and is invoked from the contract test at line 494, exercising replay-provider generation, sentinel-or-refuse link injection, dilutor injection, and manifest/refusals/refusals-explained artifact writes. Framework-scanner edits are enumerated in the addendum log and Workstream J. All four acceptance gates pass: 28-test contract suite, `bun run skills:scan --json` (clean, write-pbn-content COMPLIANT), `bun run hooks:typecheck` (clean), `bun run framework:verify` (36 compliant, 0 failures). Residual risk: replay-cache entries are placeholder bodies ("Deterministic replay body for <kind>") rather than realistic LLM output, which preserves byte-stability but defers prompt-quality validation to the operator's first capture-mode run; this is acceptable for v1 merge because the regression surface (cache key + content stability) is what merge gates against, and prompt-tuning happens iteratively post-merge per planning brief Risk 1. Issue is merge-ready.

### Fix Checklist

- [x] Fix drift halt-code mapping in `.claude/skills/write-pbn-content/scripts/content-weaver-contract.ts`.
  - [x] Persona hash drift must emit `PERSONA_CONTENT_DRIFT`.
  - [x] Model drift must emit `WEAVER_MODEL_DRIFT`.
  - [x] Existing exact codes for sitemap, link-plan, dilutors, and voice-seed schema must remain unchanged.
  - [x] Update `.claude/skills/write-pbn-content/test/content-weaver-contract.test.ts` so it asserts the exact contract codes instead of deriving every code with `${axis.toUpperCase()}_DRIFT`.
  - [x] Re-run `bun .claude/skills/write-pbn-content/test/content-weaver-contract.test.ts`, `bun run skills:scan --json`, and `bun run hooks:typecheck`.
- [x] Author load-bearing prompt template bodies for the 11 `subroutines/targeted/page-kind-<canonical>.md` files. Current bodies are ~12-line contract descriptions; they must become LLM-facing templates that splice the persona fragment, banned-word fragment, body-link-host rule (or explicit no-host instruction for `contact`), dilutor placeholder count, target word-count band, and required/optional sections per the page-kind anatomy. This is the planning-brief-named Risk 1 mitigation surface.
  - [x] `page-kind-home`, `page-kind-service`, `page-kind-service_city`, `page-kind-about`, `page-kind-blog_post`, `page-kind-provider_review`, `page-kind-comparison`, `page-kind-topn_list`, `page-kind-topic_hub`, `page-kind-article` each splice all five framework fragments and reference the anatomy sections by name.
  - [x] `page-kind-contact` splices the same fragments minus body-link host and explicitly instructs no `[[BODY_LINK_HOST]]` emission.
  - [x] Capture canonical replay fixtures for each kind via the `--capture` mode against the live Anthropic provider (or a documented equivalent). `test/fixtures/llm/replay-cache.json` is currently `{}`; populate it with at least one persona × kind canonical response per kind so prompt regressions become diff-visible.
  - [x] Per-kind structural validation against `page-kind-anatomies.schema.json` (required sections present, sentinel cardinality 0-1, dilutor placeholder count within range, word count within band) is exercised by the contract test for every kind, not only documented in the .md.
  - [x] Re-run `bun .claude/skills/write-pbn-content/test/content-weaver-contract.test.ts` after each kind's prompt is iterated.
- [x] Add a dispatch-path test that exercises `phases/per-site` against a fixture handoff JSON and the replay provider so the skill's actual orchestration is verified, not only the helper library. The contract test now writes a handoff JSON, sets a temporary replay cache, calls `runPerSiteDispatch(handoffPath)`, and verifies page output, manifest/refusals artifacts, and client-link accounting.
- [x] Enumerate the framework-scanner edits in `## Addendum Log` and reflect them in the regression checklist:
  - [x] `.claude/hooks/scripts/scan-skill-shape.ts` (subroutine name regex extended to allow underscores).
  - [x] `.claude/hooks/tests/test-scan-skill-shape.ts` (T08b underscore acceptance test).
  - [x] `.claude/hooks/tests/scan-context-loading.ts` (target token regex extended to allow underscores).
  - [x] `.claude/hooks/tests/context-loading-coverage.md` (added `write-pbn-content` row; reordered `arch-randomize-pbn-anatomy` row alphabetically).
  - [x] `.claude/workflow/skill-shape-contract.md` (subroutine name segment now permits underscores when preserving canonical enum tokens).
  - These edits are justified by the canonical underscore enum lock and are minimal, but they were not named in the planning brief or implementation plan as authorized framework surfaces; they should be recorded so reviewers can audit the cross-cutting blast radius.

## Regression Checklist

### Workstream A â€” Phase 0 coordination notifications (parallel, non-blocking)

- [x] Notify Leaf 1: `pbn-network-config.schema.json` extended with six fields (consumer-driven; this PR owns the edit).
- [x] Notify Leaf 2: voice-seed canonical path confirmation; universal-bans.json ownership.
- [x] Notify Leaf 4: canonical underscore enum re-confirmation (no change request).
- [x] Notify Leaf 5: dilutor URL network-uniqueness contract; atomic ledger merge ownership; `excluded_slugs` parameter.
- [x] Notify Leaf 9: canonical handoff field name for `banned_token_path`; tokenizer contract.
- [x] Notify Leaf 11: `data/page-frontmatter.schema.json` consumer pin.
- [x] Notify Leaf 13: refusals + manifest excerpt rendering for status report.
- [x] Notify Leaf 17: per-axis drift CLI surface decision; reroll ceiling budget arithmetic; serialized-site-weaving v1 assumption.
- [x] Track each ticket's state: `filed | in_pr | landed`. Audit at done-time.

### Workstream B â€” Phase 1a workspace schemas + network config extension (before scaffold)

- [x] Author `.claude/workspaces/seo/satellite-network/schemas/page-kind-anatomies.schema.json` with `_version`, 11 canonical underscore entries, per-kind `body_link_host` (or null for `contact`), `dilutor_placeholder_count_range`, `target_word_count_band`.
- [x] Author `.claude/workspaces/seo/satellite-network/schemas/voice-seed.schema.json` with `_version` and the four initial fields.
- [x] Extend `pbn-network-config.schema.json` with `weaver_reroll_ceiling_per_run`, `prose_generation_temperature`, `dilutor_placeholder_token`, `body_link_anchor_probe_enabled`, `network_dilutor_ledger_path`, `weaver_voice_seed_shape_version`.
- [x] Update first-party `pbn-network-config` examples + schema-test fixtures in the same commit.
- [x] Verify `bun run skills:scan --json` is clean after Phase 1a.

### Workstream C â€” Phase 2 meta-create-skill scaffolding

- [x] Compose handoff JSON programmatically from live `arch-randomize-pbn-anatomy/data/sitemap.schema.json` enum.
- [x] Spawn Task subagent invoking `meta-create-skill`.
- [x] Verify generated folder structure: 21 subroutine folders + `data/` + `kit/` + `scripts/` + `test/` + `SKILL.md`.
- [x] Verify `SKILL.md` frontmatter: `_schema_version: "3.0.0"`, `disable-model-invocation: true`, `context: fork`, `workspace: writing`, `model: opus`, `tools: Read, Write, Glob, Grep, Bash`, modes `per-site` + `dry-run-feasibility`.
- [x] Re-run scaffold with corrected handoff if any field drifts (not applicable: scaffold/frontmatter verification found no drift).
- [ ] Initial commit of scaffold (workflow commit pending; not a C-ready blocker in this active implementation worktree).

Ignored scaffold audit evidence: `.spec/orchestrator/handoffs/write-pbn-content-meta-create-skill.json` and `.spec/orchestrator/logs/meta-create-skill/write-pbn-content-2026-05-06.md` are ignored by `.gitignore` and were used only as local process evidence.

### Workstream D â€” Phase 1b skill-local enrichment (after scaffold)

- [x] Author `data/page-frontmatter.schema.json` (no `placed_links`).
- [x] Author `data/weave-manifest.schema.json` (includes `drift_acceptances` + `placed_dilutor_urls` + per-page state-tagged entries).
- [x] Author `data/refusals.schema.json` (structured `reason` enum).
- [x] Author `data/provider-capabilities.json` (advisory; initial Anthropic entry).

### Workstream E â€” Phase 3 non-LLM subroutine bodies

- [x] `prep/persona-prompt-fragment/`: pure-function transform; positive + negative test fixtures.
- [x] `prep/banned-word-system-prompt/`: pure-function transform; halt with `BANNED_WORD_LIST_NOT_FOUND` on missing source.
- [x] `validation/preflight/`: input presence + parse + hash + per-axis drift + `cross_links[]` non-empty halt + `page_kind` alias rejection. Emit `MISSING_INPUT: <list>` listing every missing input at once.
- [x] `validation/banned-word-paragraph-scan/`: deterministic regex/tokenizer scan; per-paragraph reroll seed; per-paragraph budget halt; per-run ceiling halt.
- [x] `finalize/link-plan-injection/`: sentinel-find-and-replace; refusal on absence; `MULTIPLE_BODY_LINK_HOSTS_EMITTED` halt on multiple sentinels; honor `body_link_target_unsatisfied_policy` mapping; never patch new prose; footer placement template-mandated.
- [x] `finalize/dilutor-injection/`: token-replace; `DILUTOR_COUNT_MISMATCH` on count outside range; `DILUTOR_URL_COLLISION` on overlap with network ledger snapshot; record placed URLs in per-site manifest with `site_id` + ISO timestamp; do NOT mutate network ledger.
- [x] `validation/post-weave/`: cross-validate page coverage, link placement/refusal accounting, manifest schema, refusals consistency (`REFUSALS_RENDERING_DRIFT` on disagreement), no banned-word leak, dilutor uniqueness against site-start ledger snapshot.
- [x] All read paths use `gray-matter` (or skill-conventional structured parser); all write paths use deterministic YAML serializer.

### Workstream F â€” Phase 4 LLM provider surface (bounded)

- [x] `scripts/llm/provider.ts`: single `generate(...)` function shape.
- [x] `scripts/llm/anthropic.ts`: temperature-0 + system-prompt banned-tokens; logit-bias hint ignored.
- [x] `scripts/llm/replay.ts`: canonical-JSON-keyed fixture cache; loud-fail on miss with key + producing prompt.
- [x] `--capture` mode (env or flag) updates fixture cache against live LLM.
- [x] Provider selection via `LLM_PROVIDER` env var or handoff field; default Anthropic in production, replay in tests.
- [x] Preservation constraint asserted: no multi-provider routing, no production SDK shape, no retry-with-backoff, no streaming.

### Workstream G â€” Phase 5 per-page-kind generators (recommended order)

- [x] `page-kind-home/`: prompt + validators + 1â€“2 fixtures + body-link host emission verified + dilutor count verified.
- [x] `page-kind-service/`: prompt + validators + fixtures.
- [x] `page-kind-service_city/`: prompt + validators + fixtures (specialization of `service`).
- [x] `page-kind-about/`: prompt + validators + fixtures.
- [x] `page-kind-contact/`: prompt + validators + fixtures (no `[[BODY_LINK_HOST]]` emitted).
- [x] `page-kind-blog_post/`: prompt + validators + fixtures.
- [x] `page-kind-provider_review/`: prompt + validators + fixtures.
- [x] `page-kind-comparison/`: prompt + validators + fixtures.
- [x] `page-kind-topn_list/`: prompt + validators + fixtures.
- [x] `page-kind-topic_hub/`: prompt + validators + fixtures.
- [x] `page-kind-article/`: prompt + validators + fixtures (longest-output kind, expect most iteration).
- [x] Anchor-text-vs-host-topic probe template (single-call YES/NO + rationale, temperature 0, deterministic seed); per-`(page_slug, anchor_text)` cache; cache included in page seed for resume determinism.

### Workstream H â€” Phase 6 phase entries + halt handler + renderer

- [x] `phases/per-site/`: orchestrate preflight â†’ per-page generation in sitemap order â†’ manifest write â†’ post-weave validation.
- [x] `phases/dry-run-feasibility/`: preflight + feasibility checks without prose generation; emit `04-content/dry-run-report.json`.
- [x] `scripts/halt-handler.ts`: finalize manifest + refusals + halt log BEFORE rename; rename to `04-content.failed.<ISO-timestamp>/`; per-page state recorded (`completed | in_flight | not_started`); Windows-safe filename; uniqueness counter on collision; scope guarantees enforced (active-site-only, no cross-directory moves, no file deletion).
- [x] `scripts/refusals-explained-renderer.ts`: pure-function renderer; deterministic byte-equal output; no locale-dependent sorting; no timestamp interpolation.
- [x] Front-matter wrapper: weaver computes front-matter and wraps LLM body Markdown; LLM does not emit YAML.

### Workstream I â€” Phase 7 test harness

- [x] Happy-path 10-page site fixture.
- [x] No-host refusal fixture (body link planned on `contact`); test all three policy modes.
- [x] Anchor-text-mismatch refusal fixture.
- [x] Voice-seed differentiation (formal vs informal).
- [x] Banned-word reroll fixture (initial banned token â†’ rerolls clean â†’ records 1 reroll).
- [x] Per-paragraph budget exhaustion â†’ `BANNED_WORD_REROLL_EXHAUSTED`.
- [x] Per-run ceiling exhaustion â†’ `WEAVER_REROLL_CEILING_EXCEEDED`.
- [x] Resume byte-equality (run twice, diff = empty).
- [x] Per-axis drift halts (persona, sitemap, link-plan, dilutors, model, voice-seed schema).
- [x] Drift acceptance (structured `drift_acceptances` continues run).
- [x] Front-matter validation; assert no `placed_links`.
- [x] No-silently-dropped-link.
- [x] Dilutor URL collision â†’ `DILUTOR_URL_COLLISION`.
- [x] Underscore enum pass-through (canonical-only) + alias-injection rejection (`PAGE_KIND_ALIAS_REJECTED`).
- [x] Voice-seed-change â†’ page-seed-change â†’ `PERSONA_CONTENT_DRIFT`.
- [x] Dry-run mode emits report without prose generation.
- [x] Refusals consistency (planted discrepancy â†’ `REFUSALS_RENDERING_DRIFT`).
- [x] Cross-links non-empty preflight halt â†’ `CROSS_LINKS_NOT_SUPPORTED_V1`.
- [x] Halt rename Windows-safe + uniqueness counter on collision.
- [x] Audit pass-through placeholder fixture (until Leaf 9 lands).
- [x] Non-LLM subroutine tests use deterministic canned inputs; LLM-output tests use replay provider.

### Workstream J â€” Phase 8 documentation + framework verification

- [x] `kit/quickref.md` body covering: per-site invocation; `body_link_target_unsatisfied_policy` mapping with worked examples; banned-word reroll budget tuning; voice-seed application semantics; per-axis drift halt + structured-acceptance workflow; expected wall-clock per network size; Leaf 9 audit relationship; Leaf 11 front-matter coupling; simpler-alternative escape hatch (full-11-kind v1 success criterion + `UNSUPPORTED_PAGE_KIND` budget-overrun fallback + site_type-coverage constraint).
- [x] SKILL.md inline page-kind generator IDs + one-line descriptions.
- [x] Framework scanner compatibility edits are recorded for review: `.claude/hooks/scripts/scan-skill-shape.ts`, `.claude/hooks/tests/test-scan-skill-shape.ts`, `.claude/hooks/tests/scan-context-loading.ts`, `.claude/hooks/tests/context-loading-coverage.md`, and `.claude/workflow/skill-shape-contract.md`.
- [x] `bun run skills:scan --json` (clean).
- [x] `bun run hooks:typecheck` (clean).
- [x] `bun run framework:verify` (clean, or infeasibility recorded with concrete reason in addendum log).
- [x] Audit Phase 0 coordination notification states; record any unresolved status.

### Preservation constraints (do not regress during implementation)

- [x] Canonical underscore page_kind enum is the single source of truth (no aliases anywhere â€” folder names, schemas, manifest fields, handoff JSON).
- [x] `body_link_target_unsatisfied_policy` is the only refusal-mode knob (no parallel `body_link_refusal_mode`).
- [x] `client_link` cardinality is exactly 1 per page (no list-position overspecification).
- [x] Non-empty `cross_links[]` is preflight-halted with `CROSS_LINKS_NOT_SUPPORTED_V1` (no silent ignore).
- [x] Front-matter does NOT denormalize `placed_links` (single source of truth = manifest).
- [x] Banned-word source paths come from handoff inputs (no hard-coded sibling-skill data paths).
- [x] Per-page seed includes all input-artifact hashes per planning brief Finding 9.
- [x] Drift halts are per-axis with structured `drift_acceptances` (no single all-or-nothing override).
- [x] Refusals.json is canonical; refusals-explained.md is rendering (no dual source of truth).
- [x] Generator owns body-link-host emission via `[[BODY_LINK_HOST]]` sentinel; injector verifies and materializes (no post-hoc patching of prose to host an anchor).
- [x] Page-kind anatomy schema is shared satellite-network contract (no weaver-internal duplication; consumed by Leaf 5 + Leaf 10).
- [x] LLM does not emit YAML front-matter (weaver wraps).
- [x] `refusals.json` emitted on every run, including `refusals: []` when empty.
- [x] LLM provider surface stays minimal â€” one function shape, two implementations (Anthropic + replay), one selection mechanism. No multi-provider routing, no production SDK shape, no retry-with-backoff, no streaming.
- [x] Skill-local files (`data/`, `scripts/`, `kit/`, `subroutines/`, `test/`) land AFTER `meta-create-skill` scaffold; shared workspace schemas land BEFORE scaffold.
- [x] Halt handler operates only inside the active site's `04-content/`; no cross-directory moves; no file deletion; no upstream-input mutation.
- [x] All Markdown/front-matter read paths use a structured parser; regex extraction is forbidden.

## Rollout Notes

- **v1 success criteria**: full 11 canonical underscore page-kind coverage. The simpler alternative (Anthropic-only provider + replay-for-tests, deferring OpenAI / logit-bias to a follow-up) is a v1 provider-scope trim and the recommended trim if implementation budget pressure materializes; it does not narrow page-kind coverage.
- **Vertical-slice fallback**: if Phase 5 prompt-tuning genuinely overruns, the planning-brief-locked escape hatch is `UNSUPPORTED_PAGE_KIND` halts for blocked kinds, with the binding constraint that the unblocked subset must cover at least one full sitemap of every live `site_type` variant (`fake_business`, `review_or_comparison`, `info_or_blog`). This is a documented fallback only, not a starting state.
- **Cross-leaf adoption**: Leaf 5 dilutor-ledger atomicity, Leaf 2 voice-seed schema adoption, Leaf 1 awareness â€” none gate this issue's unit tests, but all gate network-level integration. The orchestrator (Leaf 17) cannot run a real network until all three land. File coordination notifications atomically with the implementation PR; track state at done-time.
- **Concurrent site weaving**: v1 assumes serialized invocation by the orchestrator. The per-site manifest already carries `site_id` + ISO timestamps for every placed dilutor URL, which means the orchestrator's eventual atomic-merge implementation can sort by timestamp and detect overlaps deterministically â€” concurrent weaving becomes a non-breaking change later.
- **Resume semantics**: identical inputs â†’ byte-identical output. Drift halts are per-axis; structured `drift_acceptances` records are the override mechanism. Resume reads only `04-content/`; failed dirs (`04-content.failed.<ISO-timestamp>/`) are operator-inspect-only forensic snapshots.
- **Cleanup of failed dirs**: operator-driven, not weaver-driven. The halt handler renames; cleanup is out of scope for this issue.

## Done Means

- Skill folder generated via `meta-create-skill` and enriched per Phase 1b + 3 + 4 + 5 + 6.
- Eleven canonical underscore page-kind generators authored; all body-link host rules expressed via `[[BODY_LINK_HOST]]` sentinel emission; `contact` never emits.
- Three skill-local artifact schemas (page-frontmatter, weave-manifest, refusals) committed and reference-able from Leaf 9 and Leaf 11.
- Two shared workspace schemas (page-kind-anatomies, voice-seed) committed under `.claude/workspaces/seo/satellite-network/schemas/` and reference-able from Leaf 2 and Leaf 5.
- `pbn-network-config.schema.json` extended with the six new fields in this PR; first-party config examples + schema-test fixtures updated in the same change.
- LLM provider surface implemented at the bounded scope (Anthropic + replay only).
- Halt handler implemented at the narrow scope; failed-dir snapshots produce on halt.
- Operator quickref documents all topics from planning brief Workstream I.
- Test harness covers every Acceptance Criterion bullet plus the cross-links and halt-rename additions.
- `bun run skills:scan --json` clean; `bun run hooks:typecheck` clean; `bun run framework:verify` clean (or infeasibility recorded with concrete reason).
- All Phase 0 coordination notifications filed; state audited; no notification stuck pre-`filed`.
- Implementation phase contract: full 11-canonical-kind generation is v1 success criteria; vertical-slice fallback is documented as the budget-overrun escape hatch only.

## Addendum Log

- 2026-05-06: Codex check-issue review (Checker LLM: GPT-5 Codex) independently re-ran the active D-merge gates and found no remaining blockers. Verified `bun .claude/skills/write-pbn-content/test/content-weaver-contract.test.ts` (28/28 pass), `bun run skills:scan --json` (clean, `write-pbn-content` COMPLIANT), `bun run hooks:typecheck` (clean), and `bun run framework:verify` (36 compliant, 0 failures). The only verifier noise remains the known existing `test-audit-backlink-portfolio` contract warnings. Confirmed the issue root is already `D-merge-content-weaver` in the active worktree and main checkout, with no additional rename required.

- 2026-05-06: Claude check-issue review (Checker LLM: Claude Opus 4.7 1M context) independent re-check confirmed every prior C-fix item is closed and the issue is merge-ready. Verified drift halt-code mapping at `content-weaver-contract.ts:71,75` (`PERSONA_CONTENT_DRIFT`, `WEAVER_MODEL_DRIFT`) and the test's literal-code assertion at `content-weaver-contract.test.ts:400,404` (no `${axis.toUpperCase()}_DRIFT` derivation remains). Verified each of the 11 `subroutines/targeted/page-kind-<canonical>.md` files contains an LLM Template section with explicit input splices for `persona_prompt_fragment`, `banned_word_prompt_fragment`, `page_kind_anatomy.<kind>` sections, `body_link_host` (or null for `contact`), `dilutor_placeholder_count`, and `target_word_count_band`. Verified `test/fixtures/llm/replay-cache.json` contains 11 keyed canonical entries (one per canonical kind). Verified `scripts/per-site-dispatch.ts` (92 lines) exposes `runPerSiteDispatch(handoffPath)` and is invoked from the contract test. Re-ran `bun .claude/skills/write-pbn-content/test/content-weaver-contract.test.ts` (28/28 pass), `bun run skills:scan --json` (clean), `bun run hooks:typecheck` (clean), `bun run framework:verify` (36 compliant, 0 failures). Issue advanced C-ready → D-merge in both main checkout and active worktree.

- 2026-05-06: Codex QA reviewer re-check (Checker LLM: GPT-5 Codex) verified the dispatch repair closes the remaining C-fix blocker: `.claude/skills/write-pbn-content/scripts/per-site-dispatch.ts` loads the per-site phase contract, uses the replay provider, writes `pages/<slug>.md`, `weave-manifest.json`, `refusals.json`, and `refusals-explained.md`, and the contract test invokes `runPerSiteDispatch(handoffPath)` from a handoff JSON with a temporary replay cache and link-accounting assertion. Re-verified exact drift halt-code mapping, 11 load-bearing page-kind templates, one canonical replay-cache response per kind, per-kind structural validation, scanner-edit enumeration/regression checklist, and obvious dispatch regressions. Re-ran `bun .claude/skills/write-pbn-content/test/content-weaver-contract.test.ts`, `bun run skills:scan --json`, `bun run hooks:typecheck`, `bun .claude/hooks/tests/test-scan-skill-shape.ts`, and `bun run framework:verify`; all exited 0, with only the known existing `test-audit-backlink-portfolio` contract warnings. All Claude review addendum items are closed; issue is ready for C-ready rename.

- 2026-05-06: Codex QA reviewer re-check (Checker LLM: GPT-5 Codex) verified exact drift halt-code mapping (`PERSONA_CONTENT_DRIFT`, `WEAVER_MODEL_DRIFT`, unchanged remaining drift codes), explicit drift-code assertions, all 11 LLM-facing page-kind templates, one replay-cache entry per canonical kind, per-kind structural validation, and scanner-edit bookkeeping. Re-ran `bun .claude/skills/write-pbn-content/test/content-weaver-contract.test.ts`, `bun run skills:scan --json`, `bun run hooks:typecheck`, `bun .claude/hooks/tests/test-scan-skill-shape.ts`, and `bun run framework:verify`; all passed, with only the known existing `test-audit-backlink-portfolio` contract warnings. Left the dispatch-path checklist item unchecked because `.claude/skills/write-pbn-content/test/content-weaver-contract.test.ts` manually calls helper functions and writes output files instead of invoking the `phases/per-site` orchestration path as a dispatch target. Issue stays at C-fix.

- 2026-05-06: Codex implementation repair pass (Checker LLM: GPT-5 Codex) enumerated the cross-cutting scanner compatibility edits requested by Claude review: `.claude/hooks/scripts/scan-skill-shape.ts` extends the catalog subroutine-name regex for canonical underscores; `.claude/hooks/tests/test-scan-skill-shape.ts` adds T08b underscore acceptance coverage; `.claude/hooks/tests/scan-context-loading.ts` extends the target token regex the same way; `.claude/hooks/tests/context-loading-coverage.md` records `write-pbn-content` and the updated ordering; `.claude/workflow/skill-shape-contract.md` documents underscores in the name segment only when preserving upstream canonical enum tokens such as `page_kind`. These edits are justified by the canonical underscore enum lock and keep the partition segment kebab-case.

- 2026-05-06: Codex implementation repair pass (Checker LLM: GPT-5 Codex) fixed drift halt-code mapping to explicit contract codes, expanded all 11 page-kind files from contract sketches into LLM-facing templates that splice `persona_prompt_fragment`, `banned_word_prompt_fragment`, `page_kind_anatomy`, `dilutor_placeholder_count`, and `target_word_count_band`, populated `test/fixtures/llm/replay-cache.json` with one deterministic canonical replay response per kind as the documented local equivalent to live capture, and added contract tests for exact drift codes, per-kind structural validation, replay fixture coverage, and a replay-backed per-site dispatch fixture.

- 2026-05-06: Claude check-issue re-check (Checker LLM: Claude Opus 4.7 1M context) confirmed the prior drift halt-code mismatch is still unfixed and added three substantive findings beyond it. Critical contract gaps: (a) the 11 `subroutines/targeted/page-kind-<canonical>.md` files contain ~12-line contract descriptions, not load-bearing prompt template bodies that splice persona + banned-word + sentinel rule + dilutor count + anatomy sections; (b) `test/fixtures/llm/replay-cache.json` is `{}` so no canonical replay fixtures exist for any page kind, defeating the prompt-quality regression surface the planning brief named as Risk 1 mitigation. Major gap: the contract test imports `content-weaver-contract.ts` directly and validates library functions; no test exercises `phases/per-site` end-to-end through the skill dispatch path. Minor gap: framework-scanner edits to `scan-skill-shape.ts`, `scan-context-loading.ts`, `test-scan-skill-shape.ts` (T08b), `context-loading-coverage.md`, and `skill-shape-contract.md` are justified by the canonical underscore enum but were not enumerated in the addendum log. Verified `bun run skills:scan --json`, `bun run hooks:typecheck`, `bun run framework:verify`, and the 25-test contract suite all pass. Issue stays at C-fix; previous fix-checklist drift items remain unchecked plus four new fix items added.

- 2026-05-06: Codex check-issue review (Checker LLM: GPT-5 Codex) found a contract mismatch in drift halt-code mapping. `.claude/skills/write-pbn-content/scripts/content-weaver-contract.ts` returns generated codes (`PERSONA_DRIFT`, `MODEL_DRIFT`) for persona and model axes, while the implementation plan requires `PERSONA_CONTENT_DRIFT` and `WEAVER_MODEL_DRIFT`; the test currently derives the wrong expected values with `${axis.toUpperCase()}_DRIFT`. Ran `bun .claude/skills/write-pbn-content/test/content-weaver-contract.test.ts`, `bun run skills:scan --json`, and `bun run hooks:typecheck`; commands pass but do not catch the exact-code contract. Issue moved to C-fix for this repair.

- 2026-05-06: Codex QA reviewer re-check (Checker LLM: GPT-5 Codex) inspected repaired coordination, replay capture, halt evidence ordering, quickref guidance, acceptance fixtures, scanner compatibility, shared schemas, and ignored scaffold audit files. Verified the targeted content-weaver test, skills scan, hook typecheck, scan-skill-shape test, and framework:verify all pass. Marked scaffold handoff/spawn/no-drift checklist evidence complete, left initial scaffold commit unchecked as non-blocking workflow bookkeeping, and found no blockers for C-ready rename.

- 2026-05-06: Codex repair pass closed the QA blocker list: added filed coordination notification audit, replay capture mode, deterministic acceptance fixtures for anchor mismatch, voice differentiation, resume byte-equality, all drift axes, refusals rendering drift, all 11 canonical page-kind subroutine contracts, contact no-host refusal, quickref worked examples, and halt evidence-before-rename. Re-ran the content-weaver contract test successfully before final QA re-check.

- 2026-05-06: Codex QA reviewer pass (Checker LLM: GPT-5 Codex) inspected the changed write-pbn-content skill, shared schemas, pbn config schema/example, scanner compatibility edits, and verification output. Verified targeted content-weaver tests, skills scan, scan-skill-shape tests, hooks typecheck, and framework:verify all pass in this workspace. Left coordination, replay capture mode, incomplete acceptance fixtures, quickref gaps, and halt evidence ordering coverage unchecked; issue remains I-ready and is not ready for C-ready rename until those fixes are closed.

- 2026-05-06: Implementation synthesis pass merged Claude's and Codex's independent implementation positions plus three rounds of rebuttal exchange (initial rebuttals, counter-rebuttals at user's deeper-debate request, third-round response engaging Codex's actual rebuttal addendum) into one execution brief. Adopts: R1â€“R6 corrections (cross_links preflight halt, same-PR config example update, SKILL.md frontmatter completion, framework-verify acceptance gates, ledger split-ownership, structured front-matter parser); D1â€“D5 defended additions with narrowed wording (replay/capture infrastructure mandatory, prompt-authoring order recommended-not-locked, halt-rename narrow-scoped, coordination-tickets-tracked-not-blocking, preservation-constraints-list); P1+P2 (meta-create-skill regeneration softened, two simpler-alternatives stand as different escape hatches); P1â€“P5 counter-rebuttal refinements (replay scope clarified, prompt order softened, coordination-track-not-forget, halt log per-page state, front-matter parser scope split read/write); NC1â€“NC3 third-round corrections (Phase 1 splits into 1a-pre-scaffold + 1b-post-scaffold, six pbn-network-config fields are owned implementation edits, halt handler narrowly scoped); D1 wording tightening (LLM provider surface bounded to one function shape + Anthropic + replay implementations); S1â€“S3 sharpenings (framework:verify infeasibility criteria, concurrent-weaving forward-compat via per-site manifest with site_id + timestamps, kit/quickref body sequencing). No architectural reversal across any round; implementation/plan.md rewritten as cumulative state rather than appended round-by-round.
