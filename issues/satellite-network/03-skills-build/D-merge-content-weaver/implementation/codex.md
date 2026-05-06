# Position

Codex's implementation position is that this issue should be executed as a contract-first production skill, not as a prose-writing exercise with validation bolted on afterward.

The current `implementation/plan.md` is still a placeholder, so this position uses the synthesized `planning/plan.md` as the authoritative inherited contract. That contract is already specific enough to drive implementation: generate a new sibling `.claude/skills/write-pbn-content/` skill through `meta-create-skill`, enrich it with direct-authored schemas, prompt bodies, validators, fixtures, and quickref material, and bind it to the live upstream contracts from the sitemap, link-plan, dilutor, persona, and network-config surfaces.

The safest execution shape is:

1. Create the skill skeleton through `meta-create-skill` exactly once.
2. Add the shared schemas and network-config fields before prompt work.
3. Build deterministic preflight, injection, refusal, manifest, and post-weave validation contracts before relying on any LLM prose.
4. Author the 11 page-kind prompt templates only after the sentinel, schema, and manifest contracts are executable.
5. Prove the skill with fixture-driven tests that validate artifacts and edge cases without depending on live model quality.

The implementation should not call `write-content` at runtime, should not add a second body-link policy knob, and should not patch synthetic prose around planned links. The generator owns link-host sentinel emission; finalizers verify and materialize sentinels; validators decide whether the run is clean, refused, or halted.

One implementation concern deserves explicit treatment during synthesis: live `link-plan.schema.json` includes `cross_links[]` as well as the singular `client_link`. The planning decision is very clear about the singular client link and dilutors, but the phrase "planned link payload exactly placed" can be read more broadly. Implementation must not silently ignore non-empty `cross_links`. The execution plan should either prove the content-weaver handoff receives empty `cross_links` for v1, or add a small cross-link placement contract with separate sentinels and manifest entries. My preference is to keep v1 focused on the accepted client-link contract and add a preflight halt for non-empty `cross_links` unless the final implementation synthesis explicitly widens scope.

# Recommended Direction

Implement in this order.

1. **State and handoff prep**
   - Keep the issue root in `I-draft-content-weaver` until both implementation consultant files have independent positions and rebuttals.
   - Rewrite `implementation/plan.md` during synthesis before execution; do not treat the current placeholder as executable.
   - Create one `meta-create-skill` handoff artifact for `write-pbn-content`, with ordered subroutines matching the planning deliverables.
   - Run the generated output through the framework skill-shape checks before enrichment.

2. **Shared contract files first**
   - Add `page-kind-anatomies.schema.json` under `.claude/workspaces/seo/satellite-network/schemas/`, not hidden inside only the new skill, because Leaf 5 and Leaf 10 both consume it.
   - Add skill-local schemas under `.claude/skills/write-pbn-content/data/`: `page-frontmatter.schema.json`, `weave-manifest.schema.json`, `refusals.schema.json`, `voice-seed.schema.json`.
   - Add `provider-capabilities.json` as advisory data only; correctness remains the deterministic banned-token scan.
   - Extend `.claude/workspaces/seo/satellite-network/schemas/pbn-network-config.schema.json` with the six approved fields and no parallel `body_link_refusal_mode`.
   - Update any first-party examples or schema tests that fail because the network config schema gained required fields.

3. **Input parsing and validation**
   - Implement preflight as the shared entry gate for `per-site` and `dry-run-feasibility`.
   - Parse JSON/YAML/front matter with structured parsers and schemas; avoid ad hoc string slicing for content artifacts.
   - Validate the canonical 11 `page_kind` values from the live sitemap enum and reject aliases.
   - Validate `link-plan.json` against the live singular `client_link` shape.
   - Validate `dilutors.json` against the existing dilutor schema and runtime `dilutor_count_range`.
   - Validate banned-token handoff paths from explicit inputs, not from sibling skill internals.

4. **Deterministic core before prose**
   - Implement seed derivation, input hashing, drift halt codes, and manifest writing before page prompt bodies.
   - Implement refusal recording as structured `refusals.json`; render `refusals-explained.md` from it deterministically.
   - Implement footer link placement, body-link sentinel replacement, optional anchor-topic probe evidence, and dilutor placeholder replacement as finalizers.
   - Make post-weave validation compare the manifest, pages, refusals, and input plans; no link is allowed to disappear silently.

