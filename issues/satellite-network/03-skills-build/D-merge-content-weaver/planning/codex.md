# Position

Codex recommends building `.claude/skills/write-pbn-content/` as a new sibling skill that owns per-site Markdown generation end to end, with no runtime composition of `write-content` and no mutation of upstream planning artifacts.

The planning brief is right that this leaf is not a thin wrapper around existing copywriting skills. The weaver has to join five contracts at once: sitemap pages, persona voice, planned client links, dilutor links, and audit-visible evidence. That makes link placement and refusal reporting part of the generation contract, not a cleanup pass after generic copy exists.

The skill should be generated through `meta-create-skill` per `issues/satellite-network/SERIES.md`, then enriched with direct-authored schemas, prompt templates, validation rules, and fixtures. The generated skill should remain a production skill with `disable-model-invocation: true`, `workspace: writing`, `model: opus`, and partitioned subroutines.

The implementation plan must tighten four planning details before execution:

1. Use the live Leaf 4 `page_kind` enum exactly as published by `.claude/skills/arch-randomize-pbn-anatomy/data/sitemap.schema.json`: `home`, `service`, `service_city`, `about`, `contact`, `blog_post`, `topn_list`, `provider_review`, `comparison`, `article`, `topic_hub`. Human-facing aliases such as `service-city`, `top-n`, `per-provider-review`, and `info-article` may appear in prose, but file paths, manifests, schemas, and handoff JSON should use the canonical enum.
2. Reuse the existing network-config concept `body_link_target_unsatisfied_policy` instead of adding a parallel `body_link_refusal_mode`. If the existing enum is not expressive enough, extend that field in place instead of creating a second knob for the same decision.
3. Treat the existing `write-network-link-plan` contract as authoritative: it emits one `client_link` per page with `position: "footer" | "body"` and separate `dilutors.json`. The weaver places or refuses those inputs; it does not rebalance anchor distribution or re-plan eligibility.
4. Resolve banned-word source ownership cleanly. The brief names `data/llm-tic-bans.json`, but the live artifact is currently `.claude/skills/arch-randomize-pbn-anatomy/data/llm-tic-bans.json`, and `SERIES.md` says Leaf 2 will also publish `data/voice-pools/universal-bans.json`. The weaver should read an explicit handoff path or a shared satellite-network data path, not hard-code another skill's internal data path.

# Recommended Direction

Build a partitioned sibling skill named `write-pbn-content` and make it the sole owner of prose generation, link placement, refusal output, banned-word filtering, and weave evidence.

The central architecture should be:

- `validation/preflight`: load and validate persona, sitemap, link-plan, dilutors, config, optional schema payload, optional layout plan, banned-token list, and universal voice bans.
- `phases/dry-run-feasibility`: evaluate the link-plan against page kinds before generation and report likely body-link refusals without writing pages.
- `phases/per-site`: run the full per-site weave after preflight.
- `targeted/page-kind-*`: one generator per canonical page kind.
- `prep/persona-prompt-fragment`: convert persona archetype, tone, writing instructions, and structured voice seed into a deterministic prompt fragment.
- `prep/banned-word-prompt-fragment`: produce the model-facing banned-token and banned-transition constraints.
- `validation/banned-word-paragraph-scan`: scan generated paragraphs and reroll the paragraph under a deterministic retry budget.
- `finalize/link-plan-injection`: place footer and body client links, or record body-link refusals when the page cannot host the planned body link naturally.
- `finalize/dilutor-injection`: replace deterministic dilutor placeholders with planned dilutor links and validate counts.
- `validation/post-weave`: validate page files, front matter, refusal coverage, manifest coverage, link placement, banned-token absence, and schema compliance.

Do not compose `write-content` at runtime. Its contract is business-copy oriented, keyed to `ia_path`, `wireframes_path`, `brand_voice_path`, unit specs, and a broad business taxonomy. Content weaver needs a narrower satellite-network contract keyed to persona, sitemap `page_kind`, link-plan, dilutors, and audit evidence. Adapting `write-content` would require synthesizing temporary inputs and then undoing or constraining its normal behavior. That adds a second content authority without reducing the hardest work: refusal-safe link placement and anti-pattern filtering.

