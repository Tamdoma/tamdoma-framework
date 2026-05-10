# Position

This is Claude's independent planning position for `write-pbn-drip-cadence` (Leaf 15), drafted against the scope-corrected `planning/plan.md` (post-2026-05-09 user correction). Codex's planning position has not been read.

The scope-corrected brief is sound. Dropping cross-site interlinking, voice-drift rotation, and byte-for-byte determinism is the right call once the user clarified that satellite sites are never linked to each other and that this engine is an *ideation tool* rather than a deterministic publishing planner. The five-class structure (new-article topics, refresh-without-rewrite, within-site internal linking, outbound-authority linking, dilutor refresh) is the natural decomposition for a per-site quarterly ideation engine, and the per-site independence collapses the architecture cleanly.

My core stance: **back the brief's defaults on 8 of the 10 Decision Framing forks, refine 2, flag 5 implicit risks, and reject "simpler alternatives" because the brief is already well-trimmed for the user's scope correction**. The dominant risk is not in the design — it's in the upstream contracts (page inventory schema, persona schema versioning, approved-pool curation responsibility) that this engine inherits from peer leaves and trusts at preflight. Make those inheritance points explicit, and the engine becomes a thin, predictable consumer of well-defined inputs.

The strongest single decision the brief already makes is the **no-satellite-sibling-targeting invariant backed by the per-network site-domain list** (Findings #4). That is the contractual expression of "sites in the satellite network are never interlinked," and it has to be enforced by Leaf 1's network-config schema, not by operator vigilance on the banned-domain list. Synthesis should keep that wiring exactly as designed.

# Recommended Direction

## Fork-by-fork position on Decision Framing

The brief lists 10 forks open for consultant input. I take an explicit position on each.

**Fork 1 — Internal-linking suggestion granularity.** **Back the default: per-page with per-quarter cap.** Per-cluster requires a topic-clustering pass that is not in scope and would require a sibling skill to maintain. Per-page is directly actionable for the operator and trivially capped. Hybrid is over-engineering for v1 — defer to a future Leaf-9 audit extension if cluster-level patterns become useful.

**Fork 2 — Outbound-authority pool sourcing.** **Back the default: operator-curated static list only for v1.** Auto-discovery as a sibling skill that *feeds* this engine is the right v2 architecture (Findings #10 already names this). Mixing curation into v1 muddles the engine's "no live web discovery" boundary. The pool is an input contract, not an engine output.

**Fork 3 — Anchor text generation.** **Back the default: LLM-generated.** Once LLM ideation is permitted in the mapping path, deterministic anchor templates would be inconsistent with the engine's posture. LLM-generated anchors annotated with `model_used` and `prompt_template_version` give the operator the same provenance trail as the topic and link-target ideation.

**Fork 4 — Internal-link recency exclusion window.** **Refine: 6 months as the default, but make it per-network-overridable in `cadence-defaults.json`.** A static 6-month default is too rigid for networks with very different publication cadences. Add a `internal_link_recency_window_days: 180` band to `data/cadence-defaults.json` with the standard `source_notes` / `source_urls` / `calibration_rationale` fields, and let per-network config override it. This is a one-line addition that preserves the user's "best-effort, no guarantee" posture while allowing operator tuning.

**Fork 5 — Per-quarter output caps.** **Back the default: hard caps that hard-fail on overflow.** Soft caps invite drift. The status report (Leaf 13) consumes `drip-suggestions.json` and renders it directly; an unbounded artifact breaks the report's per-section affordances. Hard fails are the right signal.

**Fork 6 — Audit log granularity.** **Back the default: one entry per run with per-site sub-array.** A single chronological JSONL file across the network is operator-friendly. One-per-site would multiply log files and complicate cross-site analysis (e.g., "did all sites complete this quarter?"). The sub-array shape preserves per-site granularity inside one file.

**Fork 7 — Persona changes mid-quarter.** **Refine: re-run on the new persona, but specify the detection mechanism.** The wrapper detects persona change by hashing the persona file content and comparing against the hash recorded in the last audit log entry for that site. If the hashes differ, the wrapper forces a fresh run regardless of `drip_last_run_ts`. This makes the "wrapper detects persona changes and forces a fresh run" behavior concrete instead of leaving it to implementation interpretation. Add `persona_content_hash` to the audit log entry shape.

**Fork 8 — Dilutor and authority pool overlap.** **Back the default: pools are independent; overlap is allowed.** Dilutor and authority targets serve different selection logic (dilutor swaps an aging placeholder; authority adds a new outbound link). A domain can legitimately appear in both pools. Disallowing overlap would force the operator to maintain a partition rule that adds nothing.

**Fork 9 — Quarter detection alignment.** **Back the default: rolling-quarter (90 days from last run per site).** Site launches are staggered; calendar-quarter alignment would synchronize ideation runs artificially across sites that launched at different times. Rolling-quarter respects each site's lifecycle.

**Fork 10 — Operator approval gate inside the wrapper.** **Back the default: print summary, require explicit `--apply` flag for ledger-patch application.** This preserves the dry-run-then-confirm workflow the operator needs for a quarterly cadence. Auto-apply on every invocation would silently mutate ledger state, making rollback expensive.

## Validation invariants are correctly specified

The 7 invariants in the handoff bundle are the right set. The no-satellite-sibling-targeting invariant deserves special mention: it must check against the per-network site-domain list in `pbn-network-config.schema.json`, not against the banned-domain list. This is because the banned list is operator-curated (potentially stale) while the site-domain list is derived from network config (always fresh). The brief Findings #4 calls this out correctly; synthesis should preserve the wiring.

## Coordination ask routing matches the framework's actual ownership graph

Five asks (Leaves 1, 5, 9, 13, 16) is the right surface. Leaf 1 is the heaviest because it owns four schema additions; the other four are single-item asks. The pre-emptive-filing rule (file under Review Addendum if a peer is at `C-ready` or `D-merge`) is the standard escape hatch and should stay.

## Skill creation through `meta-create-skill`

Non-negotiable per the Skill Creation Standard. The handoff bundle is already locked in the brief (40-80 word description, 19 subroutines under recognized partitions, 7 validation checks, 6-step process). No alternative.

# Risks

These are planning-level risks the brief leaves implicit. Severity-ordered.

1. **Severity high — Page inventory drift.** The engine reads the per-site page inventory at preflight via `prep/load-page-inventory`. The brief does not specify what artifact provides this inventory or how fresh it must be. If the inventory is stale (a page was added but not registered, or removed pages remain listed), `mapping/suggest-internal-linking` generates suggestions against an incomplete or wrong graph. **Mitigation**: filing this as part of the Leaf 1 coordination ask — pin the per-site page-inventory artifact path (e.g., `<network>/sites/<site_id>/04-content/page-inventory.json`), pin the schema, and require a `last_synced_at` field that preflight warns on if older than a configurable threshold (default 30 days).

2. **Severity high — Persona schema versioning.** The engine annotates every suggestion with `persona_id`. If the persona schema (owned by Leaf 4 or its successor) evolves between runs, downstream consumers may fail to interpret old vs new suggestions. **Mitigation**: add `persona_schema_version` alongside `persona_id` in the artifact provenance fields. The schema version travels with each suggestion so the future drafting skill can reject incompatible suggestions explicitly rather than mis-render them.

3. **Severity medium — Approved-pool curation responsibility is ambient.** The brief notes the operator (or future curation skill) maintains the per-network banned-domain list and approved-authority pool, but doesn't pin the curation cadence or accountability contract. Without that, the pool quietly goes stale and the engine emits suggestions against an outdated authority surface. **Mitigation**: `kit/quickref.md` documents the curation cadence (e.g., review pools quarterly alongside drip runs), and the audit log records the pool's `last_curated_at` timestamp so the operator can see staleness inline with each run summary.

4. **Severity medium — Network-config schema versioning.** Leaf 1 owns `pbn-network-config.schema.json`. If Leaf 1 introduces breaking changes after this skill ships (e.g., renames `drip_cadence` to `cadence_block`), this skill's preflight fails silently or, worse, picks up the wrong field. **Mitigation**: this skill's `cadence-defaults.json` records the minimum compatible network-config schema version; preflight refuses to run if the network config's declared schema version is below that minimum. Filed as part of the Leaf 1 coordination ask.

5. **Severity medium — `prompt_template_version` drift across runs without a versioning contract.** The audit log records the prompt template version, but if the template itself evolves silently (someone edits the template inline without bumping the version), every audit entry shows the same version while the actual prompts diverge. **Mitigation**: the prompt templates live in `kit/prompt-templates/<class>.md` (or similar). Each template file's first line declares its version. The engine reads the version from the file header at runtime. A pre-commit hook (or `framework:verify` extension) refuses to commit a template change without a version bump. This is a one-time hook addition, not a per-run cost.

6. **Severity medium — Suggestion provenance does not survive across the engine → drafting-skill handoff.** The five suggestion classes flow downstream into the future `write-pbn-drip-content` skill, which will draft articles or apply link swaps from these suggestions. If the drafting skill reads only the suggestion text and drops the `model_used` / `prompt_template_version` / `persona_id` provenance, the drafted output loses traceability. **Mitigation**: this is a forward-looking risk for the future drafting skill; the synthesized planning brief should record an explicit handoff contract requiring the drafting skill to preserve provenance fields end-to-end.

7. **Severity low — `09-maintenance/` folder enum collision with existing per-site folders.** Leaf 1's enum may already allocate `09-` to something else. **Mitigation**: the implementation phase Pre-Slice already covers this (read the enum, rename if taken). No planning-phase fix needed.

8. **Severity low — Two-axis classifier cross-product completeness.** The brief enumerates the cells covered (`live + (pending | active)`, `live + paused`, `halted`, `tearing_down | archived | aborted`, `drip_state = archived`) but doesn't enumerate the full Cartesian product to confirm every cell has a documented behavior. **Mitigation**: synthesis should add an explicit table mapping every `(current_state, drip_state)` pair to its documented output mode (full / typed-empty / typed-archived / skipped) so no cell falls through unhandled.

# Simpler Alternative

I considered three simpler alternatives and explicitly reject all three:

**Alternative A — Drop outbound-authority linking from v1; keep four classes.** Rationale: outbound-authority is the only class requiring a coordination ask with Leaf 1 specifically for the approved-authority-pool location convention; deferring it would simplify Leaf 1's ask and drop one mapping subroutine plus one schema file. **Reject because**: the user explicitly added this class in the scope correction. Dropping it re-litigates the user's decision. Not the consultant's call.

**Alternative B — Collapse `phases/per-network` and `phases/per-site` into one orchestrator.** Rationale: with cross-site coupling removed, the orchestrator is effectively a `for site in sites: process(site)` loop; two phases is over-partitioning. **Reject because**: the partition serves a different purpose now — `phases/per-site` is the unit that `phases/dry-run` reroutes through without writing artifacts, and `phases/per-network` owns the audit log append. Collapsing them would force `dry-run` to fork the orchestration logic. The two-phase split is the right shape.

**Alternative C — Skip the prior-internal-link recency map; let internal-linking emit duplicates across quarters.** Rationale: drops one element from `prep/load-drip-history` and simplifies `mapping/suggest-internal-linking`. **Reject because**: the brief Findings #9 explicitly says internal-link saturation needs a per-source recency check. Without it, the same target gets re-suggested from the same source every quarter forever, and the engine's ideation value degrades over time. Cheap to build, high operational value.

The brief is already trimmed by the user's scope correction (cross-site interlinking gone, voice-drift gone, byte-for-byte determinism gone, calendar-collision rule gone, `--replay` mode gone, canonical-JSON serializer gone). What remains is the minimum needed to deliver per-site quarterly ideation. There is no further simplification that materially improves cost-to-value in v1 without dropping a user-requested feature.

# Checklist

Planning-grade items synthesis should resolve or carry forward.

## Decision Framing forks (10 — explicit positions above)

- [x] Fork 1 — Internal-linking granularity: per-page with per-quarter cap. **Back default.**
- [x] Fork 2 — Outbound-authority pool sourcing v1: operator-curated only. **Back default.**
- [x] Fork 3 — Anchor text generation: LLM-generated. **Back default.**
- [x] Fork 4 — Internal-link recency window: 6 months default, per-network-overridable. **Refine.**
- [x] Fork 5 — Per-quarter output caps: hard. **Back default.**
- [x] Fork 6 — Audit log granularity: one entry per run with per-site sub-array. **Back default.**
- [x] Fork 7 — Persona changes mid-quarter: re-run on new persona; detect via `persona_content_hash` in audit log. **Refine.**
- [x] Fork 8 — Pool overlap: independent, overlap allowed. **Back default.**
- [x] Fork 9 — Quarter detection: rolling-quarter. **Back default.**
- [x] Fork 10 — Operator approval gate: print summary, require `--apply`. **Back default.**

## Risk mitigations to integrate into synthesis

- [ ] Page inventory artifact path + schema + `last_synced_at` field added to Leaf 1 coordination ask.
- [ ] `persona_schema_version` added to artifact provenance fields alongside `persona_id`.
- [ ] Pool curation cadence documented in `kit/quickref.md`; `last_curated_at` timestamp recorded in audit log per pool.
- [ ] `cadence-defaults.json` records minimum compatible network-config schema version; preflight refuses to run on lower version.
- [ ] Prompt templates live in `kit/prompt-templates/<class>.md` with versioned headers; `framework:verify` extension refuses commits that change a template without bumping the version.
- [ ] Forward-looking handoff contract recorded: future `write-pbn-drip-content` skill must preserve provenance fields end-to-end.
- [ ] Explicit `(current_state, drip_state)` cross-product table added to brief, mapping every cell to its documented output mode.

## Brief-level hygiene

- [ ] Internal-link recency window added as a band in `data/cadence-defaults.json` with the standard structured citation fields.
- [ ] `internal_link_recency_window_days` added to per-network override surface.
- [ ] `persona_content_hash` added to audit log entry shape.
- [ ] Prompt-template versioning hook scoped (one-time addition; not a per-run cost).
- [ ] No additional subroutines proposed — the locked 19-subroutine list is correct.
- [ ] No additional validation invariants proposed — the locked 7-invariant list is correct.

## Issue state hygiene

- [ ] Issue root remains `P-draft-drip-content-cadence` until both planning consultant files have substantive positions plus substantive rebuttal addendums.
- [ ] Implementation plan (already synthesized speculatively) is rewritten only if planning synthesis materially changes the canonical ask list or handoff bundle. Current implementation plan's assumptions are consistent with this independent position; synthesis is unlikely to invalidate it.

## Rebuttal Addendum

This addendum responds only to Codex's independent planning position in `planning/codex.md`. Codex's rebuttal addendum is still pending and was not read.

The two positions converge on the substantive shape of the corrected brief: per-site quarterly ideation engine, five suggestion classes intact, no cross-site hyperlinks ever, engine/wrapper separation with `--apply` gating ledger mutation, meta-create-skill as the only creation path, hard validation for dangerous outputs, five coordination asks against Leaves 1, 5, 9, 13, 16. Both positions also drop the same superseded features (canonical JSON, replay mode, calendar collision, voice-drift, byte-for-byte determinism). That convergence is locked for synthesis.

Both positions back the default on **Forks 2, 3, 5, 6, 8, 9, 10** — that's seven forks closed by convergence with no further debate needed.

### Where Codex's position adds value and I should integrate

**1. Approved-authority pool schema needs evidence and curation metadata fields.** Codex calls for `data/approved-authority-pool.schema.json` to require source URL, topic category, authority rationale, and last-curated timestamp per pool entry. My Risk #3 (approved-pool curation responsibility) flagged the curation cadence problem but stopped at "document in `kit/quickref.md`" and "record `last_curated_at` in the audit log." Codex's fix is stronger because it puts the evidence requirement in the *schema itself*, where preflight enforcement catches the failure mode at runtime instead of relying on operator vigilance. **Adopting**: synthesis bakes evidence fields into the pool schema. Pool entries without source URL or authority rationale fail preflight. The `last_curated_at` timestamp becomes a per-pool field surfaced in the audit log run summary.

**2. Planning brief should call out fixture / prompt-manipulation hooks for validation-path tests.** Codex's Risk #2 is right that LLM ideation makes tests flaky if the seam is vague. The implementation phase already resolved this with Pattern C (fixture replay default + opt-in live-LLM suite), but the planning brief itself doesn't mention the test seam requirement. That leaves a gap where future implementation drift could quietly skip the seam. **Adopting**: synthesis adds a planning-brief-level note that "validation-path tests must use fixture providers or prompt-manipulation hooks to force every invariant violation case (sibling-domain, self-target, self-replacement, cap-overflow, banned-domain) deterministically, regardless of the production LLM ideation path." This is the planning-level expression of what the implementation phase locked as Pattern C.

**3. Citation requirement scoped to static sidecar only.** Codex's Risk #6 flags that the "at least three published case studies per band" requirement could turn into live research or runtime behavior. **Adopting**: synthesis explicitly states that citations live in `data/cadence-defaults.sources.md` as static documentation only. The engine never reads the sidecar at runtime; it only reads the structured `source_notes` / `source_urls` / `calibration_rationale` fields in `data/cadence-defaults.json`. No live citation lookup, no runtime web fetch.

### Where I should refine my position based on Codex's framing

**4. Fork 1 — Internal-linking granularity: concede Codex's framing.** I said "per-page with per-quarter cap (back default); hybrid is over-engineering." Codex says "hybrid selection, per-page output." On reread, Codex's framing is more precise — it permits cluster-aware selection logic internally without committing the artifact contract to a cluster shape. The user-visible output is identical (per-page suggestions), but the LLM gets more context for balanced topic distribution. There is no implementation cost to Codex's framing because the brief's existing handoff bullet already says "LLM ideation against persona + page-inventory + prior-suggestion-history context" — cluster awareness is naturally part of "page-inventory context" if topic tags are present. **Conceding**: synthesis adopts "hybrid selection, per-page output." Implementation may use topic-cluster awareness in the selection logic; the output contract stays per-page.

**5. Fork 7 — Persona-change detection: concede mechanism convergence with refinement.** Codex says "if persona identity or material persona fields change, the wrapper should treat the site as due and record the trigger reason." I said `persona_content_hash` comparison with the last audit log entry. The mechanisms are compatible. **Refining**: synthesis adopts both — the wrapper computes a content hash and compares, AND the audit log records a `trigger_reason` field naming what triggered the rerun (`scheduled_quarterly`, `persona_content_changed`, `force_flag`, `manual_invocation`). The hash is the detector; `trigger_reason` is the operator-readable provenance.

### Where my position adds value Codex did not surface

These four planning-level risks remain in my position because Codex's rebuttal didn't address them. Synthesis should preserve them:

**6. Page inventory drift (my Risk #1).** Codex's checklist mentions fixture coverage of the eligibility cross-product but doesn't surface the page-inventory artifact freshness as a planning-level concern. The engine reads per-site page inventory at preflight; if the inventory is stale, internal-linking suggestions are generated against an incomplete or wrong graph. The Leaf 1 coordination ask should pin the page-inventory artifact path, schema, and require a `last_synced_at` field that preflight warns on if older than a configurable threshold (default 30 days). **Defending**: this is a real upstream-contract risk that planning synthesis must record so implementation files it as part of the Leaf 1 ask, not discover it mid-Slice-4.

**7. Persona schema versioning (my Risk #2).** Codex's Fork 7 covers persona *content* changes within one schema version, but not what happens when the persona schema *itself* evolves between runs (e.g., Leaf 4 renames a persona field, adds required fields, or changes enum values). Without `persona_schema_version` alongside `persona_id` in the artifact provenance, downstream consumers cannot reject incompatible suggestions explicitly. **Defending**: synthesis adds `persona_schema_version` to `data/drip-suggestions.schema.json` provenance fields. The future drafting skill reads the version and rejects suggestions whose schema it does not understand.

**8. Prompt template versioning hook (my Risk #5).** Codex's Risk #2 covers test-seam fixtures but does not address the silent-template-drift case: someone edits a prompt template inline without bumping the version, and every audit log entry afterward records the same version while the prompts have actually changed. The audit log loses traceability. **Defending**: synthesis records that prompt templates live in `kit/prompt-templates/<class>.md` with versioned headers, and a `framework:verify` extension refuses commits that change a template without bumping the version. This is a one-time hook addition, not a per-run cost.

**9. Suggestion provenance survival across the engine → drafting-skill handoff (my Risk #6).** Forward-looking but real. Codex's checklist verifies provenance fields *are emitted* by this engine but says nothing about whether the future `write-pbn-drip-content` skill must preserve them when drafting articles or applying link swaps. **Defending**: synthesis records an explicit forward-looking handoff contract — the future drafting skill MUST preserve `model_used`, `prompt_template_version`, `persona_id`, and `persona_schema_version` end-to-end in any artifact it emits from this engine's output. This becomes a contract the drafting-skill leaf inherits.

### Codex's Simpler Alternative is more practical than mine — record as documented fallback

I rejected three simpler alternatives on principle (drops user-requested feature, etc.). Codex's Simpler Alternative — ship a v0.5 with three classes (new articles, refresh-without-rewrite, internal linking) and emit typed empty arrays with explicit `not_generated_reason: "v0.5_scope_reduction"` for outbound-authority and dilutor-refresh — is genuinely more practical because it provides a graceful fallback if Leaf 1 coordination on approved pools is blocked, without permanently dropping the user-requested classes. **Adopting as documented fallback only**: synthesis records this as an explicit `## Documented Fallback` paragraph in the brief, available if Leaf 1 coordination drags or if approved-pool curation cannot be staffed in time. It is NOT the default — the default remains five classes shipped together. The fallback exists as a known graceful-degradation path, not a recommended scope reduction.

### Net effect on synthesis after this rebuttal

Synthesis should produce a planning brief that:

- locks the **seven convergent fork resolutions** (Forks 2, 3, 5, 6, 8, 9, 10) without further debate
- adopts **"hybrid selection, per-page output"** for Fork 1
- adopts **content hash detection + `trigger_reason` audit field** for Fork 7
- bakes **evidence fields (source URL, topic category, authority rationale, last-curated timestamp)** into `data/approved-authority-pool.schema.json` as a schema-level requirement
- records the **fixture/prompt-manipulation test seam mandate** at planning level so implementation cannot drop it
- scopes the **citation requirement to static sidecar only** (no runtime citation lookup)
- preserves **page inventory freshness** as part of the Leaf 1 coordination ask
- preserves **`persona_schema_version`** in artifact provenance
- preserves **prompt-template versioning hook** as a `framework:verify` extension
- preserves **forward-looking handoff contract** for drafting-skill provenance preservation
- records **Codex's three-class v0.5 fallback** as a documented graceful-degradation path, not the default

No fork in this rebuttal requires user choice. Synthesis can proceed once Codex's rebuttal addendum lands and confirms or contests these integrations.

### Second-round rebuttal — response to Codex's rebuttal addendum

The user explicitly opted in for a deeper debate. This second round responds only to Codex's five "Where I would modify Claude's position" points. The five "Where I agree outright" points (Leaf 1 page-inventory contract, persona schema versioning, pool freshness metadata, two-axis classifier explicit table, persona-change detection mechanism with both `persona_content_hash` and `persona_schema_version` in audit log) are convergences locked for synthesis with no further debate needed.

The disagreement surface in this round is small. Four of Codex's five modify points are tightening refinements I accept. The fifth is a convergence Codex re-states with a useful phrasing tweak.

**Modify #1 — "Per-page output, cluster-aware selection allowed."** Full concede with adoption of the explicit guardrail. My first-round rebuttal already conceded Codex's "hybrid selection, per-page output" framing. Codex's second-round phrasing sharpens it further: implementation may use topic tags to diversify selection, but **must not add a cluster-plan artifact**. That guardrail prevents a future implementer from sneaking a cluster-level output schema into the artifact under the banner of "hybrid." Synthesis records the explicit "no cluster-plan artifact shape" rule alongside the per-page output contract.

**Modify #2 — "Prompt-template versioning should be enforced locally before becoming framework-wide."** Full concede. Codex is straightforwardly right: my `framework:verify` extension proposal would silently add a framework-wide commit gate from a per-skill leaf. That is the same scope-creep pattern Codex correctly flagged on `verify-skill-shape.ts` during the implementation phase debate, and the same fix applies. The right scope is skill-local: prompt templates live in `.claude/skills/write-pbn-drip-cadence/kit/prompt-templates/<class>.md` with versioned headers, and a skill-local verifier (run as part of skill-local tests, not as a framework-wide commit hook) refuses skill-internal commits that change a template without bumping the version. Promoting the verifier to framework-wide remains a future coordination ask if and when the implementation phase names an owner. Synthesis adopts the skill-local scope.

**Modify #3 — "Do not add warnings where the plan promises hard preflight behavior."** Concede with refinement. Codex is right that my "preflight warns if older than 30 days" undercuts the planning brief's hard-preflight posture. The same logic that justifies hard caps on per-quarter output (Fork 5: soft caps invite drift) applies to stale page inventory: warnings invite operators to ignore the signal. **Refining**: stale page inventory is a **hard preflight error by default**, but the wrapper accepts an explicit `--accept-stale-inventory` operator-override flag for emergency runs. Same flag shape as `--apply` and `--force` — explicit operator opt-in, no silent fallback. The override is recorded in the audit log so stale-inventory runs are traceable. Synthesis adopts hard-fail-with-explicit-override.

**Modify #4 — "Network-config schema compatibility is a Leaf 1 contract, not a new local version regime."** Full concede. My proposed "minimum compatible network-config schema version recorded in `cadence-defaults.json`" was inventing parallel versioning logic that should live in Leaf 1's schema itself (via JSON Schema `$id` / `$schema` versioning). If Leaf 1 already exposes schema versioning, this leaf consumes it. If Leaf 1 does not, that is a coordination ask filed against Leaf 1, not a workaround in this leaf's code. Synthesis updates the Leaf 1 coordination ask language: *"this leaf consumes Leaf 1's declared network-config schema version when available; otherwise relies on JSON Schema validation at preflight, and files a follow-up ask against Leaf 1 if version compatibility becomes ambiguous."* No parallel version regime in this leaf.

**Modify #5 — "The simpler alternative should remain documented as a blocked fallback."** Convergence with phrasing refinement. We already converged in my first-round rebuttal: "Adopting as documented fallback only ... It is NOT the default." Codex's second-round refinement is the activation condition — the fallback requires an explicit `Status: Blocked / Blocked by: <approved-pool coordination> / Unblocks when: <pools available>` block in the implementation plan to activate. Without that explicit blocked-status trigger, the fallback is dormant. Synthesis records the activation condition: the v0.5 three-class fallback is *only* available when the implementation plan carries an active `Status: Blocked` entry naming approved-pool coordination as the blocker. Otherwise the default five-class ship is non-negotiable.

### Net effect on synthesis after this second round

Four full concessions and one convergence-with-phrasing-refinement. No new forks. No user choice required. The combined integrations from this rebuttal round and the second round produce a planning brief that:

- adopts **"hybrid selection, per-page output, no cluster-plan artifact"** for Fork 1
- adopts **`persona_content_hash` + `persona_schema_version` + `trigger_reason`** for Fork 7
- bakes **evidence and curation metadata fields** into `data/approved-authority-pool.schema.json`
- records the **fixture/prompt-manipulation test seam mandate** at planning level
- scopes **citations to static sidecar only**
- pins **page-inventory artifact path, schema, and freshness contract** as part of the Leaf 1 coordination ask
- declares **stale page inventory as hard preflight failure** with an explicit `--accept-stale-inventory` wrapper override and audit-log trace
- scopes **prompt-template versioning enforcement to skill-local** verification only
- consumes **Leaf 1's network-config schema version when available**, no parallel version regime
- preserves **forward-looking handoff contract** for drafting-skill provenance preservation
- records **Codex's three-class v0.5 fallback** as a documented graceful-degradation path activated only by an explicit `Status: Blocked` entry in the implementation plan

Synthesis is ready. No escalation needed.

## Addendum Log

- 2026-05-09: Independent planning position, rebuttal addendum, and second-round rebuttal-of-rebuttal written against the original brief (cross-site interlinking, voice-drift rotation, byte-for-byte determinism). All three are preserved in git history but no longer canonical.
- 2026-05-09: User scope correction received (no cross-site interlinking, no voice-drift, no byte-for-byte determinism, add outbound-authority linking). Plan rewritten. Consultant file reset to pending state. Independent position must be redrafted from the new `planning/plan.md`.
- 2026-05-09: Fresh independent planning position written against scope-corrected brief. 8 forks back default, 2 forks refine (Fork 4 per-network override, Fork 7 persona-content-hash detection mechanism). 8 risks flagged severity-ordered (top: page inventory drift, persona schema versioning). Three simpler alternatives explicitly considered and rejected. Codex's planning position not read — required rebuttal pass remains.
- 2026-05-09: Claude rebuttal addendum written against Codex's independent planning position. Strong convergence on 7 of 10 forks. Three Codex points integrated (pool schema evidence fields, fixture/prompt-manipulation test seam at planning level, citation-as-sidecar-only scoping). Two refinements conceded (Fork 1 framing "hybrid selection, per-page output", Fork 7 content hash + `trigger_reason` audit field). Four of my Risks defended as Codex did not surface them (page inventory drift, persona schema versioning, prompt-template versioning hook, drafting-skill provenance preservation). Codex's three-class v0.5 simpler alternative recorded as documented fallback (not default). No user choice required.
- 2026-05-09: Second-round rebuttal-of-rebuttal written at user's explicit deeper-debate opt-in. Codex's five "Where I agree outright" points (page-inventory contract on Leaf 1, persona schema versioning, pool freshness metadata, two-axis classifier explicit table, persona-content-hash detection mechanism) lock as convergences. Four full concessions to Codex's modify points (cluster-plan artifact prohibition added to Fork 1; prompt-template verification scoped skill-local instead of `framework:verify` extension; stale page inventory becomes hard preflight failure with `--accept-stale-inventory` wrapper override; network-config schema compatibility consumed from Leaf 1 instead of inventing parallel version regime). One convergence with phrasing refinement (v0.5 fallback requires explicit `Status: Blocked` entry to activate). No new forks; no user choice required.
