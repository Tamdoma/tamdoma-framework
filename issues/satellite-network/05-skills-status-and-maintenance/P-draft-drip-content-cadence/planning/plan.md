# Planning — Drip-Content Cadence (Suggestion Engine)

## User Intent Snapshot

- **Requested change**: Build a net-new skill that emits per-site recommended next-actions for ongoing post-launch maintenance of every site in a satellite network. Five suggestion classes: (1) new-article topic suggestions, (2) refresh-without-rewrite suggestions on existing pages, (3) per-network interlinking suggestions, (4) voice-drift rotation, (5) outbound-dilutor refresh. The skill produces one `drip-suggestions.json` per site that the status report (Leaf 13) consumes and renders into the Maintenance Suggestions block.
- **Outcome sought**: Operator can run a single command per network and get a deterministic, persona-aware schedule of per-site maintenance actions for the next quarter. Suggestions never collide on the same calendar day across sites in the same network. Same ledger state plus same seed produces the exact same suggestion set on every re-run. Suggestions are calibrated to published case studies on minisite maintenance and the per-network config bands; they are not invented at runtime. The drafting of those suggested articles is explicitly out of scope for this leaf — that work is reserved for the future `write-pbn-drip-content` skill that will consume this engine's output.
- **Why this matters now**: The status report is shipping in this batch (Leaf 13) and its Maintenance Suggestions block consumes `drip-suggestions.json` directly. Without this skill, that block is empty and the status report degrades to a build-time view with no operational value. The series cannot reach D-merge on batch 05 without this skill in place. Voice-tic clustering across drip output is also the largest residual quality risk left unmitigated by Leaves 2 (persona) and 10 (content-weaver), because both of those skills only see the initial-build content — drift across months of new articles is what kills networks in production, and the voice-drift rotation suggestion is the explicit mitigation.
- **Constraints and exclusions**:
  - Suggestion engine only — never drafts the articles themselves. Drafting is a downstream skill that will reuse `write-content` family.
  - Fully LLM-automatable end-to-end: no operator-in-the-loop step inside the engine. Operator approval, if any, lives in the future drafting skill.
  - Determinism is mandatory: same `(ledger_hash, persona_hash, drip_history_hash, network_seed)` tuple must produce identical `drip-suggestions.json` byte-for-byte across machines and re-runs.
  - Read-only against the rest of the framework. The engine writes only to `drip-suggestions.json` per site and to its own per-network log file. It must not mutate the ledger, persona, or any source artifact.
  - Calendar-collision rule is hard: never propose two sites in the same network posting on the same day. Intra-site cadence respects the per-network config bands.
  - Persona-aware: every suggestion (article topic, refresh angle, anchor copy for interlinks, voice-drift seed) must be derived from or consistent with the per-site persona. No generic suggestions.
  - No assumption that all sites in the network are in the same state. The engine handles sites in `live`, `halted`, `archived`, and `paused` ledger states explicitly — only `live` sites get full suggestions; other states get explicitly-typed empty or partial outputs.
- **Decision trigger**: Synthesize `planning/plan.md` once both consultant files contain substantive independent positions plus rebuttal addendums. Move issue root from `P-draft` to `P-synth` when that gate is satisfied.

## Scope

In scope:

- A new skill at `.claude/skills/write-pbn-drip-cadence/` (working name; final name confirmed under Creation Path) that the status report and the future drafting skill both call.
- Per-site `drip-suggestions.json` artifact written under `<network>/sites/<site_id>/09-maintenance/drip-suggestions.json`. New `09-maintenance/` filesystem folder for the per-site footprint, registered in the foundation `pbn-network-config.schema.json` as a known per-site folder.
- Per-network `drip-schedule.json` written under `<network>/_meta/drip-schedule.json` that records the canonical day-by-day calendar across all sites for the next planning horizon (default 90 days). This file is the source of truth for the calendar-collision check.
- Per-network `drip-cadence.log.jsonl` audit log appended to on every run, recording: run_id, ledger_hash, drip_history_hash, network_seed, sites_processed, suggestions_emitted_per_class, collisions_resolved, runtime_ms.
- Five suggestion classes, each as its own `mapping/suggest-*` subroutine: new-article, refresh-without-rewrite, interlinking, voice-drift, dilutor-refresh.
- Calendar-collision resolver that enforces "never two sites posting on the same day" across the per-network schedule when emitting new-article suggestions.
- Persona-state loader that pulls each site's current voice seed and the rotation history (last N voice-drift seeds) so the rotation suggestion never re-uses a recent seed.
- Dry-run mode that prints the suggestion plan to stdout without writing artifacts. Used by the status report's preview path and by operator inspection.
- Validation gates: preflight checks (config band sanity, calendar horizon ≥ 90 days), post-suggest checks (calendar-collision invariant, persona-consistency invariant, determinism self-check by re-hashing the emitted JSON and comparing to a canonical-form re-serialization).

