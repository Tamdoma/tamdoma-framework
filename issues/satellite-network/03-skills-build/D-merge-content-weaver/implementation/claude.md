# Position

The synthesized planning brief is approval-locked and execution-ready. The implementation problem decomposes into eight non-equal-cost phases, with the load-bearing budget concentrated in three pieces:

1. **The 11 per-page-kind prompt template bodies.** This is where the actual quality of the network's content is decided. Everything else is plumbing.
2. **The LLM provider abstraction (live + replay).** Determinism, optional token-penalty bias, and hermetic fixture replay all collide here. Get this right and prompt iteration is fast and cheap; get it wrong and every prompt-tuning cycle costs real LLM money + flaky tests.
3. **The deterministic refusal probe + sentinel injection contract.** The smallest bug in this surface (e.g., the injector silently patching a sentence to host an anchor) recreates the LLM-tic clustering this issue exists to prevent.

Everything else — meta-create-skill scaffolding, schemas, validation subroutines, manifest plumbing, dry-run mode, halt handler — is mechanically straightforward once the three load-bearing pieces are pinned.

The right execution order is **foundation-first, scaffold-second, prose-last**:

- Shared schemas + data files BEFORE the meta-create-skill scaffold call, because the handoff JSON references several of them by name and the per-page-kind subroutine prompts reference the page-kind-anatomies schema as their structural target. Doing scaffold-first leaves the prompts targeting nothing concrete and produces a regeneration loop where each prompt template is rewritten the moment a schema field changes.
- Skill scaffold via `meta-create-skill` after the foundation, while the contract surface is concrete.
- LLM provider abstraction + fixture replay BEFORE prompt template authoring, because authoring 11 templates against a live LLM (one fixture run at a time) costs both wall-clock and money. A deterministic replay provider lets the prompt-tuning loop run hermetically with each generation cached + diffable.
- Prompt template authoring last, in dependency-amortized order (simpler kinds first to amortize boilerplate, longest kinds last because they need the most iteration).

Cross-leaf coordination (Leaf 1 schema additions, Leaf 2 voice-seed schema, Leaf 5 dilutor ledger atomicity) gates roughly one-third of the integration surface. **Implementation should not block on coordination** — implement against the contracts the planning brief locked, file the coordination tickets atomically with the implementation PRs, and let the cross-leaf changes catch up. The alternative ("wait for Leaf 5") stalls the work for indefinite reason.

The simpler-alternative escape hatches the planning brief documented (vertical-slice page-kind coverage; bias-layer skip) belong to the v1+follow-up boundary, not the v1 starting point. The full 11-kind split is the v1 success criteria.

# Recommended Direction

## Ordered execution structure

The phases are partially parallelizable but have hard sequencing where noted. Phase numbering reflects the dependency order, not necessarily strict serial execution.

### Phase 0 — Pre-implementation coordination flags (parallel, file-and-forget)

File coordination tickets atomically before starting implementation, NOT as blockers:

- **Leaf 1**: `pbn-network-config.schema.json` extension with the six new fields locked by the planning brief Workstream G (`weaver_reroll_ceiling_per_run`, `prose_generation_temperature`, `dilutor_placeholder_token`, `body_link_anchor_probe_enabled`, `network_dilutor_ledger_path`, `weaver_voice_seed_shape_version`).
- **Leaf 2**: `data/voice-seed.schema.json` ownership claim. The planning brief locks the schema as shared between Leaf 2 (producer) and Leaf 10 (consumer). The weaver lands first because the consumer is the layer that needs the schema to exist before it can validate input. Coordinate the canonical path location (recommend `.claude/workspaces/seo/satellite-network/schemas/voice-seed.schema.json`).
- **Leaf 4**: re-confirm canonical underscore page-kind enum is locked in `arch-randomize-pbn-anatomy/data/sitemap.schema.json` (already verified during planning; this is a re-confirmation flag, not a change request).
- **Leaf 5**: dilutor URL network-uniqueness contract + `excluded_slugs` parameter for relocation re-runs + atomic write to `network_dilutor_ledger_path`. Implementation lands the read-side here; Leaf 5 lands the write-side.
- **Leaf 9**: canonical handoff field name for `banned_token_path`; tokenizer contract for cross-checking banned-word leak.
- **Leaf 11**: `data/page-frontmatter.schema.json` consumer pin.
- **Leaf 13**: refusals + manifest excerpt rendering.
- **Leaf 17**: per-axis drift CLI surface decision; `weaver_reroll_ceiling_per_run` budget arithmetic.

Implementation proceeds against the contracts the planning brief locked. If a cross-leaf change diverges, the divergence becomes a follow-up issue, not a synthesis re-open.

### Phase 1 — Shared schemas + data files (sequential, foundation layer)

These must land before the meta-create-skill call because the handoff JSON references them by name and the per-page-kind subroutine bodies reference them as their structural contract.

1. `.claude/workspaces/seo/satellite-network/schemas/page-kind-anatomies.schema.json` — shared satellite-network schema (sibling of `pbn-network-config.schema.json`). One entry per canonical underscore `page_kind`. Per-kind keys: `required_sections: [string]`, `optional_sections: [string]`, `body_link_host: string | null` (canonical section name within the anatomy, or null for kinds with no host like `contact`), `dilutor_placeholder_count_range: { min: int, max: int }`, `target_word_count_band: { min: int, max: int }`. Top-level: `_version: string`.
2. `.claude/workspaces/seo/satellite-network/schemas/voice-seed.schema.json` — shared schema. Initial fields per planning brief Finding 8: `sentence_length_target_cv: number`, `vocabulary_register: enum`, `sentence_starter_avoidance: [string]`, `idiom_preference: enum`. Top-level: `_version: string`.
3. `.claude/skills/write-pbn-content/data/page-frontmatter.schema.json` (skill-internal) — exact field set per planning brief Workstream F. Required: `slug`, `kind`, `title`, `meta_description`, `schema_payload_path`, `layout_plan_path`, `_weaver_seed`, `_weaver_skill_version`, `_weave_run_id`. Does NOT include `placed_links`.
4. `.claude/skills/write-pbn-content/data/weave-manifest.schema.json` (skill-internal) — exact field set per planning brief Workstream F.
5. `.claude/skills/write-pbn-content/data/refusals.schema.json` (skill-internal) — exact field set per planning brief Workstream F. `reason` enum: `no_natural_host`, `topic_mismatch`, `anchor_text_mismatch`, `planned_position_impossible`, `deterministic_probe_rejected`.
6. `.claude/skills/write-pbn-content/data/provider-capabilities.json` (skill-internal) — initial entries for `claude-opus-4-7` (no logit-bias native; flag false), and at least one OpenAI model with logit-bias support flagged true. Advisory metadata — capability inventory, not source of correctness.

Cross-cut: every schema carries a `_version` field. Drift between consumer and producer halts with `*_SCHEMA_DRIFT` halt codes.

### Phase 2 — Skill scaffolding via meta-create-skill (sequential, single Task call)

1. Compose meta-create-skill handoff JSON in a temporary file. Required keys per the Skill Creation Standard in `SERIES.md`:
   - `name`: `write-pbn-content`
   - `description`: 40–80 words derived from the planning brief's intent + scope.
   - `output_type`: `artifact`
   - `workspace`: `writing`
   - `model`: `opus`
   - `tools`: `Read, Write, Glob, Grep, Bash`
   - `disable_model_invocation`: `true`
   - `modes`: `["per-site", "dry-run-feasibility"]`
   - `subroutines`: 21 entries derived programmatically (see below).
   - `process_steps` and `validation_checks` distilled from the planning brief.
2. Construct the 21-subroutine list programmatically by reading the canonical page_kind enum from `arch-randomize-pbn-anatomy/data/sitemap.schema.json` at handoff-construction time. Hand-typed subroutine names invite alias drift. The 21 entries:
   - 11 `targeted/page-kind-<canonical>` (one per canonical underscore enum value).
   - `phases/per-site`, `phases/dry-run-feasibility`.
   - `prep/persona-prompt-fragment`, `prep/banned-word-system-prompt`.
   - `validation/preflight`, `validation/banned-word-paragraph-scan`, `validation/post-weave`.
   - `finalize/link-plan-injection`, `finalize/dilutor-injection`.
3. Spawn Task subagent invoking `meta-create-skill` with the handoff JSON.
4. Verify generated folder structure: 21 subroutine folders + `data/` + `kit/` + `scripts/` + `test/` + `SKILL.md`.
5. Confirm SKILL.md frontmatter matches the handoff. Halt and re-run if any field drifted.
6. Initial commit of the scaffold.