5. **Prompt bodies and page-kind anatomy**
   - Author one prompt template per canonical kind: `home`, `service`, `service_city`, `about`, `contact`, `blog_post`, `topn_list`, `provider_review`, `comparison`, `article`, `topic_hub`.
   - Each prompt should be simple about what it owns: page structure, persona voice, Markdown body, and sentinel emission.
   - Each prompt should emit `[[BODY_LINK_HOST]]` only when its page-kind anatomy allows a body host and the generated paragraph is topically suitable.
   - `contact` should be the canonical no-body-host fixture.
   - Prompt validation should check structure and sentinel rules, not pretend to prove subjective prose quality.

6. **Harness and verification**
   - Add fixture tests for every acceptance criterion in the planning brief.
   - Prefer deterministic fixture runners over live LLM calls for core contract tests.
   - Add planted-negative fixtures for drift, banned-token reroll exhaustion, reroll ceiling exhaustion, refusal rendering drift, dilutor collision, and page-kind alias rejection.
   - Run the narrow skill tests first, then the framework checks named by the meta-skill contract: `bun run skills:scan --json`, `bun run hooks:typecheck`, and `bun run framework:verify` where feasible.

# Risks

- **Placeholder implementation brief**: `implementation/plan.md` is not yet an execution contract. Synthesis must rewrite it before implementation starts.
- **Scope ambiguity around `cross_links[]`**: the live link-plan schema includes cross-links. The implementation plan must either explicitly preflight-halt non-empty cross-links or implement them; silent ignore is the bad state.
- **Meta-skill vs direct-authoring boundary**: `SERIES.md` requires the skill skeleton to go through `meta-create-skill`, while this issue requires direct-authored prompt bodies and schemas afterward. The implementation plan should name which files are generated first and which files are enriched after generation.
- **Network config blast radius**: adding required config fields can break existing examples or schema tests. The implementation should update first-party fixtures in the same change.
- **Ledger race semantics**: the weaver can detect `DILUTOR_URL_COLLISION`, but atomic cross-site ledger mutation belongs to Leaf 5 or the orchestrator. If the weaver writes the ledger, the implementation plan must require serialized invocation or an explicit lock contract.
- **LLM-dependent tests**: tests that require live prose generation will be flaky and slow. Contract tests should use fixtures or deterministic stubs for prose where possible.
- **Banned-token correctness**: provider penalties reduce rerolls but cannot be trusted. Only post-generation scanning can be the correctness gate.
- **Markdown/front-matter parsing**: generated pages need real front-matter parsing and schema validation. Regex extraction will be brittle once Markdown bodies contain links, colons, or fenced content.
- **Subjective prompt quality drift**: the full 11-kind prompt workload is large. The harness should verify structure, sentinels, manifests, and token bans; editorial quality still needs operator review via quickref and audit surfaces.

# Simpler Alternative

If implementation time overruns, the fallback should be a blocked-status vertical slice, not a redefinition of v1 success.

The acceptable fallback is:

- Keep all shared schemas, config extensions, preflight, refusal, injection, manifest, and post-weave validation in place.
- Ship prompt bodies only for the minimum page-kind subset needed to cover one complete sitemap for each live `site_type` variant: `fake_business`, `review_or_comparison`, and `info_or_blog`.
- Halt unsupported kinds with `UNSUPPORTED_PAGE_KIND`.
- Document the missing kinds in `kit/quickref.md` and in the issue's implementation plan as blocked follow-up work.

This fallback preserves the architecture and audit contract while admitting the prompt-engineering workload is the risky part. It should not be marked as the normal done state because the synthesized planning decision made all 11 canonical kinds v1 success criteria.

# Checklist

