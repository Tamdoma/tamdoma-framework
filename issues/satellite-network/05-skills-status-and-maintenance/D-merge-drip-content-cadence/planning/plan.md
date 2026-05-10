# Planning — Drip-Content Cadence (Per-Site Ideation Engine)

## User Intent Snapshot

- **Requested change**: Build a net-new framework skill that emits per-site quarterly content and linking ideas for ongoing post-launch maintenance of every site in a satellite network. Five per-site suggestion classes: (1) new-article topic ideas, (2) refresh-without-rewrite ideas for existing pages, (3) within-site internal linking suggestions to boost the site's own topical authority, (4) outbound external-authority linking suggestions, and (5) dilutor-refresh suggestions. Each site gets one `drip-suggestions.json` consumed by the status report (Leaf 13).
- **Outcome sought**: Operator runs one command per network on a quarterly cadence, or triggers an ad-hoc re-run, and gets a fresh per-site idea bundle for every eligible site. Sites in the satellite network are **never** interlinked with each other — no hyperlinks between satellite sites are ever proposed. The engine is an **ideation tool**, not a deterministic publishing planner: LLM ideation is permitted, runs are best-effort reproducible via the audit log only, and the operator reviews and approves ideas before the future drafting skill (`write-pbn-drip-content`) turns them into articles or edits. Drafting itself is explicitly out of scope for this leaf.
- **Why this matters now**: The status report ships in this batch (Leaf 13) and its Maintenance Suggestions block consumes `drip-suggestions.json` directly. Without this skill, the block is empty and the status report degrades to a build-time view with no operational value. Internal-linking suggestions — within a single site, between its own pages — are a major topical-authority lever the operator currently has no systematic way to surface. Outbound authority linking ideas similarly compound the site's own authority signals over time.
- **Constraints and exclusions**:
  - Suggestion engine only — never drafts the articles themselves.
  - **Sites in the satellite network are never interlinked with each other.** No suggestion class proposes hyperlinks between satellite sites under any circumstance. Internal linking means within-site page-to-page only. Outbound linking means external (non-satellite) authoritative pages.
  - Best-effort reproducibility, not byte-for-byte determinism. LLM ideation is permitted in the mapping path. The per-network audit log records inputs, model decisions, and outputs for traceability — but the engine does not promise byte-identical replay.
  - Fully LLM-automatable end-to-end: no operator-in-the-loop step inside the engine. Operator approval lives in the future drafting skill.
  - Read-only against the rest of the framework. The engine writes only to its own per-site `drip-suggestions.json` and the per-network `drip-cadence.log.jsonl` audit log. Ledger field updates (`drip_state`, `drip_last_run_ts`) are the responsibility of the operator-callable wrapper.
  - No live web discovery inside the engine. Outbound-authority candidates are drawn from a per-network approved authority pool. Dilutor-refresh candidates are drawn from the existing approved-dilutor pool.
  - Persona-aware: every suggestion must be derived from or consistent with the per-site persona.
  - Two-axis state classifier `(ledger.current_state, drip_state)` controls which sites get full suggestions vs typed empty plans vs skipped output.
  - Quarterly default cadence with operator-triggered re-run support. Cadence detection lives in the wrapper; the engine itself is stateless.