### Phase 3 — Non-LLM subroutine bodies (parallel within the phase)

These subroutines are deterministic transformations with no LLM calls. They can be written and tested in any order.

1. `subroutines/prep/persona-prompt-fragment/` — pure function from `persona.json` to system-prompt fragment. Test fixture: known persona → known fragment.
2. `subroutines/prep/banned-word-system-prompt/` — pure function from `(banned_token_path, universal_voice_bans_path)` to fragment. Halt with `BANNED_WORD_LIST_NOT_FOUND` if either path is missing or unreadable.
3. `subroutines/finalize/link-plan-injection/` — sentinel-search-and-replace + refusal emission. Test fixtures: zero `[[BODY_LINK_HOST]]` sentinels (refusal path); exactly one (happy path); multiple (halt with `MULTIPLE_BODY_LINK_HOSTS_EMITTED` — generator-prompt bug). Map weaver behavior to the live `body_link_target_unsatisfied_policy` enum: `halt` → halt site; `warn` → record refusal, continue; `operator_override` → halt + require operator confirmation flag at orchestrator gate.
4. `subroutines/finalize/dilutor-injection/` — placeholder-token-replace + ledger collision check. Test fixtures: count match (happy); count outside `dilutor_count_range` (`DILUTOR_COUNT_MISMATCH` halt); ledger collision (`DILUTOR_URL_COLLISION` halt).
5. `subroutines/validation/preflight/` — input presence + parse + hash + per-axis drift check. Returns `MISSING_INPUT: <list>` listing every missing input at once (single error surface; do not return on first miss).
6. `subroutines/validation/post-weave/` — cross-validate every page accounted for, every link placed-or-refused, manifest schema, refusals consistency (`refusals.json` ↔ `refusals-explained.md`), no banned-word leak, dilutor uniqueness.
7. `subroutines/validation/banned-word-paragraph-scan/` — deterministic regex/tokenizer scan; per-paragraph reroll seed `sha256(<page-seed>:paragraph-<N>:reroll-<M>)`; halts on per-paragraph budget exhaustion (`BANNED_WORD_REROLL_EXHAUSTED`) and per-run ceiling exhaustion (`WEAVER_REROLL_CEILING_EXCEEDED`).

### Phase 4 — LLM provider abstraction + fixture replay provider (sequential, blocks Phase 5)

1. Provider interface module under `scripts/llm/` — single abstraction `generate(prompt, system, seed, temperature, max_tokens, banned_tokens?, logit_bias?)` returning `{ text, model_id, model_version_snapshot, wall_clock_seconds }`. `banned_tokens` and `logit_bias` are advisory hints — providers that do not natively support them ignore the param without erroring.
2. Anthropic provider implementation — temperature-0 path; banned-token system-prompt fragment; no native logit-bias (per `provider-capabilities.json`).
3. (Deferrable to follow-up — see Simpler Alternative) OpenAI provider implementation with logit-bias for banned tokens.
4. Fixture replay provider — keys responses by `sha256(canonical-json(prompt + system + seed + temperature + max_tokens + banned_tokens?))`. Cache misses fail loudly with the missing key + the prompt that produced it, so an author can run the live LLM once and commit the response. Lives under `test/fixtures/llm/`.
5. Capture mode (`--capture` flag or env var) — runs against live LLM and updates the fixture cache. Used during prompt template authoring.
6. Provider selection via `LLM_PROVIDER` env var or handoff field. Default: Anthropic in production, replay in tests.

### Phase 5 — Per-page-kind generator subroutines (parallel within phase, but each is its own tuning loop)

The load-bearing prose engineering work. One folder per canonical underscore `page_kind`. Each contains:

- `prompt-template.md` — the LLM-facing template body. References the persona prompt fragment + banned-word fragment + body-link-host rule + dilutor placeholder count.
- `validators.ts` (or skill-conventional language) — post-generation structural check against `page-kind-anatomies.schema.json` for that kind.
- `fixtures/` — input persona × niche × geography → expected output Markdown for the replay provider.

**Authoring loop per kind** (do this in this order to amortize prompt-engineering cost):

1. `page-kind-home/` (simplest anatomy: hero + services-summary + about-snippet + CTA + footer).
2. `page-kind-service/` then `page-kind-service_city/` (share most structure; tune `service` first, then specialize for `service_city`).
3. `page-kind-about/`, `page-kind-contact/` (short editorial; `contact` does NOT emit `[[BODY_LINK_HOST]]`).
4. `page-kind-blog_post/` (medium editorial).
5. `page-kind-provider_review/`, `page-kind-comparison/` (review/comparison structure, share verdict patterns).
6. `page-kind-topn_list/` (ranked list with per-entry blurbs).
7. `page-kind-topic_hub/` (intro + linked subtopic list).
8. `page-kind-article/` last (1500–2500 word essay — the largest output and the one most likely to need iteration).

For each kind:

1. Author prompt template body referencing the persona prompt fragment + banned-word fragment + body-link-host rule + dilutor placeholder count.
2. Author 1–2 fixture input scenarios that span the persona space (formal vs informal voice, different geographies).
3. Run against fixture replay provider in capture mode; commit canonical responses; subsequent runs assert byte-equality.
4. Run validators against output; tune until validators pass against every fixture.
5. Verify `[[BODY_LINK_HOST]]` sentinel emission matches anatomy rule (emitted when host paragraph exists; omitted otherwise).
6. Verify N `[[DILUTOR_PLACEHOLDER_<N>]]` tokens emitted per `dilutor_placeholder_count_range`.
7. Verify per-paragraph banned-word reroll behavior with a deliberately-banned-word fixture.

Author the deterministic anchor-text-vs-host-topic probe template alongside Phase 5. Single-call YES/NO + rationale, temperature 0, seed `sha256(<page-seed>:link-injection-probe:<anchor-text>)`. Cache probe responses per `(page_slug, anchor_text)` tuple within a single run.

### Phase 6 — Phase entries + halt handler + renderer (sequential)

1. `subroutines/phases/per-site/` — orchestrates: preflight → for each page in sitemap (in deterministic order — sitemap order, not arbitrary) → seed page → call page-kind generator → run banned-word scan + reroll loop → run link-plan injection (with optional probe) → run dilutor injection → wrap body Markdown with computed front-matter → write `pages/<slug>.md` → record manifest entry. After all pages: write manifest + refusals.json + refusals-explained.md → run post-weave validation.
2. `subroutines/phases/dry-run-feasibility/` — preflight + link-plan body-link feasibility against `page-kind-anatomies.schema.json` + dilutor count consistency + ledger collision check, all without prose generation. Emits `04-content/dry-run-report.json`. Network-aggregate rollup is the orchestrator's responsibility.
3. Halt handler (`scripts/halt-handler.ts` or skill-conventional location) — on any halt code: rename current `04-content/` to `04-content.failed.<ISO-timestamp>/`; write a halt log capturing page slug, error code, input hashes, refusal state; exit with halt-code as process exit code. ISO timestamp must be filename-safe on Windows (`:` → `-`); append a uniqueness counter on collision.
4. Refusals-explained renderer (`scripts/refusals-explained-renderer.ts`) — pure-function template rendering from `refusals.json` + per-refusal candidate-section excerpts + probe responses + page-kind anatomy info. No LLM calls; deterministic byte-equal output for the same input.
5. Front-matter wrapper — the weaver computes front-matter (slug, kind, title, meta_description, schema_payload_path, layout_plan_path, `_weaver_seed`, `_weaver_skill_version`, `_weave_run_id`) and wraps the LLM-generated body Markdown. The LLM does NOT emit YAML front-matter; doing so risks invalid YAML + couples prompt to schema layout.

### Phase 7 — Test harness (sequential, gates done-means)

Test categories per planning brief Acceptance Criteria. Each becomes a fixture under `test/`:

1. **Happy path**: 10-page site, all body links place, refusals empty.
2. **No-host refusal**: link-plan places body link on a `contact` page → refusal recorded with `reason: no_natural_host`.
3. **Anchor-text-mismatch refusal**: probe rejects → refusal with `reason: anchor_text_mismatch`.
4. **Body-link policy modes**: `halt`, `warn`, `operator_override` each tested.
5. **Voice-seed differentiation**: formal vs informal personas produce visibly different prose under same anatomy + persona consistency within each site.
6. **Banned-word reroll**: page initially generates a banned token → rerolls automatically → final emit is clean → manifest records `banned_word_rerolls: 1`.
7. **Per-paragraph reroll budget exhaustion**: every reroll hits banned token → `BANNED_WORD_REROLL_EXHAUSTED` halt.
8. **Per-run reroll ceiling exhaustion**: accumulated rerolls > ceiling → `WEAVER_REROLL_CEILING_EXCEEDED` halt.
9. **Resume byte-equality**: identical inputs → identical output (run twice, diff = empty).
10. **Per-axis drift halts**: change persona → `PERSONA_CONTENT_DRIFT`; change sitemap → `SITEMAP_DRIFT`; change link-plan → `LINK_PLAN_DRIFT`; change dilutors → `DILUTORS_DRIFT`; change model → `WEAVER_MODEL_DRIFT`; change voice-seed schema version → `VOICE_SEED_SCHEMA_DRIFT`.
11. **Drift acceptance**: structured `drift_acceptances` entry → run continues with new hash recorded.
12. **Front-matter validation**: every `pages/<slug>.md` validates against `data/page-frontmatter.schema.json`; assert no `placed_links` field.
13. **No silently dropped link**: every `client_link` is either in manifest `pages[].links` or in `refusals.json`.
14. **Dilutor URL collision**: planted-collision fixture → `DILUTOR_URL_COLLISION` halt.
15. **Underscore enum pass-through**: fixture using only canonical values → no alias drift through preflight + generators + injector + manifest + post-weave.
16. **Voice-seed change → page-seed change**: changed `voice_seed` → different `_persona_content_hash` → different per-page seed → resume halts with `PERSONA_CONTENT_DRIFT` until accepted.
17. **Dry-run mode**: emits `dry-run-report.json` per site without any prose generation.
18. **Refusals consistency**: planted discrepancy between `refusals.json` and `refusals-explained.md` → post-weave fails with `REFUSALS_RENDERING_DRIFT`.
19. **Audit pass-through**: Leaf 9's audit, against weaver output, passes link-payload + banned-token + page-kind anatomy structural checks (placeholder fixture until Leaf 9 is implemented).

### Phase 8 — Documentation + cross-leaf coordination flags (parallel, last)

1. `kit/quickref.md` body authored per planning brief Workstream I — covering per-site invocation, `body_link_target_unsatisfied_policy` mapping with worked examples for each enum value, banned-word reroll budget tuning, voice-seed application semantics, per-axis drift halt + structured-acceptance workflow, expected wall-clock per network size, relationship to Leaf 9 audit thresholds, relationship to Leaf 11 front-matter contract, simpler-alternative escape hatch (`UNSUPPORTED_PAGE_KIND` halt + site_type-coverage constraint).
2. SKILL.md inline page-kind generator IDs + a one-line description per kind.
3. Re-confirm + send Phase 0 coordination tickets as PRs against the relevant leaves.

## Concrete target surfaces

```
.claude/skills/write-pbn-content/                  # generated by meta-create-skill
├── SKILL.md                                       # generated, frontmatter verified
├── data/                                          # direct-authored
│   ├── page-frontmatter.schema.json
│   ├── weave-manifest.schema.json
│   ├── refusals.schema.json
│   └── provider-capabilities.json
├── kit/
│   └── quickref.md                                # direct-authored body
├── scripts/                                       # direct-authored
│   ├── llm/
│   │   ├── provider.ts (or skill-conventional)
│   │   ├── anthropic.ts
│   │   └── replay.ts
│   ├── halt-handler.ts
│   └── refusals-explained-renderer.ts
├── subroutines/
│   ├── targeted/
│   │   ├── page-kind-home/
│   │   ├── page-kind-service/
│   │   ├── page-kind-service_city/
│   │   ├── page-kind-about/
│   │   ├── page-kind-contact/
│   │   ├── page-kind-blog_post/
│   │   ├── page-kind-topn_list/
│   │   ├── page-kind-provider_review/
│   │   ├── page-kind-comparison/
│   │   ├── page-kind-article/
│   │   └── page-kind-topic_hub/
│   ├── phases/
│   │   ├── per-site/
│   │   └── dry-run-feasibility/
│   ├── prep/
│   │   ├── persona-prompt-fragment/
│   │   └── banned-word-system-prompt/
│   ├── validation/
│   │   ├── preflight/
│   │   ├── post-weave/
│   │   └── banned-word-paragraph-scan/
│   └── finalize/
│       ├── link-plan-injection/
│       └── dilutor-injection/
└── test/
    ├── fixtures/
    │   ├── llm/                                   # replay provider canonical responses
    │   ├── networks/                              # full-network fixtures, one per site_type
    │   └── personas/                              # persona variants for voice-seed differentiation
    └── (test runners per skill convention)

.claude/workspaces/seo/satellite-network/schemas/  # shared schemas (edited)
├── page-kind-anatomies.schema.json                # NEW
├── voice-seed.schema.json                         # NEW
└── pbn-network-config.schema.json                 # EDITED — six new fields per Workstream G
```

# Risks

1. **The 11 prompt template bodies are the actual product, and prompt-engineering loops do not fit linear checklists.** The biggest implementation risk is "we wrote 11 prompts that compile and pass validators but produce content that fails Leaf 9's LLM-tic audit at network scale." Mitigation: Phase 5's authoring loop runs each kind through the fixture replay provider against multiple persona variants, with validators enforcing structural conformance and per-paragraph deterministic banned-word scan catching the obvious tics. The non-deterministic quality bar — does this `home` page actually serve persuasive intent? — is operator judgment at the human gate plus Leaf 9's downstream audit. Acceptable residual risk if Phase 5 ships per-kind fixtures that produce visibly distinct prose under different personas and pass validators.

2. **LLM provider abstraction is non-trivial because providers diverge on determinism + bias APIs.** Anthropic does not currently expose logit-bias or first-token penalties; OpenAI does. Local providers vary. The fixture replay provider is the third path. Mitigation: structure the provider interface so `logit_bias` and `banned_tokens` are advisory hints (forwarded if supported, ignored if not); banned-word correctness lives in the post-paragraph scan + reroll loop, not in the bias path. This is what the planning brief locks in Finding 7 — the implementation just has to honor it. Anthropic-only v1 is a fine starting point because the post-scan is the source of truth.

3. **Fixture replay provider must produce byte-stable canonical responses across machines + over time.** Cache misses must fail loudly with the missing key + the prompt that produced it, so an author can run the live LLM once + commit the response. Easy to misimplement (e.g., not normalizing whitespace in the prompt before hashing → cache misses across editor saves). Mitigation: canonical-JSON serialization for the prompt + system + params before hashing; explicit `--capture` mode that runs against the live LLM and updates the fixture cache; cache-key collisions across different prompts must be surfaced (hash collision is real if different prompts canonicalize to the same bytes).

4. **meta-create-skill handoff JSON typos produce a wrong scaffold that has to be regenerated.** The 21-subroutine list is a long list of canonical underscore enum values. A single typo in a subroutine name produces a mis-named folder that downstream lookups won't find. Mitigation: the handoff JSON is constructed programmatically from the canonical page_kind enum (read from `arch-randomize-pbn-anatomy/data/sitemap.schema.json` at handoff-construction time), not hand-typed.

5. **Cross-leaf coordination lag.** Leaf 1 schema additions, Leaf 2 voice-seed schema, Leaf 5 dilutor ledger atomicity all gate functional integration but not unit tests. Implementation can land against the locked contracts; the orchestrator (Leaf 17) cannot run a real network until the cross-leaf changes catch up. Mitigation: file coordination tickets atomically with the implementation PR; document the integration gate in the PR description; do not block implementation on coordination.

6. **Halt-on-failure rename of `04-content/` to `04-content.failed.<ISO-timestamp>/` is a destructive operation if it overwrites an existing failed dir.** Microsecond-resolution ISO timestamp + uniqueness check before rename is the standard mitigation; if a name collides (clock skew or rapid retry), append a counter. Verify on Windows where ISO timestamps need filename-safe character substitution (`:` → `-`).

7. **The deterministic anchor-text-vs-host-topic probe doubles LLM call count per body link.** Per the planning brief Risk 3, mitigation is per-page caching of probe responses by `(page_slug, anchor_text)` tuple within a single run. The implementation needs the cache to be deterministic + included in the page seed so resume produces the same probe responses. If a cached probe response is ever regenerated under different inputs, post-weave validation must catch it.

8. **Refusals-explained.md determinism.** The renderer must produce byte-identical output for the same `refusals.json` + probe-response excerpts. No timestamp interpolation, no random seed, no string sorting that depends on locale. Mitigation: pure-function renderer with no I/O beyond input artifact + write to disk; assertion in post-weave validation that re-rendering the same input produces byte-equal output.

