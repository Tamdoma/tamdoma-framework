# Implementation — Authority Link Weaver

> **Status: Unblocked** — user authorized the foundation coordination edit on 2026-05-05.
> The implementation phase is now scoped to perform the schema and example-config edits at `.claude/workspaces/seo/satellite-network/` BEFORE invoking `meta-create-skill`. The new pre-generation work lives in **Phase 0a — Foundation Coordination Edit** below. Phase 0 (preflight) re-runs against the post-edit schema; Phase 1 (skill generation) proceeds only after Phase 0 verifies the post-edit state matches the locked planning input contract.

## Inherited Intent Snapshot

Inherited from `../planning/plan.md` after the planning brief was approved on 2026-05-05, then refined by the implementation synthesis on 2026-05-05.

- **Requested change**: Execute the approved planning brief by generating the new partitioned skill `.claude/skills/write-network-link-plan/` through `meta-create-skill` (via Task subagent) with a pinned handoff JSON, then direct-authoring the enrichment files (query templates, runtime-discovery guidance, draft 2020-12 JSON Schemas with the `cross_links` items stub, anchor-distribution algorithm doc, niche-filter doc, process doc, reference examples per site type, and the two-mode acceptance harness). The skill operates in one of two modes detected from input shape:
  - **Production Mode** (orchestrator-supplied `network_anchor_used_so_far` is non-empty): `planned_network_client_link_total` is REQUIRED; deficit allocator runs in exact mode; emitted artifacts are production-consumable.
  - **Direct Mode** (no orchestrator state supplied): `planned_network_client_link_total` may be absent; deficit allocator runs greedy locally; emitted artifacts carry `mode: "direct"` and are rejected by `content-weaver` and `pbn-quality-audit` in production network builds.

  The skill emits `04-content/dilutors.json` (per-page list of `dilutor_count[slug]` verified non-niche local-authority outbound URLs, count seeded per page within `dilutor_count_range`) and `04-content/link-plan.json` (one `client_link` per page in either footer or body position — never both — plus per-page `cross_links: []` orchestrator hook and per-site `anchor_summary`).
- **Execution outcome sought**: A working skill installation that, in Production Mode, given valid orchestrator-supplied inputs, produces both artifacts byte-deterministically (modulo `verified_at` timestamps and WebSearch result ordering), passes its own two-mode acceptance harness, validates against its own draft 2020-12 schemas, satisfies all four planning invariants (one client link per page in footer XOR body; body-position share lands at `round(body_link_rate_per_site × total_pages)`; per-page dilutor count is a seeded draw inside `dilutor_count_range`; anchor distribution within 5pp of 60/25/10/5 at network level), emits the documented structured-error catalog at the listed boundaries, and leaves `browser-core`, `write-content`, `content-weaver`, `pbn-quality-audit`, `meta-create-skill`, and `.claude/workflow/skill-shape-contract.md` completely untouched.
- **Why this implementation matters now**: Without this skill the per-site loop in the satellite-network blueprint cannot ship any site — the `04-content/dilutors.json` and `04-content/link-plan.json` artifacts are required upstream of `content-weaver` (Leaf 10) and `pbn-quality-audit` (Leaf 9). Three downstream leaves block on this leaf landing. The blocking foundation-schema gate is the prerequisite to any of that.
- **Constraints and exclusions**: No edits to `browser-core` (called via the unified adapter at `~/.claude/skills/browser-core/scripts/browser-core.mjs`). No edits to `write-content`, `content-weaver`, or `pbn-quality-audit`. No edits to `meta-create-skill` or `.claude/workflow/skill-shape-contract.md`. No actual Markdown link insertion (lives in `content-weaver`). No real-time WebSearch caching. No cross-site state ownership (the orchestrator owns running totals; the skill consumes `network_anchor_used_so_far` in Production Mode and emits a per-site `anchor_summary`). No success-shaped fallback when production inputs are absent — Production Mode halts with `MISSING_REQUIRED_INPUT`; Direct Mode is explicitly non-production-consumable. No silent body-vs-footer share drift. No silent dilutor count drift. No fallback to single-int `authority_dilutor_count_per_page` semantics. No bundled authority links — every production authority URL is discovered and verified during blueprint execution.
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse `meta-create-skill` scaffolding instead of hand-authoring `SKILL.md`. Reuse `browser-core` instead of writing a parallel CDP path. Reuse the local skill-shape contract's recognized partitions (`discovery/`, `connectors/`, `prep/`, `validation/`) instead of inventing new ones. Reuse the project's existing JSON Schema validator if one exists (inspect `package.json` and skill-local utilities first); add `ajv` only if no validator is present. Prefer per-page seeded randomization (dilutor count, body-vs-footer position) over uniform per-page values to break footprint signals without adding tunable knobs. Prefer mode-binary state separation over warning-decorated artifacts to honor the global no-fallback rule.
- **Execution trigger**: The blocking gate clears (foundation schema lands or user authorizes coordination edit) AND both implementation consultants have substantive independent positions plus substantive rebuttal addendums (✓ as of synthesis) AND the implementation synthesis is approved.

## Implementation Scope

**In scope**

- **Phase 0a — Foundation coordination edit** (now authorized; described below): edit `.claude/workspaces/seo/satellite-network/schemas/pbn-network-config.schema.json` and the example config to add the seven post-planning fields and remove the legacy fields. The example config is updated to populate the new fields with reasonable defaults. A repo-wide search confirms no other consumer reads the removed fields before the removal lands.
- **Phase 0 hard gate** (described below): re-verify foundation schema state (now post-edit), and meta-create-skill / skill-shape-contract / browser-core surfaces. Block if drift remains after the Phase-0a edit.
- Compose the pinned `meta-create-skill` handoff JSON (Section §Handoff JSON below) and spawn the Task subagent that generates `.claude/skills/write-network-link-plan/SKILL.md`, `scripts/.gitkeep`, and `kit/quickref.md` template-stub. The handoff carries the partitioned-skill subroutines list (`validation/preflight`, `discovery/source-dilutor-candidates`, `connectors/browser-core-verify`, `prep/select-eligible-pages`, `prep/anchor-allocator`).
- Direct-author the enrichment files: `dilutor-queries.json` (7+ category templates with `<geo.city>` / `<geo.region>` placeholders), `dilutors.schema.json` and `link-plan.schema.json` (draft 2020-12 strict, `additionalProperties: false`, `cross_links` items stub locked, `dilutors` array with conservative static `[1, 10]` outer bounds plus runtime invariant), `anchor-distribution.md` (deterministic deficit/quota allocator with both Production and Direct paths), `niche-filter.md` (per-niche stop-list and operator override mechanism), `process.md` (full pipeline narrative including mode detection, structured-error catalog, determinism boundaries, downstream-consumer documentation, two-leaf protocol reference), three reference examples per site type that span all three values in `[2, 3, 4]` per-page count and exercise the `total_pages = 3` rounding edge, the two-mode acceptance harness under `test/`.
- Fill in the generated `kit/quickref.md` template-stub with: per-site invocation command, browser-core preflight setup, runtime authority discovery expectations, deficit-allocator coordination with `network_anchor_used_so_far`, two-leaf editorial-justification protocol reference, structured-error catalog. Place `kit/handoff-fieldmap.md` (the Phase-0 fieldmap) into `kit/` after Phase 1 generation succeeds.
- Implement the locked-decision pipeline inside the generated subroutines: preflight (`browser-core` self-check before any WebSearch), mode detection (input-shape-based), site-level over-source (~`(max + headroom) × page_count` candidates), niche filter on URL/title/H1, live-verify via `browser-core navigate` + `eval document.title` + `network 2xx`, assemble verified runtime-discovered authority set, halt with `INSUFFICIENT_AUTHORITIES` if runtime discovery cannot satisfy demand, derive per-page dilutor counts from `sha256(slug|seed) mod (max − min + 1) + min`, allocate per-page dilutor sets from that set with duplicate avoidance, body-vs-footer position split via deterministic seeded pick of `round(body_link_rate_per_site × total_pages)` slugs from the eligible-for-body set with full re-derivation on `excluded_slugs`, deficit/quota anchor allocator over `planned_site_total = total_pages` with largest-remainder rounding and seeded shuffle, emit `dilutors.json` and `link-plan.json` (with per-site `anchor_summary` and top-level `mode`), validate against schemas, log.
- Author one cross-skill protocol document at `.claude/workflow/protocols/editorial-justification.md` IF the user authorizes this single workflow-level addition at synthesis approval. If declined, embed the protocol shape inline in this skill's `process.md` with no peer-leaf edits. Both branches reject mutating Leaf 10 or Leaf 9 source files.
- Coordinate the editorial-justification protocol with Leaf 10 (`write-pbn-content` / `content-weaver`) by reference: refusal-error shape, `excluded_slugs` re-invocation contract (full re-derivation), `BODY_LINK_TARGET_UNSATISFIED` propagation, `mode: "direct"` rejection contract. Documented in the chosen protocol-document location.
- Coordinate the cross-link deferral with Leaf 17 (orchestrator) by reference: per-page `cross_links: []` array contract with locked items stub, `anchor_summary` consumption, `planned_network_client_link_total` is a Production Mode requirement.
- Coordinate the audit halt-vs-warn policy with Leaf 9 (`pbn-quality-audit`) by reference: how `BODY_LINK_TARGET_UNSATISFIED` propagates from this skill through the orchestrator into the audit's halt-vs-warn decision.
- Run framework verification (`bun run hooks:typecheck` if applicable, the fixture-mode acceptance harness, schema validation against the reference examples) before marking the issue C-ready.