Use page-kind prompts that generate link-host zones deliberately rather than trying to insert body links through broad text search after the fact. The generator should know whether a page kind has a natural body-link host. For example, `contact` should normally have no body-link host, while `article`, `blog_post`, `comparison`, and `provider_review` can carry a planned body link if the planned anchor fits the topic. The injector should verify and materialize the placement; the generator should not receive target URLs directly unless the prompt requires only anchor-host planning.

Keep `refusals.json` as a first-class output even when empty. Its schema should distinguish:

- no natural host for this page kind
- topic mismatch
- anchor text mismatch
- planned position impossible
- deterministic probe rejected the placement

Default policy should map to the existing `body_link_target_unsatisfied_policy`. Codex recommends `warn` or an equivalent accept-and-report mode for normal production, `halt` for strict QA fixtures, and operator override only when the orchestrator has a human approval checkpoint. The weaver should never mutate `link-plan.json`; relocation belongs to a re-run of `write-network-link-plan` with `excluded_slugs` or an orchestrator-mediated operator decision.

For determinism, include the content of the persona and planning inputs in hashes. A seed derived only from `persona.id`, niche, geography, and seed can miss meaningful changes inside `voice_seed` or `writing_instructions`. Use a page seed shaped like `sha256(site_id|page_slug|sitemap_page_hash|persona_hash|link_plan_page_hash|dilutors_page_hash|weaver_version|model_id|network_seed)`. Record that seed in page front matter and `weave-manifest.json`.

For banned-word control, combine prompt-level avoidance with post-paragraph validation. If the provider supports token penalties or logit bias, use it as an optimization, not as the only enforcement layer. The invariant that matters to Leaf 9 is the emitted Markdown, so the final validator must scan the actual output with the same tokenizer contract the audit uses.

The manifest should be audit-first, not prose-first. `weave-manifest.json` should make it trivial for Leaf 9 to answer: which pages were generated, which client links were placed or refused, which dilutors were placed, which banned-token rerolls happened, what seeds and input hashes produced the output, and whether a page was generated under a drift acceptance flag.

# Risks

1. Page-kind name drift is already present in the planning brief. The live sitemap schema uses underscore names such as `service_city`, `topn_list`, `provider_review`, and `article`; the brief also uses hyphenated or renamed labels. If implementation follows the brief labels directly, downstream schema validation and artifact lookup will split.

2. Adding `body_link_refusal_mode` beside `body_link_target_unsatisfied_policy` creates two sources of truth for the same operator decision. This will make orchestrator behavior ambiguous when one field says halt and the other says accept.

3. A post-hoc insertion strategy can fabricate context even if the prose generator was clean. If the injector is allowed to patch a sentence into the body just to host an anchor, it recreates the exact failure mode this issue is trying to prevent.

4. Runtime composition with `write-content` looks cheaper but hides complexity. The adapter would need to generate temporary brand voice files, map satellite page kinds to business content unit specs, suppress conversion-copy assumptions, then perform the same refusal and audit-evidence work afterward.

5. Hard-coding the banned-token path to another skill's internal folder creates coupling to Leaf 4's implementation layout. The weaver should consume a shared contract path or explicit handoff input so Leaf 9 and Leaf 2 can coordinate the final source.

6. Provider-specific banned-word controls can create false confidence. Token penalties vary by provider and model; schema and audit guarantees must come from deterministic output validation.

7. Front-matter duplication can drift from the manifest. If `placed_links` appears both in page front matter and `weave-manifest.json`, post-weave validation must compare them exactly or the build and audit can read different truths.

8. Partial output cleanup can erase useful failure evidence. Renaming a failed output folder is reasonable, but the manifest or run log must preserve the specific page, error code, input hashes, and refusal state that caused the halt.

# Simpler Alternative

If the full partitioned skill is too large for one implementation pass, keep the sibling skill decision but reduce the first build to a strict vertical slice:

- generate only the canonical page kinds needed for one 10-page fixture network
- support footer links, body links, dilutors, refusals, banned-token scanning, and manifest output for those pages
- include placeholder prompt templates for the remaining canonical page kinds only if `meta-create-skill` requires the subroutine folders, with execution blocked by explicit `UNSUPPORTED_PAGE_KIND` until their prompts are completed

This is simpler than composing `write-content` because it preserves one owner for the weaver contract. The tradeoff is that the issue would need a follow-up before all site types are production-ready. If this leaf must be complete in one pass, do not take this alternative.