9. **Per-axis drift halt codes are documentation surface, not code complexity, but the doc surface is real.** The quickref must explain when each halt code fires and the typical operator workflow that triggered it. Mitigation: concrete worked examples per halt code in the quickref, ideally with reproduction steps.

10. **Voice-seed schema is shared with Leaf 2; Leaf 2 may not have shipped yet.** The weaver lands first because it forces resolution; Leaf 2 then consumes the same schema. If Leaf 2 ships a divergent schema later, both surfaces need to converge. Mitigation: schema version field; weaver halts on `VOICE_SEED_SCHEMA_DRIFT` so the divergence cannot be silent.

# Simpler Alternative

**Implement the per-site mode + Anthropic-provider-only + replay-for-tests path; defer the OpenAI provider implementation and the logit-bias optimization layer to a follow-up issue.**

This trades:

- ~1 day of Phase 4 work (OpenAI provider + logit-bias plumbing) for…
- A v1 weaver that runs against Anthropic only, with banned-word correctness coming entirely from the post-paragraph scan + reroll loop.

The post-paragraph scan is the source of truth per the planning brief Finding 7; the bias path is an optimization. Removing the optimization layer in v1 means the reroll counts will be higher than they would be with bias, but the per-paragraph budget (default 3) and per-run ceiling (default 100) prevent reroll storms. Per the planning brief's own framing — "final correctness comes from deterministic post-generation scanning, not from the bias path" — this is a clean trim.

The provider abstraction itself stays (the replay provider needs a consistent interface to swap in for tests). What gets deferred is the OpenAI implementation behind that interface.

This is the recommended simpler-alternative for the implementation phase and does not require a planning revisit.

**What is NOT a candidate for the simpler alternative:**

- **Skipping `dry-run-feasibility` mode** — rejected. The orchestrator (Leaf 17) gates network weave on dry-run pass; without it, the orchestrator burns real LLM calls to discover input incoherence.
- **Disabling the deterministic anchor-text probe by default** (`body_link_anchor_probe_enabled: false`) — rejected. The probe is the only deterministic predicate against anchor-text-host-topic mismatch. Default-off invites silent quality regressions; operators on tightly-scoped niches can disable it explicitly.
- **Vertical-slice page-kind coverage** — rejected as v1 starting point. The planning brief locked full 11-kind as v1 success criteria. The vertical-slice fallback is documented as a budget-overrun escape hatch with the binding constraint that the unblocked subset must cover at least one full sitemap of every `site_type` variant (`fake_business`, `review_or_comparison`, `info_or_blog`). This is the panic exit if Phase 5's prompt-tuning loop overruns, not the starting condition.
- **Skipping the fixture replay provider** — rejected. Authoring 11 prompt templates against a live LLM is slow + expensive + flaky. The replay provider is load-bearing infrastructure.

# Checklist

### Workstream A — Phase 0 coordination flags (parallel, file-and-forget)

- [ ] File Leaf 1 ticket: six new fields in `pbn-network-config.schema.json` per planning brief Workstream G.
- [ ] File Leaf 2 ticket: voice-seed schema ownership + universal-bans.json ownership.
- [ ] File Leaf 4 confirmation: canonical underscore enum is locked.
- [ ] File Leaf 5 ticket: dilutor URL network-uniqueness + atomic ledger writes + `excluded_slugs` parameter.
- [ ] File Leaf 9 ticket: canonical handoff field name for `banned_token_path`; tokenizer contract.
- [ ] File Leaf 11 ticket: front-matter schema consumer pin.
- [ ] File Leaf 13 ticket: refusals + manifest excerpt rendering.
- [ ] File Leaf 17 ticket: per-axis drift CLI surface decision; reroll ceiling budget arithmetic.

### Workstream B — Phase 1 shared schemas + data files

- [ ] Author `.claude/workspaces/seo/satellite-network/schemas/page-kind-anatomies.schema.json` with one entry per canonical underscore page_kind, `_version` field, per-kind `body_link_host` (or null), `dilutor_placeholder_count_range`, `target_word_count_band`.
- [ ] Author `.claude/workspaces/seo/satellite-network/schemas/voice-seed.schema.json` with `_version` field and the four initial fields per planning brief Finding 8.
- [ ] Author `data/page-frontmatter.schema.json` (skill-internal) — required fields per planning brief Workstream F; assert no `placed_links`.
- [ ] Author `data/weave-manifest.schema.json` (skill-internal) — required fields per planning brief Workstream F including `drift_acceptances` array shape.
- [ ] Author `data/refusals.schema.json` (skill-internal) — `reason` enum per planning brief Workstream F.
- [ ] Author `data/provider-capabilities.json` (skill-internal) — initial entries for Anthropic + OpenAI.

### Workstream C — Phase 2 meta-create-skill scaffolding

- [ ] Compose handoff JSON programmatically: read canonical page_kind enum from `arch-randomize-pbn-anatomy/data/sitemap.schema.json`; emit 21-subroutine list.
- [ ] Spawn Task subagent invoking `meta-create-skill`.
- [ ] Verify generated folder structure: 21 subroutine folders + `data/` + `kit/` + `scripts/` + `test/` + `SKILL.md`.
- [ ] Verify SKILL.md frontmatter: `disable-model-invocation: true`, `workspace: writing`, `model: opus`, `tools: Read, Write, Glob, Grep, Bash`, modes `per-site` + `dry-run-feasibility`.
- [ ] Initial commit of scaffold.

### Workstream D — Phase 3 non-LLM subroutine bodies

- [ ] `prep/persona-prompt-fragment/`: pure-function transform; positive + negative test fixtures.
- [ ] `prep/banned-word-system-prompt/`: pure-function transform; halt with `BANNED_WORD_LIST_NOT_FOUND` on missing source.
- [ ] `finalize/link-plan-injection/`: sentinel-find-and-replace; emit refusal on absence; halt with `MULTIPLE_BODY_LINK_HOSTS_EMITTED` on multiple sentinels; honor `body_link_target_unsatisfied_policy` mapping (`halt` / `warn` / `operator_override`); never patch new prose.
- [ ] `finalize/dilutor-injection/`: token-replace per `[[DILUTOR_PLACEHOLDER_<N>]]`; halt on count mismatch; halt on URL collision against `network_dilutor_ledger_path`.
- [ ] `validation/preflight/`: input presence + parse + hash + per-axis drift check; emit `MISSING_INPUT: <list>` listing every missing input at once.
- [ ] `validation/post-weave/`: cross-validate every page accounted for, every link placed-or-refused, manifest schema, refusals consistency, no banned-word leak, dilutor uniqueness.
- [ ] `validation/banned-word-paragraph-scan/`: deterministic regex/tokenizer scan; per-paragraph reroll seed `sha256(<page-seed>:paragraph-<N>:reroll-<M>)`; halt on per-paragraph budget exhaustion + per-run ceiling exhaustion.

### Workstream E — Phase 4 LLM provider abstraction

- [ ] Provider interface module under `scripts/llm/` with single `generate(...)` abstraction.
- [ ] Anthropic provider implementation (temperature-0 + system-prompt banned-tokens; logit-bias hint ignored).
- [ ] (Deferrable to follow-up — see Simpler Alternative) OpenAI provider implementation with logit-bias.
- [ ] Fixture replay provider keyed by `sha256(canonical-json(prompt + system + seed + temperature + max_tokens + banned_tokens?))`.
- [ ] Capture mode (`--capture` flag or env var) that runs against live LLM and updates the fixture cache.
- [ ] Provider selection via env var or handoff field.

### Workstream F — Phase 5 per-page-kind generators (in recommended authoring order)

- [ ] `page-kind-home/`: prompt + validators + 1–2 fixtures + body-link host emission verified + dilutor count verified.
- [ ] `page-kind-service/`: prompt + validators + fixtures.
- [ ] `page-kind-service_city/`: prompt + validators + fixtures (specialization of `service`).
- [ ] `page-kind-about/`: prompt + validators + fixtures.
- [ ] `page-kind-contact/`: prompt + validators + fixtures (no `[[BODY_LINK_HOST]]` emitted).
- [ ] `page-kind-blog_post/`: prompt + validators + fixtures.
- [ ] `page-kind-provider_review/`: prompt + validators + fixtures.
- [ ] `page-kind-comparison/`: prompt + validators + fixtures.
- [ ] `page-kind-topn_list/`: prompt + validators + fixtures.
- [ ] `page-kind-topic_hub/`: prompt + validators + fixtures.
- [ ] `page-kind-article/`: prompt + validators + fixtures (longest-output kind, expect most iteration).
- [ ] Anchor-text-vs-host-topic probe template authored (single-call YES/NO + rationale, temperature 0, deterministic seed); per-`(page_slug, anchor_text)` cache.