**Out of scope**

- Edits to `.claude/skills/write-content/`, `.claude/skills/content-weaver/`, `.claude/skills/pbn-quality-audit/`, `.claude/skills/meta-create-skill/`, `~/.claude/skills/browser-core/`, and `.claude/workflow/skill-shape-contract.md`.
- Edits to anything under `.claude/workspaces/seo/satellite-network/` OTHER THAN the foundation schema (`schemas/pbn-network-config.schema.json`) and the example config that consumes it. The Phase-0a authorization is narrowly scoped: post-planning field additions, legacy field removals, example-config update to the new shape. No structural reorganization of the workspace.
- The actual Markdown link insertion logic (lives in `content-weaver`).
- Cross-site cross-linking implementation (`mesh` / `daisy_chain`) — the orchestrator post-populates `cross_links: []` against the locked items stub.
- Drip-content link refresh (lives in batch 05's drip skill).
- Halt-or-warn policy decisions on `BODY_LINK_TARGET_UNSATISFIED` — the audit owns those.
- Re-litigating any of the 16 locked planning decisions or the synthesized implementation execution decisions below.
- Authoring or modifying Leaf 10's, Leaf 9's, or Leaf 17's source files (logs included).

## Non-Goals

- Do not hand-author `SKILL.md`, `scripts/.gitkeep`, or `kit/quickref.md` at the entrypoint level — `meta-create-skill` generates them.
- Do not invent a "link relevance scorer" beyond the niche-keyword filter. Verification is binary (live + non-niche + non-empty title).
- Do not cache dilutor URLs across network builds. The seed mandates fresh sourcing per build.
- Do not retry verification beyond the documented retry budget (1 retry on transient socket errors; 0 on `ActionFailedError`).
- Do not silently degrade body-vs-footer share, per-page dilutor count, or anchor distribution. Every degradation path emits a structured error to the audit.
- Do not own canonical network running totals. Consume `network_anchor_used_so_far` in Production Mode, emit `anchor_summary`, let Leaf 17 integrate.
- Do not declare new subroutine partitions beyond the recognized `discovery/`, `connectors/`, `prep/`, `validation/`. The local skill-shape contract already accepts those.
- Do not introduce a checked-in pool path for dilutors at emission time — authority URLs come from runtime discovery and flow through the same niche+verify pipeline.
- Do not commit authority URL lists into the framework. Blueprint execution discovers authority candidates at runtime for the requested geography.
- Do not delete the generated skill folder unless `git status` confirms it is exclusively a product of the current Phase 1 invocation (no tracked files, no peer or user edits). On verification failure, halt with `PARTIAL_GENERATION_FAILURE`.
- Do not emit Production-Mode-shaped artifacts when running in Direct Mode, nor accept Direct-Mode artifacts in production network builds.

## Deliverables

1. **Foundation schema and example-config edit** at `.claude/workspaces/seo/satellite-network/schemas/pbn-network-config.schema.json` and the workspace's example config. Adds the seven post-planning fields, removes the two legacy fields, populates the example config with reasonable defaults. See Phase 0a below for the exact field-level diff.
2. **Phase-0 fieldmap working artifact** at `issues/.../implementation/handoff-fieldmap.md` (or appended to this `plan.md`'s addendum log) — a side-by-side mapping from expected handoff fields to actual `meta-create-skill` template fields, plus the verified `browser-core` command surface (especially the actual self-check command label) and the foundation-schema field-presence verification (against the post-Phase-0a state).
3. **Generated skill scaffold** (only after Phase-0a edit lands AND Phase-0 gate clears AND fieldmap shows no MISMATCH): `.claude/skills/write-network-link-plan/SKILL.md`, `scripts/.gitkeep`, `kit/quickref.md` template-stub (filled in post-generation), `kit/handoff-fieldmap.md` (placed by Phase 1 from the working artifact in deliverable 2).
4. **Direct-authored enrichment files**:
   - `dilutor-queries.json`
   - `dilutors.schema.json` (draft 2020-12, `additionalProperties: false`, static `[1, 10]` outer bounds on `dilutors` array, runtime invariant + harness enforce per-invocation `dilutor_count_range`)
   - `link-plan.schema.json` (draft 2020-12, `additionalProperties: false`, top-level `mode: "production" | "direct"`, single `client_link` object per page with `position: "footer" | "body"` and `body_link_planning?` nested when body, `cross_links` items stub locked per Section §Schemas)
   - `process.md`
   - `anchor-distribution.md`
   - `niche-filter.md`
5. **Reference examples** (one per site type, three total) under `examples/` or alongside the schemas:
   - `dilutors.example.<site_type>.json`
   - `link-plan.example.<site_type>.json`
   - Examples collectively cover all three values in `[2, 3, 4]` per-page count
   - At least one example exercises `total_pages = 3` body-vs-footer rounding edge
6. **Acceptance harness under `test/`** (Bun runner):
   - `test/fixture.ts` — default; no live network. It uses synthetic artifact generation, a local Bun HTTP server fixture for browser-core-adjacent verification shape, and a `normalize-artifact.ts` helper.
   - `test/fixture/http-server.ts`, `test/fixture/normalize-artifact.ts`
   - `test/live.ts` — opt-in; browser-core smoke/preflight harness with Chrome/browser-core setup. Real WebSearch remains outside the Bun harness because Bun tests cannot call the framework `WebSearch` tool.
   - `test/README.md` documenting fixture-mode vs live-mode invocation
7. **Cross-skill protocol document** at `.claude/workflow/protocols/editorial-justification.md` (workflow-path placement authorized at synthesis approval). Defines: `body_link_planning` record shape, `BODY_LINK_REFUSED` refusal-error shape, `excluded_slugs` re-invocation contract (full re-derivation), default 3-per-site re-invocation budget, `BODY_LINK_TARGET_UNSATISFIED` error shape, `mode: "direct"` rejection contract, audit halt-vs-warn knob (`body_link_target_unsatisfied_policy: "halt" | "warn" | "operator_override"`).
8. **Implementation log entries** documenting:
   - Phase-0a foundation-coordination edit outcome (the actual fields added, the legacy fields removed, the example-config defaults set, repo-wide search results for legacy field readers).
   - Phase-0 gate outcome (post-edit foundation schema state, fieldmap mismatches resolved, browser-core command label).
   - Confirmation that no framework-bundled authority links ship; authority URLs are found during blueprint execution.
   - Confirmation that `planned_network_client_link_total` is contractually required in Production Mode.
   - The agreed `content-weaver` refusal-error shape and re-invocation contract by reference to the protocol document.
   - The agreed `cross_links` post-population timing with the orchestrator.
   - Whether `ajv` was added or an existing project validator was reused; trace to `package.json`.
9. **Framework verification pass evidence**: fixture-mode harness output, schema validation output, type-check output if applicable. Live-mode harness output recorded only in operator-run pre-production verification, not as a default Phase-9 deliverable.

## Risks

1. **Foundation schema gate is currently failing.** Codex's reading: the live `pbn-network-config.schema.json` has the foundation-era shape (`strategy.authority_linking`, `content.pages_per_site`, deployment fields) but lacks all seven post-planning fields. Mitigation: implementation phase is **Status: Blocked** until foundation Leaf 1 ships the post-planning schema OR the user explicitly authorizes this issue to perform the foundation coordination edit before Phase 1.
2. **`meta-create-skill` template drift.** If the partitioned-skill template has changed since the planning brief was written, the generated frontmatter or kit shape may not match the locked decisions. Mitigation: the Phase-0 fieldmap reads `.claude/workflow/skill-shape-contract.md` and `.claude/skills/meta-create-skill/SKILL.md` and produces a side-by-side map BEFORE Phase 1 generation. Any MISMATCH row halts execution and raises a coordination addendum.
3. **`browser-core` self-check command name drift.** The brief assumes `--self-check`. The actual command may be `self-check`, `selfCheck`, `--health`, or another label. Mitigation: the Phase-0 fieldmap reads `~/.claude/skills/browser-core/SKILL.md` and substitutes the verified label into `validation/preflight` and `process.md`. If the unified adapter has no self-check command at all, fall back to a minimal probe (`navigate about:blank` + `network` 2xx).
4. **Browser-core CDP availability flakiness in production.** A missing `--remote-debugging-port` Chrome silently fails the verification pipeline. Mitigation: preflight via the verified self-check command BEFORE any WebSearch quota burn; fail with `BROWSER_CORE_UNAVAILABLE` immediately.
5. **WebSearch quota burn during repeated harness runs.** Repeated invocations against live WebSearch can exhaust quota on a shared key. Mitigation: the Bun harness defaults to `fixture.ts` (pre-recorded WebSearch result lists, no live network), while `test/live.ts` is limited to browser-core smoke/preflight checks. The full live WebSearch candidate pass happens during an operator-run skill invocation, not as a default CI gate.
6. **Runtime authority discovery gaps.** WebSearch and live verification may not produce enough valid authority candidates for an arbitrary site/geography. Mitigation: the framework ships no bundled authority URL list; invocations halt with `INSUFFICIENT_AUTHORITIES` when runtime discovery cannot satisfy per-site demand. Implementation log records the no-hardcoded-authority-links boundary.
7. **Determinism vs WebSearch ordering tension.** Two runs against live WebSearch can return different result lists. Mitigation: the determinism contract excludes WebSearch-specific URL choice (only the seeded picks-within-results are deterministic); `process.md` documents this. The `normalize-artifact.ts` helper sorts dilutor URLs and replaces `verified_at` timestamps before any harness diff.
8. **Body-vs-footer split rounding edges.** A site with `total_pages = 3` and `body_link_rate_per_site = 0.4` rounds to `body_count = 1`, leaving 2 pages as footer. The deficit allocator must handle these tiny per-site totals correctly. Mitigation: at least one reference example has `total_pages = 3`; the harness exercises this case explicitly.
9. **Per-page dilutor count distribution skew on small sites.** A 3-page site with `dilutor_count_range = [2, 4]` may by chance draw three identical counts. Mitigation: harness's count-distribution check applies at scale (100-page synthetic sitemap), not per-site.
10. **JSON Schema cannot bind `minItems`/`maxItems` to per-invocation `dilutor_count_range`.** Mitigation: `dilutors.schema.json` declares static outer bounds (`minItems: 1, maxItems: 10`) plus a top-level documentation comment. The runtime invariant and the harness enforce the per-invocation range.
11. **`meta-create-skill` Task subagent partial failure.** If the subagent generates `SKILL.md` but errors before writing `kit/quickref.md`, the skill folder is in inconsistent state. Mitigation: Phase 1 verifies all three generated files exist immediately after subagent return. If any are missing AND `git status` confirms the folder is exclusively a product of the current Phase 1 invocation (no tracked files, no peer or user edits), delete-and-respawn. If verification fails, halt with `PARTIAL_GENERATION_FAILURE` — do not delete.
12. **Two-leaf protocol divergence with Leaf 10.** Without explicit coordination, this skill's refusal-error shape and Leaf 10's emitted refusal shape may diverge. Mitigation: the chosen protocol-document branch (workflow-path if authorized, skill-local-fallback otherwise) is the single source of truth; both this skill and Leaf 10's eventual implementation reference it.
13. **State ownership confusion.** If the implementation accidentally writes back to `network_anchor_used_so_far` (mutating instead of consuming-and-summarizing), the orchestrator's running totals can double-count. Mitigation: explicit harness check that the input `network_anchor_used_so_far` is unchanged across an invocation.
14. **Mode confusion at the boundary.** Operators or downstream consumers might mix Direct Mode and Production Mode by accident. Mitigation: `link-plan.json` carries a top-level `mode: "production" | "direct"` field. `content-weaver` and `pbn-quality-audit` reject `mode: "direct"` artifacts in production network builds. Mode detection is from input shape (presence of non-empty `network_anchor_used_so_far`) — passing partial orchestrator state is a structured `INVALID_MODE_INVOCATION` halt.
15. **JSON Schema validator dependency.** Bun has no built-in JSON Schema validator. Mitigation: Phase 0 inspects `package.json` and skill-local utilities for an existing validator (ajv, joi, yup, valibot, etc.). If one exists, the harness uses it. If not, `ajv` is added as a dev dependency in `package.json` (no global install). The implementation log records the choice.
16. **Authority-source drift over time.** Runtime WebSearch results and authority pages change over time. Mitigation: every emitted dilutor is verified during the current invocation; no stale framework pool is consulted.

## Ordered Execution Structure

### Phase 0a — Foundation coordination edit (NEW; user-authorized 2026-05-05)

This phase performs the schema and example-config edits that were previously blocking. It runs FIRST, before any other Phase 0 work, so Phase 0's verification step then sees the post-edit state.

- [x] Read the current `.claude/workspaces/seo/satellite-network/schemas/pbn-network-config.schema.json` end-to-end. Record the current shape (which fields exist, their types, the `$schema` and `_schema_version` values).
- [x] Read the example config that consumes this schema (under `.claude/workspaces/seo/satellite-network/`). Record its current shape.
- [x] Run a repo-wide search for any reader of the legacy fields `footer_link_rate_per_site` and `authority_dilutor_count_per_page`. Document each match in the implementation log. Each match is either: (a) updated as part of this Phase-0a edit if it's a near-trivial reference; or (b) flagged as out-of-scope and a follow-up issue is opened. Do NOT remove the legacy fields if non-trivial readers exist without explicit user follow-up.
- [x] Edit `pbn-network-config.schema.json` to ADD these properties:
  - `link_payload_config`: object with `body_link_rate_per_site: number` (0-1 inclusive), `body_link_excluded_kinds: array<string>` (default `["home", "about", "contact"]`).
  - `anchor_distribution`: object with `branded: number`, `partial_match: number`, `naked: number`, `exact_match: number` (each 0-1; summing to 1.0 — encode as a `oneOf` constraint or document the invariant in a `description`).
  - `cross_link_mode`: enum `"off" | "mesh" | "daisy_chain"` (default `"off"`).
  - `dilutor_count_range`: object with `min: integer` (≥1) and `max: integer` (≥`min`); default `{min: 2, max: 4}`.
  - `niche_stopwords_override`: array<string> (optional; default `[]`).
  - `exact_match_anchor_pool`: array<string> (`minItems: 1`; required when `anchor_distribution.exact_match > 0`).
- [x] Edit `pbn-network-config.schema.json` to REMOVE these properties (only after the legacy-reader search above clears):
  - `footer_link_rate_per_site` (no longer relevant under footer-XOR-body).
  - `authority_dilutor_count_per_page: integer` (replaced by `dilutor_count_range`).
- [x] Bump `_schema_version` on `pbn-network-config.schema.json` to reflect the breaking shape change. Record the old and new versions in the implementation log.
- [x] Edit the example config to match the new schema shape: populate the seven new fields with reasonable defaults (`anchor_distribution: {branded: 0.6, partial_match: 0.25, naked: 0.1, exact_match: 0.05}`, `dilutor_count_range: {min: 2, max: 4}`, `body_link_excluded_kinds: ["home", "about", "contact"]`, etc.); remove the two legacy fields.
- [x] Validate the updated example config against the updated schema. Validation must pass.
- [x] Commit the Phase-0a edit as a discrete change ahead of the skill-generation work so the foundation edit is reviewable in isolation.

### Phase 0 — Preflight against framework state

(Runs after Phase 0a lands. The hard-gate framing remains: any sub-step failure halts execution.)

- [x] Read `.claude/workflow/skill-shape-contract.md` end-to-end.
- [x] Read `.claude/skills/meta-create-skill/SKILL.md` end-to-end.
- [x] Read `~/.claude/skills/browser-core/SKILL.md` end-to-end. Record actual `navigate`/`eval`/`network` argument shapes and the actual self-check command label.
- [x] Re-read `.claude/workspaces/seo/satellite-network/schemas/pbn-network-config.schema.json` AND its example config (post-Phase-0a). Verify presence of `link_payload_config` (with `body_link_rate_per_site`, `body_link_excluded_kinds`), `anchor_distribution` (branded/partial_match/naked/exact_match summing to 1.0), `cross_link_mode`, `dilutor_count_range` (`min`/`max` integers, default `{2, 4}`), `niche_stopwords_override`, `exact_match_anchor_pool`. Verify absence of `footer_link_rate_per_site` and legacy `authority_dilutor_count_per_page: integer`.
- [ ] If any required field is still missing or any forbidden field is still present after Phase 0a: re-record `Status: Blocked` at the top of this plan (replacing the current Unblocked status), raise a follow-up coordination addendum, and STOP.
- [x] Confirm `.claude/skills/write-network-link-plan/` does not exist in the worktree or main checkout.
- [x] Confirm `.claude/workflow/protocols/` either exists or is a clean additive location. (Workflow-path placement is authorized — synthesis approval 2026-05-05.)
- [x] Read `package.json` (and any skill-local validation utilities) to identify whether the project already has a JSON Schema validator. Record the choice (existing validator name, OR add `ajv` to dev dependencies in Phase 6 prep).
- [x] Author `handoff-fieldmap.md` as a working artifact at `issues/.../implementation/handoff-fieldmap.md` (or append to this plan's addendum log). Side-by-side table of expected handoff fields vs actual `meta-create-skill` template fields, plus verified `browser-core` command surface, plus the foundation-schema field-presence verification (against the post-Phase-0a state).
- [x] If any fieldmap row is `MISMATCH`: record `Status: Blocked`, raise a coordination addendum on `meta-create-skill` or `.claude/workflow/skill-shape-contract.md`, and STOP.

### Phase 1 — Compose and execute `meta-create-skill` handoff

(Only if Phase 0 cleared.)

- [ ] Compose the pinned handoff JSON below (Section §Handoff JSON), applying any field-name substitutions from the Phase-0 fieldmap.
- [ ] Spawn the Task subagent invoking `meta-create-skill` with the partitioned-skill template.
- [x] On subagent return, verify all three generated files exist: `SKILL.md`, `scripts/.gitkeep`, `kit/quickref.md`.
- [ ] If any of the three is missing AND `git status .claude/skills/write-network-link-plan/` confirms the folder is exclusively untracked (no tracked files, no peer or user edits): delete-and-respawn the subagent with the same handoff. Idempotent against a clean folder.
- [ ] If `git status` shows any tracked file or external content: halt with `PARTIAL_GENERATION_FAILURE`. Do NOT delete.
- [x] Verify the generated `SKILL.md` frontmatter matches the handoff (every field listed in Section §Handoff JSON).
- [x] Verify the generated `SKILL.md` declares the five partitions in the locked order with the locked names and partition-kinds.
- [x] Verify the declared `inputs.required`, `inputs.optional`, and `outputs` exactly match the handoff.
- [x] Place the Phase-0 fieldmap at `kit/handoff-fieldmap.md` (copied from the working artifact, with any field-name substitutions discovered post-generation).

### Phase 2 — Direct-author data and schemas

- [x] `dilutor-queries.json` with the seven categories named in the brief (city government, chamber of commerce, public library, weather service, university, parks/rec, local news).
- [x] No framework-bundled authority URL list ships. Production authority candidates are found during blueprint execution through WebSearch, niche filtering, and current-invocation browser-core verification.
- [x] No `authority-pool.schema.json` or shipped authority-pool file remains; production authority URLs are runtime-discovered only.
- [x] `dilutors.schema.json` (draft 2020-12, `additionalProperties: false`); per-page `dilutors` array with static `minItems: 1, maxItems: 10` outer bounds plus a top-level documentation comment that the per-invocation range is enforced at runtime, not by schema.
- [x] `link-plan.schema.json` (draft 2020-12, `additionalProperties: false`); top-level `mode: enum<"production", "direct">`; per-page `client_link` is a single object with `position: enum<"footer", "body">` and `body_link_planning?` nested when `position == "body"`; per-page `cross_links` array with the locked items stub (Section §Schemas); top-level `anchor_summary` with branded/partial_match/naked/exact_match counts summing to `total_pages`.

### Phase 3 — Direct-author algorithm and process docs

- [x] `niche-filter.md` with per-niche stop-lists (HVAC, plumbing, dental, legal, roofing, landscaping at minimum) and the operator-override mechanism via `niche_stopwords_override`.
- [x] `anchor-distribution.md` with the deficit/quota allocator covering BOTH Production Mode (orchestrator-supplied `planned_network_client_link_total` REQUIRED; exact deficit math) and Direct Mode (no orchestrator state; greedy local against `total_pages` only; emitted artifact carries `mode: "direct"`). Document mode detection from input shape; document `MISSING_REQUIRED_INPUT` halt when Production Mode inputs are partial.
- [x] `process.md` with the full pipeline narrative. Include: mode detection, preflight ordering, structured-error catalog (all six error codes including `MISSING_REQUIRED_INPUT` and `INVALID_MODE_INVOCATION`), determinism contract boundaries, downstream-consumer documentation (`content-weaver` and `pbn-quality-audit` reject `mode: "direct"` in production network builds), reference to the chosen editorial-justification protocol document location.

### Phase 4 — Implement subroutines (in this order)

- [x] `validation/preflight` — Bash-call `~/.claude/skills/browser-core/scripts/browser-core.mjs <verified-self-check-label>`. Returns success or emits `BROWSER_CORE_UNAVAILABLE`. Implemented as markdown-spec subroutine and verified through the live smoke/preflight harness.
- [x] `connectors/browser-core-verify` — Bash adapter for the actual verification calls. Honors retry budget (1 retry on `WebSocketDroppedError` / `ConnectionRefusedError`; 0 on `ActionFailedError`). Returns `{verified: true, title}` or typed error. Serialized per Chrome instance. Implemented as markdown-spec subroutine and verified through the local Bun fixture plus runtime-discovery-only schema/examples.
- [x] `discovery/source-dilutor-candidates` — WebSearch + niche-filter on URL/title/H1. No dependency on `connectors/browser-core-verify` because filtering happens BEFORE verification. Implemented as markdown-spec subroutine and verified with pre-recorded WebSearch result fixtures plus the contrived niche stop-list test.
- [x] `prep/select-eligible-pages` — body-vs-footer split with deterministic seeded pick. Pure function over `(sitemap, body_link_excluded_kinds, excluded_slugs, body_link_rate_per_site, seed)` → list of `{slug, position}`. Full re-derivation on `excluded_slugs` (re-run the seeded pick with the smaller eligible set; body-link assignments may shuffle for unrefused pages too). Halt with `INSUFFICIENT_BODY_LINK_PAGES` if `body_count > eligible_count`. Verified with synthetic sitemaps including the `total_pages = 3` rounding-edge case.
- [x] `prep/anchor-allocator` — deficit/quota allocator with both Production and Direct modes. Pure function over `(anchor_distribution, network_anchor_used_so_far, planned_site_total, planned_network_client_link_total | null, mode, seed)` → list of `{link_id, anchor_type}`. Production Mode requires `planned_network_client_link_total`; absent input halts with `MISSING_REQUIRED_INPUT`. Direct Mode runs greedy locally against `total_pages` only. Largest-remainder rounding; deterministic seeded shuffle of types onto per-page client-link slots via `sha256(link_id|seed)`. Verified against a 100-link synthetic network and direct/production mode detection cases.
- [x] Skill entrypoint (in the generated `SKILL.md`'s main flow) orchestrates the five subroutines in the locked pipeline order. The entrypoint is not a partition.

### Phase 5 — Reference examples

- [x] One example per site type, three total. Across the three examples, per-page dilutor counts cover all three values in `[2, 3, 4]`.
- [x] At least one example exercises `total_pages = 3` body-vs-footer rounding edge.
- [x] At least one example shipped in Production Mode (with `planned_network_client_link_total` present and `mode: "production"`).
- [x] At least one example shipped in Direct Mode (with no orchestrator state and `mode: "direct"`).
- [x] Each example validates against its schema.
- [x] Each example's `anchor_summary` sums to its `total_pages`.

### Phase 6 — Acceptance harness (two modes)

- [x] `test/fixture.ts` (default; no live network) with these checks:
  - [x] per-page count distribution check (100-page synthetic sitemap, bucket counts remain within the harness tolerance)
  - [x] body-vs-footer split exact match including `total_pages = 3`
  - [x] deficit allocator distribution (Production Mode: 100-link network sample hits 60/25/10/5; Direct Mode greedy distribution terminates for the single-site case)
  - [x] determinism (two runs with identical inputs produce byte-identical artifacts after `normalize-artifact.ts`)
  - [x] niche-filter rejection on `https://example-hvac-repair.com/` URL alone
  - [x] schema validation against the three reference examples
  - [x] Production-Mode-vs-Direct-Mode behavior parity check (same seeded inputs minus orchestrator state, mode flag flips from input shape, allocator terminates)
  - [x] input `network_anchor_used_so_far` is unchanged across an invocation (state-ownership invariant)
  - [x] `cross_links: []` exists on every page record with the correct items shape
  - [x] `anchor_summary` sums to `total_pages`
  - [x] Production Mode invocation with absent `planned_network_client_link_total` halts with `MISSING_REQUIRED_INPUT`
  - [x] Partial orchestrator state (some `network_anchor_used_so_far` keys but no `planned_network_client_link_total`) halts with `INVALID_MODE_INVOCATION`
  - [x] Per-invocation `dilutor_count_range` is enforced at runtime (the static schema bounds catch egregious bugs only)
- [x] `test/fixture/http-server.ts` (local Bun HTTP server fixture)
- [x] `test/fixture/normalize-artifact.ts` (replaces `verified_at` with `<NORMALIZED>`, sorts each page's `dilutors` array by URL ASC)
- [x] `test/live.ts` exists as an opt-in, intentionally narrower browser-core smoke/preflight harness:
  - [x] Default mode skips live checks unless `WRITE_NETWORK_LINK_PLAN_LIVE=1` is set.
  - [x] Operator-run `WRITE_NETWORK_LINK_PLAN_LIVE=1` browser-core self-check passes against a Chrome/browser-core setup.
  - [x] Operator-run `WRITE_NETWORK_LINK_PLAN_LIVE=1` preflight-failure probe confirms failure happens before any WebSearch quota use.
  - [x] Real WebSearch is documented as outside the Bun harness because Bun tests cannot call the framework `WebSearch` tool.
- [x] `test/README.md` documenting fixture-mode vs live-mode invocation and the intentionally narrower live-mode scope

### Phase 7 — Quickref fill-in

- [x] Fill `kit/quickref.md` template-stub with: per-site invocation command (Task: write-network-link-plan handoff=...), Production Mode vs Direct Mode boundary, browser-core preflight setup (Chrome + `--remote-debugging-port`), runtime authority discovery expectations (no framework-bundled URL lists), deficit-allocator coordination with `network_anchor_used_so_far`, two-leaf editorial-justification protocol (reference to chosen protocol-document location), structured-error catalog.

### Phase 8 — Cross-leaf coordination

- [x] If user authorized at synthesis approval: author `.claude/workflow/protocols/editorial-justification.md` per Section §Cross-skill Protocol below. Confirm `.claude/workflow/protocols/` does not collide with any existing protocol document. This is the ONLY new file outside `.claude/skills/write-network-link-plan/`.
- [ ] If user declined: embed the protocol shape inline in `.claude/skills/write-network-link-plan/process.md`. No `.claude/workflow/protocols/` folder created. No peer-leaf source file edits in either branch.
- [x] Verify `.claude/skills/write-content/`, `.claude/skills/content-weaver/` (Leaf 10), `.claude/skills/pbn-quality-audit/` (Leaf 9), `~/.claude/skills/browser-core/`, `.claude/skills/meta-create-skill/`, `.claude/workflow/skill-shape-contract.md` are all byte-identical to their pre-implementation state.
- [x] Implementation log entry recording: protocol document path (or skill-local fallback), the Production-Mode-required `planned_network_client_link_total` decision, the `excluded_slugs` re-invocation semantics (full re-derivation), the no-hardcoded-authority-links boundary, the JSON-validator choice (existing or `ajv`-added), the `cross_links` items schema stub.

### Phase 9 — Verification and sign-off

- [x] `bun run hooks:typecheck` (if applicable to this skill's TypeScript).
- [x] Schema validation against the three reference examples.
- [x] `bun .claude/skills/write-network-link-plan/test/fixture.ts` (default acceptance harness) passes.
- [x] `bun .claude/skills/write-network-link-plan/test/live.ts` passes in skipped default mode.
- [x] `bun test/live.ts` passes against a Chrome instance with `--remote-debugging-port` (operator-run pre-production verification, not a default Phase-9 deliverable for CI).
- [x] `bun run skills:scan --json` passes.
- [x] `bun run framework:verify` passes; existing `test-audit-backlink-portfolio` contract warnings are emitted but the command exits 0.
- [x] Regression checklist verified except for live operator-run checks explicitly left open below.
- [x] Issue advances from `I-synth-authority-link-weaver` to `I-ready-authority-link-weaver` once execution-ready (after this synthesis is approved); then to `C-ready-authority-link-weaver` after execution completes.

## Handoff JSON (pinned)

The literal handoff JSON the Phase-1 Task subagent receives, modulo any field-name substitutions the Phase-0 fieldmap discovers:

```jsonc
{
  "name": "write-network-link-plan",
  "description": "Per-site link-payload planner for satellite-network blueprints. Sources verified non-niche local-authority dilutors, plans one client link per page in footer-xor-body position, allocates anchor types via deterministic deficit/quota with seeded shuffle, emits 04-content/dilutors.json + 04-content/link-plan.json. Operates in Production Mode (orchestrator-supplied state required) or Direct Mode (no orchestrator state; non-production-consumable artifacts).",
  "model": "opus",
  "tools": ["Read", "Write", "Bash", "WebSearch"],
  "frontmatter": {
    "version": "0.1.0",
    "_schema_version": "0.1.0",
    "output_type": "artifact",
    "workspace": "writing",
    "context": "fork",
    "allowed_tools": ["Read", "Write", "Bash", "WebSearch"],
    "disable_model_invocation": true,
    "argument_hint": "[handoff-json-path]"
  },
  "inputs": {
    "required": [
      "sitemap_path", "persona_path", "geography", "niche", "client_url",
      "link_payload_config", "anchor_distribution",
      "exact_match_anchor_pool", "dilutor_count_range", "seed"
    ],
    "required_in_production_mode": [
      "network_anchor_used_so_far",
      "planned_network_client_link_total"
    ],
    "optional": [
      "excluded_slugs"
    ]
  },
  "outputs": [
    {"name": "dilutors_path", "must_end_with": "04-content/dilutors.json"},
    {"name": "link_plan_path", "must_end_with": "04-content/link-plan.json"}
  ],
  "partitions": [
    {"kind": "validation", "name": "preflight",
     "purpose": "Run browser-core self-check before any WebSearch quota burn; emit BROWSER_CORE_UNAVAILABLE on failure."},
    {"kind": "discovery", "name": "source-dilutor-candidates",
     "purpose": "Issue site-level over-sourced WebSearch using seed-rotated query templates; apply niche-keyword filter on URL/title/H1."},
    {"kind": "connectors", "name": "browser-core-verify",
     "purpose": "Bash-invoke ~/.claude/skills/browser-core/scripts/browser-core.mjs for navigate + eval document.title + network 2xx; honor 1-retry-on-transient-socket-error budget; serialize per Chrome instance."},
    {"kind": "prep", "name": "select-eligible-pages",
     "purpose": "Compute eligible-for-body set per body_link_excluded_kinds + excluded_slugs; deterministic seeded pick of body_count slugs (full re-derivation on excluded_slugs); remaining receive footer-position client links."},
    {"kind": "prep", "name": "anchor-allocator",
     "purpose": "Deficit/quota allocator with largest-remainder rounding. Production Mode: exact against planned_network_client_link_total. Direct Mode: greedy against total_pages only. Deterministic seeded shuffle of types onto per-page client-link slots."}
  ],
  "process_steps_summary": [
    "preflight (browser-core <self-check>)",
    "detect mode from input shape (Production vs Direct)",
    "compute per-page dilutor counts via sha256(slug|seed) mod (max-min+1)+min",
    "site-level over-source candidates ((max + headroom) × page_count target)",
    "niche-filter on URL/title/H1",
    "live-verify survivors via browser-core",
    "assemble verified runtime-discovered authority set",
    "halt with INSUFFICIENT_AUTHORITIES if runtime discovery cannot satisfy demand",
    "halt with INSUFFICIENT_AUTHORITIES if runtime-discovered candidates fall below per-site demand",
    "select-eligible-pages and body-vs-footer split (full re-derivation on excluded_slugs)",
    "anchor-allocator in Production or Direct mode",
    "write 04-content/dilutors.json and 04-content/link-plan.json with anchor_summary and top-level mode",
    "validate both artifacts against schemas"
  ],
  "validation_checks_summary": [
    "every page has dilutor_count[slug] verified non-niche outbound URLs in [min, max]",
    "every page has exactly one client_link with position in {footer, body}",
    "count(position == body) == round(body_link_rate_per_site × total_pages)",
    "anchor_summary sums to total_pages",
    "no emitted dilutor URL/title/H1 contains any niche stop-word",
    "schema validation against dilutors.schema.json and link-plan.schema.json",
    "mode detection is consistent: production iff network_anchor_used_so_far present and non-empty",
    "Production Mode without planned_network_client_link_total halts with MISSING_REQUIRED_INPUT",
    "input network_anchor_used_so_far is unchanged across the invocation"
  ]
}
```

## Schemas (key shapes)

### `link-plan.schema.json` `cross_links` items stub (locked)

```jsonc
"cross_links": {
  "type": "array",
  "default": [],
  "items": {
    "type": "object",
    "additionalProperties": false,
    "required": ["target_site_id", "target_slug", "anchor_type", "anchor_text", "position"],
    "properties": {
      "target_site_id": {"type": "string"},
      "target_slug": {"type": "string"},
      "anchor_type": {"enum": ["branded", "partial_match", "naked", "exact_match"]},
      "anchor_text": {"type": "string"},
      "position": {"enum": ["body", "inline"]}
    }
  }
}
```

This skill never writes anything to `cross_links` — the array ships empty. The locked items shape is what the orchestrator (Leaf 17) must produce when it post-populates.

### `link-plan.schema.json` top-level `mode`

```jsonc
"mode": {"enum": ["production", "direct"]}
```

`content-weaver` and `pbn-quality-audit` reject `mode: "direct"` artifacts in production network builds.

### `dilutors.schema.json` count bounds

`dilutors.schema.json` declares `minItems: 1, maxItems: 10` (conservative outer bounds wide enough for any plausible `dilutor_count_range`). A top-level documentation comment notes that the per-invocation range is enforced by the runtime invariant inside the skill and by the harness, not by the schema.

## Cross-skill Protocol (conditional)

If user authorizes at synthesis approval, write `.claude/workflow/protocols/editorial-justification.md` defining:

- The `body_link_planning` record shape (`target_slug`, `suggested_anchor`, `suggested_anchor_type`, `context_hint`).
- The `content-weaver` refusal-error shape: `{kind: "BODY_LINK_REFUSED", site_id, refused_slug, reason}`.
- The orchestrator re-invocation contract: append the refused slug to `excluded_slugs`, re-invoke this skill with FULL re-derivation of the body-vs-footer pick. Body-link assignments for unrefused pages may shuffle.
- The re-invocation budget (default 3 per site, configurable via `pbn-network-config.json`).
- The `BODY_LINK_TARGET_UNSATISFIED` error shape this skill emits on budget exhaustion: `{site_id, configured_target, achieved_count, refused_slugs, re_invocation_count}`.
- The audit's halt-vs-warn knob: `pbn-quality-audit` (Leaf 9) consults a network-level `body_link_target_unsatisfied_policy: "halt" | "warn" | "operator_override"` field in `pbn-network-config.json`.
- The `mode: "direct"` rejection contract: production network builds reject Direct Mode artifacts.

If user declines authorization, the same shape lives inline in this skill's `process.md` and Leaf 10's eventual implementation references this skill's `process.md` directly. No mutation of Leaf 10 or Leaf 9 source files in either branch.

## Structured-error Catalog

- `BROWSER_CORE_UNAVAILABLE` — Phase-0 self-check failed; no WebSearch consumed.
- `MISSING_REQUIRED_INPUT` — Production Mode invocation lacks a required orchestrator-supplied input (`planned_network_client_link_total` chiefly).
- `INVALID_MODE_INVOCATION` — input shape is inconsistent (some Production-Mode state present but not all required fields).
- `INSUFFICIENT_AUTHORITIES` — runtime-discovered verified candidates yield fewer than the per-site dilutor demand `sum(dilutor_count[page.slug])`.
- `INSUFFICIENT_BODY_LINK_PAGES` — body-position target exceeds eligible-for-body page count.
- `BODY_LINK_TARGET_UNSATISFIED` — re-invocation budget exhausted before reaching configured body-position count.
- `DILUTOR_CANDIDATE_VERIFY_FAILED` — individual candidate failed live verification (per-candidate; not network-fatal unless the runtime-discovered authority set falls below the demand threshold).
- `PARTIAL_GENERATION_FAILURE` — Phase 1 subagent return was incomplete and ownership verification (`git status` clean-untracked) failed; manual operator intervention required.

## Review Addendum

- Last review date: 2026-05-05
- Checked by agent: Claude
- Checker LLM: claude-opus-4-7[1m]
- Addendum authored by: Claude
- Issue state: D-merge-authority-link-weaver
- Summary: Independent confirmation pass after Codex's `c6e9296 chore(authority-link-weaver): mark issue merge-ready` rename. Contract review against `plan.md` finds no remaining findings: Phase-0a discrete commit `c1ef488` carries only `pbn-network-config.schema.json` + example with the `_schema_version` 0.1.0 -> 0.2.0 bump; bundled authority pool, schema, fixture WebSearch list, and `authority_pool_override` are absent; runtime authority discovery halts with `INSUFFICIENT_AUTHORITIES` when demand cannot be met; `git --no-pager diff main HEAD` against forbidden peer skills (`write-content`, `content-weaver`, `pbn-quality-audit`, `meta-create-skill`) and `.claude/workflow/skill-shape-contract.md` shows empty diff; `bun .claude/skills/write-network-link-plan/test/fixture.ts` is 11/11 pass; `bun .claude/skills/write-network-link-plan/test/live.ts` correctly skips by default; `bun run hooks:typecheck` exit 0; `bun run skills:scan --json` reports zero violations/shape_findings/regressions/orphans/scanner_errors; `bun run framework:verify` summarizes `compliant=30 exempt=0 failures=0 shape_findings=0 regressions=0 orphans=0` with `integrations: ok`; issue-folder name is `D-merge-authority-link-weaver` in both worktree (committed at HEAD) and main (staged via filesystem rename), no drift.

### Fix Checklist
- [x] Land Phase 0a as a discrete commit ahead of the rest of the skill work.
  - [x] Confirm commit `c1ef488` contains only `.claude/workspaces/seo/satellite-network/schemas/pbn-network-config.schema.json` and `.claude/workspaces/seo/satellite-network/examples/pbn-network-config.example.json`.
  - [x] Confirm the commit message names the schema-version bump (`0.1.0` -> `0.2.0`), added fields, removed legacy shape, and legacy-reader search result.
  - [x] Confirm the Phase-0a checklist item is checked in the main implementation checklist.
- [x] Remove framework-bundled authority links.
  - [x] Delete the shipped `authority-pools/chicago-il-us.json` file and the authority-pool schema.
  - [x] Update skill docs, subroutine docs, schemas, fixtures, and examples so only runtime-discovered `source: "fresh"` dilutors are emitted.
  - [x] Delete the unused test WebSearch result list and keep schema examples on reserved placeholder URLs only.
  - [x] Rerun `bun .claude/skills/write-network-link-plan/test/fixture.ts` and schema validation after removing the pool.
- [x] Reconcile plan checkboxes with the work that was actually executed.
  - [x] Phase 4 subroutine items are checked and document the markdown-spec plus harness-verification design.
  - [x] Phase 6 live-harness subitems are checked based on the recorded `WRITE_NETWORK_LINK_PLAN_LIVE=1` run.
  - [x] Phase 9 verified-command subitems are checked; the issue-state advancement item is checked as part of final `C-ready` sync.
- [x] Verify the `context-loading-coverage.md` registration matches `SKILL.md` frontmatter intent.
  - [x] `scan-context-loading.ts` classifies skills with no `libraries.required` as `no_libraries` before reading `context_loading.mode`; `implementation-log.md` documents that the `write-network-link-plan` coverage row is intentionally `no_libraries`.

## Regression Checklist

- [x] `.claude/skills/write-content/` is byte-identical to its pre-implementation state.
- [x] `.claude/skills/content-weaver/` (Leaf 10) is byte-identical to its pre-implementation state. No addendum-log mutation.
- [x] `.claude/skills/pbn-quality-audit/` (Leaf 9) is byte-identical to its pre-implementation state. No addendum-log mutation.
- [x] `~/.claude/skills/browser-core/` is byte-identical (read in Phase 0 but not modified). User-global skill.
- [x] `.claude/skills/meta-create-skill/` is byte-identical (used by Phase 1 but not modified).
- [x] `.claude/workflow/skill-shape-contract.md` is byte-identical (we don't extend the recognized partition list).
- [x] `.claude/workspaces/seo/satellite-network/schemas/pbn-network-config.schema.json` carries the post-planning fields (no `footer_link_rate_per_site`, no `authority_dilutor_count_per_page: integer`, has `link_payload_config`, has `anchor_distribution`, has `cross_link_mode`, has `dilutor_count_range`, has `niche_stopwords_override`, has `exact_match_anchor_pool`). The Phase-0a edit landed and is recorded in the implementation log with the schema-version bump, the field-level diff, and the legacy-reader search results. The example config validates against the updated schema. The schema and example-config edit are the ONLY mutations under `.claude/workspaces/seo/satellite-network/`.
- [x] Sibling content-batch leaves' `04-content/` outputs continue to validate against their respective schemas (no existing sibling `04-content` outputs were found in this repo state, so no accidental shared-schema breakage surface was present).
- [x] No new top-level entries appear under `.claude/skills/` other than `write-network-link-plan/`.
- [x] The file at `.claude/workflow/protocols/editorial-justification.md` is the only new workflow file outside `.claude/skills/write-network-link-plan/`. (Workflow-path placement is authorized — synthesis approval 2026-05-05.)

## Rollout Notes

- This skill is invoked per-site by the orchestrator (Leaf 17) in the satellite-network's per-site loop, after `randomize-page-anatomy` produces `sitemap.json` and `persona-generator` produces `persona.json`, and before `content-weaver` produces Markdown.
- First production invocation will require: (a) `pbn-network-config.json` with the post-planning `link_payload`, `dilutor_count_range`, `body_link_excluded_kinds`, `niche_stopwords_override`, `exact_match_anchor_pool` schema; (b) WebSearch access during blueprint execution; (c) a Chrome instance running with `--remote-debugging-port` so `browser-core` can connect; (d) Leaf 17 must supply `planned_network_client_link_total` in Production Mode.
- The skill's `disable-model-invocation: true` frontmatter means it does NOT respond to Claude's auto-invocation heuristic; only the orchestrator's explicit Task call (or a developer running the skill via `argument-hint: [handoff-json-path]`) triggers it.
- Direct Mode is the developer-facing path for fixtures, manual probes, and harness runs. Direct Mode artifacts are clearly tagged `mode: "direct"` and rejected by `content-weaver` and `pbn-quality-audit` in production network builds.
- No data migration. This is a new skill; nothing is replaced.
- No reverse-compatibility shims. The `link_payload` schema change (remove `footer_link_rate_per_site`, add `dilutor_count_range` as a range) is a forward-only schema move; foundation-Leaf-1 ships the new schema and this skill consumes it. If any other consumer in the framework reads `footer_link_rate_per_site`, it must be located and updated as part of the foundation coordination.

## Done Means

- Phase-0a foundation coordination edit landed: `pbn-network-config.schema.json` has the seven post-planning fields and no longer has the two legacy fields; example config matches; legacy-reader search recorded; schema-version bump recorded.
- The Phase-0 preflight gate has cleared (post-edit schema verified, fieldmap shows no MISMATCH).
- All deliverables exist on disk under `.claude/skills/write-network-link-plan/` and pass schema validation.
- The fixture-mode acceptance harness passes locally; the live-mode harness has been run at least once against a real `browser-core` install for operator pre-production verification.
- Leaf 17 handoff is recorded: the future satellite-network blueprint manifest's per-site authority-link phase must reference `write-network-link-plan` by name. The manifest itself is not created in this leaf.
- Foundation coordination is complete: `pbn-network-config.schema.json` carries the post-planning fields and no longer carries the legacy `authority_dilutor_count_per_page` single-int form or `footer_link_rate_per_site`.
- Cross-leaf coordination is recorded by reference (workflow-path protocol document if authorized; skill-local `process.md` otherwise).
- The implementation log records that no hardcoded framework authority links ship, the JSON-validator choice, and the protocol-document branch chosen.
- Framework verification passes.
- The issue is ready to advance to `C-ready-authority-link-weaver` for `check-issue` review.

## Addendum Log

- 2026-05-05: Implementation phase opened after planning synthesis was approved. Inherited intent snapshot, scope, deliverables, ordered execution structure, regression checklist, rollout notes, and done-means hydrated from the approved planning brief. Implementation consultant files (`claude.md`, `codex.md`) are template scaffolds awaiting independent positions.
- 2026-05-05: Both implementation consultants wrote substantive independent positions plus rebuttal addendums. Claude added a rebuttal-of-rebuttal addendum at user request for a deeper debate round. Issue advanced from `I-draft` to `I-synth`.
- 2026-05-05: Implementation synthesis pass. Merged both consultant positions plus all rebuttal addendums (including the rebuttal-of-rebuttal). Locked: foundation-schema readiness as Phase-0 BLOCKING gate (Codex-verified gap today; recorded `Status: Blocked` at top of plan); Production Mode (required `planned_network_client_link_total`) vs Direct Mode (no orchestrator state, non-production-consumable artifacts) binary instead of optional+warning fallback; mode detection from input shape (presence of non-empty `network_anchor_used_so_far`); `excluded_slugs` re-invocation = full re-derivation; two-mode acceptance harness (`fixture.ts` default, `live.ts` opt-in); JSON Schema static `[1, 10]` outer bounds on `dilutors` array with runtime invariant + harness for per-invocation range; foundation-example-derived single-geo v0.1.0 floor with real-curation expansion (no invented ship-list); `cross_links` items schema stub locked; pinned `meta-create-skill` handoff JSON; subroutine implementation order locked; Phase-0 fieldmap as working artifact (issues/.../implementation/handoff-fieldmap.md), copied into `kit/` only after Phase-1 generation; delete-and-respawn recovery requires `git status` clean-untracked verification, halt with `PARTIAL_GENERATION_FAILURE` otherwise; `ajv` dependency contingent on inspecting existing project validation patterns first; structured-error catalog expanded to include `MISSING_REQUIRED_INPUT`, `INVALID_MODE_INVOCATION`, `PARTIAL_GENERATION_FAILURE`. One small user-facing decision flagged for synthesis approval: whether to authorize `.claude/workflow/protocols/editorial-justification.md` as a single workflow-level additive surface (recommended) or fall back to embedding the protocol inline in this skill's `process.md`.
- 2026-05-05: User approved the implementation synthesis. Approval covers the recommended branch on the one flagged decision: `.claude/workflow/protocols/editorial-justification.md` is AUTHORIZED as a single workflow-level additive surface; the skill-local fallback is no longer the active path. Issue advanced from `I-synth` to `I-ready` in both worktree and main checkout per the Issue State Sync Rule. `Status: Blocked` at the top of this plan remains in effect — the foundation-schema gate is the immediate halt and unblocks only when foundation Leaf 1 ships the post-planning schema OR the user explicitly authorizes this issue to perform the foundation coordination edit before invoking `meta-create-skill`. Phase 0 cannot proceed past schema verification until that block clears.
- 2026-05-05: User explicitly authorized this issue to perform the foundation coordination edit. The `Status: Blocked` block at the top of this plan is replaced with `Status: Unblocked`. New scope addition: this implementation phase will edit `.claude/workspaces/seo/satellite-network/schemas/pbn-network-config.schema.json` and the workspace's example config under a new **Phase 0a — Foundation Coordination Edit** that runs first in the execution order. Phase 0a adds seven post-planning fields (`link_payload_config`, `anchor_distribution`, `cross_link_mode`, `dilutor_count_range`, `body_link_excluded_kinds`, `niche_stopwords_override`, `exact_match_anchor_pool`), removes two legacy fields (`footer_link_rate_per_site`, `authority_dilutor_count_per_page: integer`), bumps `_schema_version`, populates the example config with reasonable defaults, and runs a repo-wide search for legacy-field readers before committing the removal. Phase 0a is committed as a discrete change ahead of Phase 1 so the foundation edit is reviewable in isolation. The narrow scope-expansion does not touch other workspaces, peer skills, `meta-create-skill`, `browser-core`, or the workflow skill-shape contract — those remain byte-identical. Phase 0 (preflight) re-runs against the post-Phase-0a state. Issue stays at `I-ready`; execution is the next durable step.
- 2026-05-05: Codex mandatory implement-issue QA pass. Checked by agent: Codex. Checker LLM: GPT-5 Codex session. Addendum authored by: Codex. Verified foundation schema/example validation, reference-example schema validation, `bun run hooks:typecheck`, `bun run skills:scan`, allowed changed surfaces, and no diffs in forbidden peer skill/workflow surfaces. Found required follow-ups: fixture harness does not cover every planned acceptance check, live harness is only a self-check smoke test and was skipped without `WRITE_NETWORK_LINK_PLAN_LIVE=1`, and `body_link_target_unsatisfied_policy` is named by the protocol but not allowed by the strict network config schema.
- 2026-05-05: Codex mandatory implement-issue QA re-check after fixes. Checked by agent: Codex. Checker LLM: GPT-5 Codex session. Addendum authored by: Codex. Verified `bun .claude/skills/write-network-link-plan/test/fixture.ts`, foundation schema/example Ajv2020 validation, `bun .claude/skills/write-network-link-plan/test/live.ts` in skipped default mode, `bun run hooks:typecheck`, `bun run skills:scan --json`, and `bun run framework:verify` all exit 0. The prior fixture-harness and `body_link_target_unsatisfied_policy` findings are fixed. Remaining unchecked: operator-run live verification with `WRITE_NETWORK_LINK_PLAN_LIVE=1`; additionally, Done Means names a satellite-network blueprint-manifest reference, but no such reference was found during this re-check.
- 2026-05-05: Codex resolved the re-check leftovers. Ran `WRITE_NETWORK_LINK_PLAN_LIVE=1 bun .claude/skills/write-network-link-plan/test/live.ts`; browser-core self-check and missing-adapter preflight-failure checks passed. The satellite-network blueprint manifest is not present in this repo state and is explicitly owned by Leaf 17, so this implementation records the required Leaf 17 handoff instead of creating an out-of-scope manifest.
- 2026-05-05: Codex check-issue review. Checked by agent: Codex. Checker LLM: GPT-5 Codex session. Addendum authored by: Codex. Verified the focused harnesses and schema/type/shape checks pass, but found one contract gap in the then-current bundled authority-pool evidence. Issue advanced to `C-fix-authority-link-weaver`.
- 2026-05-05: Claude check-issue follow-up review. Checked by agent: Claude. Checker LLM: claude-opus-4-7[1m]. Addendum authored by: Claude. Re-ran the local verification: `bun .claude/skills/write-network-link-plan/test/fixture.ts` is 11/11 pass; `bun run hooks:typecheck` exits 0; `bun run skills:scan --json` reports `write-network-link-plan` shape-COMPLIANT with no violations; `bun run framework:verify` summarizes `compliant=30 exempt=0 failures=0 shape_findings=0 regressions=0 orphans=0`. Diffed forbidden surfaces against HEAD — no changes to `write-content`, `content-weaver`, `pbn-quality-audit`, `meta-create-skill`, `~/.claude/skills/browser-core/`, or `.claude/workflow/skill-shape-contract.md`. Confirmed the three reference examples cover all values in `[2, 3, 4]` per-page dilutor counts, all carry `total_pages = 3` exercising the rounding edge, and one example each ships in `production` and `direct` mode. Reconciled worktree drift: worktree filesystem name was `C-ready-...`; renamed to `C-fix-...` to match the canonical state already present in main. Carried Codex's curation-evidence finding forward (still unfixed). Added new finding: Phase-0a was performed but never committed as a discrete change — the schema/example diff plus the entire new skill folder plus `.claude/workflow/protocols/editorial-justification.md` are sitting as uncommitted/untracked working state, contradicting the plan's explicit "reviewable in isolation" Phase-0a contract. Added housekeeping findings on Phase-4/6/9 plan checkboxes that lag behind the actual work, and on a possible naming inconsistency between `SKILL.md`'s `context_loading: mode: legacy_full` and the `no_libraries` entry in `.claude/hooks/tests/context-loading-coverage.md`. Issue stays at `C-fix-authority-link-weaver` until the discrete Phase-0a commit lands and the curation-evidence record is filed.
- 2026-05-05: Codex mandatory QA reviewer pass. Checked by agent: Codex. Checker LLM: GPT-5 Codex session. Addendum authored by: Codex. Confirmed Phase-0a discrete commit `c1ef488` contains only the two foundation files and records the schema bump; verified forbidden peer surfaces remain untouched; ran `bun .claude/skills/write-network-link-plan/test/fixture.ts`, `bun .claude/hooks/tests/scan-context-loading.ts`, and `git --no-pager diff --check` successfully (diff-check emitted only line-ending warnings). Updated the active Review Addendum checklist to close the Phase-0a, Phase 4/6/9 housekeeping, and context-loading coverage items. The then-current bundled authority-pool evidence still had a title-quality finding, so the issue root intentionally stayed at `C-fix-authority-link-weaver` per parent instruction.
- 2026-05-05: Codex resolved the mandatory QA finding under the then-current bundled-pool design, updated `implementation-log.md` and the Review Addendum checklist, then reran the fixture harness and schema validation.
- 2026-05-05: Codex completed the C-fix repair pass. All Review Addendum checklist items are resolved, the mandatory QA reviewer finding is fixed and reverified, and the issue is ready to return to `C-ready-authority-link-weaver` for independent check-issue review.
- 2026-05-05: User clarified that authority links must not be hardcoded into the framework and must be found during blueprint execution. Codex removed the bundled `authority-pools/chicago-il-us.json`, removed `authority-pool.schema.json`, removed `authority_pool_override`, deleted the unused fixture WebSearch result list, changed the dilutor schema to `source: "fresh"`, updated examples/fixtures to use reserved placeholder URLs only, and changed process/subroutine docs to halt with `INSUFFICIENT_AUTHORITIES` when runtime discovery cannot satisfy demand. Reverified fixture harness, live browser-core preflight harness, skill scan, hook typecheck, diff-check, and full framework verification.
- 2026-05-05: Codex check-issue clean review. Checked by agent: Codex. Checker LLM: GPT-5 Codex session. Addendum authored by: Codex. Verified the implementation contract against the branch delta; confirmed no checked-in authority-pool directory/schema/override remains; confirmed emitted dilutors are constrained to `source: "fresh"` with reserved placeholder examples only; confirmed forbidden peer skill/workflow surfaces remain untouched; reran `bun .claude/skills/write-network-link-plan/test/fixture.ts`, `WRITE_NETWORK_LINK_PLAN_LIVE=1 bun .claude/skills/write-network-link-plan/test/live.ts`, `bun run skills:scan --json`, `bun run hooks:typecheck`, `git --no-pager diff --check`, and `bun run framework:verify` successfully. Issue advanced to `D-merge-authority-link-weaver`.
- 2026-05-05: Claude independent check-issue confirmation pass after Codex's clean review and the `c6e9296 chore(authority-link-weaver): mark issue merge-ready` rename. Checked by agent: Claude. Checker LLM: claude-opus-4-7[1m]. Addendum authored by: Claude. Verified Phase-0a discrete commit `c1ef488` contains exactly `.claude/workspaces/seo/satellite-network/schemas/pbn-network-config.schema.json` and `.../examples/pbn-network-config.example.json` with the `_schema_version 0.1.0 -> 0.2.0` bump and added/removed field list in the commit message. Confirmed `.claude/skills/write-network-link-plan/authority-pools/` is absent, the protocol document at `.claude/workflow/protocols/editorial-justification.md` exists, and `git --no-pager diff main HEAD -- .claude/skills/write-content .claude/skills/content-weaver .claude/skills/pbn-quality-audit .claude/skills/meta-create-skill .claude/workflow/skill-shape-contract.md` returns empty. Reran `bun .claude/skills/write-network-link-plan/test/fixture.ts` (11/11 pass), `bun .claude/skills/write-network-link-plan/test/live.ts` (correctly skips without `WRITE_NETWORK_LINK_PLAN_LIVE=1`), `bun run hooks:typecheck` (exit 0), `bun run skills:scan --json` (zero violations/shape_findings/regressions/orphans/scanner_errors), and `bun run framework:verify` (`compliant=30 exempt=0 failures=0 shape_findings=0 regressions=0 orphans=0`, `integrations: ok`). Issue-folder state confirmed `D-merge-authority-link-weaver` in both worktree (committed via `c6e9296`) and main (staged via filesystem rename); no drift. Refreshed the active Review Addendum to record this independent Claude confirmation. No new findings; the issue is merge-ready.