# Checklist

- [ ] Keep the issue as a sibling skill: `.claude/skills/write-pbn-content/`.
- [ ] Generate the skill skeleton through `meta-create-skill`; do not hand-author generated `SKILL.md`, generated quickref scaffolding, or generated subroutine files before the meta-skill step.
- [ ] Use canonical `page_kind` values from Leaf 4's live sitemap schema in all paths, schemas, manifests, fixtures, and handoff JSON.
- [ ] Add any human-readable page-kind labels as aliases only, never as artifact keys.
- [ ] Drop `compose_write_content` from the recommended default path; if retained for operator experimentation, mark it non-production until fixtures prove parity.
- [ ] Replace the proposed `body_link_refusal_mode` addition with an extension or reuse of `body_link_target_unsatisfied_policy`.
- [ ] Define the exact mapping from `body_link_target_unsatisfied_policy` values to weaver behavior, including halt, warn/accept, and operator override behavior.
- [ ] Keep `link-plan.json` immutable during weaving.
- [ ] Route relocation through the orchestrator or a re-run of `write-network-link-plan` with `excluded_slugs`.
- [ ] Add `phases/dry-run-feasibility` so the orchestrator can detect likely body-link refusals before spending generation budget.
- [ ] Validate every required input at preflight and report the complete missing or invalid list in one structured halt.
- [ ] Read banned-token and universal-ban sources from explicit handoff paths or shared satellite-network contract paths.
- [ ] Use prompt-level banned-word avoidance plus post-paragraph deterministic scanning.
- [ ] Record paragraph reroll counts, final seeds, model id, and input hashes in `weave-manifest.json`.
- [ ] Use provider token penalties only when provider capabilities say they are supported.
- [ ] Define provider capability data as advisory execution metadata, not as the source of correctness.
- [ ] Generate dilutor placeholders during page-kind generation and replace them from `dilutors.json` only after generation.
- [ ] Validate exact dilutor counts per page against `dilutor_count_range` or the per-page dilutor plan.
- [ ] Emit `04-content/refusals.json` for every run, including `refusals: []` when empty.
- [ ] Validate every page in `sitemap.json` has exactly one `04-content/pages/<slug>.md`.
- [ ] Validate every client link in `link-plan.json` is either placed or refused.
- [ ] Validate page front matter against `data/page-frontmatter.schema.json`.
- [ ] Validate `weave-manifest.json` against `data/weave-manifest.schema.json`.
- [ ] Validate `refusals.json` against `data/refusals.schema.json`.
- [ ] Compare page-front-matter placed links against manifest placed links if both surfaces retain link lists.
- [ ] Add fixtures covering a clean 10-page run, contact-page body-link refusal, strict halt on refusal, banned-token reroll success, banned-token reroll exhaustion, dilutor count mismatch, and deterministic resume.
- [ ] Add a fixture proving the underscore page-kind names from Leaf 4 pass through the whole weave without alias drift.
- [ ] Add a fixture proving a changed `voice_seed` or `writing_instructions` changes the recorded persona hash and page seed.
- [ ] Run `bun run skills:scan --json`, `bun run hooks:typecheck`, and `bun run framework:verify` after implementation.

## Rebuttal Addendum

Claude's independent position is directionally strong and usefully more operational than the original phase brief. I agree with the major conclusions: build a sibling skill, close the `write-content` composition fork in favor of owned generation, keep per-page-kind generators, treat refusal as a load-bearing primitive, add dry-run feasibility, record richer manifest evidence, and pin drift-sensitive inputs.

The main synthesis task is not choosing between two incompatible plans. It is pruning duplicate knobs and preserving the primitives that actually reduce runtime ambiguity.

### Agreement to carry forward

1. Own generation entirely. Claude's C1 and Codex's independent position converge here. `write-content` has a different input contract and would force adapter artifacts that do not reduce the hardest work.

2. Use canonical Leaf 4 page-kind values. Claude's R1 fully accepts Codex's live-repo correction. The synthesized plan should rewrite every artifact path, subroutine id, schema enum, fixture, and manifest reference to `home`, `service`, `service_city`, `about`, `contact`, `blog_post`, `topn_list`, `provider_review`, `comparison`, `article`, `topic_hub`.