### Workstream G — Phase 6 phase entries + halt handler + renderer

- [ ] `phases/per-site/`: orchestrate preflight → per-page generation in sitemap order → manifest write → post-weave validation.
- [ ] `phases/dry-run-feasibility/`: preflight + feasibility checks without prose generation; emit `04-content/dry-run-report.json`.
- [ ] Halt handler: rename `04-content/` to `04-content.failed.<ISO-timestamp>/`; write halt log; exit with halt-code as process exit code; Windows-safe filename.
- [ ] `scripts/refusals-explained-renderer.ts`: pure-function renderer from `refusals.json` to `refusals-explained.md`; deterministic byte-equal output.
- [ ] Front-matter wrapper: weaver computes front-matter and wraps LLM body Markdown; LLM does not emit YAML.

### Workstream H — Phase 7 test harness

- [ ] Happy-path 10-page site fixture.
- [ ] No-host refusal fixture (body link planned on `contact`).
- [ ] Anchor-text-mismatch refusal fixture.
- [ ] `body_link_target_unsatisfied_policy` modes (`halt`, `warn`, `operator_override`) each tested.
- [ ] Voice-seed differentiation fixture (formal vs informal).
- [ ] Banned-word reroll fixture (initial generation contains banned token → rerolls clean).
- [ ] Per-paragraph reroll budget exhaustion fixture.
- [ ] Per-run reroll ceiling exhaustion fixture.
- [ ] Resume byte-equality fixture (run twice, diff = empty).
- [ ] Per-axis drift halts (6 axes: persona, sitemap, link-plan, dilutors, model, voice-seed schema).
- [ ] Drift acceptance fixture (structured `drift_acceptances` continues run).
- [ ] Front-matter validation against schema; assert no `placed_links`.
- [ ] No-silently-dropped-link fixture.
- [ ] Dilutor URL collision fixture (`DILUTOR_URL_COLLISION` halt).
- [ ] Underscore enum pass-through fixture (no alias drift through any subroutine).
- [ ] Voice-seed-change → page-seed-change fixture.
- [ ] Dry-run mode emits report without any prose generation.
- [ ] Refusals consistency fixture (`REFUSALS_RENDERING_DRIFT` on planted discrepancy).
- [ ] Audit pass-through (placeholder fixture until Leaf 9 lands).

### Workstream I — Phase 8 documentation + coordination

- [ ] `kit/quickref.md` body covering every topic from planning brief Workstream I.
- [ ] SKILL.md inline page-kind generator IDs + one-line descriptions.
- [ ] Re-confirm + send Phase 0 coordination tickets as PRs against the relevant leaves.

### Preservation constraints (do not regress during implementation)

- [ ] Canonical underscore page_kind enum is the single source of truth (no aliases anywhere — folder names, schemas, manifest fields, handoff JSON).
- [ ] `body_link_target_unsatisfied_policy` is the only refusal-mode knob (no parallel `body_link_refusal_mode`).
- [ ] `client_link` cardinality is exactly 1 per page (no list-position overspecification like `body-paragraph-N`).
- [ ] Front-matter does NOT denormalize `placed_links` (single source of truth = manifest).
- [ ] Banned-word source paths come from handoff inputs (no hard-coded sibling-skill data paths).
- [ ] Per-page seed includes all input-artifact hashes per planning brief Finding 9 (no silent drift surface).
- [ ] Drift halts are per-axis with structured `drift_acceptances` (no single all-or-nothing override at the weaver layer; orchestrator owns CLI surface decision).
- [ ] Refusals.json is canonical; refusals-explained.md is rendering (no dual source of truth).
- [ ] Generator owns body-link-host emission via `[[BODY_LINK_HOST]]` sentinel; injector verifies and materializes (no post-hoc patching of prose to host an anchor).
- [ ] Page-kind anatomy schema is shared satellite-network contract (no weaver-internal duplication; consumed by Leaf 5 + Leaf 10).
- [ ] LLM does not emit YAML front-matter (weaver wraps); LLM does emit body Markdown with sentinels and dilutor placeholders.
- [ ] `refusals.json` is emitted on every run, including `refusals: []` when empty (no skip-on-empty silent path).

## Rebuttal Addendum

Codex's independent implementation position is mostly directionally aligned with mine — sibling skill via `meta-create-skill`, shared schemas before prompt work, deterministic core before prose, post-weave validation that no link disappears silently, fixture-driven harness, no parallel `body_link_refusal_mode`, no `compose_write_content`, generator-emitted sentinel as the body-link contract. I treat that overlap as convergence and do not re-litigate it.

Codex makes six concrete corrections I missed because I read the planning brief and the synthesized contract surfaces but not the full set of live link-plan + framework-shape + skill-scan obligations. Those concessions go first. Then I defend the additions Codex's position softens or omits, and push back where Codex's framing is rigid in ways the work won't tolerate.

### Concessions — Codex caught these

**R1. `cross_links[]` is a real surface in the live link-plan; my position never addresses it.** The synthesized planning brief and my Phase-3 link-plan-injection design only describe `client_link` placement and refusal. The live `.claude/skills/write-network-link-plan/link-plan.schema.json` includes `cross_links[]` as a sibling field per page. Silent ignore is the bad state — exactly Codex's framing. Adopt Codex's correction: preflight rejects non-empty `cross_links[]` for v1 with a structured halt code (`CROSS_LINKS_NOT_SUPPORTED_V1` or similar) unless implementation synthesis explicitly widens scope. The `client_link`-only contract stays; the manifest `pages[].links` array reserves the shape for cross-links to extend in a follow-up issue. Update Workstream D's preflight subroutine spec to surface non-empty `cross_links[]` as a hard halt, not a no-op.

**R2. Adding required fields to `pbn-network-config.schema.json` will break existing first-party examples + schema tests; same-PR update required.** Codex's Risk 4 (network config blast radius) is real. My Phase 0 coordination ticket "file Leaf 1 ticket for six new fields" implies the work happens elsewhere; in practice the fixtures + tests under `.claude/workspaces/seo/satellite-network/` (and any `pbn-network-config.example.json` artifacts) must update in the same PR or `bun run skills:scan` will fail. Adopt: Workstream B explicitly includes "update first-party `pbn-network-config` examples + schema-test fixtures in the same change as the schema extension" as a sub-step.

**R3. SKILL.md frontmatter must include framework-shape fields I omitted (`_schema_version`, `context`).** Codex names `_schema_version: "3.0.0"` and `context: fork` as required SKILL.md frontmatter. These are skill-shape obligations enforced by the `skills:scan` validator, not optional. My Phase-2 verification step listed `disable-model-invocation`, `workspace`, `model`, `tools`, `modes` but missed both. Adopt: Workstream C's verification gate adds `_schema_version: "3.0.0"` and `context: fork` to the frontmatter assertion list.

**R4. Done-means must include the framework verification commands (`bun run skills:scan --json`, `bun run hooks:typecheck`, `bun run framework:verify`).** Codex's checklist names these explicitly as acceptance gates. My Phase-7 test harness is skill-internal-tests-only; it doesn't loop in the framework-level scan that catches misshapen skills. Adopt: Workstream H + Workstream I add the three commands to the done-means + verification flow. If `bun run framework:verify` is infeasible for a portion of the change (e.g., requires merge-into-main), record the infeasibility in the implementation plan addendum log per Codex's framing.

**R5. Ledger atomic-write semantics: my position implies the weaver writes the ledger; Codex correctly flags that's a concurrency hazard without a serialization contract.** My phase 3 says the dilutor-injection subroutine "records every placed dilutor URL" against `network_dilutor_ledger_path` and halts on collision — implying weaver-side writes. Per Codex's Risk 5, atomic cross-site ledger mutation needs either Leaf 5 ownership or an explicit lock contract; otherwise two concurrent site weaves can both append "no collision" then both ship overlapping URLs. Adopt: split the contract explicitly. Weaver READS the ledger on site start; weaver records its placed URLs in its own per-site manifest; Leaf 5 (or the orchestrator at Leaf 17) merges per-site manifests into the network ledger atomically AFTER the site completes. Concurrency assumption: the orchestrator serializes site invocations (one site at a time) for v1; concurrent site weaving is out of scope. Update Workstream D's dilutor-injection step to "read network ledger; collision-check; record locally; orchestrator merges."