Out of scope (explicit non-goals):

- Drafting any drip article markdown. That is the future `write-pbn-drip-content` skill.
- Auto-execution of the drafting suggestions. v1 emits only suggestions.
- Any UI surface beyond the JSON files and the dry-run stdout. The status report's HTML rendering is Leaf 13's responsibility.
- Indexing-status detection. The status report consumes whatever indexing fields the ledger holds; this engine does not check Search Console or any external indexing API.
- Cross-network suggestions. Each network is planned in isolation. If the operator runs multiple networks, each gets its own independent schedule.
- Tear-down or pause-related suggestions. Those flow through Leaf 16 (`network-tear-down`).

## Non-Goals

- This skill is not a publishing pipeline. It does not push anything to a CMS, deploy, or git repo.
- This skill does not retroactively rewrite the persona or backfill missing drip history. It treats the inputs as given.
- This skill does not negotiate the per-network config bands. The bands are defined in the foundation network config; the engine reads them and stays inside them.
- This skill does not audit prior drip articles for tic clustering. That is a future `test-audit-drip-output` extension to `pbn-quality-audit` (Leaf 9), tracked under Risk-Register cross-leaf coordination below.

## Deliverables

1. A new framework skill, working name `write-pbn-drip-cadence`, generated through `meta-create-skill` (see Creation Path). Final skill name pinned at synthesis after consultant input on `write-` vs `arch-` prefix selection.
2. The skill's `_schema_version: "3.0.0"` SKILL.md emitted by `meta-create-skill` from the handoff bundle below.
3. Subroutine tree partitioned exclusively across recognized partitions: `phases/`, `prep/`, `mapping/`, `validation/`, `finalize/`, `analytics/`. (See handoff for exact `<partition>/<name>` list.)
4. Required scaffolding: `scripts/.gitkeep`, `kit/quickref.md`, plus `data/cadence-defaults.json` for tunable cadence bands (read-only; the engine reads it and a per-network config can override individual fields).
5. Per-site `drip-suggestions.json` JSON Schema published under `kit/drip-suggestions.schema.json` and referenced from the SKILL.md outputs section.
6. Per-network `drip-schedule.json` JSON Schema published under `kit/drip-schedule.schema.json`.
7. New `09-maintenance/` per-site folder convention added to the foundation `pbn-network-config.schema.json` (cross-leaf change to Leaf 1).
8. New ledger field `drip_state` per site with enum `pending | active | paused | archived` plus a `drip_last_run_ts` ISO timestamp, registered in Leaf 1's `ledger.schema.json` (cross-leaf change to Leaf 1).
9. Coordination ask filed against Leaf 13: register the engine's risk-register rule into `cast-pbn-status-report/data/risk-register-defaults.json` so the status report's Risk-Register block can surface drip-state issues (e.g., "site X drip_state=paused for ≥ 30 days").
10. Coordination ask filed against Leaf 9: future extension to audit drip output for tic clustering. Recorded in this leaf's Risk Register, picked up at v2.

## Inputs Reviewed