3. Reuse `body_link_target_unsatisfied_policy`. Claude's R2 fully accepts Codex's concern. The new `body_link_refusal_mode` field should be removed from the plan. The weaver behavior should map to the live enum: `halt` blocks, `warn` records and continues, `operator_override` requires explicit approval.

4. Treat `client_link` as singular per page. Claude's R3 is correct and should simplify Workstream C. The live link-plan contract is a binary `footer` or `body` decision for one client link per page, not a paragraph-index placement language.

5. Read banned-token and universal-ban sources from handoff inputs or shared contract paths. Claude's R4 accepts the same root issue Codex raised: no hard-coded dependency on another skill's internal data folder.

6. Fold input hashes into the page seed. Claude's R5 improves both positions. The page seed should include page-specific sitemap, persona, link-plan, dilutor, skill-version, model, and network seed inputs.

7. Let generation create link-host zones; let injection verify and materialize. Claude's R6 is the best version of the refusal design. The injector must not patch new prose into the page just to make a body link fit.

### Pushback for synthesis

1. Keep `refusals-explained.md`, but make it a rendering of `refusals.json`, not a second source of truth. Claude is right that the operator needs readable refusal context. The contract should say `refusals.json` is canonical and `refusals-explained.md` is generated from the same refusal records plus probe excerpts. If the two disagree, post-weave validation fails.

2. Keep the network reroll ceiling, but put it in the content config namespace if the existing schema structure allows it. Claude's M3 catches a real operational failure mode. The plan should avoid scattering top-level config fields when `content` or a weaver-specific nested object can own generation controls.

3. Keep the page-kind anatomy schema, but define it as data consumed by prompts and validators, not as a full substitute for prompt QA. Claude's M4 is useful because Leaf 9 can validate section presence, word-count bands, placeholder counts, and body-link-host rules. It should not claim to prove prose quality.

4. Keep explicit drift halts, but avoid one flag per artifact if the framework already has an operator-confirmation vocabulary. The synthesized plan needs specific drift codes in the manifest and run log. The CLI or orchestrator surface can expose one structured acceptance mechanism carrying `artifact`, `old_hash`, `new_hash`, and `reason`.

5. Keep provider token penalties as an optimization only. Claude's original C3 leans heavily on token-level bias; Claude's rebuttal accepts Codex's framing that final correctness comes from deterministic output scanning. The merged plan should state that provider capabilities can reduce rerolls but never replace post-generation validation.

6. Do not overfit dry-run to network-wide generation inside this per-site skill. A per-site `dry-run-feasibility` mode is clearly in scope. A network aggregate report is an orchestrator responsibility unless the skill is explicitly invoked with a network bundle. The weaver can emit per-site dry-run reports; Leaf 17 can aggregate them.

### Rebuttal of Claude's rebuttal addendum

Claude's rebuttal mostly strengthens the merged plan by conceding live-contract corrections. I only dispute three edges.

First, Claude defends the full 11-kind v1 against Codex's vertical-slice fallback, and I agree with the desired end state. The important qualifier is implementation risk. The synthesis should require all 11 canonical page kinds for completion, but it should preserve Codex's fallback as a blocked-status escape hatch if implementation reveals the prompt workload is too large for one issue. That fallback must not be treated as success criteria.

Second, Claude's proposed drift surface can become too noisy if every artifact drift has a bespoke override flag. The issue needs precise drift detection, not necessarily a wide CLI. Store drift acceptances as structured manifest records and let the orchestrator decide how many operator-facing controls it exposes.

Third, `refusals-explained.md` should not feed new facts back into the workflow. It is an operator-readable explanation of refusal records, probe evidence, and candidate excerpts. The machine contract remains `refusals.json` plus `weave-manifest.json`; the Markdown explanation is for review and Leaf 13 display.

Net: adopt Claude's concessions R1 through R6, preserve Claude's M1, M3, M4, and drift halt ideas with the scoping above, and carry Codex's guardrails into synthesis: one canonical enum, one refusal policy field, immutable upstream artifacts, no prose patching during injection, explicit handoff paths, and manifest-first audit evidence.

## Addendum Log

- 2026-05-06: Wrote Codex independent planning position from `planning/plan.md` and live repo context only.
- 2026-05-06: Added Codex rebuttal addendum, including the user-requested second-round response to Claude's rebuttal addendum.