**R6. Markdown front-matter parsing must be structured, not regex-based.** Codex's Risk 8 calls out that regex extraction breaks on links, colons, fenced content. My Phase-3 post-weave validation reads `pages/<slug>.md` to verify front-matter; my Phase-6 halt handler reads partial output to log halt state. If those reads use regex, every Markdown body that contains a colon-in-code-block or a YAML-shaped string in a quoted block will produce a parser failure. Adopt: use `gray-matter` (or skill-conventional structured front-matter parser) for all read paths. Workstream B's done-means includes "front-matter parser is structured, not regex-based" as a preservation constraint.

### Defended additions — Codex's position does not pin

**D1. LLM provider abstraction + fixture replay provider is load-bearing infrastructure, not optional tooling.** Codex's checklist includes "Prefer deterministic fixture runners over live LLM calls for core contract tests" but does not pin the provider abstraction with the canonical-JSON cache key + capture mode. Without a concrete capture-and-cache infrastructure, prompt-tuning during Phase 5 either runs against the live LLM (slow, expensive, flaky tests every commit) or bakes ad-hoc fixtures per test (drifts over time, no single source of truth for what the LLM produced). My Phase 4 design — `sha256(canonical-json(prompt + system + seed + ...))` keyed cache + `--capture` mode + provider-selection env var — is the smallest correct surface for the prompt-iteration loop. Keep it.

**D2. The recommended prompt-authoring order is execution-time amortization, not over-engineering.** Codex lists the 11 page kinds in canonical schema order and recommends authoring all 11 prompts in parallel under "step 5". The home prompt's persona-pass-through pattern carries directly to service + service_city; the about + contact prompts share the short-editorial pattern; the article prompt is the largest output and benefits from learnings on smaller kinds first. Authoring in canonical-schema order means the article prompt (the most expensive to iterate) gets tuned without those learnings. My recommended order amortizes the prompt-engineering cost of the persona/banned-word/sentinel/dilutor-placeholder fragments across kinds; Codex's parallel framing assumes those fragments are stable from day one, which they aren't. Keep the recommended order.

**D3. Halt handler's `04-content/` rename to `04-content.failed.<ISO-timestamp>/` is forensic preservation, not gold-plating.** Codex's position has post-weave validation but does not name a halt-state preservation contract. Without a rename, a halt mid-run leaves `04-content/` in a partial state; resume must either read the partial state (and decide which pages are complete vs in-flight, which is non-trivial) or overwrite (losing the forensic trail of which page caused the halt + what its input hashes were). Both are footguns. The rename is the smallest correct preservation surface. Keep it.

**D4. "Do not block implementation on cross-leaf coordination" is execution-architecture, not commentary.** Codex's checklist treats coordination as if it lands at the right time; my Phase 0 framing explicitly says implementation proceeds against the planning-locked contracts and lets cross-leaf changes catch up. The framing matters because the alternative ("wait for Leaf 5 dilutor-ledger atomicity work to complete before starting") stalls the whole pipeline indefinitely. Keep the explicit framing.

**D5. Preservation-constraints list (do-not-regress invariants) survives.** Codex's checklist names many do-not-add items (`body_link_refusal_mode`, `compose_write_content`) but doesn't aggregate the do-not-regress invariants in one operator-readable list. The 12-item list is the contract surface that future implementation review can audit against; it makes regressions catchable in PR review without re-reading the planning brief. Keep it.

### Pushback