- `issues/P-draft-seo-satellite-network-blueprint.md`, lines 353-363 (Drip-Content Cadence section), lines 570-579 (this leaf's seed), lines 340-351 (status report consumption contract), lines 309-339 (network config and ledger contract).
- `issues/satellite-network/SERIES.md` (Skill Creation Standard section, channel-selection table, recognized partitions list, implementation-phase 7-step contract).
- `issues/satellite-network/05-skills-status-and-maintenance/P-draft-pbn-status-html-report/planning/plan.md` (Leaf 13's `cast-pbn-status-report/data/risk-register-defaults.json` coordination point and the Maintenance Suggestions consumption contract).
- `issues/satellite-network/02-skills-content/P-draft-persona-generator/planning/plan.md` (persona schema, voice_seed field semantics, voice-drift hooks).
- `issues/satellite-network/02-skills-content/P-draft-authority-link-weaver/planning/plan.md` (dilutor schema, refresh contract, anchor distribution constraints).
- `issues/satellite-network/01-foundation/P-draft-foundation-workspace-and-config/planning/plan.md` (network config schema, ledger schema, per-site folder conventions, network seed contract).
- Existing skills surveyed for reuse signal: `write-content/` (for tone and unit conventions), `write-draft-landing-copy/` (for awareness-stage and section-sequence patterns). No reuse fit for this engine — both target full-page drafting, not suggestion emission. Net-new skill is correct.

## Creation Path

This leaf creates one new framework skill. Per the Skill Creation Standard, that skill MUST be generated through `meta-create-skill` rather than hand-authored. The handoff contract below is the canonical input for the meta-skill spawn during the implementation phase.

### Channel Selection

| Artifact | Channel | Rationale |
|---|---|---|
| `write-pbn-drip-cadence/SKILL.md` and full skill scaffolding | `meta-create-skill` (Task subagent + handoff JSON) | Net-new skill; Standard requires meta-skill. |
| Subroutine bodies (post-creation refinement only) | `meta-update-skill-subroutines` if any subroutine needs structural revision after creation | Standard requires the subroutine meta-skill for structural edits, not direct authoring. |
| `data/cadence-defaults.json` and the two `kit/*.schema.json` files | Direct-author after `meta-create-skill` finishes | These are skill-internal data and contract files — not subroutines, not SKILL.md. Direct authoring is permitted by the Standard. |
| Cross-leaf changes to Leaf 1's `pbn-network-config.schema.json` and `ledger.schema.json` | Coordination ask filed under Leaf 1's Review Addendum | Standard prohibits silent cross-leaf edits; coordination ask is the protocol. |
| Cross-leaf risk-register rule registered under Leaf 13's `cast-pbn-status-report/data/risk-register-defaults.json` | Coordination ask filed under Leaf 13's Review Addendum | Same protocol. |

### Handoff Bundle for `meta-create-skill`

The implementation phase will spawn `meta-create-skill` once with the following handoff (final values to be locked at synthesis):

- **name**: `write-pbn-drip-cadence` (provisional; consultant input requested on `write-` vs `arch-` prefix at synthesis).
- **description** (40-80 words target):
  > Emits per-site post-launch maintenance suggestions for every site in a satellite-network: new-article topics, refresh-without-rewrite edits, interlinking targets, voice-drift rotation seeds, and dilutor refresh swaps. Reads ledger, persona, drip history, and the per-network config; writes one `drip-suggestions.json` per site plus a per-network calendar. Deterministic given the same inputs and seed. Never proposes two sites posting on the same day. Suggestion engine only — never drafts the articles.
- **output-type**: `artifact` (writes JSON files; not interactive).
- **process-steps** (5-10 bullets target):
  1. Resolve the active network from operator argument or current workspace context, then load network config, ledger, and the per-network seed.
  2. For every site in the network, classify drip state: `live` sites get full suggestions; `halted` and `paused` get an explicitly-typed empty plan; `archived` is skipped entirely.
  3. Load each live site's persona, drip history (last 90 days of suggestions and any executed-drafting outcomes if present), and the per-site dilutor inventory.
  4. Build the per-network calendar grid for the planning horizon (default 90 days), pre-marking days already claimed by upstream sources (e.g., explicit operator overrides recorded in network config).
  5. For each live site, run the five `mapping/suggest-*` subroutines in fixed order, threading the calendar grid so each new-article date lands on a free day; record collisions resolved.
  6. Emit per-site `drip-suggestions.json` and the per-network `drip-schedule.json` to a tmp path.
  7. Run validation gates (calendar-collision invariant, persona-consistency invariant, determinism self-check by canonical-form re-serialization) before atomic-renaming the tmp files into place.
  8. Append one structured entry to `drip-cadence.log.jsonl` and update each site's ledger fields `drip_state` and `drip_last_run_ts`.
- **validation-checks** (3+):
  1. **Calendar-collision invariant**: across `drip-schedule.json`, no two sites in the same network share a `new_article` post date. Hard fail if violated.
  2. **Persona-consistency invariant**: every emitted suggestion references the persona by id and includes a `persona_hash` field that matches the loaded persona's hash. Hard fail on mismatch.
  3. **Determinism self-check**: re-serialize the emitted JSON via the canonical-form serializer, hash it, and compare to a fresh in-memory hash. Hard fail on drift (catches accidental nondeterminism — set ordering, timestamp leaks, etc.).
  4. **Cadence-band conformance**: every new-article date for a given site falls inside the configured `[min, max]` day band relative to that site's previous post. Hard fail on violation.
  5. **Voice-drift no-recent-reuse**: emitted voice-drift seed for any site is not in the last `voice_drift_history_window` (default 4) seeds for that site. Hard fail on violation.
  6. **Dilutor-refresh no-self-replacement**: a dilutor swap never proposes the dilutor URL it is replacing. Hard fail on violation.
- **subroutines** (ordered `<partition>/<name>` array, all from recognized partitions):
  1. `phases/per-network` — top-level orchestration over the active network's sites.
  2. `phases/per-site` — per-site suggestion generation, called by `per-network`.
  3. `phases/dry-run` — alternate top-level entrypoint that routes through `per-network` but skips finalize writes.
  4. `prep/load-network-config` — resolve network config from workspace + operator argument; merge with `data/cadence-defaults.json`.
  5. `prep/load-ledger` — read ledger, classify each site's drip state.
  6. `prep/load-persona-state` — for each live site, load persona + voice-drift history.
  7. `prep/load-drip-history` — for each live site, read prior `drip-suggestions.json` plus any executed-drafting log entries.
  8. `prep/build-calendar-grid` — initialize the per-network day-by-day grid for the planning horizon.
  9. `mapping/suggest-new-article` — emit ranked article topics; thread the calendar grid; resolve collisions.
  10. `mapping/suggest-refresh-without-rewrite` — emit per-page refresh suggestions inside the monthly cap.
  11. `mapping/suggest-interlinking` — emit per-network monthly cross-link suggestions when `cross_link_mode != off`.
  12. `mapping/suggest-voice-drift` — propose next voice seed for the next quarter, excluding recent seeds.
  13. `mapping/suggest-dilutor-refresh` — propose one dilutor swap per site this quarter.
  14. `validation/preflight` — config-band sanity, calendar-horizon sanity, ledger schema check.
  15. `validation/post-suggest` — runs all six validation checks listed above.
  16. `finalize/atomic-write-per-site` — atomic-rename tmp `drip-suggestions.json` into each site's `09-maintenance/`.
  17. `finalize/atomic-write-schedule` — atomic-rename tmp `drip-schedule.json` into `_meta/`.
  18. `finalize/append-log` — append run entry to `drip-cadence.log.jsonl`.
  19. `finalize/update-ledger` — update `drip_state` and `drip_last_run_ts` per site.
  20. `analytics/summarize-run` — emit a one-line stdout summary (site count, suggestions emitted per class, collisions resolved, runtime).

All entries above use only recognized partitions: `phases`, `prep`, `mapping`, `validation`, `finalize`, `analytics`.

### Direct-Authored Companions (post `meta-create-skill`)

After `meta-create-skill` returns successfully:

- `data/cadence-defaults.json` — seed values: `new_article_band_days = [14, 30]`, `refresh_cap_per_page_days = 30`, `interlink_cadence_days = 30`, `voice_drift_quarter_days = 90`, `voice_drift_history_window = 4`, `dilutor_refresh_quarter_days = 90`, `planning_horizon_days = 90`. All fields per-network-overridable through the foundation network config under a new `drip_cadence` block.
- `kit/drip-suggestions.schema.json` — JSON Schema for the per-site artifact.
- `kit/drip-schedule.schema.json` — JSON Schema for the per-network calendar.
- `kit/quickref.md` — operator quickref: invocation patterns, expected runtime, where outputs land, how to read the calendar.

### Implementation Phase 7-Step Contract (Standard)

The implementation plan will execute these steps in order, per the Standard:

1. Resolve final skill name and final handoff JSON; lock both.
2. Spawn `meta-create-skill` via Task subagent with the handoff JSON; capture the run log.
3. Verify SKILL.md emitted with `_schema_version: "3.0.0"`, `disable-model-invocation: true` (engine is operator-callable through a thin wrapper, not model-invocable), `context: fork`, `workspace: development`, `model: sonnet`, `allowed-tools: Read, Write, Bash`.
4. Verify scaffolding: `scripts/.gitkeep`, `kit/quickref.md`, every subroutine file present at the declared path with the recognized-partition prefix.
5. Direct-author the companions listed above.
6. File the two coordination asks (Leaf 1 schema additions, Leaf 13 risk-register rule) under each leaf's Review Addendum.
7. Run end-to-end smoke: invoke against a fixture 3-site network with a fixed seed, assert byte-for-byte determinism on a re-run, assert calendar-collision invariant holds, assert dry-run produces identical proposed JSON without writing artifacts.

## Findings

1. **The calendar-collision invariant is the dominant design constraint.** Every other suggestion class is per-site and embarrassingly parallel; only `mapping/suggest-new-article` couples sites together via the shared calendar. The `prep/build-calendar-grid` plus the in-order site iteration in `phases/per-network` is the only mechanism that enforces it deterministically. The seed is critical here: site iteration order is sorted by `(network_seed, site_id)` hash so that adding or removing a site doesn't reshuffle the entire schedule for the surviving sites.
2. **Determinism without a frozen clock is impossible.** The engine cannot read `Date.now()` at runtime, or the same inputs will produce different outputs across days. The implementation must accept an explicit `--at <ISO8601>` operator argument that defaults to "ledger's most-recent `drip_last_run_ts` plus 1 day" or "today at 00:00 UTC" if no prior run exists. The frozen-clock value is recorded in the log and in `drip-schedule.json` so audits can reproduce the run exactly.
3. **The voice-drift suggestion is the most subtle of the five.** A naive implementation would just rotate through a fixed seed list; the production-grade design has to (a) avoid the last `voice_drift_history_window` seeds, (b) keep the new seed coherent with the persona's `brand_archetype` (some seeds break archetype fit), and (c) propose the seed with a 30-day lead time so the future drafting skill can ramp in gradually. The seed proposal includes `(seed_id, ramp_start_date, full_swap_date)`.
4. **Refresh-without-rewrite needs a per-page recency map.** The cap is "no more than monthly per page", which means the engine must know when each page was last refreshed. That data lives in two places: the original build timestamp (in the ledger) and any prior refresh entries (in `drip-history`). The `prep/load-drip-history` subroutine must merge both into one normalized per-page recency map before `mapping/suggest-refresh-without-rewrite` runs.
5. **Interlinking is bound by the `cross_link_mode` config.** When `cross_link_mode = off`, the suggestion class returns an empty array and the validation does not trigger. When `off`, the engine still emits a structured empty result with `reason: "cross_link_mode=off"` so the status report can render an explicit "interlinking disabled" state instead of an empty silent block.
6. **Dilutor-refresh has a hidden dependency on Leaf 5's verification model.** Replacing a dilutor requires the new candidate to be live-verified, but the engine is read-only and cannot run `browser-core`. Resolution: the engine emits the swap as a *proposal* with the candidate URLs flagged `verified: false`; the future drafting skill is responsible for running `browser-core` verification before executing the swap. The status report renders the unverified-but-proposed state explicitly.
7. **The status report consumes the per-site JSON, not the per-network schedule.** Per Leaf 13's plan, the Maintenance Suggestions block is per-site. The per-network `drip-schedule.json` exists for: (a) the calendar-collision invariant validation, (b) operator inspection via dry-run, (c) future cross-site analytics. The status report does not need to load it.
8. **Cross-leaf coordination is non-trivial.** This leaf adds three things to other leaves: a new per-site folder convention to Leaf 1's network config schema, a new ledger field set to Leaf 1's ledger schema, and a new risk-register rule to Leaf 13's defaults file. These three asks must be filed during implementation, not assumed pre-existing.
9. **Implementation-phase calibration of cadence values is real, not aspirational.** The seed reads "calibrate during implementation against published case studies on minisite maintenance". The implementation plan must include a research checklist item (cite at least 3 case studies, record the cited sources in `data/cadence-defaults.json` as inline comments adjacent to each band, and explicitly call out the deviation from the seed's `[14, 30]` band if the citations support a different band).
10. **The "fully LLM-automatable end-to-end" constraint forces no human-in-the-loop inside the engine.** This is enforced by the skill's `disable-model-invocation: true` plus the absence of any `AskUserQuestion`-style subroutine in the handoff. The engine is callable by the operator (via a wrapper) and by the status report (programmatically via dry-run). Approval, if any, lives strictly in downstream consumers.
11. **Drip-state lifecycle in the ledger needs explicit semantics.** Proposed enum: `pending` (site live, no drip run yet), `active` (drip suggestions exist and are current), `paused` (operator paused drip for this site, e.g., during halt resolution), `archived` (site torn down per Leaf 16). Transitions: `pending → active` on first run; `active → paused` on operator command; `paused → active` on operator resume; any → `archived` on tear-down completion. The engine writes only `pending → active` and refuses to operate on non-`active`/non-`pending` sites.
12. **Voice-drift coherence with persona archetype is the largest open research item.** The persona schema (Leaf 2) has `brand_archetype` as a closed enum; not every voice seed is coherent with every archetype. Resolution direction: maintain a per-archetype seed compatibility table inside the persona generator's data files, then have `mapping/suggest-voice-drift` look up the compatible-seed set from there. Coordination ask filed against Leaf 2 for the table.

## Decision Framing (Open Forks for Synthesis)

1. **Skill prefix**: `write-pbn-drip-cadence` vs `arch-pbn-drip-cadence`. The seed says `write-pbn-drip-content` candidate, but this leaf is the suggestion engine, not a drafter. `arch-` (architecture / planning) may fit better since this engine plans rather than writes prose. Consultant input requested.
2. **Skill name granularity**: `write-pbn-drip-cadence` vs `write-pbn-drip-suggestions` vs split into `arch-pbn-drip-schedule` (calendar engine) plus `arch-pbn-drip-suggestions` (content suggestions). Single-skill is simpler; split makes the calendar concern testable in isolation. Default: single skill.
3. **Frozen-clock argument default**: when no `--at` is passed, default to "today at 00:00 UTC" vs "ledger's most-recent drip_last_run_ts plus the configured cadence". The latter is more deterministic across days; the former is more intuitive for first-time operators. Default: latter, with a fallback to "today at 00:00 UTC" only when no prior run exists.
4. **Planning horizon**: 90 days vs 30 days vs configurable. Longer horizon reduces re-run frequency but increases the chance the calendar diverges from reality (operator-initiated overrides, sites added or removed). Default: 90 days, configurable per-network.
5. **Calendar collision resolution policy**: when site A's preferred date collides with site B's already-claimed date, push site A to A+1, A-1, A+2, or jitter randomly within the cadence band? Push-forward (A+1, A+2, ...) is simplest and deterministic. Default: push-forward.
6. **Dry-run output format**: stdout JSON, stdout summary table, or both? Default: pretty-printed JSON to stdout plus a one-line summary to stderr.
7. **Determinism scope**: byte-for-byte across machines (requires explicit canonical-form serializer with sorted keys and stable float encoding) vs hash-equivalent (allows whitespace differences). Default: byte-for-byte. The validation check enforces it.
8. **`drip-history` storage location**: inside each site's `09-maintenance/drip-history.jsonl` vs centralized at `_meta/drip-history.jsonl`. Per-site is more aligned with the existing per-site folder model; centralized makes cross-site analytics easier. Default: per-site, with the per-network log already capturing cross-site analytics.
9. **Voice-drift seed compatibility table location**: Leaf 2's persona data vs this leaf's `data/`. Owning it in Leaf 2 keeps persona concerns together; owning it here keeps it close to the consumer. Default: Leaf 2 owns the table, this leaf reads it.
10. **What happens when `data/cadence-defaults.json` and per-network config disagree**: per-network always wins (current default), per-network only wins if it's stricter than defaults (safer), or per-network must explicitly opt out of defaults (most explicit). Default: per-network always wins; the engine logs the override at run time so it's auditable.
11. **Dilutor-refresh proposal structure**: propose only the dilutor URL to remove vs propose `(remove, candidate_to_add)` pairs vs propose `(remove, [candidate1, candidate2, candidate3])` lists. Pairs forces commitment; lists give the future drafting skill flexibility. Default: lists of 3 candidates per swap, with a stable rank.

## Detailed Checklist

### Workstream A — Skill creation through `meta-create-skill`

- [ ] Lock the final skill name (default: `write-pbn-drip-cadence`).
- [ ] Lock the final handoff JSON with all 20 subroutines, all 6 validation checks, the 8-step process, and the description (40-80 words verified).
- [ ] Verify every subroutine path uses a recognized partition (`phases`, `prep`, `mapping`, `validation`, `finalize`, `analytics`).
- [ ] Spawn `meta-create-skill` via Task subagent, passing the handoff bundle.
- [ ] Capture the meta-skill's full run log to the implementation plan's Review Addendum.
- [ ] Verify SKILL.md emits with `_schema_version: "3.0.0"`, `disable-model-invocation: true`, `context: fork`, `workspace: development`, `model: sonnet`, `allowed-tools: Read, Write, Bash`.
- [ ] Verify `scripts/.gitkeep` exists.
- [ ] Verify `kit/quickref.md` exists with operator-facing usage docs.

### Workstream B — Direct-authored companions

- [ ] Author `data/cadence-defaults.json` with citation comments per band (`new_article_band_days`, `refresh_cap_per_page_days`, `interlink_cadence_days`, `voice_drift_quarter_days`, `voice_drift_history_window`, `dilutor_refresh_quarter_days`, `planning_horizon_days`).
- [ ] Cite at least 3 published case studies on minisite maintenance in inline comments next to each band; record sources in the implementation log.
- [ ] Author `kit/drip-suggestions.schema.json` covering the per-site artifact (top-level: `site_id`, `network_id`, `generated_at`, `persona_hash`, `ledger_hash`, `seed`, plus arrays for each of the five suggestion classes).
- [ ] Author `kit/drip-schedule.schema.json` covering the per-network calendar (top-level: `network_id`, `generated_at`, `planning_horizon_days`, `frozen_clock`, plus a `days` array of `{date, claims: [{site_id, suggestion_id, suggestion_class}]}`).
- [ ] Author the canonical-form serializer (sorted keys, stable float encoding, no native Date toString) as a small shared utility under `scripts/canonical-json.ts`.

### Workstream C — Cross-leaf coordination asks

- [ ] File coordination ask against Leaf 1: add `09-maintenance/` to the canonical per-site folder enum in `pbn-network-config.schema.json`; add `drip_cadence` block to network config (override fields for every band); add `drip_state` enum and `drip_last_run_ts` ISO timestamp to per-site ledger entries in `ledger.schema.json`.
- [ ] File coordination ask against Leaf 2: maintain a per-archetype voice-drift seed compatibility table inside the persona generator's data files; expose it as a readable artifact for downstream consumers.
- [ ] File coordination ask against Leaf 5: dilutor-refresh swap proposals will arrive flagged `verified: false`; the future drafting skill needs the live-verification path to remain accessible from outside `write-content` family invocations.
- [ ] File coordination ask against Leaf 13: register the engine's risk-register rules into `cast-pbn-status-report/data/risk-register-defaults.json` (rule ids: `drip_state_paused_for_30d`, `drip_state_pending_for_30d_post_live`, `drip_calendar_horizon_exceeded`, `drip_voice_seed_history_overflow`).
- [ ] File coordination ask against Leaf 9: future v2 extension to audit drip output for tic clustering and cross-site semantic similarity; record in this leaf's Risk Register.

### Workstream D — Subroutine bodies (post-creation refinement)

- [ ] Verify `phases/per-network` orchestrator iterates sites in deterministic order based on `(network_seed, site_id)` hash.
- [ ] Verify `phases/per-site` is a pure function of its inputs (no global state reads).
- [ ] Verify `phases/dry-run` shares the same code path as `phases/per-network` and only branches at the `finalize/*` step boundary.
- [ ] Verify `prep/load-network-config` merges `data/cadence-defaults.json` with per-network overrides and logs every override.
- [ ] Verify `prep/load-ledger` classifies sites into the four drip-state buckets without mutating the ledger.
- [ ] Verify `prep/load-persona-state` returns persona plus a normalized voice-drift history (last N seeds with timestamps).
- [ ] Verify `prep/load-drip-history` merges per-site `drip-history.jsonl` and the original ledger build timestamp into a normalized per-page recency map.
- [ ] Verify `prep/build-calendar-grid` initializes the day-by-day grid for the planning horizon and pre-marks operator-overridden dates.
- [ ] Verify `mapping/suggest-new-article` threads the calendar grid through site iteration and resolves collisions via push-forward.
- [ ] Verify `mapping/suggest-refresh-without-rewrite` respects the per-page monthly cap from the recency map.
- [ ] Verify `mapping/suggest-interlinking` returns a structured empty result with `reason: "cross_link_mode=off"` when applicable.
- [ ] Verify `mapping/suggest-voice-drift` excludes the last `voice_drift_history_window` seeds and respects the per-archetype compatibility table.
- [ ] Verify `mapping/suggest-dilutor-refresh` proposes 3-candidate lists per swap with stable rank and `verified: false` flag.
- [ ] Verify `validation/preflight` rejects out-of-band cadence overrides and horizon-too-short configs.
- [ ] Verify `validation/post-suggest` runs all 6 invariants and hard-fails on any violation.
- [ ] Verify `finalize/atomic-write-per-site` uses tmp-then-rename across platforms (Windows + POSIX).
- [ ] Verify `finalize/atomic-write-schedule` writes to `_meta/drip-schedule.json` atomically.
- [ ] Verify `finalize/append-log` writes JSONL with structured fields, never string-interpolated.
- [ ] Verify `finalize/update-ledger` updates only `drip_state` and `drip_last_run_ts`, never any other ledger field.
- [ ] Verify `analytics/summarize-run` prints exactly one stdout line per run.

### Workstream E — End-to-end smoke and determinism gates

- [ ] Build a fixture 3-site network at `.spec/workspaces/seo/fixtures/satellite-network/drip-cadence-fixture/` with frozen ledger, frozen personas, frozen drip history, frozen seed.
- [ ] Run the engine against the fixture twice in succession; assert byte-for-byte identical `drip-suggestions.json` and `drip-schedule.json` outputs.
- [ ] Run the engine in dry-run mode against the fixture; assert the proposed JSON matches the wet-run JSON byte-for-byte and no files were written.
- [ ] Run the engine across the fixture with one site removed; assert the surviving sites' calendar dates are unchanged (the seed-sorted iteration order means removing site B should not shift site A or site C dates).
- [ ] Run the engine with a deliberately-conflicting calendar (manual operator override on the day site A would prefer); assert push-forward resolution is deterministic.
- [ ] Run the engine with `cross_link_mode=off`; assert interlinking returns a structured empty result with the documented `reason`.
- [ ] Run the engine with one site in `paused` drip state; assert that site receives an empty plan and the others receive normal plans.
- [ ] Run the engine with a site whose voice-drift history already has 4 seeds; assert the new seed is not in the history and is compatible with the archetype.

### Workstream F — Documentation and operator surface

- [ ] Write the `kit/quickref.md` with: invocation patterns, expected runtime per site (target: < 5s per site for a 10-site network), output paths, dry-run flag, frozen-clock flag, log file path, common error patterns and resolutions.
- [ ] Add a thin operator-callable wrapper script at `.claude/skills/write-pbn-drip-cadence/scripts/run-drip-cadence.ts` that invokes the skill against the active network.
- [ ] Document the cross-leaf coordination asks in this plan's Addendum Log so the implementation phase has the complete pickup list.

## Acceptance Criteria

1. The skill is generated through `meta-create-skill` (not hand-authored). The handoff bundle and run log are recorded in the implementation plan's Review Addendum.
2. The SKILL.md frontmatter passes the standard skill-shape lints (`_schema_version: "3.0.0"`, `disable-model-invocation: true`, `context: fork`, `workspace: development`, `model: sonnet`, declared `allowed-tools`).
3. Every subroutine declared in the handoff exists at the declared path under a recognized partition. No subroutine sits outside `phases`, `prep`, `mapping`, `validation`, `finalize`, or `analytics`.
4. Running the engine twice on the same fixture inputs produces byte-for-byte identical `drip-suggestions.json` and `drip-schedule.json` outputs.
5. Across all sites in any single-network run, no two `new_article` suggestions share a post date. The validation check catches this before write.
6. Every emitted suggestion includes a `persona_hash` field that matches the loaded persona's hash. The validation check catches mismatches before write.
7. Voice-drift suggestions are not in the last `voice_drift_history_window` seeds for that site. The validation check catches reuse before write.
8. Dilutor-refresh proposals never list the dilutor they are replacing as a candidate. The validation check catches self-replacement before write.
9. New-article cadence for any site stays inside the configured `[min, max]` day band relative to the prior post. The validation check catches band violations before write.
10. Dry-run mode produces identical proposed JSON to the wet-run, prints it to stdout, and writes no files.
11. Sites in drip state `paused` or `halted` receive an explicitly-typed empty plan; sites in `archived` are skipped entirely; sites in `pending` or `active` receive full plans.
12. The five cross-leaf coordination asks (Leaves 1, 2, 5, 9, 13) are filed under each leaf's Review Addendum during implementation. They are not assumed pre-existing.
13. The `cadence-defaults.json` cites at least 3 published case studies on minisite maintenance per band, with sources recorded in the implementation log. Any deviation from the seed's `[14, 30]` new-article band is justified by the citations.
14. The fixture-based smoke suite in Workstream E passes end-to-end on both Windows and POSIX (atomic-rename works on both).
15. The status report (Leaf 13) successfully consumes a `drip-suggestions.json` produced by this engine in the integration test (filed as a separate verification task on Leaf 13's plan).

## Done Means

This planning phase is done when:

- Both consultant files (`planning/codex.md` and `planning/claude.md`) contain substantive independent positions.
- Both consultant files contain substantive `## Rebuttal Addendum` sections that respond to the peer's independent position.
- The 11 Decision Framing forks are explicitly resolved by either a synthesis judgment in `plan.md` or an explicit "deferred to implementation" note with the deferral reason.
- The cross-leaf coordination asks list (Leaves 1, 2, 5, 9, 13) is locked into the synthesized plan, ready for the implementation phase to file.
- The handoff bundle for `meta-create-skill` is locked: name, description, output-type, process-steps, validation-checks, and the full ordered subroutine list.
- The issue root advances from `P-draft-...` to `P-synth-...` once the substantive-consultant rule is satisfied.

The leaf is implementation-done when all 15 acceptance criteria pass and the integration test on Leaf 13 confirms downstream consumption.

## Review Addendum

### Coordination ask from admin-pbn-network-teardown on 2026-05-09

Tear-down needs the drip cadence engine to refuse new maintenance suggestions for networks that are being retired or already archived.

```diff
+ Before emitting any drip suggestion, read network ledger.tear_down_state.
+ Refuse with a structured halt when tear_down_state is:
+   stage_1_running | cooldown | stage_2_running | stage_2_failed | archived
+ Emit an explicitly empty plan only for aborted networks after operator recovery is documented.
+ Include the halt code DRIP_REFUSED_NETWORK_TEARING_DOWN.
+ Do not write drip-suggestions.json, drip-schedule.json, or drip-cadence.log.jsonl on refusal.
```

Verification check: fixture ledgers in `cooldown`, `stage_2_failed`, and `archived` states produce `DRIP_REFUSED_NETWORK_TEARING_DOWN` and leave maintenance artifacts unchanged.

Requester commitment: `admin-pbn-network-teardown` Tier 2 smoke will assert the drip refusal contract shape is present before D-merge, or record an operator-accepted fixture substitution rationale.

## Addendum Log

- Leaf 15/17 planning brief authored from the satellite-network seed (lines 353-363 + 570-579) with framework Skill Creation Standard built in from the start: `meta-create-skill` route, Creation Path section, recognized-partition subroutine tree, implementation-phase 7-step contract.
- Cross-leaf coordination asks identified up-front for Leaves 1 (config + ledger schema additions), 2 (voice-drift seed compatibility table), 5 (dilutor verification re-entry), 9 (future drip-output audit extension), and 13 (risk-register rule registration).
- Skill name remains provisional (`write-pbn-drip-cadence`) pending consultant input on `write-` vs `arch-` prefix and on whether to split into a calendar engine plus a content suggestion engine.
- Determinism is locked as byte-for-byte; the canonical-form serializer is on the implementation checklist.
- Frozen-clock argument is mandatory; the engine never reads `Date.now()` at runtime.
