# Planning — Content Weaver

## User Intent Snapshot

- **Requested change**: Stand up the per-site content generator that emits one Markdown file per page in `sitemap.json`, weaves in the planned link payload (footer always, body per `link-plan.json`, dilutors per `dilutors.json`), respects the per-site persona's archetype + voice_seed + writing_instructions, and refuses to fabricate editorial context for body links that have no natural home.
- **Outcome sought**: A deterministic per-site pass that (a) consumes persona, sitemap, dilutors, link-plan, schema, and design-system layout, (b) emits `04-content/pages/<slug>.md` for every page in `sitemap.json` with the planned link payload exactly placed, (c) writes a `04-content/refusals.json` record when a body-link plan cannot be honored without sentence-level fabrication, (d) emits `04-content/weave-manifest.json` capturing per-page word counts, anchor-text choices, and the list of placed links so the audit (Leaf 9) and the orchestrator can verify against the plan.
- **Why this matters now**: The weaver is the sole producer of body content for the network. Without it, every downstream phase (build → anonymize → audit → deploy) has nothing to operate on. It is also the single most LLM-text-heavy phase in the series, which makes it the primary source of LLM-tic clustering risk; pinning its persona-pass-through and link-injection contract here keeps Leaf 9's audit checks meaningful instead of measuring reactionless tokens.
- **Constraints and exclusions**: The weaver does not invent links — every link it places comes from `link-plan.json` or `dilutors.json`. The weaver does not modify any input artifact. The weaver does not own anchor-text distribution targets (set by Leaf 5's link-plan). The weaver does not generate the JSON-LD payload (owned by Leaf 3). The weaver does not produce HTML (Astro build at Leaf 11 turns Markdown into HTML).
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Decision trigger**: Locked when a 10-page site can be generated end-to-end with persona + link-plan honored exactly (or with refusals.json populated for the unhonored subset), and the audit at Leaf 9 passes the weaver's output for both link-payload and LLM-tic checks against fixture inputs.

## Scope

This issue produces a new sibling skill at `.claude/skills/write-pbn-content/`, heavyweight production skill, `disable-model-invocation: true`, `workspace: writing`, single mode (per-site full-network is one site at a time per the seed's halt-on-failure semantics).

In scope:

- New skill `.claude/skills/write-pbn-content/` with one mode (`per-site`).
- Per-page generator subroutines (one per page-kind enumerated in Leaf 4's IA taxonomy): `home`, `service`, `service-city`, `about`, `contact`, `blog-post`, `top-n`, `per-provider-review`, `comparison`, `topic-hub`, `info-article`. These map 1:1 onto the page-kind enum Leaf 4 owns.
- Persona pass-through: read `01-persona/persona.json`; apply `brand_archetype` + `tone_of_voice` + `writing_instructions` + `voice_seed` to every page generation in this site.
- Link-plan injection: read `04-content/link-plan.json`; for each page, place each planned anchor at the planned position (`footer` | `body-paragraph-N` | `body-list-item-N`) with the planned anchor text. Footer link is mandatory; body link is best-effort with refusal protocol.
- Dilutor injection: read `04-content/dilutors.json`; place exactly `authority_dilutor_count_per_page` dilutor links per page (default 2) at editorially-justified positions (the dilutor URL replaces a generic "external authority" placeholder the weaver inserts during prose generation).
- Refusal protocol: when a body-link plan cannot be honored — meaning the page kind / topic / persona combination has no natural sentence to host the planned anchor — write a refusal record to `04-content/refusals.json` with `page_slug`, `planned_anchor`, `planned_position`, `reason`, `weaver_proposed_alternatives` (e.g., suggest moving the body link to a different page).
- Banned-word avoidance: read `data/llm-tic-bans.json` (canonical list owned by Leaf 9); apply as a system-prompt-level constraint to every prose generation; post-generation, scan for any banned words that slipped through and either re-roll the affected paragraph (default) or halt with `BANNED_WORD_LEAKED` (operator override).
- Per-page output: `04-content/pages/<slug>.md` containing front-matter (page slug, title, meta description, schema-payload reference, layout-plan reference) + body Markdown with link payload exactly placed.
- Per-site weave manifest at `04-content/weave-manifest.json`: `_schema_version`, `iso_timestamp`, `_weaver_skill_version`, `_persona_hash`, `_link_plan_hash`, `_dilutors_hash`, `pages: [{ slug, kind, word_count, sentence_count, sentence_length_cv, banned_word_rerolls, links: [{ kind: footer|body|dilutor, anchor_text, anchor_kind: branded|partial-match|naked|exact-match, target_url, position }], refusals: [...], generation_seed }]`.
- Determinism: per-page generation seeded by `sha256(persona.id|niche|geography|seed):weaver:v1:<page_slug>` so resume runs produce byte-identical Markdown given identical inputs.
- Composition of `write-content`'s prose subroutines for the bare paragraph-level prose: open decision (synthesis to choose). If chosen, the composition contract is "weaver provides persona + page-kind hints to write-content as a one-paragraph subroutine call; weaver owns link injection, refusal logic, banned-word filtering."

Out of scope:

- The link-plan generation itself. Owned by Leaf 5.
- The dilutor sourcing. Owned by Leaf 5.
- The schema/JSON-LD payload. Owned by Leaf 3.
- The layout-plan section ordering. Owned by Leaf 7.
- The Astro build. Owned by Leaf 11 (or `dev-build-astro` directly).
- The DOM anonymization. Owned by Leaf 8.
- The audit. Owned by Leaf 9.
- Voice-drift maintenance (post-launch quarterly rotation). Owned by Leaf 15.

## Non-Goals

- Subroutine on `write-content`. Rejected for the same reason as Leaves 6-9: `write-content`'s heavy variant table (`units/service-page`, `units/location-page`, `units/core-homepage`, `units/core-about`) is parameterized for PLB/SAB/B2B/B2C/ECOMMERCE business scopes and one-business-per-invocation; bolting per-network persona-rotation, link-plan injection, refusal protocol, and banned-word filtering onto its contract pollutes the stable production surface and ties PBN-specific concerns to its release cadence.
- Subroutine on `write-draft-landing-copy`. Rejected: that skill is locked to Joanna Wiebe's Copyhackers methodology and conversion-focused landing-page anatomy. PBN content needs editorial-style writing across many page kinds, not single-CTA conversion copy.
- Single-prompt mega-page generation. Rejected: per-page-kind subroutines keep prompt complexity bounded and let each page-kind's prompt be tuned independently (an `info-article` needs different priming than a `home` page).
- Owning anchor-text distribution. The link-plan from Leaf 5 specifies the anchor text per link; the weaver places it. Distribution targets are set at link-plan time.
- Owning the canonical banned-word list. Leaf 9 owns `data/llm-tic-bans.json`; the weaver reads it.

## Deliverables

1. `.claude/skills/write-pbn-content/SKILL.md` — heavyweight production skill, `disable-model-invocation: true`, `workspace: writing`, `model: opus`, `tools: Read, Write, Glob, Grep, Bash`.
2. Per-page-kind generator subroutines under `subroutines/generate/page-kinds/<kind>/` — one folder per page-kind from Leaf 4's enum. Each contains the page-kind-specific prompt template + post-generation validators.
3. `subroutines/inject/link-plan/` — owns the placement logic: read planned links per page, find candidate insertion points in the generated prose, place anchor at planned position, fall back to refusal protocol when no candidate exists.
4. `subroutines/inject/dilutors/` — owns dilutor placement: read `dilutors.json`, find candidate "external authority" placeholder positions in the generated prose, replace with planned dilutor URLs.
5. `subroutines/filter/banned-words/` — owns post-generation banned-word scan + paragraph re-roll loop with bounded retry budget (`banned_word_reroll_budget`, default 3 per paragraph; exceed = halt `BANNED_WORD_REROLL_EXHAUSTED`).
6. `subroutines/verify/preflight/` — checks every input artifact is present and parseable: persona.json, sitemap.json, link-plan.json, dilutors.json, schema.json (optional), layout-plan.json (optional). Halts with `MISSING_INPUT: <list>` listing every missing input at once.
7. `subroutines/verify/post-weave/` — checks every page in sitemap.json has a corresponding `pages/<slug>.md` written; checks every link in link-plan.json was either placed or recorded in refusals; checks the weave-manifest schema validates.
8. New schema file `data/weave-manifest.schema.json` defining `04-content/weave-manifest.json` shape.
9. New schema file `data/refusals.schema.json` defining `04-content/refusals.json` shape.
10. New schema file `data/page-frontmatter.schema.json` defining the YAML front-matter shape every `pages/<slug>.md` carries (so Leaf 11's Astro build can validate before consuming).
11. Operator quickref at `kit/quickref.md` covering: per-site invocation, refusal-handling decision tree (halt vs accept), banned-word reroll budget tuning, voice-seed application semantics, the relationship to Leaf 9's audit thresholds.
12. Additions to `pbn-network-config.schema.json` (owned by Leaf 1, edited here): `body_link_refusal_mode` (enum: `halt`|`accept`|`relocate`, default `accept`), `banned_word_reroll_budget` (integer, default 3), `prose_generation_temperature` (number, range 0-1, default left to synthesis), `dilutor_placeholder_token` (string, default `[[DILUTOR_PLACEHOLDER_<N>]]`), `compose_write_content` (boolean, default left to synthesis).

## Inputs Reviewed

- Seed `issues/P-draft-seo-satellite-network-blueprint.md` lines 218–224 (per-site filesystem `04-content/`), 261–269 (link payload semantics + dilutor non-niche rule + anchor distribution), 511–519 (Leaf 10 spec — flagged as "most controversial reuse decision in the series").
- `.claude/skills/write-content/SKILL.md` lines 1–100 — confirmed heavyweight production surface with parameterized unit-execution mode (`units/service-page`, `units/location-page`, `units/core-homepage`, `units/core-about`); contract is single-business + brand_voice_path + ia_path + wireframes_path; not a fit for per-network persona rotation, link-plan injection, refusal protocol.
- `.claude/skills/write-draft-landing-copy/SKILL.md` lines 1–100 — confirmed Copyhackers-only methodology lock-in; not a fit for editorial-style multi-page-kind generation.
- Sibling Leaf 5 brief (referenced via task list) — confirmed `link-plan.json` shape: per-page anchor + position + target URL; `dilutors.json` shape: 2 verified URLs per page.
- Sibling Leaf 4 brief — confirmed page-kind enum lockstep across Leaves 3, 4, 6, 7 (plus Leaf 10 here): `home`, `service`, `service-city`, `about`, `contact`, `blog-post`, `top-n`, `per-provider-review`, `comparison`, `topic-hub`, `info-article` — 11 kinds.
- Sibling Leaf 9 brief — confirmed `data/llm-tic-bans.json` is the canonical banned-word list; confirmed cross-site semantic similarity is enforced at audit time, not at write time.
- Sibling Leaf 7 brief — confirmed `layout-plan.json` is per-page section sequence + variant choices; weaver consumes it as soft hints (placement zones for inline links).

## Creation Path

Per the Skill Creation Standard in `SERIES.md`, the implementation phase does NOT hand-author `write-pbn-content/SKILL.md`, its kit, or its quickref. The skill is generated by `meta-create-skill` invoked through a Task subagent. The 11 page-kind generator subroutines, the inject/filter/verify subroutines, the front-matter and weave-manifest schemas, the page-kind-anatomies + voice-seed + provider-capabilities data files, and the quickref body are post-generation enrichment edits.

### `meta-create-skill` handoff fields

- **name**: `write-pbn-content`
- **description** (40-80 words): "Generates per-page Markdown for every page in a satellite-network site's sitemap. 11 page-kind generators (home/service/service-city/about/contact/blog-post/top-n/per-provider-review/comparison/topic-hub/info-article) each with their own anatomy. Refusal protocol as load-bearing primitive (halt/accept/relocate modes) with deterministic LLM probe. Token-level penalty injection where provider supports; system-prompt + post-paragraph reroll fallback. Network-wide dilutor ledger prevents cross-site URL collisions. Owns generation entirely; no compose write-content."
- **output-type**: `artifact`
- **process-steps** (distilled from Detailed Checklist): preflight (every input artifact present and parseable; halt with `MISSING_INPUT: <list>`); mode dispatch (`per-site` or `dry-run-feasibility`); per-page seeded generation (`sha256(persona.id|niche|geography|seed|persona_content_hash):weaver:v1:<page_slug>`); per-page-kind generator emits prose with banned-word penalty injection at sample time; post-paragraph banned-word scan + per-paragraph reroll under budget; deterministic refusal-probe per planned body link; inject planned links per page-kind body-link host rule (or emit refusal record); inject dilutor URLs via `[[DILUTOR_PLACEHOLDER_<N>]]` round-trip; check dilutor URL against network ledger and halt on collision; assemble page front-matter and validate; assemble weave-manifest and refusals.json; write artifacts and log.
- **validation-checks** (distilled from Acceptance Criteria): every page in sitemap has corresponding `pages/<slug>.md`; every link in link-plan is either placed or recorded in refusals; weave-manifest schema validates; no banned-word leak (cross-checked against Leaf 9's tokenizer); persona voice detectable across pages of one site but not across sites; refusal-probe responses are deterministic at temp 0; per-page seed honored on resume.
- **subroutines**: partition on. Suggested mapping using recognized partitions:
  - `phases/per-site` — entry for the per-site mode.
  - `phases/dry-run-feasibility` — orchestrator preflight mode (per claude.md M5).
  - `targeted/page-kind-home`, `targeted/page-kind-service`, `targeted/page-kind-service-city`, `targeted/page-kind-about`, `targeted/page-kind-contact`, `targeted/page-kind-blog-post`, `targeted/page-kind-top-n`, `targeted/page-kind-per-provider-review`, `targeted/page-kind-comparison`, `targeted/page-kind-topic-hub`, `targeted/page-kind-info-article` — 11 page-kind generators.
  - `prep/banned-word-system-prompt` — emits the system-prompt fragment with the banned-word list.
  - `validation/banned-word-paragraph-scan` — post-paragraph scan + reroll under budget.
  - `finalize/link-plan-injection` — per-page-kind body-link host rule placement with deterministic probe.
  - `finalize/dilutor-injection` — placeholder round-trip + network-ledger collision check.
  - `validation/preflight` — input-artifact presence/parseability check (halt with `MISSING_INPUT: <list>`).
  - `validation/post-weave` — every page generated; every link placed-or-refused; manifest validates.

### Direct-authored enrichment files (post-generation edits)

- `data/page-kind-anatomies.schema.json` — versioned per-kind structural schema (per claude.md M4).
- `data/voice-seed.schema.json` — versioned voice_seed shape (per claude.md M6); coordinates with Leaf 2.
- `data/provider-capabilities.json` — per-provider banned-word enforcement layer (logit-bias availability per provider).
- `data/page-frontmatter.schema.json` — YAML front-matter shape Leaf 11 (Astro build) consumes.
- `data/weave-manifest.schema.json`, `data/refusals.schema.json` — JSON Schemas, draft 2020-12, strict.
- 11 per-page-kind prompt templates under each `targeted/page-kind-*/` subroutine folder — these are the load-bearing prose engineering work.
- Acceptance harness under `test/` — positive/negative fixtures per page-kind, refusal-probe determinism, dilutor-collision halt, persona-content-drift halt, model-version-drift halt, per-paragraph reroll budget exhaustion.
- `kit/quickref.md` template-stub filled with: refusal-handling decision tree with worked examples, dry-run workflow, persona/model/voice-seed drift override flags, banned-word reroll budget tuning, expected wall-clock per network size, the threshold-coordination dependency on Leaf 9.

### Cross-skill considerations

- Network-config additions (Leaf 1): `body_link_refusal_mode`, `banned_word_reroll_budget`, `prose_generation_temperature`, `dilutor_placeholder_token`, `network_dilutor_ledger_path`, `network_reroll_ceiling`, `weaver_model_drift_acceptance_required`, `weaver_persona_drift_acceptance_required`. Direct edits at this leaf's implementation phase. Drop `compose_write_content` (D1 closed in favor of own generation).
- Page-kind enum cross-leaf invariant with Leaves 3, 4, 6, 7 (lockstep at synthesis).
- Voice_seed schema coordination with Leaf 2 (producer); pinned `_version`.
- Dilutor URL uniqueness across network — coordination ask: Leaf 5 must source N×P unique dilutor URLs and write the ledger atomically.
- Front-matter schema coupling with Leaf 11 (Astro build); pin schema version.
- Refusals-explained.md feeds Leaf 13 status report.
- Orchestrator (Leaf 17) gates real weave on `phases/dry-run-feasibility` pass.
- No existing-skill extensions: `write-content` and `write-draft-landing-copy` are left untouched.

### Implementation phase contract

Per the Skill Creation Standard, the implementation phase MUST in order: compose the meta-create-skill handoff above; write the handoff JSON; spawn a Task subagent invoking meta-create-skill (partitioned-skill template applies given the ~21-entry `subroutines` array); verify the generated folder; direct-author the schemas + data files FIRST (the 11 generators reference them); direct-author the 11 page-kind prompt template bodies (the load-bearing prose work); direct-author inject/filter/verify subroutine bodies; direct-author the harness; fill the quickref stub; coordinate Leaf 1 schema additions; coordinate the dilutor-uniqueness contract with Leaf 5; coordinate the voice_seed schema with Leaf 2; coordinate the front-matter schema with Leaf 11; run framework verification.

## Findings

1. **The seed marks Leaf 10 as "the most controversial reuse decision in the series."** Three options listed: subroutine on `write-*`, sibling `write-pbn-content`, blueprint-level orchestration of `write-*`. Sibling is the recommended direction. The first option pollutes a stable production surface; the third hits the same persona-incompatibility wall (write-content takes a single brand_voice_path, not a per-page persona context with archetype + voice_seed + writing_instructions).

2. **Per-page-kind subroutines beat one mega-prompt.** Each page-kind has different anatomy: a `home` page has hero + services list + about-snippet + CTA; an `info-article` is a 1500–2500-word essay; a `top-n` page is a structured list with per-entry blurbs. Trying to express all 11 page-kinds in one prompt produces the worst kind of output — vaguely-correct-everywhere, sharply-correct-nowhere. Per-page-kind subroutines also let the link-injection logic vary per kind: the `home` page's body link goes in the about-snippet section; the `info-article`'s body link goes in a recommendation paragraph near the conclusion; the `per-provider-review` page's body link goes in the comparison summary.

3. **The refusal protocol is the load-bearing primitive.** Without it, the weaver either fabricates an editorial sentence to host a planned link (producing the LLM-tic clustering the seed explicitly warns against — every site's body link will sit in the same kind of fabricated sentence) or silently drops the link (breaking the link-plan contract). The refusal protocol surfaces the conflict to the operator at the human gate via Leaf 9's audit + Leaf 13's status report.

4. **Banned-word filtering must happen during generation, not just after.** Audit-time-only filtering means the weaver produces a draft, the audit fails, the operator runs resume, the weaver re-generates with a different seed, audit re-runs — slow loop. In-line filtering (system prompt + post-paragraph re-roll) catches it on first pass. Per-paragraph re-roll (not whole-page re-roll) keeps the byte-determinism contract: the same paragraph hash + same banned-word hit produces the same re-roll seed deterministically.

5. **Voice_seed application is a structured-prompt concern.** Leaf 2's open decision was "free string vs structured set of stylistic constraints" for voice_seed. The weaver's contract here forces resolution: voice_seed must be structured enough to render reproducibly into a system-prompt fragment. Recommend voice_seed as a structured object: `{ sentence_length_target_cv: number, vocabulary_register: enum, sentence_starter_avoidance: [string], idiom_preference: enum }`. Leaf 2's brief should be flagged with this constraint.

6. **The composition decision (compose `write-content` or own generation entirely) is genuinely hard.** Composing buys: production-grade prose quality from a battle-tested skill with its own QA loop. Costs: write-content's per-unit invocation overhead × 11 page-kinds × N pages per site × 10 sites — a real performance hit; coupling weaver releases to write-content's release cadence; impedance-mismatch on the persona contract (write-content takes brand_voice_path, weaver has structured persona). Owning generation buys: tight control of the prompt + persona + link-injection coupling; clean release independence. Costs: re-implementing prose-quality subroutines that write-content already has. Synthesis decides; the brief locks the contract for both directions.

7. **Determinism contract: per-page hash, not per-site hash.** A site-level seed re-rolls every page on resume; a per-page seed re-rolls only the affected pages. Combined with per-paragraph re-roll on banned-word hits, this gives the smallest-possible blast radius for resume operations. Per-page seed: `sha256(persona.id|niche|geography|seed):weaver:v1:<page_slug>`. Per-paragraph re-roll seed: `sha256(<page-seed>:paragraph-<N>:reroll-<M>)`.

8. **Front-matter is a contract surface for Leaf 11's Astro build.** The Markdown emitted by the weaver is consumed by `dev-build-astro` (or its replacement at Leaf 11). Front-matter must include: `slug`, `kind`, `title`, `meta_description`, `schema_payload_path` (pointer into `02-schema/schema.json`), `layout_plan_path` (pointer into `05-design-system/layout-plan.json` for the section sequence), `placed_links` (the same list captured in weave-manifest.json, denormalized here for the Astro template's convenience), `_weaver_seed`, `_weaver_skill_version`. Pin a schema for it.

9. **Dilutor placement uses a placeholder-token round-trip.** The page-kind generator produces prose with explicit `[[DILUTOR_PLACEHOLDER_1]]` and `[[DILUTOR_PLACEHOLDER_2]]` tokens at editorially-justified positions (each page-kind's prompt requires the LLM to insert exactly N such tokens). The dilutor injection subroutine then walks the page, finds each token, and replaces it with the dilutor URL from `dilutors.json`. This avoids the LLM hallucinating dilutor URLs (it can't write a URL it doesn't have) and keeps placement editorially natural (the LLM picks where the placeholder makes sense in flow).

10. **Cross-site voice differentiation is enforced upstream, not in the weaver.** Leaf 2's persona-generator owns archetype-blacklist (no two sites in the network share an archetype). Leaf 9's audit owns the cross-site semantic-similarity check at run-time. The weaver's job is to faithfully apply the persona it is given; if Leaf 2 hands two sites near-identical personas, the weaver's faithful execution produces near-identical content, and the audit catches it. The brief explicitly does not duplicate cross-site enforcement at write time.

## Decision Framing

Sibling skill at `.claude/skills/write-pbn-content/` is the chosen direction. Per-page-kind subroutines (11 kinds matching Leaf 4's enum). Refusal protocol is mandatory; default to `accept` mode (weaver records refusal, link-plan-honored count drops, audit at Leaf 9 surfaces under-honored link-plan to operator at human gate). Banned-word filtering is in-line (system prompt + post-paragraph re-roll). Determinism is per-page seeded.

Open forks for synthesis:

1. **Compose `write-content` vs own generation entirely.** See Finding 6. Real fork; both have non-trivial costs.
2. **Refusal default mode.** `halt` (strict — operator must rewrite link-plan or accept refusal explicitly) vs `accept` (lenient — refusals recorded, network proceeds, audit surfaces) vs `relocate` (weaver suggests an alternate page in the same site for the body link, link-plan is mutated). Recommend `accept` as the default; `relocate` is the most operator-friendly but adds non-trivial complexity (mutating an upstream artifact is a contract violation).
3. **Banned-word reroll budget.** 3 per paragraph (the brief default) is conservative. Some sites with strict banned-word lists may exhaust budget on benign paragraphs. Recommend operator-tunable, default 3.
4. **Prose generation temperature.** Lower temperature (0.3–0.5) buys more deterministic output but flattens voice differentiation across personas. Higher temperature (0.7–0.9) buys voice variety but increases banned-word rerolls and increases byte-determinism risk on resume. Real fork.
5. **Voice_seed structured shape.** The brief proposes `{ sentence_length_target_cv, vocabulary_register, sentence_starter_avoidance, idiom_preference }`. Synthesis can extend or simplify. Coordinates with Leaf 2.
6. **Per-page-kind prompt content (the actual prompt text).** The subroutines folder structure is fixed; the prompt content per kind is open. Some page-kinds (info-article, blog-post) need length-band targets; others (contact, about) need structural-section requirements.
7. **Dilutor placeholder token format.** `[[DILUTOR_PLACEHOLDER_<N>]]` is one option; `<!-- dilutor:N -->` (HTML comment, invisible if Markdown rendering picks it up early) is another; a sentinel emoji is a third. Recommend `[[DILUTOR_PLACEHOLDER_<N>]]` — clearly artificial, easy to grep, no chance of accidentally rendering.
8. **Caching strategy for resume.** Re-roll only the affected page (per-page hash) vs re-roll only the affected paragraphs within the affected page (per-paragraph hash) vs re-roll the entire site. Recommend per-paragraph for the smallest blast radius.
9. **Persona pass-through to write-content (if compose is chosen).** Synthesize a brand_voice file on the fly from persona.json + voice_seed (write-content reads brand_voice_path) vs extend write-content with an inline persona input. The first preserves write-content's contract; the second pollutes it.
10. **Front-matter schema.** YAML vs TOML; field set listed in Finding 8 is a starting point but synthesis can prune (e.g., `placed_links` denormalization adds maintenance burden — the source of truth is weave-manifest.json).
11. **Halt-on-failure granularity.** A single page's generation failure halts the site (current default) vs the per-paragraph-reroll-exhausted halt only. Recommend page-level halt; the weaver should not be in the business of writing partial sites.

## Detailed Checklist

### Workstream A — Skill scaffolding

- [ ] Create `.claude/skills/write-pbn-content/SKILL.md` with `disable-model-invocation: true`, `workspace: writing`, `model: opus`, `tools: Read, Write, Glob, Grep, Bash`.
- [ ] Declare single mode `mode: per-site` and the input variant table.
- [ ] Declare composition of `write-content` as a peer dependency (only if synthesis chooses compose path); document the persona-to-brand-voice synthesis step.
- [ ] Document banned-word list source as `data/llm-tic-bans.json` (canonical owner: Leaf 9); halt with `BANNED_WORD_LIST_NOT_FOUND` if missing.
- [ ] Add operator quickref at `kit/quickref.md` covering per-site invocation, refusal-handling decision tree, banned-word reroll budget tuning, voice-seed application, audit-threshold relationship.

### Workstream B — Per-page-kind generators

- [ ] `subroutines/generate/page-kinds/home/` — anatomy: hero + services-summary + about-snippet + CTA + footer. Owns body-link host: about-snippet section.
- [ ] `subroutines/generate/page-kinds/service/` — anatomy: service-name H1 + problem statement + service description + benefits list + CTA. Owns body-link host: benefits list or recommendation paragraph.
- [ ] `subroutines/generate/page-kinds/service-city/` — anatomy: city-aware variant of service. Owns body-link host: same as service.
- [ ] `subroutines/generate/page-kinds/about/` — anatomy: founding story + values + team-snippet + community-mention + CTA. Owns body-link host: community-mention section (natural for "we partner with...").
- [ ] `subroutines/generate/page-kinds/contact/` — anatomy: NAP block + form-or-instruction + hours + map-placeholder. No body-link by default (contact pages have low natural density).
- [ ] `subroutines/generate/page-kinds/blog-post/` — anatomy: title + intro + 3-5 H2 sections + conclusion + CTA. Owns body-link host: conclusion paragraph or a relevant H2 section.
- [ ] `subroutines/generate/page-kinds/top-n/` — anatomy: intro + ranked list of N entries (each with rank, name, blurb, pros, link-out). Owns body-link host: client appears as one entry; the body link sits in the client's blurb.
- [ ] `subroutines/generate/page-kinds/per-provider-review/` — anatomy: provider name H1 + verdict + pros/cons + comparison-summary + CTA. Owns body-link host: comparison-summary or "see also" footer line.
- [ ] `subroutines/generate/page-kinds/comparison/` — anatomy: intro + comparison-table + per-row commentary + verdict. Owns body-link host: verdict section.
- [ ] `subroutines/generate/page-kinds/topic-hub/` — anatomy: topic intro + linked subtopic list. Owns body-link host: subtopic list.
- [ ] `subroutines/generate/page-kinds/info-article/` — anatomy: title + 1500-2500 word essay with H2/H3 structure + conclusion. Owns body-link host: a recommendation paragraph near the conclusion.

### Workstream C — Link injection + refusal protocol

- [ ] `subroutines/inject/link-plan/` — for each page, walk the generated prose, find candidate insertion points matching the page-kind's body-link host rule, place anchor at planned position with planned anchor text. Footer link is mandatory; halts page-generation with `FOOTER_LINK_HOST_MISSING` if no footer was generated (fixable by template; should not fire in normal operation).
- [ ] `subroutines/inject/link-plan/refusal/` — when no candidate insertion point exists for a planned body link, emit a refusal record per `data/refusals.schema.json` and continue. Refusal mode `halt` → instead halt the site with `BODY_LINK_REFUSAL_BLOCKED`. Refusal mode `relocate` → propose an alternate page in the same site (selecting from sitemap.json, preferring same-kind candidates, recording the proposal as `weaver_proposed_alternatives` in the refusal record); orchestrator decides to apply or accept.

### Workstream D — Dilutor injection

- [ ] `subroutines/inject/dilutors/` — for each page, find every `[[DILUTOR_PLACEHOLDER_<N>]]` token, look up the corresponding dilutor URL from `dilutors.json`, replace with a Markdown link of form `[<anchor-text>](<url>)` where anchor-text is sampled from the dilutor's metadata (e.g., the dilutor URL's site title). Halts page-generation with `DILUTOR_COUNT_MISMATCH` if the placed-token count differs from `authority_dilutor_count_per_page`.

### Workstream E — Banned-word filtering

- [ ] `subroutines/filter/banned-words/system-prompt-fragment/` — emits a system-prompt fragment listing the banned-word list; appended to every page-kind generator's system prompt at invocation time.
- [ ] `subroutines/filter/banned-words/post-paragraph-scan/` — after each paragraph is generated, scan for banned-word matches per Leaf 9's tokenizer contract (per-1k-words frequency check); on hit, re-roll the paragraph with seed `sha256(<page-seed>:paragraph-<N>:reroll-<M>)`; budget is `banned_word_reroll_budget` (default 3); on exhaustion, halt page-generation with `BANNED_WORD_REROLL_EXHAUSTED`.

### Workstream F — Output artifacts

- [ ] Schema file `data/page-frontmatter.schema.json` defining the YAML front-matter every `pages/<slug>.md` carries. Required fields: `slug`, `kind`, `title`, `meta_description`, `schema_payload_path`, `layout_plan_path`, `placed_links: [{ kind, anchor_text, anchor_kind, target_url, position }]`, `_weaver_seed`, `_weaver_skill_version`.
- [ ] Schema file `data/weave-manifest.schema.json` defining `04-content/weave-manifest.json`. Required fields: `_schema_version`, `iso_timestamp`, `_weaver_skill_version`, `_persona_hash`, `_link_plan_hash`, `_dilutors_hash`, `pages: [{ slug, kind, word_count, sentence_count, sentence_length_cv, banned_word_rerolls, links: [...], refusals: [...], generation_seed }]`.
- [ ] Schema file `data/refusals.schema.json` defining `04-content/refusals.json`. Required fields: `_schema_version`, `iso_timestamp`, `refusals: [{ page_slug, planned_anchor, planned_position, planned_target_url, reason: enum, weaver_proposed_alternatives: [...] }]`.
- [ ] Per-page output `04-content/pages/<slug>.md` written with front-matter validated against `data/page-frontmatter.schema.json`.
- [ ] Per-site `04-content/weave-manifest.json` written; consumed by Leaf 9 audit + Leaf 11 build.
- [ ] Per-site `04-content/refusals.json` written (empty `refusals: []` array if no refusals).

### Workstream G — Network config additions (coordinate with Leaf 1)

- [ ] Add to `pbn-network-config.schema.json`: `body_link_refusal_mode` (enum: `halt`|`accept`|`relocate`, default `accept`).
- [ ] Add: `banned_word_reroll_budget` (integer, default 3).
- [ ] Add: `prose_generation_temperature` (number, range 0–1, default left to synthesis).
- [ ] Add: `dilutor_placeholder_token` (string, default `[[DILUTOR_PLACEHOLDER_<N>]]`).
- [ ] Add: `compose_write_content` (boolean, default left to synthesis).
- [ ] Add: `weaver_voice_seed_shape_version` (string, lockstep with Leaf 2's voice_seed structured-shape decision).

### Workstream H — Verification & integrity

- [ ] `subroutines/verify/preflight/` — checks every input artifact is present and parseable. Halts with `MISSING_INPUT: <list>` listing every missing input at once.
- [ ] `subroutines/verify/post-weave/` — checks every page in sitemap.json has a corresponding `pages/<slug>.md`; checks every link in link-plan.json was either placed (per weave-manifest) or recorded in refusals; checks the weave-manifest schema validates; checks no banned-word leaked through (cross-checked against Leaf 9's tokenizer).
- [ ] Halt-on-failure renames the failed weave's output to `04-content.failed.<ISO-timestamp>/` so resume doesn't conflict.
- [ ] `_weave_run_id` (random UUID per run) written into weave-manifest + every page's front-matter so multiple weave runs on the same site can be distinguished.
- [ ] Determinism contract: per-page seed `sha256(persona.id|niche|geography|seed):weaver:v1:<page_slug>`; per-paragraph reroll seed `sha256(<page-seed>:paragraph-<N>:reroll-<M>)`; recorded in weave-manifest.

### Workstream I — Documentation

- [ ] `kit/quickref.md` covering per-site invocation, refusal-handling decision tree (with worked examples for each refusal mode), banned-word reroll budget tuning, voice-seed application semantics, the relationship to Leaf 9's audit thresholds, the relationship to Leaf 11's Astro build (front-matter contract).
- [ ] Inline in `SKILL.md`: 11 page-kind generator IDs + a one-line description per kind.

## Acceptance Criteria

- A 10-page site with link-plan that places a body link on every page generates 10 pages with the body link placed at the planned position; refusals.json is empty.
- A site whose link-plan places a body link on a `contact` page (no natural editorial home) generates the page without the body link and records the refusal in `04-content/refusals.json` (default `accept` mode).
- A site under refusal mode `halt` with the same `contact`-page body link plan halts the site with `BODY_LINK_REFUSAL_BLOCKED`.
- A site whose persona has voice_seed `{ vocabulary_register: "informal" }` produces visibly more informal prose than a sibling site with `{ vocabulary_register: "formal" }`, while maintaining persona consistency within each site.
- A page that the LLM initially generates with "delve" (a banned word) re-rolls automatically; the final emitted page contains no banned-word matches; the weave-manifest records `banned_word_rerolls: 1` for that page.
- A page with `banned_word_reroll_budget: 3` that hits banned words on every reroll halts with `BANNED_WORD_REROLL_EXHAUSTED` after 3 attempts.
- Resume after a halt: re-running the weaver against the same inputs produces byte-identical output for unaffected pages; the affected page is re-generated with the same seed (and produces the same output if the failure cause has been resolved).
- Every page's front-matter validates against `data/page-frontmatter.schema.json`.
- Every link in `link-plan.json` is either placed (recorded in weave-manifest's `pages[].links`) or recorded in `04-content/refusals.json` — no link is silently dropped.
- Every dilutor in `dilutors.json` is placed exactly once per page (count = `authority_dilutor_count_per_page`); halts `DILUTOR_COUNT_MISMATCH` otherwise.
- Leaf 9's audit, run against weaver output for a fixture network, passes the link-payload check (every planned link placed) and the LLM-tic check (banned-word frequency below threshold).

## Done Means

- New skill folder + `SKILL.md` + 11 page-kind subroutines + injection subroutines + filter subroutines + verify subroutines + data schemas + kit committed.
- Schema files for the three artifact types (front-matter, weave-manifest, refusals) committed and reference-able from Leaf 9 audit + Leaf 11 build.
- `pbn-network-config.schema.json` extended with the 6 new fields; Leaf 1's brief flagged with the coordination ask.
- Operator quickref documents per-site invocation + refusal-handling decision tree + banned-word reroll budget + voice-seed application + audit-threshold relationship + Astro-build front-matter contract.
- All 11 acceptance bullets pass via fixture sites (one per acceptance scenario).
- Cross-leaf flags filed: Leaf 1 (network-config additions); Leaf 2 (voice_seed structured shape constraint); Leaf 4 (page-kind enum lockstep — Leaf 10 owns 11 kinds); Leaf 5 (link-plan + dilutors contracts consumed); Leaf 9 (audit consumes weave-manifest + cross-checks link-payload + banned-word + semantic-similarity); Leaf 11 (Astro build consumes front-matter + Markdown body); Leaf 13 (status report renders refusals.json + weave-manifest excerpts); Leaf 15 (drip-content cadence builds on weaver for new posts).

## Addendum Log

- (none yet)