- [ ] Confirm `implementation/plan.md` is rewritten during synthesis before execution begins.
- [ ] Prepare a `meta-create-skill` handoff for `.claude/skills/write-pbn-content/`.
- [ ] Generate the initial skill folder through `meta-create-skill`.
- [ ] Verify generated `SKILL.md` frontmatter includes `_schema_version: "3.0.0"`, `disable-model-invocation: true`, `context: fork`, `workspace: writing`, `model: opus`, and the required tools.
- [ ] Add mode documentation and dispatch for `per-site` and `dry-run-feasibility`.
- [ ] Add `subroutines/phases/per-site/`.
- [ ] Add `subroutines/phases/dry-run-feasibility/`.
- [ ] Add `subroutines/prep/persona-prompt-fragment/`.
- [ ] Add `subroutines/prep/banned-word-system-prompt/`.
- [ ] Add `subroutines/validation/preflight/`.
- [ ] Add `subroutines/validation/banned-word-paragraph-scan/`.
- [ ] Add `subroutines/validation/post-weave/`.
- [ ] Add `subroutines/finalize/link-plan-injection/`.
- [ ] Add `subroutines/finalize/dilutor-injection/`.
- [ ] Add all 11 `subroutines/targeted/page-kind-<canonical_kind>/` folders.
- [ ] Add `data/page-frontmatter.schema.json`.
- [ ] Add `data/weave-manifest.schema.json`.
- [ ] Add `data/refusals.schema.json`.
- [ ] Add `data/voice-seed.schema.json`.
- [ ] Add `data/provider-capabilities.json`.
- [ ] Add shared `.claude/workspaces/seo/satellite-network/schemas/page-kind-anatomies.schema.json`.
- [ ] Extend `pbn-network-config.schema.json` with `weaver_reroll_ceiling_per_run`, `prose_generation_temperature`, `dilutor_placeholder_token`, `body_link_anchor_probe_enabled`, `network_dilutor_ledger_path`, and `weaver_voice_seed_shape_version`.
- [ ] Do not add `body_link_refusal_mode`.
- [ ] Do not add `compose_write_content`.
- [ ] Update first-party config examples and tests affected by new required config fields.
- [ ] Implement structured input parsing for sitemap, persona, link-plan, dilutors, config, and handoff fields.
- [ ] Preflight reject non-canonical page-kind aliases.
- [ ] Preflight reject or explicitly handle non-empty `cross_links[]`; do not silently ignore them.
- [ ] Implement deterministic page seed and paragraph reroll seed derivation.
- [ ] Implement input artifact hashing and per-axis drift halt codes.
- [ ] Implement `drift_acceptances` manifest records.
- [ ] Implement structured `refusals.json` as canonical refusal state.
- [ ] Implement deterministic `refusals-explained.md` rendering from `refusals.json`.
- [ ] Implement footer `client_link` placement.
- [ ] Implement body `client_link` sentinel replacement.
- [ ] Implement optional anchor-topic probe evidence and refusal behavior.
- [ ] Implement dilutor placeholder replacement and count validation.
- [ ] Implement network dilutor ledger collision check.
- [ ] Implement post-weave validation for page coverage, link placement/refusal accounting, manifest schema validity, refusal rendering consistency, banned-token absence, and dilutor uniqueness.
- [ ] Author prompt template for `home`.
- [ ] Author prompt template for `service`.
- [ ] Author prompt template for `service_city`.
- [ ] Author prompt template for `about`.
- [ ] Author prompt template for `contact`.
- [ ] Author prompt template for `blog_post`.
- [ ] Author prompt template for `topn_list`.
- [ ] Author prompt template for `provider_review`.
- [ ] Author prompt template for `comparison`.
- [ ] Author prompt template for `article`.
- [ ] Author prompt template for `topic_hub`.
- [ ] Add `kit/quickref.md` covering invocation, refusal policy, reroll tuning, voice seed semantics, drift acceptance, audit relationship, Leaf 11 front-matter coupling, and fallback behavior.
- [ ] Add positive fixtures for all 11 canonical page kinds.
- [ ] Add negative fixture for body link on `contact`.
- [ ] Add banned-token reroll and exhaustion fixtures.
- [ ] Add reroll ceiling exhaustion fixture.
- [ ] Add persona drift and model drift fixtures.
- [ ] Add dilutor collision fixture.
- [ ] Add refusal rendering drift fixture.
- [ ] Add underscore enum alias rejection fixture.
- [ ] Add voice-seed-change seed fixture.
- [ ] Verify `dry-run-feasibility` emits `04-content/dry-run-report.json` without prose generation.
- [ ] Verify Leaf 9-style audit surfaces can consume `weave-manifest.json` and `refusals.json`.
- [ ] Run skill-local tests.
- [ ] Run `bun run skills:scan --json`.
- [ ] Run `bun run hooks:typecheck`.
- [ ] Run `bun run framework:verify` unless infeasible; record any infeasibility in the implementation plan or final handoff.

## Rebuttal Addendum

Claude's independent implementation position is strong and should materially shape synthesis. I agree with its main execution insight: the implementation needs a foundation layer before prompt authoring, and the prompt-writing loop should not start until schema, anatomy, sentinel, refusal, and replayable verification contracts are concrete.

The pieces I would carry forward directly:

- **Foundation before prompt prose** is right. The 11 page-kind prompts are the expensive part, and they should target stable anatomy, sentinel, refusal, and manifest contracts.
- **Programmatic page-kind subroutine list generation** is right. The `page_kind` enum is long enough that hand-typed subroutine names invite alias drift.
- **`refusals-explained.md` as a deterministic rendering** is right, including byte-stability checks and no timestamps in the rendered body.
- **The front-matter wrapper belongs outside the LLM.** The LLM should emit body Markdown with sentinels/placeholders; the weaver should compute YAML front matter from parsed inputs.
- **Anthropic-only v1 plus replay-for-tests is a reasonable simpler alternative.** The planning brief explicitly makes provider bias an optimization, not correctness, so deferring OpenAI/logit-bias implementation is cleaner than narrowing page-kind coverage.

My pushback is about keeping the implementation contract aligned with the framework's skill-creation rules and avoiding a production runtime that is larger than the planning brief approved.

First, Claude says shared schemas and data files should land before the `meta-create-skill` scaffold call. That is partly right, but synthesis should split the surfaces:

- Shared workspace schemas such as `page-kind-anatomies.schema.json` and `voice-seed.schema.json` can land before scaffolding because they live under `.claude/workspaces/seo/satellite-network/schemas/` and are cross-leaf contracts.
- Skill-local files under `.claude/skills/write-pbn-content/data/`, `scripts/`, `kit/`, and `subroutines/` should not be direct-created before `meta-create-skill` creates the skill folder. `SERIES.md` is explicit that new sibling skills go through the meta-skill channel first, then enrichment edits add direct-authored schemas, prompt bodies, tests, and quickref content. Creating skill-local files first risks violating that boundary and creating a scaffold/regeneration mess.

Second, Claude's LLM provider abstraction is useful as a testability idea, but synthesis should not make a full production `scripts/llm/provider.ts` layer mandatory unless the generated skill is actually implemented as a script-driven runtime. The planning brief names prompt template bodies, validators, schemas, manifests, and a test harness; it does not require a new generic provider SDK. A fixture replay mechanism is valuable, especially for prompt-body iteration, but the smallest safe version is:

- define a replay/capture fixture convention in the test harness,
- make deterministic fixture tests validate emitted artifacts,
- only introduce provider modules if the concrete implementation path needs them to run the skill.

This preserves Claude's core benefit without smuggling in a framework-wide LLM abstraction problem. Provider APIs drift, credentials differ, and adding a generic provider interface can become the hardest code in the issue even though correctness still comes from post-generation scanning and artifact validation.

Third, Claude's "file coordination tickets atomically, not blockers" framing is mostly right, but the implementation plan must distinguish coordination asks from edits this leaf owns. The synthesized planning brief says this issue edits `pbn-network-config.schema.json` with six fields. That is not merely a Leaf 1 ticket unless synthesis deliberately moves it out of scope. Similarly, shared schema files that the weaver consumes should be committed in the execution branch if this leaf owns the consumer contract. Cross-leaf tickets should cover downstream producer/consumer adoption, not replace the files this issue must ship.

Fourth, I still want the `cross_links[]` ambiguity resolved in synthesis. Claude's preservation constraints correctly restate singular `client_link` cardinality, but the live link-plan schema also has `cross_links`. The execution plan should not leave this implicit. My preferred v1 remains: preflight-halt non-empty `cross_links` with a named unsupported-contract halt unless synthesis explicitly adds cross-link placement to scope. That makes the ignored case impossible and keeps v1 aligned with the planning decision's client-link/dilutor focus.

Fifth, halt handling should be scoped carefully. Renaming `04-content/` to `04-content.failed.<timestamp>/` is useful, but it is a filesystem mutation with resume consequences. The implementation plan should require the halt log and manifest/refusal evidence to be written before moving the directory, and the move should be limited to the active site's output root. It should not become a generic cleanup routine that can touch neighboring phase folders or upstream inputs.

Net: synthesis should adopt Claude's phase ordering in spirit, with these corrections:

1. Shared workspace schemas may precede scaffold; skill-local enrichment follows scaffold.
2. Replay/capture is valuable, but a full provider abstraction is optional unless required by the chosen runtime shape.
3. The six network-config fields remain owned implementation edits unless synthesis explicitly demotes them to coordination only.
4. Non-empty `cross_links[]` must be rejected or implemented explicitly.
5. Halt rename behavior must be narrow, logged, and site-output scoped.

With those constraints, Claude's implementation plan and Codex's contract-first position converge cleanly: build the durable artifact contracts first, generate/enrich the skill through the framework channel, then iterate the 11 prompt bodies against replayable fixtures and post-weave validation.

### Rebuttal of Claude's rebuttal and counter-rebuttal

Claude's rebuttal mostly resolves the open implementation disagreements. I would carry the concessions forward as binding synthesis inputs:

- **R1 `cross_links[]`**: adopt `CROSS_LINKS_NOT_SUPPORTED_V1` as a hard preflight halt for non-empty `cross_links[]`, unless synthesis explicitly widens v1 to implement cross-link placement.
- **R2 config blast radius**: same-change updates to first-party config examples and schema fixtures are required.
- **R3 skill frontmatter**: `_schema_version: "3.0.0"` and `context: fork` are explicit verification gates.
- **R4 verification gates**: skill-local tests are not enough; include `bun run skills:scan --json`, `bun run hooks:typecheck`, and `bun run framework:verify` or record concrete infeasibility.
- **R5 ledger ownership**: the weaver reads/checks the network ledger and records placed dilutors in the per-site manifest; Leaf 5 or Leaf 17 owns atomic network-ledger merge. v1 assumes serialized site weaving.
- **R6 front-matter parsing**: reads use a structured Markdown/front-matter parser; writes use deterministic YAML serialization.

Those are good corrections. They should not be reopened during synthesis.

On Claude's defended additions, I mostly agree with narrowed wording.

**D1 replay provider**: Claude's counter-rebuttal fixed the part I was worried about. Replay/capture is mandatory for LLM-output prompt tests; deterministic canned inputs are still the right tool for non-LLM subroutine tests. I still do not want synthesis to require a generalized production provider SDK as an architectural deliverable unless the actual implementation is script-driven. The merged wording should say: "Implement replay/capture infrastructure for prompt-output fixtures; introduce provider modules only to the extent needed by the chosen runtime." That pins the testability win without turning this issue into provider-platform work.

**D2 prompt authoring order**: accept as a recommended order, not a hard sequencing lock. Stabilizing shared fragments on `home`, `service`, and short editorial kinds before `article` is practical. It should guide execution, while still allowing parallel authors once the shared fragments are stable.

**D3 halt rename**: accept with the scoping constraints from Codex's first rebuttal plus Claude's per-page-state addition. The halt handler should only operate inside the active site's `04-content/` root, use Windows-safe unique names, preserve a failed-dir snapshot, and record page states (`completed`, `in_flight`, `not_started`). Resume should treat the active `04-content/` as clean-or-empty, not as a partial recovery database.

**D4 coordination framing**: accept Claude's correction from "file-and-forget" to "file-and-track-without-blocking." The implementation plan should include ticket states (`filed`, `in_pr`, `landed`) and a done-time audit. It should not block phase start on sibling leaves, but it also should not pretend unresolved cross-leaf adoption is invisible.

**D5 preservation constraints**: accept. The synthesis plan should include a compact do-not-regress list because it gives reviewers a practical checklist.

On Claude's pushback:

**P1 meta-create-skill regeneration**: agree with the softened wording. "Exactly once" was meant to prevent ad hoc direct scaffold construction or infinite regeneration loops, not to forbid a corrected rerun when generated output diverges from the handoff. Synthesis should say: run `meta-create-skill` as the authoritative scaffold path, rerun only to correct scaffold/handoff drift, then perform enrichment edits after the scaffold is stable.

**P2 simpler alternatives**: agree these are two different escape hatches. Claude's Anthropic-only/replay-for-tests path is a v1 provider-scope trim. Codex's vertical-slice fallback is a blocked-status escape hatch if 11 prompt bodies overrun. Keep both, label them differently, and do not let either weaken the normal v1 success criterion of full 11-kind coverage.

One final synthesis concern remains: Claude's original independent position put skill-local `data/` files before `meta-create-skill`; the rebuttal does not fully retract that ordering. The final implementation plan must be precise here. Shared workspace schemas can land before the scaffold. Skill-local `data/`, `scripts/`, `kit/`, `subroutines/`, and `test/` enrichment happens after `meta-create-skill` creates `.claude/skills/write-pbn-content/`. That is the cleanest way to honor the Skill Creation Standard while still letting prompts target stable shared schemas.

Net: adopt Claude's R1-R6, keep D1-D5 with the narrowed wording above, soften P1, keep both simpler alternatives as distinct failure-mode responses, and preserve the meta-skill boundary. At that point the implementation synthesis has no user-level decision fork left; it can rewrite `implementation/plan.md` into the merged execution contract.

## Addendum Log

- 2026-05-06: Added Codex initial independent implementation position from the placeholder implementation brief, synthesized planning decision brief, and live repo contracts. Did not read `implementation/claude.md`.
- 2026-05-06: Added Codex rebuttal addendum against Claude's independent implementation position. Did not read or answer Claude's rebuttal addendum.
- 2026-05-06: Added Codex second-round response to Claude's rebuttal and counter-rebuttal at the user's explicit request for deeper debate.
