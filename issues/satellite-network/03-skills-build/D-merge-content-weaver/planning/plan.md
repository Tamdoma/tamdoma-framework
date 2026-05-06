# Planning — Content Weaver

## User Intent Snapshot

- **Requested change**: Stand up the per-site content generator that emits one Markdown file per page in `sitemap.json`, weaves in the planned link payload (footer always, body per `link-plan.json`, dilutors per `dilutors.json`), respects the per-site persona's archetype + voice_seed + writing_instructions, and refuses to fabricate editorial context for body links that have no natural home.
- **Outcome sought**: A deterministic per-site pass that (a) consumes persona, sitemap, dilutors, link-plan, schema, and design-system layout, (b) emits `04-content/pages/<slug>.md` for every page in `sitemap.json` with the planned link payload exactly placed, (c) writes a `04-content/refusals.json` record when a body-link plan cannot be honored without sentence-level fabrication, (d) emits `04-content/weave-manifest.json` capturing per-page word counts, anchor-text choices, and the list of placed links so the audit (Leaf 9) and the orchestrator can verify against the plan.
- **Why this matters now**: The weaver is the sole producer of body content for the network. Without it, every downstream phase (build → anonymize → audit → deploy) has nothing to operate on. It is also the single most LLM-text-heavy phase in the series, which makes it the primary source of LLM-tic clustering risk; pinning its persona-pass-through and link-injection contract here keeps Leaf 9's audit checks meaningful instead of measuring reactionless tokens.
- **Constraints and exclusions**: The weaver does not invent links — every link it places comes from `link-plan.json` or `dilutors.json`. The weaver does not modify any input artifact. The weaver does not own anchor-text distribution targets (set by Leaf 5's link-plan). The weaver does not generate the JSON-LD payload (owned by Leaf 3). The weaver does not produce HTML (Astro build at Leaf 11 turns Markdown into HTML).
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Decision trigger**: Locked when a 10-page site can be generated end-to-end with persona + link-plan honored exactly (or with refusals.json populated for the unhonored subset), and the audit at Leaf 9 passes the weaver's output for both link-payload and LLM-tic checks against fixture inputs.

## Scope

This issue produces a new sibling skill at `.claude/skills/write-pbn-content/` — heavyweight production skill, `disable-model-invocation: true`, `workspace: writing`, two modes (`per-site` for full generation; `dry-run-feasibility` for orchestrator preflight). The full skill folder is generated through `meta-create-skill` per the Skill Creation Standard in `SERIES.md`; direct authoring is reserved for prompt template bodies, schema files, data files, the test harness, and the `kit/quickref.md` body.

In scope:

- New skill `.claude/skills/write-pbn-content/` with `mode: per-site` and `mode: dry-run-feasibility`.
- Per-page-kind generator subroutines, one per canonical `page_kind` value from the live `arch-randomize-pbn-anatomy/data/sitemap.schema.json` enum: `home`, `service`, `service_city`, `about`, `contact`, `blog_post`, `topn_list`, `provider_review`, `comparison`, `article`, `topic_hub` — 11 kinds, all underscore-cased. Human-readable labels ("info article", "top-N list") are allowed in operator prose only; every artifact key, schema enum value, subroutine folder name, manifest field, and handoff-JSON entry uses the canonical underscore form.
- Persona pass-through: read `01-persona/persona.json`; apply `brand_archetype` + `tone_of_voice` + `writing_instructions` + structured `voice_seed` to every page generation in this site. Voice seed is consumed against `data/voice-seed.schema.json` (versioned, shared with Leaf 2).
- Link-plan injection: read `04-content/link-plan.json`. The live link-plan schema emits exactly one `client_link` per page with `position: "footer" | "body"` and a planned anchor text. Footer placement is mandatory and goes in the page footer template. Body placement targets the page-kind's body-link host paragraph, which the generator emits as a `[[BODY_LINK_HOST]]` sentinel during prose generation. The injector replaces the sentinel with the planned anchor link, or — if the generator declined to emit a host — emits a refusal record. The injector never patches new prose into the page just to host an anchor; that pattern recreates the LLM-tic clustering this issue exists to prevent.
- Optional anchor-text-vs-host-topic probe: when `body_link_anchor_probe_enabled` is `true` (default), a deterministic single-call YES/NO probe verifies that the planned anchor text is topically compatible with the generator-emitted host paragraph. Probe is seeded with `sha256(<page-seed>:link-injection-probe:<anchor-text>)`, runs at temperature 0, and its response is recorded in the manifest as evidence. NO with rationale emits a refusal with `reason: anchor_text_mismatch`. Operators on tightly-scoped niches can disable the probe.
- Dilutor injection: read `04-content/dilutors.json`. Each page-kind generator emits exactly N `[[DILUTOR_PLACEHOLDER_<N>]]` tokens at editorially-justified positions, where N is sampled from the page's `dilutor_count_range` (per the live `dilutors.schema.json`). The dilutor injection subroutine replaces each token with a Markdown link to the corresponding dilutor URL.
- Network-wide dilutor URL ledger: on weave start, the weaver reads `network_dilutor_ledger_path` (provided via handoff) and records every dilutor URL it places. If a planned dilutor URL is already in the ledger, the weaver halts the site with `DILUTOR_URL_COLLISION` and points at Leaf 5 to source a replacement. This makes Leaf 5 responsible for sourcing N×P unique dilutor URLs across the network; the alternative is silent cross-site outbound-link footprints.
- Refusal protocol: when no body-link host can be honored, write a refusal record per `data/refusals.schema.json` with structured `reason` enum (`no_natural_host`, `topic_mismatch`, `anchor_text_mismatch`, `planned_position_impossible`, `deterministic_probe_rejected`), candidate-section excerpt, probe response (when applicable), and weaver's recommended next action. Behavior on refusal is controlled by the existing network-config `body_link_target_unsatisfied_policy` enum (`halt` | `warn` | `operator_override`); the weaver does not introduce a parallel knob.
- Operator-readable refusal rendering: emit `04-content/refusals-explained.md` as a deterministic rendering of `refusals.json` plus probe excerpts. `refusals.json` is canonical; if the two surfaces disagree, post-weave validation fails. Leaf 13 status report consumes both for operator review.
- Banned-word filtering: source paths come from explicit handoff inputs (`banned_token_path`, `universal_voice_bans_path`) — no hard-coded path to another skill's internal data directory. Per-paragraph deterministic post-generation scan + reroll under a per-paragraph budget (default 3). Where the LLM provider supports logit-bias or first-token penalties (per `data/provider-capabilities.json`), bias is applied as an optimization to reduce reroll rate; final correctness comes from deterministic post-generation scanning, not from the bias path.
- Per-run reroll ceiling: the weaver receives `weaver_reroll_ceiling_per_run` (integer, set by orchestrator from network-wide budget) and halts the current site with `WEAVER_REROLL_CEILING_EXCEEDED` if accumulated rerolls within the run exceed the ceiling. Orchestrator owns network-wide budget arithmetic; weaver owns the in-run halt because reroll storms fire mid-run before the orchestrator sees the manifest.
- Per-page output: `04-content/pages/<slug>.md` containing front-matter (slug, kind, title, meta description, schema-payload reference, layout-plan reference, weaver seed, weaver skill version, weaver run id) + body Markdown with link payload exactly placed. Front-matter does NOT denormalize `placed_links`; that list lives in the manifest as the single source of truth.
- Per-site weave manifest at `04-content/weave-manifest.json`: schema version, ISO timestamp, weaver skill version, weaver model id + version snapshot, weaver run id, all input-artifact hashes, drift acceptances (structured records carrying `artifact`, `old_hash`, `new_hash`, `reason`), per-page records with word count, sentence count, sentence-length CV, banned-word reroll count, wall-clock seconds, generation seed, placed links (kind, anchor text, anchor kind, target URL, position), and refusals.
- Per-site dry-run feasibility report: `mode: dry-run-feasibility` performs preflight checks per site (every input present and parseable, link-plan body-link distribution feasible against the page-kind anatomy schema, dilutor count consistent with `dilutor_count_range`) and emits `04-content/dry-run-report.json` without generating prose. Network-aggregate rollup is the orchestrator's responsibility, not the weaver's.
- Determinism: per-page generation seeded by `sha256(site_id|page_slug|sitemap_page_hash|persona_content_hash|link_plan_page_hash|dilutors_page_hash|weaver_skill_version|model_id|network_seed)` so resume runs produce byte-identical Markdown given identical inputs. Per-paragraph reroll seed is `sha256(<page-seed>:paragraph-<N>:reroll-<M>)`. Drift halts fire per axis (`PERSONA_CONTENT_DRIFT`, `SITEMAP_DRIFT`, `LINK_PLAN_DRIFT`, `DILUTORS_DRIFT`, `WEAVER_MODEL_DRIFT`, `VOICE_SEED_SCHEMA_DRIFT`) so the operator can detect unintended changes alongside intended ones; operator override is recorded as a structured `drift_acceptances` array in the manifest, with the orchestrator deciding what CLI surface to expose.

Out of scope:

- The link-plan generation itself. Owned by Leaf 5 (`write-network-link-plan`).
- The dilutor sourcing. Owned by Leaf 5; this issue adds the cross-site uniqueness constraint as a coordination ask.
- The schema/JSON-LD payload. Owned by Leaf 3.
- The layout-plan section ordering. Owned by Leaf 7.
- The Astro build. Owned by Leaf 11.
- The DOM anonymization. Owned by Leaf 8.
- The audit. Owned by Leaf 9.
- Voice-drift maintenance (post-launch quarterly rotation). Owned by Leaf 15.
- Network-aggregate dry-run rollup. Orchestrator's responsibility (Leaf 17).
- Anchor-text distribution targeting. Set at link-plan time by Leaf 5; the weaver only places.

## Non-Goals

- Subroutine on `write-content`. Rejected (see Decision D1 below): different input contract (`brand_voice_path` + `wireframes_path` + business-scope unit specs), per-unit invocation overhead × 11 page-kinds × pages × sites, release-cadence coupling that ties PBN footprint-defense work to a non-PBN production surface, and the page-kind enum does not 1:1 map.
- Subroutine on `write-draft-landing-copy`. Rejected: locked to Joanna Wiebe's Copyhackers methodology and conversion-focused landing-page anatomy. PBN content is editorial across many page kinds, not single-CTA conversion copy.
- Single-prompt mega-page generation. Rejected (see Finding 2): per-page-kind subroutines keep prompt complexity bounded and let each kind's prompt be tuned independently.
- Owning anchor-text distribution. Set at link-plan time by Leaf 5.
- Owning the canonical banned-word list. Leaf 9 (and Leaf 2's universal voice bans) own the source artifacts; the weaver consumes them via explicit handoff paths.
- Mutating any upstream input artifact. The weaver does not rewrite `link-plan.json`; relocation requests go to a re-run of `write-network-link-plan` with `excluded_slugs`.
- Post-hoc patching of generated prose to host an anchor. The injector verifies the generator emitted a `[[BODY_LINK_HOST]]` sentinel; if not, refusal is the contract.
- A new `body_link_refusal_mode` config field. The existing `body_link_target_unsatisfied_policy` enum is the single knob.

## Deliverables

1. `.claude/skills/write-pbn-content/SKILL.md` — generated by `meta-create-skill`. Heavyweight production skill, `disable-model-invocation: true`, `workspace: writing`, `model: opus`, `tools: Read, Write, Glob, Grep, Bash`.
2. Per-page-kind generator subroutines under `subroutines/targeted/page-kind-<canonical_kind>/` — one folder per canonical underscore enum value. Each contains the page-kind-specific prompt template + post-generation validators. The prompt requires the LLM to emit a `[[BODY_LINK_HOST]]` sentinel only when the page-kind anatomy supports a body-link host AND the generated prose actually has a topically suitable paragraph; otherwise the prompt instructs the generator to omit the sentinel.
3. `subroutines/finalize/link-plan-injection/` — verify-and-place: footer placement is template-mandated, body placement replaces the sentinel or emits a refusal. Optional deterministic anchor-text-vs-host-topic probe gated by `body_link_anchor_probe_enabled`. Never patches new prose.
4. `subroutines/finalize/dilutor-injection/` — placeholder round-trip + network-ledger collision check; halts on `DILUTOR_COUNT_MISMATCH` or `DILUTOR_URL_COLLISION`.
5. `subroutines/prep/persona-prompt-fragment/` — converts persona archetype, tone, writing instructions, and structured voice seed into a deterministic system-prompt fragment.
6. `subroutines/prep/banned-word-system-prompt/` — emits the system-prompt fragment listing banned tokens. Source paths come from handoff inputs.
7. `subroutines/validation/banned-word-paragraph-scan/` — post-paragraph deterministic scan + reroll under per-paragraph budget; halts on `BANNED_WORD_REROLL_EXHAUSTED` or `WEAVER_REROLL_CEILING_EXCEEDED`.
8. `subroutines/validation/preflight/` — checks every input artifact is present and parseable; halts with `MISSING_INPUT: <list>` listing every missing input at once. Drives both `per-site` and `dry-run-feasibility` modes.
9. `subroutines/validation/post-weave/` — checks every page in sitemap has a corresponding `pages/<slug>.md`; checks every client_link in link-plan was either placed or recorded in refusals; checks the weave-manifest schema validates; checks `refusals.json` and `refusals-explained.md` are consistent; checks no banned-word leaked through.
10. `subroutines/phases/per-site/` — entry for the full per-site weave.
11. `subroutines/phases/dry-run-feasibility/` — orchestrator preflight mode that emits `04-content/dry-run-report.json` per site without generating prose.
12. Schema file `data/page-frontmatter.schema.json` defining the YAML front-matter shape every `pages/<slug>.md` carries (consumed by Leaf 11 Astro build).
13. Schema file `data/weave-manifest.schema.json` defining `04-content/weave-manifest.json`.
14. Schema file `data/refusals.schema.json` defining `04-content/refusals.json`.
15. Schema file `data/voice-seed.schema.json` (versioned, shared with Leaf 2) — pinned consumer contract for the structured voice_seed object.
16. Schema file `data/page-kind-anatomies.schema.json` (versioned) — shared satellite-network schema (sibling of `pbn-network-config.schema.json` under the satellite-network workspace schemas directory) — defines required sections, optional sections, body-link host rule, dilutor placeholder count, and target word-count band per canonical page_kind. Consumed by Leaf 5 (link-plan eligibility) and Leaf 10 (host-rule placement).
17. Data file `data/provider-capabilities.json` — per-provider banned-word enforcement layer (logit-bias availability, first-token penalty support); advisory metadata, never the source of correctness.
18. 11 per-page-kind prompt template bodies under each `subroutines/targeted/page-kind-<canonical_kind>/` folder — the load-bearing prose engineering work, direct-authored.
19. Test harness under `test/` — positive/negative fixtures per canonical page_kind, refusal probe determinism, dilutor-collision halt, persona-content-drift halt, model-version-drift halt, per-paragraph reroll budget exhaustion, per-run reroll ceiling exhaustion, an underscore-page-kind-passes-through fixture proving no alias drift, and a voice_seed-change-changes-page-seed fixture.
20. Operator quickref at `kit/quickref.md` covering: per-site invocation; refusal-handling decision tree mapping `body_link_target_unsatisfied_policy` values to weaver behavior; banned-word reroll budget tuning; voice-seed application semantics; per-axis drift halt + override workflow; expected wall-clock per network size; the relationship to Leaf 9's audit thresholds; the Leaf 11 front-matter coupling.
21. Additions to `pbn-network-config.schema.json` (owned by Leaf 1, edited here): `weaver_reroll_ceiling_per_run` (integer, default 100, orchestrator-set); `prose_generation_temperature` (number, range 0–1, default 0); `dilutor_placeholder_token` (string, default `[[DILUTOR_PLACEHOLDER_<N>]]`); `body_link_anchor_probe_enabled` (boolean, default `true`); `network_dilutor_ledger_path` (string); `weaver_voice_seed_shape_version` (string, lockstep with `data/voice-seed.schema.json`'s `_version`). Note: `body_link_target_unsatisfied_policy` already exists; `compose_write_content` is NOT added (D1 closed in favor of own generation); `body_link_refusal_mode` is NOT added (collides with the existing field). Per-axis drift override flags are NOT added at the network-config level; the weaver records structured `drift_acceptances` in the manifest, and the orchestrator decides whether to expose individual CLI flags or one structured acceptance mechanism.
22. Addendum to operator quickref documenting the simpler-alternative escape hatch: if the implementation budget overruns the full 11-kind prompt-engineering workload, the unblocked subset MUST cover at least one full sitemap of every `site_type` variant from the live sitemap schema (`fake_business`, `review_or_comparison`, `info_or_blog`); the blocked kinds halt with `UNSUPPORTED_PAGE_KIND` until follow-up. This is a documented fallback, not a v1 success criteria.

## Inputs Reviewed

- Seed `issues/P-draft-seo-satellite-network-blueprint.md` lines 218–224, 261–269, 511–519.
- `.claude/skills/arch-randomize-pbn-anatomy/data/sitemap.schema.json` lines 85–98 — canonical `page_kind` enum (11 underscore values).
- `.claude/skills/write-network-link-plan/link-plan.schema.json` line 22 + `kit/quickref.md` line 49 — `client_link` cardinality (exactly one per page) and `position: "footer" | "body"` grammar.
- `.claude/skills/write-network-link-plan/dilutors.schema.json` lines 5–14 — `dilutor_count_range` per-invocation field.
- `.claude/workspaces/seo/satellite-network/schemas/pbn-network-config.schema.json` lines 274–282 — existing `body_link_target_unsatisfied_policy` enum (`halt` | `warn` | `operator_override`, default `halt`); lines 283–305 — existing `dilutor_count_range` shape.
- `.claude/skills/arch-randomize-pbn-anatomy/data/llm-tic-bans.json` — current live banned-token artifact (path is internal to a different skill; not the canonical handoff source).
- `issues/satellite-network/SERIES.md` — Skill Creation Standard (meta-create-skill workflow); Leaf 2's planned `data/voice-pools/universal-bans.json` ownership.
- `.claude/skills/write-content/SKILL.md` lines 1–100 — confirmed `brand_voice_path` + `wireframes_path` + business-unit contract; not a fit for per-network persona rotation.
- `.claude/skills/write-draft-landing-copy/SKILL.md` lines 1–100 — Copyhackers methodology lock-in; not a fit for editorial-style multi-page-kind generation.
- Sibling Leaf 4 brief — page-kind enum lockstep across Leaves 3, 4, 6, 7, 10.
- Sibling Leaf 5 brief — link-plan and dilutor contracts.
- Sibling Leaf 7 brief — `layout-plan.json` as soft hints.
- Sibling Leaf 9 brief — banned-token list canonical owner; cross-site semantic similarity at audit time, not at write time.

## Findings

1. **Sibling skill at `.claude/skills/write-pbn-content/` is the only viable placement.** Both consultant positions converge on rejecting `write-content` and `write-draft-landing-copy` as host surfaces. The failure modes are: contract incompatibility (`write-content`'s `brand_voice_path` + `wireframes_path` + business-unit shape does not match the per-network persona + sitemap + link-plan + dilutors shape), invocation-overhead multiplication (1100+ subprocess invocations per network at composition layer), release-cadence coupling, and methodology lock-in (`write-draft-landing-copy`).

2. **Per-page-kind subroutines beat one mega-prompt.** The 11 canonical kinds have structurally distinct anatomies (a `home` page is hero + services + about-snippet + CTA; an `article` is a 1500–2500-word essay; a `topn_list` is a ranked list with per-entry blurbs). One parameterized prompt produces vaguely-correct-everywhere output. Per-kind subroutines also let body-link-host rules vary per kind: `home` body-link host is the about-snippet; `article` host is a recommendation paragraph near the conclusion; `provider_review` host is the comparison-summary; `contact` has no body-link host.

3. **Page-kind enum must use the live underscore values.** Codex's live read of `arch-randomize-pbn-anatomy/data/sitemap.schema.json` is binding: `home`, `service`, `service_city`, `about`, `contact`, `blog_post`, `topn_list`, `provider_review`, `comparison`, `article`, `topic_hub`. Any hyphenated label drifts from upstream and breaks downstream schema validation, artifact lookup, and audit cross-reference. The synthesized brief uses underscore values everywhere.

4. **The refusal protocol is the load-bearing primitive, and its trigger is generator-emitted host sentinel — not post-hoc search-and-patch.** Codex's framing wins the architectural fork: the generator owns body-link-host emission via `[[BODY_LINK_HOST]]` sentinel, and the injector verifies-and-materializes. A post-hoc patch (where the injector fabricates an editorial sentence to host a planned anchor) recreates exactly the LLM-tic clustering this issue exists to prevent. Claude's deterministic anchor-text-vs-host-topic probe survives as configurable defense-in-depth (`body_link_anchor_probe_enabled`, default `true`) for the case where the generator emitted a host but the planned anchor text is topically incompatible.

5. **`body_link_refusal_mode` collides with the existing `body_link_target_unsatisfied_policy`.** Verified live in `pbn-network-config.schema.json` lines 274–282: enum `["halt", "warn", "operator_override"]`, default `"halt"`. The synthesized brief drops the proposed parallel field and maps weaver behavior onto the existing enum. `relocate` mode is removed entirely; relocation belongs to a re-run of `write-network-link-plan` with `excluded_slugs`, not to weaver-side mutation of `link-plan.json`.

6. **`client_link` is singular per page in the live link-plan contract.** The earlier brief's `body-paragraph-N` and `body-list-item-N` position grammar was fiction. The live contract is one `client_link` per page with `position: "footer" | "body"`. The injector's job collapses to: footer → place in template footer; body → replace the page-kind's `[[BODY_LINK_HOST]]` sentinel or refuse.

7. **Banned-word filtering must happen during generation, not just after — but final correctness comes from deterministic post-generation scanning.** Both consultants converge: provider token penalties (where supported, per `data/provider-capabilities.json`) reduce reroll rate as an optimization; the post-paragraph deterministic scan + reroll loop is the source of truth. Banned-word source paths come from explicit handoff inputs (`banned_token_path`, `universal_voice_bans_path`), not hard-coded references to another skill's internal data folder.

8. **Voice_seed must be a versioned structured object, not a free string.** The weaver's contract forces resolution of Leaf 2's open decision: `data/voice-seed.schema.json` with `_version`, shared between Leaf 2 (producer) and Leaf 10 (consumer). Recommended initial shape: `{ sentence_length_target_cv: number, vocabulary_register: enum, sentence_starter_avoidance: [string], idiom_preference: enum }`. Version drift halts with `VOICE_SEED_SCHEMA_DRIFT`.

9. **Determinism is per-page seed with all input-artifact hashes folded in.** Both consultants converged on the extended seed shape: `sha256(site_id|page_slug|sitemap_page_hash|persona_content_hash|link_plan_page_hash|dilutors_page_hash|weaver_skill_version|model_id|network_seed)`. Per-paragraph reroll seed nests under the page seed for smallest blast radius on resume.

10. **Drift detection is per-axis; CLI surface is one structured acceptance mechanism.** The synthesized brief halts the weaver on each axis-specific drift (`PERSONA_CONTENT_DRIFT`, `SITEMAP_DRIFT`, `LINK_PLAN_DRIFT`, `DILUTORS_DRIFT`, `WEAVER_MODEL_DRIFT`, `VOICE_SEED_SCHEMA_DRIFT`). Operator override is recorded as a structured `drift_acceptances: [{artifact, old_hash, new_hash, reason}]` array in the weave-manifest. The orchestrator decides whether to expose per-axis CLI flags or one consolidated acceptance flag — that is a Leaf 17 surface concern, not a weaver-API concern.

11. **Network-wide dilutor URL uniqueness is a hard constraint.** The mitigation listed in the seed ("2 dilutors per page from non-competing local authorities") is insufficient — without a network-wide ledger, two sites can ship overlapping dilutor sets and produce a real footprint signal. The weaver enforces uniqueness against `network_dilutor_ledger_path` (provided via handoff) and halts on `DILUTOR_URL_COLLISION`. Coordination ask: Leaf 5 must source N×P unique dilutor URLs across the network and write the ledger atomically.

12. **Front-matter is a contract surface for Leaf 11's Astro build, but does NOT denormalize `placed_links`.** Both consultants converge: front-matter carries `slug`, `kind`, `title`, `meta_description`, `schema_payload_path`, `layout_plan_path`, `_weaver_seed`, `_weaver_skill_version`, `_weave_run_id`. Placed-links list lives in `weave-manifest.json` as the single source of truth; duplicating it into front-matter creates a drift surface that post-weave validation has to police.

13. **Reroll storms need a per-run ceiling enforced by the weaver, with budget arithmetic owned by the orchestrator.** A poorly-calibrated banned-token list can cause every paragraph to consume its full budget across an entire site silently. The weaver receives `weaver_reroll_ceiling_per_run` per invocation (set by the orchestrator from network-wide budget) and halts the current site mid-run if accumulated rerolls exceed the ceiling. This keeps the halt-mid-run semantics inside the weaver (the orchestrator only sees the manifest after the run completes) while preserving orchestrator ownership of the budget.

14. **Page-kind anatomy schema is a shared satellite-network contract, not a weaver-internal data file.** Both Leaf 5 (link-plan body-link eligibility) and Leaf 10 (weaver host-rule placement) consume the same per-kind structural definitions. The schema lives under the satellite-network workspace schemas directory (sibling of `pbn-network-config.schema.json`), versioned, with both leaves pinning the same `_version`.

15. **Refusals-explained.md is a deterministic rendering of refusals.json — not a second source of truth.** `refusals.json` is canonical; `refusals-explained.md` is generated from the same refusal records plus probe excerpts and candidate-section texts. Post-weave validation requires the two surfaces to be consistent; if they disagree, the weave fails. Leaf 13 status report consumes both for operator review.

16. **Cross-site voice differentiation is enforced upstream and at audit, not in the weaver.** Leaf 2's persona-generator owns archetype-blacklist; Leaf 9's audit owns cross-site semantic-similarity check. The weaver faithfully applies whatever persona it is given.

## Decision

The synthesized planning decision adopts every concession from the rebuttal exchange:

- **D1 (compose `write-content` vs own generation): closed — own generation entirely.** Both consultants converged. `compose_write_content` is dropped from network config; no `write-content` peer dependency.
- **D2 (refusal default mode): closed — reuse existing `body_link_target_unsatisfied_policy` (`halt` | `warn` | `operator_override`, default `halt`).** No new field. `relocate` mode removed entirely.
- **D3 (banned-word reroll budget): closed — default 3 per paragraph, operator-tunable via `banned_word_reroll_budget`.** Per-run ceiling `weaver_reroll_ceiling_per_run` (default 100, orchestrator-set) added.
- **D4 (prose generation temperature): closed — default 0.** Higher values are operator-tunable but document the determinism cost; resume requires either temperature 0 OR strict model-version pinning per the existing `_weaver_model_version_snapshot` halt.
- **D5 (voice_seed structured shape): closed — versioned `data/voice-seed.schema.json` shared with Leaf 2; initial shape per Finding 8.**
- **D6 (per-page-kind prompt content): closed for planning — defer to implementation phase prose engineering.** The 11 prompt template bodies are the load-bearing direct-authored work post-meta-create-skill.
- **D7 (dilutor placeholder token format): closed — `[[DILUTOR_PLACEHOLDER_<N>]]`.** Both consultants concur.
- **D8 (caching strategy for resume): closed — per-paragraph reroll within the affected page.** Combined with the extended seed shape from Finding 9, this is the smallest correct blast radius.
- **D9 (persona pass-through to write-content): moot under D1.**
- **D10 (front-matter schema): closed — field set per Finding 12 with `placed_links` denormalization REMOVED.**
- **D11 (halt-on-failure granularity): closed — page-level halt.** Partial-page emission is a correctness footgun; the audit cannot assess "this page is half-complete."

No real fork remains unresolved. The planning brief is approval-ready.

## Dependencies

Cross-leaf coordination asks (the synthesized brief carries these forward to the implementation phase):

- **Leaf 1 (`pbn-network-config.schema.json` extension):** add `weaver_reroll_ceiling_per_run`, `prose_generation_temperature`, `dilutor_placeholder_token`, `body_link_anchor_probe_enabled`, `network_dilutor_ledger_path`, `weaver_voice_seed_shape_version`. Do NOT add `body_link_refusal_mode` (collides with existing `body_link_target_unsatisfied_policy`) or `compose_write_content` (D1 closed).
- **Leaf 2 (persona generator):** publish `data/voice-seed.schema.json` (versioned) as the producer contract; publish `data/voice-pools/universal-bans.json` per `SERIES.md`.
- **Leaf 4 (page-kind enum):** the canonical underscore enum from `arch-randomize-pbn-anatomy/data/sitemap.schema.json` is the lockstep contract for Leaves 3, 4, 6, 7, 10.
- **Leaf 5 (`write-network-link-plan`):** consume shared `data/page-kind-anatomies.schema.json` for body-link eligibility; source N×P unique dilutor URLs across the network; write the ledger atomically; add `excluded_slugs` support for relocation re-runs.
- **Leaf 9 (audit):** publish the canonical handoff field name for `banned_token_path`; consume `weave-manifest.json` + `data/page-kind-anatomies.schema.json` + `refusals.json`; cross-check link-payload against link-plan; cross-check banned-word frequency against tokenizer contract; cross-check refusals-explained.md ↔ refusals.json consistency.
- **Leaf 11 (Astro build):** consume `data/page-frontmatter.schema.json`; pin schema version.
- **Leaf 13 (status report):** render refusals.json + refusals-explained.md excerpts; render manifest excerpts (per-page wall-clock, drift acceptances, refusal counts, reroll counts).
- **Leaf 17 (orchestrator):** gate real weave on `phases/dry-run-feasibility` pass; aggregate per-site dry-run reports into a network rollup; own network-wide budget arithmetic and pass `weaver_reroll_ceiling_per_run` per invocation; decide CLI surface for drift acceptance (per-axis flags vs single structured-acceptance flag); handle all `*_DRIFT` halts.
- **Leaf 15 (drip cadence):** the weaver is the production engine for new posts; voice-seed schema version pinning carries forward.

## Detailed Checklist

### Workstream A — Skill scaffolding via meta-create-skill

- [ ] Compose `meta-create-skill` handoff JSON: name `write-pbn-content`; description (40–80 words) per the synthesized scope; output-type `artifact`; subroutines array with the canonical underscore enum (~21 entries: 11 `targeted/page-kind-<canonical>`, `phases/per-site`, `phases/dry-run-feasibility`, `prep/persona-prompt-fragment`, `prep/banned-word-system-prompt`, `validation/banned-word-paragraph-scan`, `finalize/link-plan-injection`, `finalize/dilutor-injection`, `validation/preflight`, `validation/post-weave`); process-steps and validation-checks distilled from this brief.
- [ ] Spawn Task subagent invoking `meta-create-skill`; verify the generated folder structure.
- [ ] Confirm SKILL.md frontmatter: `disable-model-invocation: true`, `workspace: writing`, `model: opus`, `tools: Read, Write, Glob, Grep, Bash`, modes `per-site` and `dry-run-feasibility`.
- [ ] Operator quickref body authored at `kit/quickref.md` covering all topics from Deliverable 20.

### Workstream B — Per-page-kind generators (canonical underscore enum)

- [ ] `subroutines/targeted/page-kind-home/` — anatomy: hero + services-summary + about-snippet + CTA + footer. Body-link host: about-snippet section. Generator emits `[[BODY_LINK_HOST]]` sentinel only when the prose has a topically suitable host paragraph.
- [ ] `subroutines/targeted/page-kind-service/` — anatomy: service-name H1 + problem statement + service description + benefits list + CTA. Host: benefits list or recommendation paragraph.
- [ ] `subroutines/targeted/page-kind-service_city/` — city-aware variant of service. Host: same as service.
- [ ] `subroutines/targeted/page-kind-about/` — anatomy: founding story + values + team-snippet + community-mention + CTA. Host: community-mention section.
- [ ] `subroutines/targeted/page-kind-contact/` — anatomy: NAP block + form-or-instruction + hours + map-placeholder. Host: none (contact pages do not emit `[[BODY_LINK_HOST]]`).
- [ ] `subroutines/targeted/page-kind-blog_post/` — anatomy: title + intro + 3–5 H2 sections + conclusion + CTA. Host: conclusion or relevant H2.
- [ ] `subroutines/targeted/page-kind-topn_list/` — anatomy: intro + ranked list of N entries (rank, name, blurb, pros, link-out). Host: client-entry blurb.
- [ ] `subroutines/targeted/page-kind-provider_review/` — anatomy: provider name H1 + verdict + pros/cons + comparison-summary + CTA. Host: comparison-summary or "see also" footer line.
- [ ] `subroutines/targeted/page-kind-comparison/` — anatomy: intro + comparison-table + per-row commentary + verdict. Host: verdict section.
- [ ] `subroutines/targeted/page-kind-topic_hub/` — anatomy: topic intro + linked subtopic list. Host: subtopic list.
- [ ] `subroutines/targeted/page-kind-article/` — anatomy: title + 1500–2500 word essay with H2/H3 structure + conclusion. Host: a recommendation paragraph near the conclusion.

### Workstream C — Link injection + refusal protocol

- [ ] `subroutines/finalize/link-plan-injection/` — read each page's singular `client_link`. If `position == "footer"`, place in template footer. If `position == "body"`, locate the `[[BODY_LINK_HOST]]` sentinel and replace with the planned anchor link. If sentinel absent, emit refusal record. If `body_link_anchor_probe_enabled` is true, run the deterministic probe and emit refusal with `reason: anchor_text_mismatch` on NO. Never patch new prose into the page.
- [ ] Map weaver behavior to the live `body_link_target_unsatisfied_policy` enum: `halt` → halt site with `BODY_LINK_REFUSAL_BLOCKED`; `warn` → emit refusal record, continue; `operator_override` → halt + require operator confirmation flag at orchestrator gate.
- [ ] Footer placement is template-mandated; halt with `FOOTER_LINK_HOST_MISSING` if the generator did not emit a footer (template bug; should not fire in normal operation).
- [ ] Emit `04-content/refusals.json` for every run, including `refusals: []` when empty. Schema includes structured `reason` enum, candidate-section excerpt, probe response (when applicable), and weaver's recommended next action.
- [ ] Emit `04-content/refusals-explained.md` as a deterministic rendering of `refusals.json` plus probe excerpts. Post-weave validates consistency; halt with `REFUSALS_RENDERING_DRIFT` on disagreement.

### Workstream D — Dilutor injection

- [ ] `subroutines/finalize/dilutor-injection/` — for each page, find every `[[DILUTOR_PLACEHOLDER_<N>]]` token, look up the corresponding dilutor URL from `dilutors.json`, replace with a Markdown link. Halt with `DILUTOR_COUNT_MISMATCH` if the placed-token count is outside the per-page `dilutor_count_range`.
- [ ] Read `network_dilutor_ledger_path` (handoff) at site start; record every placed dilutor URL; halt with `DILUTOR_URL_COLLISION` on overlap.
- [ ] Coordination ask filed to Leaf 5: source N×P unique dilutor URLs; write ledger atomically.

### Workstream E — Banned-word filtering

- [ ] `subroutines/prep/banned-word-system-prompt/` — emits the system-prompt fragment listing banned tokens. Source paths come from handoff inputs (`banned_token_path`, `universal_voice_bans_path`); halt with `BANNED_WORD_LIST_NOT_FOUND` if either path is missing or unreadable.
- [ ] `subroutines/validation/banned-word-paragraph-scan/` — post-paragraph deterministic scan per Leaf 9's tokenizer contract; on hit, reroll the paragraph with seed `sha256(<page-seed>:paragraph-<N>:reroll-<M>)`; per-paragraph budget is `banned_word_reroll_budget` (default 3); halt page with `BANNED_WORD_REROLL_EXHAUSTED` on budget exhaustion; halt site with `WEAVER_REROLL_CEILING_EXCEEDED` if accumulated run rerolls exceed `weaver_reroll_ceiling_per_run`.
- [ ] Provider token penalties (per `data/provider-capabilities.json`) applied where supported as an optimization; final correctness comes from the post-paragraph scan, not from the bias path.
- [ ] If reroll rate stays high after bias is applied, log a calibration warning surfaced to the operator: "your banned-token list is fighting the model."

### Workstream F — Output artifacts and schemas

- [ ] Schema file `data/page-frontmatter.schema.json` — required fields: `slug`, `kind`, `title`, `meta_description`, `schema_payload_path`, `layout_plan_path`, `_weaver_seed`, `_weaver_skill_version`, `_weave_run_id`. Does NOT include `placed_links` (single source of truth is the manifest).
- [ ] Schema file `data/weave-manifest.schema.json` — required fields: `_schema_version`, `iso_timestamp`, `_weaver_skill_version`, `_weaver_model_id`, `_weaver_model_version_snapshot`, `_weaver_temperature`, `_weaver_max_tokens`, `_weave_run_id`, all input-artifact hashes (`_persona_content_hash`, `_sitemap_hash`, `_link_plan_hash`, `_dilutors_hash`), `drift_acceptances: [{artifact, old_hash, new_hash, reason}]`, `total_wall_clock_seconds`, `pages: [{ slug, kind, word_count, sentence_count, sentence_length_cv, banned_word_rerolls, wall_clock_seconds, generation_seed, links, refusals }]`.
- [ ] Schema file `data/refusals.schema.json` — required fields: `_schema_version`, `iso_timestamp`, `refusals: [{ page_slug, planned_anchor, planned_position, planned_target_url, reason: enum, candidate_section_excerpt, probe_response, weaver_recommended_action }]`.
- [ ] Schema file `data/voice-seed.schema.json` — versioned, shared with Leaf 2. Initial shape per Finding 8.
- [ ] Shared schema `data/page-kind-anatomies.schema.json` — versioned, located in the satellite-network workspace schemas directory (sibling of `pbn-network-config.schema.json`); per-kind required sections, optional sections, body-link host rule, dilutor placeholder count, target word-count band.
- [ ] Data file `data/provider-capabilities.json` — per-provider banned-word enforcement layer; advisory, not source of correctness.
- [ ] Per-page `04-content/pages/<slug>.md` with front-matter validated against the schema.
- [ ] Per-site `04-content/weave-manifest.json` validated against the schema.
- [ ] Per-site `04-content/refusals.json` and `04-content/refusals-explained.md` (consistent rendering).

### Workstream G — Network config additions (coordinate with Leaf 1)

- [ ] Add `weaver_reroll_ceiling_per_run` (integer, default 100, orchestrator-set per invocation).
- [ ] Add `prose_generation_temperature` (number, range 0–1, default 0).
- [ ] Add `dilutor_placeholder_token` (string, default `[[DILUTOR_PLACEHOLDER_<N>]]`).
- [ ] Add `body_link_anchor_probe_enabled` (boolean, default `true`).
- [ ] Add `network_dilutor_ledger_path` (string).
- [ ] Add `weaver_voice_seed_shape_version` (string, lockstep with `data/voice-seed.schema.json`'s `_version`).
- [ ] Do NOT add `body_link_refusal_mode` (collides with existing `body_link_target_unsatisfied_policy`).
- [ ] Do NOT add `compose_write_content` (D1 closed).
- [ ] Do NOT add per-axis drift override flags at the network-config level; orchestrator owns the CLI surface.

### Workstream H — Verification, integrity, and dry-run

- [ ] `subroutines/validation/preflight/` — checks every input artifact is present and parseable; halts with `MISSING_INPUT: <list>` listing every missing input at once. Validates input-artifact hashes against manifest on resume; halts per-axis on drift (`PERSONA_CONTENT_DRIFT`, `SITEMAP_DRIFT`, `LINK_PLAN_DRIFT`, `DILUTORS_DRIFT`, `WEAVER_MODEL_DRIFT`, `VOICE_SEED_SCHEMA_DRIFT`). Records operator overrides as structured entries in `drift_acceptances`.
- [ ] `subroutines/validation/post-weave/` — checks every page in sitemap has a corresponding `pages/<slug>.md`; checks every `client_link` was either placed (per manifest `pages[].links`) or recorded in refusals; checks the manifest schema validates; checks refusals.json ↔ refusals-explained.md consistency; checks no banned-word leaked through (cross-checked against Leaf 9's tokenizer); checks every dilutor URL is unique against the network ledger.
- [ ] `subroutines/phases/dry-run-feasibility/` — per-site preflight without prose generation: every input present and parseable, link-plan body-link distribution feasible against `data/page-kind-anatomies.schema.json` (no plan asks for a body link on a page-kind whose anatomy declares no host), dilutor count consistent with `dilutor_count_range`, no dilutor URL collision against ledger. Emits `04-content/dry-run-report.json` per site. Network-aggregate rollup is the orchestrator's job.
- [ ] Halt-on-failure renames the failed weave's output to `04-content.failed.<ISO-timestamp>/` so resume does not conflict; a run log preserves the specific page, error code, input hashes, and refusal state that caused the halt.
- [ ] `_weave_run_id` (random UUID per run) written into manifest + every page's front-matter.

### Workstream I — Documentation

- [ ] `kit/quickref.md` covering: per-site invocation; `body_link_target_unsatisfied_policy` mapping with worked examples for each value; banned-word reroll budget tuning; voice-seed application semantics; per-axis drift halt + structured-acceptance workflow; expected wall-clock per network size; relationship to Leaf 9 audit thresholds; relationship to Leaf 11 front-matter contract; the simpler-alternative escape hatch (full-11-kind requirement; site_type-coverage constraint on the unblocked subset; `UNSUPPORTED_PAGE_KIND` halt for skipped kinds).
- [ ] Inline in `SKILL.md`: 11 canonical page-kind generator IDs + a one-line description per kind.

## Acceptance Criteria

- A 10-page site whose link-plan places a body link on every page generates 10 pages with the body link placed at the planned position; refusals.json is empty; refusals-explained.md is empty.
- A site whose link-plan places a body link on a `contact` page (no body-link host in its anatomy) generates the page without the body link and records the refusal in refusals.json with `reason: no_natural_host` (default `body_link_target_unsatisfied_policy: halt` mode halts the site; `warn` mode records and continues).
- A site under `body_link_target_unsatisfied_policy: operator_override` requires explicit operator confirmation at the orchestrator gate before continuing past the first refusal.
- A site whose persona has voice_seed `{ vocabulary_register: "informal" }` produces visibly more informal prose than a sibling site with `{ vocabulary_register: "formal" }`, while maintaining persona consistency within each site.
- A page that the LLM initially generates with "delve" (a banned token) rerolls automatically; the final emitted page contains no banned-token matches; the manifest records `banned_word_rerolls: 1` for that page.
- A page with `banned_word_reroll_budget: 3` that hits banned tokens on every reroll halts with `BANNED_WORD_REROLL_EXHAUSTED`.
- A network whose accumulated rerolls exceed `weaver_reroll_ceiling_per_run` halts the in-progress site with `WEAVER_REROLL_CEILING_EXCEEDED`.
- Resume after a halt: re-running the weaver against identical inputs produces byte-identical output for unaffected pages; the affected page is regenerated with the same seed.
- Resume after persona regeneration halts with `PERSONA_CONTENT_DRIFT`; supplying the structured `drift_acceptances` entry continues the run with the new persona content hash.
- Resume after a model upgrade halts with `WEAVER_MODEL_DRIFT`; structured drift acceptance unblocks.
- Every page's front-matter validates against `data/page-frontmatter.schema.json`; front-matter does NOT contain a `placed_links` field.
- Every `client_link` in `link-plan.json` is either placed (recorded in manifest `pages[].links`) or recorded in refusals.json — no link is silently dropped.
- Every dilutor URL placed across the network is unique against `network_dilutor_ledger_path`; a planted-collision fixture halts with `DILUTOR_URL_COLLISION`.
- A fixture using only canonical underscore page-kind values passes through preflight, every generator, every injector, the manifest, and post-weave validation without alias drift.
- A fixture with a changed `voice_seed` produces a different `_persona_content_hash` and a different per-page seed; resume halts with `PERSONA_CONTENT_DRIFT` until accepted.
- `dry-run-feasibility` mode emits `04-content/dry-run-report.json` per site without generating any prose; the orchestrator can aggregate across sites.
- `refusals.json` and `refusals-explained.md` are consistent; planting a discrepancy fails post-weave validation with `REFUSALS_RENDERING_DRIFT`.
- Leaf 9's audit, run against weaver output for a fixture network, passes the link-payload check, the banned-token check, and the page-kind anatomy structural check.

## Done Means

- Skill folder generated via `meta-create-skill` and enriched with prompt template bodies, schemas, data files, harness, and quickref.
- 11 canonical underscore page-kind generators authored; all body-link host rules expressed via `[[BODY_LINK_HOST]]` sentinel emission.
- Three artifact schemas (page-frontmatter, weave-manifest, refusals) committed and reference-able from Leaf 9 and Leaf 11.
- Voice-seed schema and page-kind-anatomies schema committed to shared locations and reference-able from Leaf 2 and Leaf 5.
- `pbn-network-config.schema.json` extended with the six new fields (Workstream G); the existing `body_link_target_unsatisfied_policy` is the single refusal-policy knob.
- Operator quickref documents all topics in Deliverable 20 plus the simpler-alternative escape hatch.
- Acceptance harness covers every bullet in `## Acceptance Criteria`.
- Cross-leaf coordination flags filed: Leaf 1, 2, 4, 5, 9, 11, 13, 17.
- Implementation phase contract: full 11-canonical-kind generation is v1 success criteria; vertical-slice fallback is documented as the budget-overrun escape hatch with the constraint that the unblocked subset covers at least one full sitemap of every `site_type` variant.

## Addendum Log

- 2026-05-06: Synthesis pass merged Claude's and Codex's independent planning positions plus both rebuttal addendums (Codex's also containing a second-round response to Claude's counter-rebuttal) into one decision brief. R1–R6 corrections from the rebuttal exchange are bound into the scope and decision sections; M1–M6 primitives from Claude's position are integrated; Decisions D1–D11 are all closed with no remaining real fork.