- **Decision trigger**: Both planning consultant files contain substantive independent positions plus substantive rebuttal addendums (plus a user-requested second-round rebuttal-of-rebuttal on Claude's side). Synthesis is locked. Issue root advances `P-draft → P-synth`.

## Scope

In scope:

- A new framework skill at `.claude/skills/write-pbn-drip-cadence/`, generated through `meta-create-skill` per the framework Skill Creation Standard.
- Per-site `drip-suggestions.json` artifact written under `<network>/sites/<site_id>/09-maintenance/drip-suggestions.json`. New `09-maintenance/` filesystem folder for the per-site footprint, registered in the foundation `pbn-network-config.schema.json` as a known per-site folder. (If `09-` is already allocated on Leaf 1's enum, the next free number is taken; the implementation Pre-Slice covers this.)
- Per-network `drip-cadence.log.jsonl` audit log appended to on every run, recording: `run_id`, `started_at`, `finished_at`, `network_id`, `sites_processed`, `suggestions_emitted_per_class`, `model_used`, `prompt_template_version`, `persona_content_hash` (per site), `persona_schema_version` (per site), `trigger_reason` (`scheduled_quarterly | persona_content_changed | force_flag | manual_invocation | accept_stale_inventory_override`), `last_curated_at` (per pool), runtime metrics, and a proposed ledger-patch summary.
- Five per-site suggestion classes, each as its own `mapping/suggest-*` subroutine:
  1. **`mapping/suggest-new-article`** — quarterly topic ideas for new pages.
  2. **`mapping/suggest-refresh-without-rewrite`** — per-page refresh angle ideas inside the configured monthly cap.
  3. **`mapping/suggest-internal-linking`** — within-site page-to-page link target suggestions for topical authority. **Output contract is per-page (source page, target page, anchor options); selection logic may be cluster-aware internally using page topic tags but MUST NOT introduce a cluster-plan artifact shape.** Each suggestion identifies a source page, a target page on the same site, and an anchor text consistent with persona voice.
  4. **`mapping/suggest-outbound-authority-linking`** — external authoritative target suggestions. Candidates drawn from a per-network approved authority pool. Never proposes a satellite-network sibling site as a target.
  5. **`mapping/suggest-dilutor-refresh`** — quarterly dilutor swap proposals with 3 candidates per swap from the approved-dilutor pool, flagged `verified: false`.
- Two-axis eligibility classifier `(current_state, drip_state)` with explicit cross-product coverage (see table below).
- Dry-run mode that prints the proposed JSON to stdout without writing artifacts.
- Validation gates: preflight (config sanity, ledger schema check, persona schema check, page-inventory schema check **with hard-fail on stale page inventory beyond the freshness threshold**, banned-outbound-domain list, approved-authority pool with required evidence fields populated), post-suggest (per-site schema conformance, persona-consistency invariant, no-satellite-sibling-targeting invariant, no-self-target invariant, no-self-replacement invariant, banned-outbound-domain invariant, per-quarter cap conformance).
- Quarterly cadence support in the wrapper: detects "is it time for a fresh run?" by reading per-site `drip_last_run_ts` and persona content hash. Operator overrides via `--force` (cadence override) or `--accept-stale-inventory` (page-inventory freshness override). Both override flags are recorded in the audit log under `trigger_reason`.
- LLM ideation contract: every suggestion annotated with `model_used`, `prompt_template_version`, `persona_id`, `persona_schema_version`. Validation-path tests use fixture providers or prompt-manipulation hooks to force every invariant violation case (sibling-domain, self-target, self-replacement, cap-overflow, banned-domain) deterministically, regardless of the production LLM ideation path.

Out of scope (explicit non-goals):

- Drafting any drip article markdown or executing any link swap. Those are downstream skills.
- **Any cross-site hyperlink suggestion within the satellite network.** Hard-fail validation, not soft warning.
- Voice-drift rotation, byte-for-byte determinism, calendar-collision coordination, `--replay <run_id>` mode, canonical-JSON serializer, wall-clock injection.
- Live web discovery of new outbound-authority candidates or new dilutor candidates inside the engine.
- Indexing-status detection, cross-network suggestions, tear-down-related suggestions.
- A cluster-plan artifact shape — internal-linking output is per-page only.
- A framework-wide prompt-template versioning hook — this leaf scopes verification to skill-local only.
- A parallel network-config schema-version regime in this leaf — consume Leaf 1's declared version when available.

## Non-Goals

- This skill is not a publishing pipeline.
- This skill does not retroactively rewrite the persona or backfill missing drip history.
- This skill does not negotiate the per-network config bands; it reads them.
- This skill does not audit prior drip articles for tic clustering. That is a future Leaf 9 (`pbn-quality-audit`) extension.
- This skill does not maintain a deterministic ordering or hashing utility for byte-identical output.
- This skill does not introduce framework-wide verification helpers or commit hooks.

## Deliverables

1. A new framework skill at `.claude/skills/write-pbn-drip-cadence/`, generated through `meta-create-skill`.
2. The skill's `_schema_version: "3.0.0"` SKILL.md emitted by `meta-create-skill` from the handoff bundle below.
3. Subroutine tree partitioned exclusively across recognized partitions: `phases/`, `prep/`, `mapping/`, `validation/`, `finalize/`, `analytics/`.
4. Required scaffolding: `scripts/.gitkeep`, `kit/quickref.md`, plus the data files and prompt-template files listed below.
5. **`data/cadence-defaults.json`** — tunable cadence and cap defaults: `quarter_length_days = 90`, `new_article_count_per_quarter = [4, 8]`, `refresh_cap_per_page_days = 30`, `internal_link_count_per_quarter = [10, 30]`, `internal_link_recency_window_days = 180` **(per-network-overridable)**, `outbound_authority_count_per_quarter = [4, 10]`, `dilutor_refresh_quarter_days = 90`, `page_inventory_freshness_threshold_days = 30`. Each band carries structured `source_notes`, `source_urls`, and `calibration_rationale` fields. All fields per-network-overridable through the foundation network config.
6. **`data/cadence-defaults.sources.md`** — citation narrative sidecar with at least 3 published case studies per band. **Static documentation only** — engine never reads the sidecar at runtime.
7. **`data/drip-suggestions.schema.json`** — per-site artifact schema. Top-level: `site_id`, `network_id`, `generated_at`, `model_used`, `prompt_template_version`, `persona_id`, `persona_schema_version`, plus arrays for each of the five suggestion classes. Each suggestion carries enough provenance to trace it back to persona / config / inventory inputs.
8. **`data/approved-dilutor-pool.schema.json`** — candidate-source contract for `mapping/suggest-dilutor-refresh`. Includes per-pool `last_curated_at` timestamp.
9. **`data/approved-authority-pool.schema.json`** — candidate-source contract for `mapping/suggest-outbound-authority-linking`. **Required per-entry evidence fields: `source_url`, `topic_category`, `authority_rationale`, `last_curated_at`.** Defines per-network approved authoritative domains plus a banned-domain list and a per-network site-domain list (the latter powers the no-satellite-sibling-targeting invariant). Pool entries missing evidence fields fail preflight.
10. **`kit/prompt-templates/<class>.md`** — five prompt-template files (one per suggestion class) with versioned headers (e.g., `# version: 1.0.0`). Each file's first line declares its version. The engine reads the version from the file header at runtime and stamps it into every emitted suggestion as `prompt_template_version`.
11. **`scripts/verify-shape.ts`** — skill-local one-shot helper that asserts every meta-skill output invariant (description word-count 40-80, every subroutine under recognized partition, all 7 validation checks present, the 6-step process, all forbidden subroutines absent). **Skill-local only — does NOT promote to a framework-wide verifier.**
12. **`scripts/verify-prompts.ts`** — skill-local helper that asserts every prompt-template file under `kit/prompt-templates/` has a parseable version header and is referenced by exactly one `mapping/suggest-*` subroutine. Run as part of skill-local tests. **Skill-local only — no framework-wide commit hook from this leaf.**
13. **`scripts/run-drip-cadence.ts`** — operator-callable wrapper. Resolves network, detects quarterly cadence per site (rolling-quarter from `drip_last_run_ts` AND persona content hash comparison), accepts `--force` for ad-hoc re-run, accepts `--accept-stale-inventory` for stale page-inventory override, runs engine, prints proposed ledger-patch summary, applies patch only with explicit `--apply`. The wrapper is the only path that mutates the ledger.
14. **`scripts/regenerate-fixture.ts`** — declarative fixture rebuild helper.
15. Cross-leaf coordination ask filed against Leaf 1 (`foundation-workspace-and-config`) for: (a) `09-maintenance/` per-site folder enum addition (or alternate number if `09-` is taken), (b) `drip_cadence` config block in network config, (c) `drip_state` enum (`pending | active | paused | archived`) plus `drip_last_run_ts` ISO timestamp added to per-site ledger entries, (d) per-network approved-authority-pool location convention, (e) per-network site-domain list shape (powers no-satellite-sibling-targeting), (f) **per-site page-inventory artifact path, schema, and `last_synced_at` field** (powers `prep/load-page-inventory` freshness check), (g) **consume Leaf 1's declared network-config schema version when available**; this leaf does NOT invent parallel versioning.
16. Cross-leaf coordination ask filed against Leaf 5 (`authority-link-weaver`): dilutor live-verification path accessible from outside the `write-content` family.
17. Cross-leaf coordination ask filed against Leaf 9 (`pbn-quality-audit`): future v2 extension to audit drip output for tic clustering and cross-site semantic similarity.
18. Cross-leaf coordination ask filed against Leaf 13 (`pbn-status-html-report`): pin per-site artifact path as `09-maintenance/drip-suggestions.json`; register risk-register rules; replace prior Maintenance Suggestions block shape with the five-section per-site layout.
19. Cross-leaf coordination ask filed against Leaf 16 (`network-tear-down`): `09-maintenance/` is one more per-site folder for tear-down to enumerate.
20. **Forward-looking handoff contract** recorded for the future `write-pbn-drip-content` (drafting) skill: it MUST preserve `model_used`, `prompt_template_version`, `persona_id`, `persona_schema_version` end-to-end in any artifact it emits from this engine's output. Filed as a deferred coordination ask against the future drafting leaf when that leaf is created.

Coordination-ask timing rule: filing of the asks waits for synthesis approval (this rewrite). Implementation files the asks as the standard work item. Pre-emptive-filing exception when a peer leaf is at `C-ready` or `D-merge` at synthesis time: file an explicit `## Pending Coordination Ask From Leaf 15` entry under that peer's Review Addendum, citing this `plan.md` as the source of authority.

## Inputs Reviewed

- `issues/P-draft-seo-satellite-network-blueprint.md`, lines 353-363 (Drip-Content Cadence section), lines 570-579 (this leaf's seed), lines 340-351 (status report consumption contract), lines 309-339 (network config and ledger contract).
- `issues/satellite-network/SERIES.md` (Skill Creation Standard, recognized partitions list, schema-path convention).
- `issues/satellite-network/05-skills-status-and-maintenance/P-draft-pbn-status-html-report/planning/plan.md` (Leaf 13's Maintenance Suggestions consumption contract).
- `issues/satellite-network/02-skills-content/P-draft-persona-generator/planning/plan.md` (persona schema, brand-archetype enum).
- `issues/satellite-network/02-skills-content/P-draft-authority-link-weaver/planning/plan.md` (dilutor schema, refresh contract, anchor distribution constraints).
- `issues/satellite-network/01-foundation/P-draft-foundation-workspace-and-config/planning/plan.md` (network config schema, ledger schema, per-site folder conventions).
- Existing skills surveyed: `write-content/`, `write-draft-landing-copy/`, `write-network-link-plan/`. None fit as a reuse target.
- 2026-05-09 user scope correction: cross-site interlinking dropped entirely; voice-drift rotation dropped; byte-for-byte determinism dropped in favor of best-effort reproducibility via audit log; outbound authority linking added as fifth class.
- Both consultant rebuttal addendums plus second-round rebuttal-of-rebuttal on Claude's side, integrated into this synthesis.

## Two-Axis Eligibility Classifier (Cross-Product Table)

Synthesis adopts an explicit table mapping every `(current_state, drip_state)` pair to its documented output mode. No cell falls through unhandled.

| `current_state` (ledger) | `drip_state` (per-site) | Output mode | Notes |
|---|---|---|---|
| `live` | `pending` | Full suggestions | First quarterly run after launch; engine generates all five classes. |
| `live` | `active` | Full suggestions | Standard quarterly run; engine generates all five classes. |
| `live` | `paused` | Typed empty plan | Operator paused drip; engine emits an artifact with empty arrays and `paused_reason` field. Status report renders "Drip paused" badge. |
| `live` | `archived` | Skipped | No artifact written. Site is no longer receiving drip output. |
| `halted` | any | Typed empty plan with halt evidence | Engine emits an artifact with empty arrays and `halt_evidence` field carrying the ledger's halt reason. |
| `tearing_down` | any | Skipped | Site is in tear-down; Leaf 16 owns the lifecycle. |
| `archived` | any | Skipped | Network is archived; no drip work. |
| `aborted` | any | Skipped | Network was aborted before launch. |

The classifier runs once per site at preflight. Skipped sites do not appear in the audit log's per-site sub-array except as a one-line "skipped: <reason>" record for traceability.

## Resolved Decisions (Forks)

The 10 Decision Framing forks from the original brief are resolved as follows. Both consultants converged on 7 of 10; 3 were refined through the rebuttal exchange. No fork remains open for user choice.

1. **Internal-linking suggestion granularity**: **hybrid selection, per-page output, no cluster-plan artifact shape.** Output contract is concrete `(source_page_id, target_page_id, anchor_text_options[], topical_authority_rationale)` per suggestion. Implementation may use topic-cluster awareness in selection logic to diversify across topic tags, but MUST NOT introduce a cluster-plan artifact. (Codex framing; Claude conceded with explicit no-cluster-plan guardrail.)
2. **Outbound-authority pool sourcing for v1**: **operator-curated static list only.** Auto-discovery is a v2 sibling-skill input. Pool entries require evidence fields (`source_url`, `topic_category`, `authority_rationale`, `last_curated_at`) at the schema level. (Convergent.)
3. **Anchor text generation**: **LLM-generated, schema-validated.** Validation enforces structure, self-target rules, banned domains, and sibling-domain exclusions. Validation does not pretend anchor prose is deterministic. (Convergent.)
4. **Internal-link recency exclusion window**: **6 months default, per-network-overridable** through `data/cadence-defaults.json` `internal_link_recency_window_days` band. (Claude refinement; Codex agreed in rebuttal.)
5. **Per-quarter output caps**: **hard caps that hard-fail on overflow.** No soft caps. (Convergent.)
6. **Audit log granularity**: **one network-level JSONL entry per run, with per-site sub-array.** Single chronological log file across the network. (Convergent.)
7. **Persona changes mid-quarter**: **wrapper-triggered re-run.** Detection mechanism: the wrapper computes `persona_content_hash` of the persona file at run time and compares against the hash recorded in the last audit log entry for that site. If hashes differ, the wrapper forces a fresh run regardless of `drip_last_run_ts`. The audit log records `trigger_reason` (`scheduled_quarterly | persona_content_changed | force_flag | manual_invocation | accept_stale_inventory_override`) and both `persona_content_hash` and `persona_schema_version` per site. (Refined through rebuttal.)
8. **Dilutor and authority pool overlap**: **independent pools; overlap allowed by domain.** Validation still rejects banned domains, sibling domains, and self-replacement. (Convergent.)
9. **Quarter detection alignment**: **rolling 90-day cadence per site** from `drip_last_run_ts`. (Convergent.)
10. **Operator approval gate inside the wrapper**: **print summary by default; require explicit `--apply` for ledger mutation.** The engine never blocks; the wrapper does. (Convergent.)

## Findings

1. **Per-site independence is the dominant simplification.** With cross-site interlinking dropped, the engine has no cross-site coupling at all. Every site's plan is computed independently. This collapses the architecture: no calendar grid, no collision resolution, no per-network schedule artifact, no canonical-JSON serializer, no `--replay` mode, no quarter-rotated iteration order.
2. **LLM ideation in the mapping path is the natural fit.** Topic ideation and link-target rationale generation are exactly the kind of work an LLM does well, and the user explicitly accepted "no determinism guarantee." Every emitted suggestion is annotated with `model_used`, `prompt_template_version`, `persona_id`, and `persona_schema_version` for traceability.
3. **Internal linking and outbound-authority linking share infrastructure but differ in target source.** Both classes need the per-site page inventory plus an anchor-text generator. Internal linking selects targets from the same site's page inventory; outbound-authority linking selects targets from the per-network approved-authority pool. One `prep/` subroutine for the page inventory plus two distinct `mapping/` subroutines is the right factoring.
4. **The "no satellite sibling targeting" invariant is the strongest cross-site safety check.** Outbound-authority candidates must never resolve to any site in the same satellite network. The validation gate refuses to write any artifact containing a sibling domain. Implementation: per-network site-domain list maintained as part of network config (Leaf 1 ask).
5. **Approved-pool quality requires schema-level evidence enforcement.** Operator-curated pools without per-entry evidence fields invite low-quality entries. The `data/approved-authority-pool.schema.json` requires `source_url`, `topic_category`, `authority_rationale`, `last_curated_at` per entry. Pool entries missing evidence fail preflight.
6. **Quarterly cadence detection lives in the wrapper, not the engine.** The engine itself runs whenever invoked. The wrapper checks `drip_last_run_ts` per site AND compares `persona_content_hash` against the last audit log entry; either trigger forces a fresh run.
7. **Page inventory drift is the strongest upstream-contract risk.** The engine reads per-site page inventory at preflight. If the inventory is stale, internal-linking suggestions are generated against an incomplete or wrong graph. Synthesis treats stale page inventory as a **hard preflight failure** (matching the brief's hard-preflight posture); the wrapper accepts an explicit `--accept-stale-inventory` operator override, recorded in the audit log.
8. **Persona schema versioning protects downstream consumers.** Schema evolution between runs (Leaf 4 renaming a field, adding required fields, changing enum values) breaks downstream interpretation. `persona_schema_version` travels with each suggestion so the future drafting skill can reject incompatible suggestions explicitly.
9. **Prompt template versioning is enforced skill-locally.** Templates live at `kit/prompt-templates/<class>.md` with versioned headers. A skill-local `scripts/verify-prompts.ts` runs as part of skill-local tests. The leaf does not introduce a framework-wide commit hook.
10. **Network-config schema compatibility is consumed from Leaf 1, not invented locally.** When Leaf 1 declares its network-config schema version, this engine reads it. When it does not, this engine relies on JSON Schema validation at preflight and files a follow-up ask against Leaf 1.
11. **Internal-link saturation needs a per-source recency check.** A target should not be re-suggested from the same source every quarter forever. `prep/load-drip-history` returns a prior-internal-link map; `mapping/suggest-internal-linking` excludes target pages already linked to from the source within the configured 6-month window.
12. **The status report's Maintenance Suggestions block needs a five-section layout.** Five collapsible sections per site (new articles, refresh angles, internal links, outbound authority, dilutor swaps), each with its own count and review affordance. Filed as part of the Leaf 13 coordination ask.
13. **Forward-looking provenance contract for the drafting skill.** The future `write-pbn-drip-content` skill MUST preserve `model_used`, `prompt_template_version`, `persona_id`, `persona_schema_version` end-to-end. Filed as a deferred coordination ask against the future leaf when created.

## Judge Synthesis

Both consultants converged on the substantive shape of the engine: per-site ideation, five suggestion classes, no cross-site interlinking, engine/wrapper boundary, meta-create-skill creation path, hard validation invariants, five coordination asks. That convergence reflects the user's scope correction landing on the right design rather than either consultant getting lucky.

The rebuttal rounds produced refinement, not contradiction. Where Codex pushed back on Claude's positions (cluster-plan artifact ambiguity on Fork 1, framework-wide prompt-template hook scope creep, parallel network-config version regime, soft-warn on stale page inventory), Claude conceded each point with refinement. Where Claude flagged risks Codex did not surface (page inventory drift, persona schema versioning, drafting-skill provenance preservation), Codex agreed in rebuttal. The result is a planning brief tighter than either independent position alone — Codex contributed scope discipline (skill-local verifiers, no parallel version regime, hard-fail over warn) while Claude contributed risk surface (page inventory contract, persona schema versioning, forward-looking provenance handoff). Synthesis adopts both contributions verbatim.

The single decision worth flagging for residual operator awareness: the engine's value depends on upstream contracts (page inventory freshness, persona schema stability, approved-pool curation) that this leaf does not own. Synthesis records each as either a coordination ask (page inventory, network-config version) or a forward-looking handoff (drafting-skill provenance) so no upstream dependency goes silent.

## Documented Fallback (Activated by Explicit Blocked Status Only)

If approved-pool coordination on Leaf 1 is blocked when implementation begins, the implementation plan may activate a **v0.5 three-class fallback**: ship `mapping/suggest-new-article`, `mapping/suggest-refresh-without-rewrite`, and `mapping/suggest-internal-linking` only. Emit typed empty arrays for `outbound_authority_links` and `dilutor_refreshes` with `not_generated_reason: "approved_pool_coordination_blocked"`. Acceptance criteria 8 and the no-satellite-sibling-targeting invariant remain satisfied trivially because no outbound suggestions are emitted.

This fallback is **NOT the default**. Activation requires an explicit `Status: Blocked / Blocked by: Leaf 1 approved-pool coordination / Unblocks when: <named pool deliverable>` block in `implementation/plan.md`. Without that explicit block, the default five-class ship is non-negotiable. The fallback exists as graceful degradation, not as a recommended scope reduction.

## Creation Path

This leaf creates one new framework skill. Per the Skill Creation Standard, that skill MUST be generated through `meta-create-skill`. The handoff contract below is the canonical input for the meta-skill spawn during the implementation phase.

### Channel Selection

| Artifact | Channel | Rationale |
|---|---|---|
| `write-pbn-drip-cadence/SKILL.md` and full skill scaffolding | `meta-create-skill` (Task subagent + handoff JSON written to `.spec/orchestrator/handoffs/write-pbn-drip-cadence.json`) | Net-new skill; Standard requires meta-skill. |
| Subroutine bodies (post-creation enrichment only) | Direct authoring | Body code, imports, helper calls, inline error context. Permitted enrichment. |
| Subroutine structural revision (rename, split, merge, move, remove, add) | `meta-update-skill-subroutines` | Standard requires the meta-update channel for structural edits. |
| `data/cadence-defaults.json`, `data/cadence-defaults.sources.md`, the three `data/*.schema.json` files | Direct-author after `meta-create-skill` finishes | Skill-internal data and contract files. |
| `kit/prompt-templates/<class>.md` (5 files) | Direct-author after `meta-create-skill` finishes | Versioned prompt templates with header version declarations. |
| `kit/quickref.md` | Created by `meta-create-skill` scaffolding; refined via direct authoring after creation | Operator-facing documentation. |
| `scripts/verify-shape.ts`, `scripts/verify-prompts.ts`, `scripts/run-drip-cadence.ts`, `scripts/regenerate-fixture.ts` | Direct-author | Skill-local helpers and operator wrapper. |
| Cross-leaf coordination changes (Leaves 1, 5, 9, 13, 16) | Coordination asks filed under each peer's Review Addendum | Standard prohibits silent cross-leaf edits. |

### Handoff Bundle for `meta-create-skill`

The implementation phase will spawn `meta-create-skill` once with the following handoff written first to `.spec/orchestrator/handoffs/write-pbn-drip-cadence.json`:

- **name**: `write-pbn-drip-cadence`.
- **description** (40-80 words target):
  > Emits per-site quarterly maintenance idea bundles for every site in a satellite network: new-article topics, refresh-without-rewrite angles for existing pages, within-site internal-linking suggestions for topical authority, outbound external-authority linking suggestions, and dilutor refresh swaps. Reads ledger, persona, page inventory, and prior history; writes one `drip-suggestions.json` per site plus a per-network audit log. Suggestion engine only — never drafts articles, never proposes hyperlinks between satellite sites, never mutates the ledger.
- **output-type**: `artifact`.
- **disable-model-invocation**: `true`.
- **context**: `fork`. **workspace**: `development`. **model**: `sonnet`. **allowed-tools**: `Read, Write, Bash`.
- **process-steps** (6 bullets):
  1. Resolve the active network from operator argument or current workspace context, then load network config, ledger, persona for each site, and per-site page inventory.
  2. For every site, run the two-dimensional eligibility classifier per the cross-product table above. Emit full / typed-empty / typed-archived / skipped per the documented output mode.
  3. For each eligible site, load prior `drip-suggestions.json` history (per-page recency map for refresh class; prior internal-link map for internal-linking class; prior dilutor swaps for dilutor class).
  4. For each eligible site, run the five `mapping/suggest-*` subroutines independently. LLM ideation permitted; every emitted suggestion annotated with `model_used`, `prompt_template_version`, `persona_id`, `persona_schema_version`.
  5. Run validation gates (per-site schema conformance, persona-consistency, no-satellite-sibling-targeting, no-self-target, no-self-replacement, banned-outbound-domain, per-quarter cap conformance). All hard-fail before atomic-renaming the tmp artifact into place.
  6. Append one structured entry to the per-network `drip-cadence.log.jsonl` audit log including a proposed ledger-patch summary (`drip_state` and `drip_last_run_ts` per site) for the operator-callable wrapper to apply. The engine itself does not mutate the ledger.
- **validation-checks** (7):
  1. **Per-site schema conformance**: every emitted `drip-suggestions.json` validates against `data/drip-suggestions.schema.json`.
  2. **Persona-consistency invariant**: every emitted suggestion includes `persona_id` matching the loaded persona's id and `persona_schema_version` matching the loaded persona's schema version.
  3. **No-satellite-sibling-targeting invariant**: no outbound-authority suggestion proposes a domain resolving to any site in the same satellite network. Hard fail.
  4. **No-self-target invariant**: no internal-linking suggestion proposes a source page linking to itself. Hard fail.
  5. **No-self-replacement invariant**: a dilutor swap never proposes the dilutor URL it is replacing as a candidate. Hard fail.
  6. **Banned-outbound-domain invariant**: no outbound-authority or dilutor candidate matches the per-network banned-domain list. Hard fail.
  7. **Cap conformance**: per-class output counts respect configured per-quarter caps. Hard fail.
- **subroutines** (ordered `<partition>/<name>` array, 19 total):
  1. `phases/per-network` — top-level orchestration over the active network's eligible sites.
  2. `phases/per-site` — per-site ideation, called by `per-network`.
  3. `phases/dry-run` — alternate top-level entrypoint that routes through `per-network` but skips finalize writes.
  4. `prep/load-network-config` — resolve network config; merge with `data/cadence-defaults.json`; log every override.
  5. `prep/load-ledger` — read ledger; run the two-axis eligibility classifier; no mutation.
  6. `prep/load-persona-state` — for each eligible site, load persona. Records `persona_content_hash` and `persona_schema_version` for the audit log.
  7. `prep/load-page-inventory` — for each eligible site, load the current page list (slug, title, URL, topic tags). **Hard-fails** if `last_synced_at` is older than `page_inventory_freshness_threshold_days` (default 30) unless wrapper passed `--accept-stale-inventory`.
  8. `prep/load-drip-history` — for each eligible site, read prior `drip-suggestions.json` plus executed-drafting log entries; build per-page recency map, prior-internal-link map, prior-dilutor-swap map.
  9. `prep/load-approved-pools` — load approved-dilutor pool, approved-authority pool, banned-outbound-domain list, per-network site-domain list. **Hard-fails** if any approved-authority pool entry is missing required evidence fields.
  10. `mapping/suggest-new-article` — quarterly topic ideas; LLM ideation against persona + page-inventory + prior-suggestion-history.
  11. `mapping/suggest-refresh-without-rewrite` — per-page refresh angles inside monthly cap.
  12. `mapping/suggest-internal-linking` — within-site link target suggestions. Hybrid selection (cluster-aware allowed), per-page output. Excludes self-target, excludes pages already linked to from the source within the recency window.
  13. `mapping/suggest-outbound-authority-linking` — external authority targets from approved-authority pool only. Excludes banned domains, excludes sibling-network domains.
  14. `mapping/suggest-dilutor-refresh` — 3-candidate lists per swap from approved-dilutor pool only; emit candidates flagged `verified: false`.
  15. `validation/preflight` — config sanity, schema checks, six required-input-missing rejections (missing approved-authority pool, missing approved-dilutor pool, missing banned-domain list, missing page inventory, missing ledger, missing persona).
  16. `validation/post-suggest` — runs all 7 invariants, hard-fails on any violation.
  17. `finalize/atomic-write-per-site` — atomic-rename tmp `drip-suggestions.json` into each site's `09-maintenance/`. Cross-platform.
  18. `finalize/append-log` — append run entry to `drip-cadence.log.jsonl` with structured fields including proposed ledger-patch summary; never mutate the ledger directly.
  19. `analytics/summarize-run` — emit a one-line stdout summary (site count, suggestions emitted per class, runtime, trigger reason).

All entries above use only recognized partitions: `phases`, `prep`, `mapping`, `validation`, `finalize`, `analytics`. No `finalize/update-ledger`. No `mapping/suggest-voice-drift`. No `mapping/suggest-interlinking` (cross-site). No `prep/load-interlink-history`. No `prep/build-calendar-grid`. No `phases/replay`.

## Detailed Checklist

### Workstream A — Skill creation through `meta-create-skill`

- [ ] Lock the final handoff JSON above; verify description word-count 40-80, all subroutines under recognized partitions, all 7 validation checks, the 6-step process.
- [ ] Verify `finalize/update-ledger` is absent.
- [ ] Verify `mapping/suggest-voice-drift`, `mapping/suggest-interlinking`, `prep/build-calendar-grid`, `prep/load-interlink-history`, `phases/replay` are all absent.
- [ ] Write handoff JSON to `.spec/orchestrator/handoffs/write-pbn-drip-cadence.json`.
- [ ] Spawn `meta-create-skill` via Task subagent.
- [ ] Capture full run log to `.spec/orchestrator/handoffs/write-pbn-drip-cadence.log.json`.
- [ ] Verify SKILL.md emits with the standard frontmatter.
- [ ] Verify `scripts/.gitkeep` exists.
- [ ] Verify `kit/quickref.md` exists.
- [ ] Run skill-local `scripts/verify-shape.ts` against the new tree.

### Workstream B — Direct-authored companions

- [ ] Author `data/cadence-defaults.json` with structured citation fields per band including `internal_link_recency_window_days = 180` and `page_inventory_freshness_threshold_days = 30`.
- [ ] Author `data/cadence-defaults.sources.md` sidecar with at least 3 published case studies per band.
- [ ] Author `data/drip-suggestions.schema.json` covering the five suggestion classes with full provenance fields including `persona_schema_version`.
- [ ] Author `data/approved-dilutor-pool.schema.json` with `last_curated_at` per pool.
- [ ] Author `data/approved-authority-pool.schema.json` with required per-entry evidence fields (`source_url`, `topic_category`, `authority_rationale`, `last_curated_at`), banned-domain list shape, and per-network site-domain list shape.
- [ ] Author five `kit/prompt-templates/<class>.md` files with versioned headers.
- [ ] Author `scripts/verify-shape.ts` (skill-local).
- [ ] Author `scripts/verify-prompts.ts` (skill-local).
- [ ] Author `scripts/regenerate-fixture.ts`.
- [ ] Author the operator-callable wrapper at `scripts/run-drip-cadence.ts`.

### Workstream C — Cross-leaf coordination asks

- [ ] File coordination ask against Leaf 1: `09-maintenance/` per-site folder enum (or alternate), `drip_cadence` config block, `drip_state` + `drip_last_run_ts` ledger fields, per-network approved-authority-pool location convention, per-network site-domain list shape, **per-site page-inventory artifact path/schema/`last_synced_at` field**, **consume Leaf 1's network-config schema version when available**.
- [ ] File coordination ask against Leaf 5: dilutor live-verification path accessible from outside the `write-content` family.
- [ ] File coordination ask against Leaf 9: future v2 extension for tic clustering and cross-site semantic similarity.
- [ ] File coordination ask against Leaf 13: pin per-site artifact path; register risk-register rules; update Maintenance Suggestions block to a five-section per-site layout.
- [ ] File coordination ask against Leaf 16: `09-maintenance/` for tear-down enumeration.
- [ ] Record forward-looking handoff contract for future `write-pbn-drip-content` skill (provenance preservation).
- [ ] At synthesis-end, scan all peer leaves' state prefixes; for any peer at `C-ready` or `D-merge`, file a pre-emptive `## Pending Coordination Ask From Leaf 15` entry under that peer's Review Addendum.

### Workstream D — Subroutine bodies (post-creation enrichment)

- [ ] Verify `phases/per-network` orchestrator processes sites independently.
- [ ] Verify `phases/per-site` is a pure function of its inputs except for permitted LLM calls.
- [ ] Verify `phases/dry-run` shares the same code path and only branches at the `finalize/*` boundary.
- [ ] Verify `prep/load-network-config` merges defaults with per-network overrides and logs every override.
- [ ] Verify `prep/load-ledger` runs the cross-product classifier without mutating the ledger.
- [ ] Verify `prep/load-persona-state` returns persona AND records `persona_content_hash` + `persona_schema_version`.
- [ ] Verify `prep/load-page-inventory` hard-fails on stale inventory unless `--accept-stale-inventory` was passed.
- [ ] Verify `prep/load-drip-history` builds the per-page recency map, prior-internal-link map, and prior-dilutor-swap map.
- [ ] Verify `prep/load-approved-pools` hard-fails on missing-evidence-field pool entries.
- [ ] Verify `mapping/suggest-new-article` annotates with `model_used` and `prompt_template_version`.
- [ ] Verify `mapping/suggest-refresh-without-rewrite` respects the per-page monthly cap.
- [ ] Verify `mapping/suggest-internal-linking` emits per-page output (no cluster-plan artifact), excludes self-target, excludes pages within recency window.
- [ ] Verify `mapping/suggest-outbound-authority-linking` excludes sibling-network domain, excludes banned domain, draws from approved-authority pool only.
- [ ] Verify `mapping/suggest-dilutor-refresh` proposes 3-candidate lists with `verified: false` and no-self-replacement.
- [ ] Verify `validation/preflight` enumerates all six required-input-missing rejections explicitly.
- [ ] Verify `validation/post-suggest` runs all 7 invariants and hard-fails on any violation.
- [ ] Verify `finalize/atomic-write-per-site` uses tmp-then-rename across platforms.
- [ ] Verify `finalize/append-log` writes JSONL with structured fields, includes proposed ledger-patch summary, never mutates the ledger directly.
- [ ] Verify `analytics/summarize-run` prints exactly one stdout line per run with fixed named fields including `trigger_reason`.

### Workstream E — End-to-end smoke

- [ ] Build a fixture 3-site network at `.spec/workspaces/seo/fixtures/satellite-network/drip-cadence-fixture/` covering every cross-product cell from the eligibility table.
- [ ] Run the engine against the fixture; assert every site produces a per-site artifact validating against the schema.
- [ ] Run the engine in dry-run mode; assert no files written.
- [ ] Inject a sibling-network domain into the approved-authority pool fixture; assert the engine refuses to write.
- [ ] Inject a self-target internal-link suggestion via fixture override; assert validation catches it.
- [ ] Inject a self-replacement dilutor candidate; assert validation catches it.
- [ ] Inject a banned-domain candidate; assert validation catches it.
- [ ] Inject a cap-overflow output; assert validation catches it.
- [ ] Inject a stale page inventory (older than threshold); assert preflight hard-fails without `--accept-stale-inventory`.
- [ ] Inject an approved-authority pool entry missing evidence fields; assert preflight hard-fails.
- [ ] Run the engine on a fixture exercising every cell of the cross-product; assert each cell produces the documented output mode.
- [ ] Run the engine twice in succession with same inputs; assert the audit log captures both runs distinctly. Byte-for-byte identity NOT required.
- [ ] Run `phases/per-network` twice in quick succession with overlapping tmp filenames on Windows AND POSIX; assert no truncation.
- [ ] Smoke test the wrapper: assert without `--apply` ledger is unchanged; with `--apply` ledger reflects engine's proposed patch; with `--force` cadence detection is overridden; with `--accept-stale-inventory` stale-inventory preflight is bypassed and audit log records the override.

### Workstream F — Documentation

- [ ] Write `kit/quickref.md` with: invocation patterns, dry-run flag, per-class cap configuration, banned-domain list maintenance, mid-quarter persona-change behavior, common error patterns and resolutions, **pool curation cadence** (recommended quarterly review), LLM ideation contract (Pattern C test seam, model used, prompt template versioning, audit log fields).
- [ ] Document the cross-leaf coordination asks list in this plan's Addendum Log.

## Acceptance Criteria

1. The skill is generated through `meta-create-skill` (not hand-authored). Handoff JSON written to `.spec/orchestrator/handoffs/write-pbn-drip-cadence.json` before spawn; run log captured.
2. The SKILL.md frontmatter passes the standard skill-shape lints.
3. Every subroutine declared in the handoff exists at the declared path under a recognized partition. No `finalize/update-ledger`, no `mapping/suggest-voice-drift`, no `mapping/suggest-interlinking` (cross-site), no `prep/build-calendar-grid`, no `phases/replay`.
4. Every emitted `drip-suggestions.json` validates against `data/drip-suggestions.schema.json`, including `persona_schema_version` provenance.
5. No outbound-authority suggestion targets any sibling site in the same satellite network. The validation gate catches violations before write.
6. No internal-linking suggestion targets the same page as its source.
7. No dilutor swap proposes the URL it is replacing as a candidate.
8. No outbound-authority or dilutor candidate matches the per-network banned-domain list.
9. Per-class output counts respect the configured per-quarter caps.
10. Dry-run produces equivalent proposed JSON to wet-run, prints to stdout, writes no files.
11. The cross-product `(current_state, drip_state)` classifier covers every cell per the table above. The fixture suite tests every cell.
12. The five cross-leaf coordination asks (Leaves 1, 5, 9, 13, 16) are filed under each peer's Review Addendum during implementation.
13. `data/cadence-defaults.json` carries structured `source_notes` / `source_urls` / `calibration_rationale` fields per band including the new `internal_link_recency_window_days` and `page_inventory_freshness_threshold_days` bands. The sidecar `data/cadence-defaults.sources.md` cites at least 3 published case studies per band.
14. `data/approved-authority-pool.schema.json` requires per-entry evidence fields (`source_url`, `topic_category`, `authority_rationale`, `last_curated_at`); pool entries missing evidence fail preflight.
15. The fixture-based smoke suite passes end-to-end on both Windows and POSIX, including platform-specific concurrent-invocation atomic-write tests.
16. The status report (Leaf 13) successfully consumes a `drip-suggestions.json` produced by this engine and renders the five-section per-site Maintenance Suggestions block.
17. The operator-callable wrapper is the only path that mutates `drip_state` and `drip_last_run_ts`; the engine emits a proposed ledger-patch in the run log.
18. The audit log captures `model_used`, `prompt_template_version`, `persona_content_hash`, `persona_schema_version`, `last_curated_at` per pool, `trigger_reason`, runtime, and per-class suggestion count for every run.
19. `kit/prompt-templates/<class>.md` files exist with versioned headers; skill-local `scripts/verify-prompts.ts` passes.
20. Stale page inventory hard-fails preflight unless `--accept-stale-inventory` is passed; the override is recorded in `trigger_reason` in the audit log.
21. `scripts/verify-shape.ts` runs as a skill-local one-shot helper and is NOT promoted to a framework-wide location.

## Done Means

This planning phase is done when:

- Both consultant files contain substantive independent positions plus substantive rebuttal addendums against the scope-corrected brief. ✅ Done.
- All 10 Decision Framing forks are explicitly resolved. ✅ Done above.
- The cross-leaf coordination asks list (Leaves 1, 5, 9, 13, 16) is locked. ✅ Done.
- The handoff bundle for `meta-create-skill` is locked. ✅ Done.
- The cross-product `(current_state, drip_state)` table is explicit. ✅ Done.
- The documented v0.5 fallback is recorded with explicit activation conditions. ✅ Done.
- The issue root advances `P-draft → P-synth`. ⏳ Done as part of this synthesis.

The leaf is implementation-done when all 21 acceptance criteria pass and the integration test on Leaf 13 confirms downstream consumption.

## Addendum Log

- Leaf 15 planning brief originally authored from the satellite-network seed (lines 353-363 + 570-579) with framework Skill Creation Standard built in from the start.
- 2026-05-09: Initial Codex independent planning position written.
- 2026-05-09: Initial Claude independent planning position written.
- 2026-05-09: Claude rebuttal addendum written against Codex's independent position.
- 2026-05-09: Codex rebuttal addendum written against Claude's independent position.
- 2026-05-09: Claude second-round rebuttal-of-rebuttal written at user request.
- 2026-05-09: First synthesis written; issue root advanced `P-draft → P-synth`.
- **2026-05-09: User scope correction.** Five major brief changes: (1) cross-site interlinking dropped — sites in the satellite network are never interlinked. (2) Voice-drift rotation dropped. (3) Byte-for-byte determinism dropped in favor of best-effort reproducibility via audit log; LLM ideation permitted. (4) Outbound authority linking added as fifth class. (5) Cross-site coordination collapsed to per-network audit log only. Plan rewritten. Both consultant files reset to pending. Issue root reset `P-synth → P-draft`.
- 2026-05-09: Fresh independent planning positions written by both Codex and Claude against the scope-corrected brief.
- 2026-05-09: Both rebuttal addendums written. Claude wrote second-round rebuttal-of-rebuttal at user opt-in.
- **2026-05-09: Second synthesis written against the scope-corrected brief.** Resolved all 10 forks (7 by convergence, 3 by refinement: Fork 1 hybrid-selection-per-page-output, Fork 4 per-network-overridable recency, Fork 7 content-hash + trigger-reason). Integrated all rebuttal-driven refinements: pool schema evidence fields, fixture/prompt-manipulation test seam at planning level, citation-as-sidecar-only, page-inventory contract on Leaf 1 ask with hard-fail-on-stale + `--accept-stale-inventory` wrapper override, persona schema versioning in artifact provenance, prompt-template versioning scoped skill-local, network-config schema compatibility consumed from Leaf 1 (no parallel regime), forward-looking provenance handoff contract, two-axis classifier explicit cross-product table, three-class v0.5 documented fallback activated only by explicit `Status: Blocked` block. Five "Where I agree outright" Codex points + four full Claude concessions to Codex modifies + one phrasing-refinement convergence. No fork remains open for user choice. Issue root advances `P-draft → P-synth`.