**P1. Codex's "Create the skill skeleton through `meta-create-skill` exactly once" framing is too rigid.** My Phase 2 says "halt and re-run if any frontmatter field drifted" — which means re-run is permitted on detected scaffold drift. Codex's "exactly once" framing implies that any scaffold regeneration is a process failure, but in practice the meta-create-skill agent can produce a scaffold whose subroutine list, frontmatter, or kit/quickref stub diverges from the handoff JSON; in that case re-running with a corrected handoff is the right move, not a forced-fix in place. Soften: scaffold generation is "as-many-times-as-needed-to-match-the-handoff," and the implementation plan should never iterate on the scaffold for trivial reasons (e.g., a frontmatter field tweak the user could just edit). Concede the spirit (don't loop on scaffold generation); push back on the rigid wording.

**P2. Codex's simpler-alternative is the planning brief's already-locked vertical-slice escape hatch — it's not new content.** The planning brief already documents the vertical-slice fallback (`UNSUPPORTED_PAGE_KIND` halt + site_type-coverage constraint) as the budget-overrun escape hatch. Codex's simpler-alternative restates it as their position. That doesn't make it wrong, but it isn't a v1-implementation-time trim — it's a v1-fallback-state. My Anthropic-only-provider simpler alternative is a real implementation-time choice (defer OpenAI + logit-bias to a follow-up; banned-word correctness still holds via post-paragraph scan). Both can be on the table, but they answer different questions: Codex's answers "what if Phase 5 prompt-tuning overruns?"; mine answers "what's the smallest provider surface that satisfies v1 correctness?". Keep both as named alternatives in the synthesis; they don't conflict.

### Net resolution

The implementation synthesis should adopt R1–R6 as binding corrections (cross_links preflight halt, same-PR config example update, SKILL.md frontmatter completion, framework-verify acceptance gates, ledger split-ownership contract, structured front-matter parsing). Keep D1–D5 as named primitives sourced from Claude's position. Record the P1 softening on meta-create-skill regeneration semantics. Record P2 — both simpler-alternatives stand as different escape hatches answering different failure modes; not mutually exclusive.

With those edits, the phase 0–8 ordered execution + workstream A–I checklist + preservation-constraints list survive intact; the corrections all land as additions or refinements, not architectural reversals.

### Counter-rebuttal — anticipated Codex pushback (deeper-debate extension, user-requested)

The standard workflow caps debate at one rebuttal round before synthesis. The user explicitly asked for a deeper debate, so I anticipate the five most plausible Codex pushbacks against the rebuttal addendum above and resolve each. Codex's actual rebuttal addendum is still pending; this section is a pre-emptive defense, not a reading of Codex's response.

**P1. "The fixture replay provider doubles the test-infrastructure budget for marginal benefit. Use deterministic prompt stubs for contract tests; reserve live LLM calls for prompt-quality verification only."**

Defend. Stubs work for stable prompts where the response shape is hand-authored against a known-good template. The prompt-tuning loop in Phase 5 is the opposite case: the prompt is being iterated, the response is what's being inspected, and the feedback signal is "did the new prompt produce the right shape?". Stubs erase the signal because the stub's response is hand-authored to whatever shape the test author already imagined; the LLM's actual response — which is what we're tuning toward — never enters the loop. The replay provider keeps the live LLM in the tuning loop while making the cached responses byte-stable across CI runs.

The marginal cost of the replay provider above stubs is real but bounded: one canonical-JSON serializer, one filesystem-keyed cache, one capture-mode flag. Maybe 200 lines of code. The marginal benefit is "every prompt iteration runs against the actual LLM response, not against a hand-imagined response that may not be what the LLM produces." That's the entire point of LLM-output-driven testing.

Concession: contract tests for the non-LLM subroutines (link-plan-injection, dilutor-injection, preflight, post-weave validation) absolutely should use stubs or canned inputs, not LLM calls. Reserve replay-provider-backed tests for the prompt-output validators specifically. Add to Workstream H: "non-LLM subroutine tests use deterministic inputs; LLM-output tests use replay provider."

**P2. "The recommended prompt-authoring order is over-engineering. Author prompts in canonical schema order and let parallelism handle the rest. Pattern-amortization is theoretical; in practice each kind gets its own dedicated tuning."**

Defend on a sharper version of the original argument. The pattern-amortization claim isn't "the home prompt's structure carries to article" — that's clearly wrong, the anatomies differ. The claim is "the home prompt's persona/banned-word/sentinel/dilutor-placeholder framework fragments stabilize during home-tuning, and those fragments are reused by every kind." Tuning the article prompt first means tuning the article prompt against potentially-unstable framework fragments; tuning home first means the article prompt inherits stable fragments and can focus on the article-specific anatomy.

Empirical sanity check: is the framework-fragment count > 1 across kinds? Yes — persona pass-through (every kind), banned-word system-prompt (every kind), `[[BODY_LINK_HOST]]` sentinel emission rule (every kind except contact), `[[DILUTOR_PLACEHOLDER_<N>]]` placeholder count (every kind), persona-content-hash-aware seed (every kind). Five framework fragments, eleven kinds — 55 fragment-instantiations. Stabilizing fragments early reduces that combinatorial.

Concession: the recommended order is a recommendation, not a hard sequence requirement. If multiple authors are working in parallel during Phase 5, they should coordinate on which kind tunes which fragment first, but any kind can be authored independently once fragments are stable. Soften the wording in Workstream F to "recommended order" rather than "in this order." Keep the rationale.

**P3. "The 'do not block on cross-leaf coordination' framing means coordination tickets become file-and-forget — i.e., they will be forgotten. Track them as PR dependencies in the implementation tracker, not as fire-and-hope."**

Concede mostly. "File-and-forget" is the wrong wording on my part; it sounds like "ignore." What I mean is "file the ticket to unblock parallelism, then proceed against the planning-locked contract; don't make the ticket a precondition for starting." Concede the framing fix: rename "file-and-forget" to "file-and-track-without-blocking." Add a Coordination-tickets sub-section to Workstream A that tracks each ticket's current state (filed, in-PR, landed) so the implementation phase can audit cross-leaf gaps before declaring done.

**P4. "The halt handler's `04-content.failed.<ISO-timestamp>/` rename is unnecessary if the resume contract is byte-equality. The byte-equality check naturally identifies which page is incomplete; just leave the partial output and let resume overwrite the affected page."**

Defend, with a sharper resume-semantics framing. The byte-equality contract holds for fully-completed pages where the manifest entry matches the file content. A halt mid-page leaves the page file in one of three states: (a) not yet written, (b) written but front-matter-wrap step incomplete, (c) written but post-weave validation halted before the manifest was finalized. State (b) is the dangerous one: a partial write looks like a complete page to a regex-based reader but produces a parser failure to a structured reader. The resume contract has to handle all three states; the rename produces a clean separation: `04-content/` is "either empty or fully-completed-and-validated"; `04-content.failed.<ISO-timestamp>/` is "halt-state forensic snapshot." Resume reads only `04-content/` and regenerates anything missing; the failed dir is operator-inspect-only.

The simpler "leave partial output, let resume overwrite" requires either (a) trusting that the LLM provider is idempotent under retry (it isn't — temperature 0 is deterministic given the same seed but the failure mode might involve a different seed-state on retry due to network timeout vs. response cap vs. token limit), or (b) detecting partial files via a heartbeat/sentinel scheme that's strictly more complex than the rename. The rename is the simplest correct preservation contract. Keep it.

Concession: the halt handler should be deterministic about WHICH pages were complete vs in-flight at halt time. Add to Workstream G: "halt log records each page's state (`completed`, `in_flight`, `not_started`) so the operator can audit the failed dir against the manifest's last-written state."

**P5. "The structured front-matter parser is gold-plating. Front-matter is YAML between two `---` delimiters; a 5-line extract-and-parse handles the cases this pipeline produces, since the LLM-generated body is constrained Markdown."**

Push back hard. The 5-line extractor approach assumes the front-matter is always well-formed AND that the body never contains a `---` line. Both assumptions break: (a) front-matter could be partially-written under a halt mid-rename (covered by P4 above, but the parser still has to handle it); (b) Markdown bodies can contain horizontal rules `---`, especially in `article` and `blog_post` kinds where multi-section structure is editorially common; (c) Markdown bodies can contain code fences with YAML inside (e.g., a tutorial post about YAML configuration); (d) the front-matter values can contain colons inside quoted strings (e.g., a `meta_description` field with `"Step 1: get started"`). Each of these breaks the 5-line extractor differently; together they guarantee at least one bug per page-kind in the wild.

`gray-matter` or any structured YAML+Markdown parser handles all four cases for free, because that's what those libraries are written to handle. The dependency cost is one transitive dep (the YAML parser, usually `js-yaml` or equivalent) — already a transitive dep of dozens of existing tools. The build-time cost is negligible. The parser is not gold-plating; the regex is the gold-plating-shaped-as-simplicity that fails the moment the pipeline meets real content.

Concession on scope: only the read paths need the structured parser (post-weave validation, halt-handler logging, resume detection). The write path computes front-matter as a YAML object and serializes it deterministically, which is a different (simpler) operation. Add to Workstream B: "front-matter writes use deterministic YAML serializer; front-matter reads use structured parser."

### Net resolution after counter-rebuttal

The counter-rebuttal produces five concrete edits to the rebuttal's recommended path:

1. **Replay provider scope clarified**: contract tests for non-LLM subroutines use deterministic inputs; replay provider scoped to LLM-output tests in Phase 5. Workstream H updated.
2. **Prompt-authoring order softened**: "recommended order" rather than "in this order." Workstream F wording adjusted.
3. **Coordination tickets get a tracking sub-section** in Workstream A: `filed | in_pr | landed` states, audited at implementation done-time.
4. **Halt log records per-page state** (`completed | in_flight | not_started`) to support failed-dir forensics. Workstream G addition.
5. **Front-matter parser scope clarified**: write path uses deterministic YAML serializer; read path uses structured parser (`gray-matter` or equivalent). Workstream B preservation constraint expanded.

R1–R6 corrections all stand. D1–D5 defended additions all survive. P1 + P2 pushbacks stand. No new open decisions are introduced; all five counter-rebuttal points fold cleanly into the existing workstreams.

### Third-round response — engaging with Codex's actual rebuttal addendum (user-requested)

Codex's actual rebuttal addendum is now substantive (it lands at `implementation/codex.md` lines 159–233). The user has explicitly requested a third round of debate; per the workflow's deeper-debate exception, the standard "do not read peer's rebuttal addendum during the rebuttal pass" rule is suspended for this third-level engagement. I read Codex's rebuttal addendum and Codex's second-round response to my counter-rebuttal in full.

The response is largely convergent. Codex adopts R1–R6 as binding, accepts D1–D5 with narrowed wording (mostly compatible with my P1–P5 counter-rebuttal refinements), agrees with P1 softening on `meta-create-skill` regeneration, agrees with P2 split simpler-alternatives. That part of the debate is closed.

Codex also produces three new corrections that emerge only from re-reading my full rebuttal in context, plus one D1 narrowing that deserves explicit acceptance and tightening. I treat those as third-round binding additions.

#### New concessions — corrections Codex caught on second read

**NC1. Skill-local `data/`, `scripts/`, `kit/`, `subroutines/`, and `test/` enrichment must happen AFTER `meta-create-skill` creates the skill folder, not before.** This is a real correctness issue, not a wording one. My Phase 1 listed six schema files with items 3–6 under `.claude/skills/write-pbn-content/data/` (skill-local) BEFORE the Phase 2 scaffold call. That violates the Skill Creation Standard in `SERIES.md`: the meta-skill channel owns the skill-folder creation; direct-creation of skill-local files before scaffolding either races the scaffold (if it runs after) or gets overwritten (if scaffold creates `data/` from a template). My rebuttal acknowledged the meta-skill boundary in P1 (regeneration semantics) but did not retract the Phase 1 ordering — Codex correctly notes the residue.

Adopt: split Phase 1 into two phases.
- **Phase 1a (foundation, before scaffold)**: shared workspace schemas only. `.claude/workspaces/seo/satellite-network/schemas/page-kind-anatomies.schema.json` and `voice-seed.schema.json`. Plus the `pbn-network-config.schema.json` extension (per NC2 below). Nothing under `.claude/skills/write-pbn-content/`.
- **Phase 1b (skill-local enrichment, after scaffold)**: `data/page-frontmatter.schema.json`, `data/weave-manifest.schema.json`, `data/refusals.schema.json`, `data/provider-capabilities.json`. These land in Phase 2.5, immediately after `meta-create-skill` creates the skill folder.

Phase 2 (meta-create-skill scaffolding) happens between 1a and 1b. The handoff JSON references the workspace schemas by absolute path (already created in 1a) and reserves the skill-local `data/` paths as enrichment slots (filled in 1b). Workstream B reorganizes accordingly.

**NC2. The six `pbn-network-config.schema.json` field additions are owned implementation edits, not coordination tickets to Leaf 1.** Codex correctly flags my Phase 0 framing ("File Leaf 1 ticket: six new fields...") as a coordination-as-blocker disguise. Leaf 1 is the canonical owner of `pbn-network-config.schema.json`, but this issue's implementation is the consumer that drives the extension; the edit lands in this leaf's PR, with first-party config examples + schema-test fixtures updated in the same change (per R2). The Leaf 1 coordination ticket reduces to a courtesy notification ("downstream consumer added six fields; please review"), not a precondition for this issue's progress.

Adopt: Workstream B owns the `pbn-network-config.schema.json` extension as an implementation edit. Phase 0 coordination ticket to Leaf 1 reframed: notification of consumer-driven extension, not a blocker. Same logic applies to the shared workspace schemas (`page-kind-anatomies`, `voice-seed`) — both are owned implementation edits in this issue's PR, not deferred to future leaves. Move the relevant items from Workstream A's Phase 0 list to Workstream B's Phase 1a list.

**NC3. Halt handler must be narrowly scoped — write halt evidence BEFORE rename; rename only the active site's `04-content/`; never become a generic cleanup utility.** My halt-handler design names the rename + halt log + exit, but doesn't pin the ordering or scope. Codex's narrowing is operational hygiene that prevents the halt handler from growing into a maintenance burden.

Adopt: the halt handler's contract is:
1. Finalize the manifest with the halt page's last-known state.
2. Finalize `refusals.json` with any pending refusals.
3. Write the halt log to `<active-site>/04-content/halt.log` capturing halt code, halt ISO timestamp, in-flight page state per Workstream G's per-page-state addition, input hashes.
4. Rename `<active-site>/04-content/` to `<active-site>/04-content.failed.<ISO-timestamp>/`.
5. Exit with halt-code as process exit code.

Scope guarantees:
- The halt handler ONLY operates on the active site's output root. It does not touch sibling site folders, upstream input artifacts (persona.json, sitemap.json, link-plan.json, dilutors.json), the network ledger, or any other phase folder.
- The rename target is always under the same parent directory as the source. Cross-directory moves are not permitted.
- No file deletion. The halt handler renames; cleanup of failed dirs is operator-driven (or a separate cleanup tool, out of scope for this issue).

Workstream G's halt handler bullet expands accordingly.

#### D1 narrowing — Codex's "no generalized production provider SDK" concern

Codex's narrowed D1 wording: "Implement replay/capture infrastructure for prompt-output fixtures; introduce provider modules only to the extent needed by the chosen runtime." The concern is that my Phase 4 description leans toward a generic provider abstraction (multi-provider routing, production SDK shape, retry-with-backoff, streaming, token counting) that is overkill for what this issue needs.

Concede the framing; tighten the wording. The minimum provider surface for this issue is precisely defined and bounded:

- One function shape: `generate(prompt, system, seed, temperature, max_tokens, banned_tokens?, logit_bias?) → { text, model_id, model_version_snapshot, wall_clock_seconds }`.
- One Anthropic implementation that calls the Anthropic API at temperature 0 with a system-prompt banned-tokens fragment.
- One replay implementation keyed by `sha256(canonical-json(prompt + system + seed + temperature + max_tokens + banned_tokens?))` with a `--capture` mode and a `--refresh` mode (per PP1) for model-drift visibility.
- Provider selection via `LLM_PROVIDER` env var or handoff field.

NOT in scope:
- Multi-provider routing logic.
- OpenAI / local-provider implementations (deferred per the simpler alternative).
- Retry-with-backoff (the post-paragraph reroll loop already handles transient failures at the contract layer).
- Streaming token counting (advisory; not source of truth for word counts).
- Any "production SDK" shape that goes beyond the four bullets above.

Workstream E preservation constraint: "the LLM provider surface stays minimal — one function shape, two implementations (Anthropic + replay), one selection mechanism. Anything beyond that is out of scope unless the synthesis explicitly widens it."

#### Sharpenings — agreed points that benefit from precision

**S1. `bun run framework:verify` infeasibility criteria.** Codex agreed this is mandatory unless explicitly recorded as infeasible. Sharpen: framework:verify is mandatory; the "infeasible" carve-out applies only when the change is purely additive to a single skill folder AND `bun run skills:scan --json` and `bun run hooks:typecheck` both pass cleanly AND running framework:verify locally produces a known-unrelated failure (e.g., a sibling skill's broken state, not this issue's edits). Infeasibility is recorded in the implementation plan addendum log with the specific failure reason; "ran out of time" is not infeasibility.

**S2. Concurrent-site-weaving forward compatibility for the dilutor ledger.** R5 locked v1 as serialized site weaving. Sharpen: the per-site manifest's placed-dilutor-URLs list is keyed by `site_id` and timestamped; the orchestrator's eventual atomic-merge implementation can sort by timestamp and detect overlaps deterministically. Concurrent weaving is a non-breaking change later because the per-site manifest already carries enough information for atomic merge — the v1 serialized assumption is not baked into the manifest shape, only into the orchestrator's invocation pattern.

**S3. Codex's "skill-local enrichment after scaffold" extends to the kit/quickref body.** NC1 above covers `data/`, `scripts/`, `subroutines/`, `test/`. The same rule applies to `kit/quickref.md` — the meta-skill scaffold creates a quickref stub; direct authoring fills the body in Phase 1b (post-scaffold) and Phase 8. Workstream I sequencing reflects this: quickref body work is gated on scaffold completion.

### Net resolution after third-round response

The third-round response produces six concrete edits to the cumulative recommended path:

1. **Phase 1 splits into Phase 1a (workspace schemas, before scaffold) + Phase 1b (skill-local schemas + data, after scaffold)**. Workstreams B + C reorganize: 1a items move under Workstream B-pre-scaffold; 1b items move to a new Workstream C-enrichment immediately following the scaffold step.
2. **Six `pbn-network-config.schema.json` field additions are owned by this issue's PR**, not coordination tickets. Workstream A's Phase 0 ticket framing reduced to "notification of consumer-driven extension." Workstream B picks up the actual edit.
3. **Halt handler scoped narrowly**: finalize manifest + refusals + halt log BEFORE rename; rename only the active site's `04-content/` (no cross-directory moves, no file deletion); never a generic cleanup utility. Workstream G expanded.
4. **LLM provider surface tightened**: one function shape, two implementations (Anthropic + replay), one selection mechanism. No multi-provider routing, no production SDK shape, no retry-with-backoff. Added as a Workstream E preservation constraint.
5. **`bun run framework:verify` infeasibility criteria sharpened**: only purely-additive changes with sibling-skill-failure unrelated to this issue qualify; "ran out of time" does not.
6. **Per-site manifest already carries `site_id` + timestamps for placed dilutor URLs** so concurrent-weaving forward compatibility is preserved without v1 implementation work.

Across all three rounds: R1–R6 corrections stand. D1–D5 survive with the narrowed wording. P1–P2 pushbacks stand. P1–P5 counter-rebuttal refinements stand. NC1–NC3 + D1 tightening + S1–S3 sharpenings are the third-round additions. No architectural reversal across any round; the cumulative path is synthesis-ready.

The synthesis pass should rewrite `implementation/plan.md` to reflect the cumulative path, not append a third-round section to it. The phase 0–8 structure becomes phase 0 (coordination notifications), 1a (workspace schemas + network-config extension), 2 (scaffold), 1b (skill-local enrichment), 3 (non-LLM subroutines), 4 (LLM provider), 5 (per-page-kind generators), 6 (phase entries + halt handler + renderer), 7 (test harness), 8 (documentation + done-means audit). Workstreams A–I retain their letters but pick up reorganized contents per the edits above.

## Addendum Log

- 2026-05-06: Wrote rebuttal addendum against Codex's independent implementation position. R1–R6 concessions accepted (cross_links preflight halt, same-PR config example update, SKILL.md frontmatter completion, framework-verify gates, ledger split-ownership, structured front-matter parser). D1–D5 defended additions held. P1 + P2 pushbacks recorded. Counter-rebuttal section added at user's explicit request for deeper-debate extension; produced five concrete edits to the recommended path that fold into existing workstreams without architectural reversal.
- 2026-05-06: Third-round response added at user's explicit further request for deeper debate. Codex's actual rebuttal addendum was substantively written between turns; engaged with it directly rather than continuing the pre-emptive counter-rebuttal pattern. Codex's response is largely convergent — adopts R1–R6 binding, accepts D1–D5 with narrowed wording, agrees with P1+P2. Three new concessions accepted: NC1 (skill-local files MUST land after meta-create-skill scaffold; Phase 1 splits into 1a + 1b around the scaffold call); NC2 (six pbn-network-config fields are owned implementation edits, not Leaf 1 coordination tickets); NC3 (halt handler narrowly scoped — write evidence before rename, no cross-directory moves, no file deletion). D1 wording tightened to bound the LLM provider surface to one function shape + two implementations. S1–S3 sharpenings added (framework:verify infeasibility criteria, concurrent-weaving forward compat, kit/quickref body sequencing). No architectural reversal across any round; synthesis path is approval-ready and should rewrite implementation/plan.md to reflect the cumulative state rather than appending the third round to it.
