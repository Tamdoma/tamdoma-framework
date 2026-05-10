# Position

The scope-corrected planning brief is directionally right and should replace the pre-correction plan outright. The new target is no longer a deterministic cross-site schedule engine. It is a per-site quarterly ideation engine that emits reviewable maintenance suggestions, keeps every satellite site independent, permits LLM ideation, and uses validation plus auditability instead of byte-for-byte replay as the safety model.

I read Claude's prior addendum as user-requested context, but most of its concrete corrections were tied to the superseded brief. The parts worth carrying forward are process discipline rather than old feature shape: generate the new skill through `meta-create-skill`, keep cross-leaf changes as coordination asks, make the wrapper thin and explicit, use hard validation for dangerous outputs, and include Leaf 16 tear-down awareness for the new `09-maintenance/` folder. The parts that should stay discarded are canonical JSON, replay mode, push-forward calendar collision handling, cross-site pairing fairness, and voice-drift compatibility tables.

The corrected plan's strongest choice is the separation between engine and wrapper. The engine should read network inputs, generate per-site suggestions, validate them, write only `09-maintenance/drip-suggestions.json` plus the network audit log, and emit a proposed ledger patch. The wrapper alone decides cadence and mutates `drip_state` / `drip_last_run_ts`, only with an explicit `--apply`.

I would synthesize the planning decision with the current five suggestion classes intact:

1. New-article ideas.
2. Refresh-without-rewrite ideas.
3. Within-site internal linking ideas.
4. Outbound external authority linking ideas.
5. Dilutor-refresh ideas.

The plan should be clear that "internal linking" means source and target pages on the same site. Any suggestion that links one satellite-network site to another is a hard validation failure, not a soft warning.

# Recommended Direction

Adopt the corrected plan with these fork resolutions:

1. **Internal-linking granularity: hybrid, with per-page output.** The artifact should emit concrete page-to-page suggestions because the status report and future drafting skill need actionable source/target pairs. The selection logic can use topic clusters internally to avoid over-serving one page cluster, but the output contract should stay per-page.

2. **Outbound-authority pool sourcing for v1: operator-curated only.** The engine should not perform live discovery or rely on a sibling auto-discovery skill for v1. A future authority-curation skill can feed the same pool schema later without changing this engine's contract.

3. **Anchor text generation: LLM-generated, schema-validated.** Given the corrected "best-effort reproducibility" posture, LLM anchor options are acceptable and better aligned with persona-aware ideation than templates. Validation should enforce structure, self-target rules, banned domains, and sibling-domain exclusions; it should not pretend anchor prose is deterministic.

4. **Internal-link recency window: 6 months by default.** Three months is too short for slow-moving satellite sites, and 12 months risks starving the pool on small sites. Six months is the practical middle.

5. **Per-quarter caps: hard caps.** The engine should fail before write when a class exceeds configured caps. Soft caps create a status-report artifact that looks valid while already violating operator expectations.

6. **Audit log granularity: one network-level JSONL entry per run.** Put per-site arrays inside the entry. This gives the operator one chronological file without scattering audit state across every site.

7. **Persona changes mid-quarter: wrapper-triggered rerun.** If persona identity or material persona fields change, the wrapper should treat the site as due and record the trigger reason. Pinning to the old persona would produce suggestions that are stale by construction.

8. **Dilutor and authority pool overlap: allowed by domain.** The pools are different roles, not mutually exclusive trust classes. Validation should still reject banned domains, sibling domains, and self-replacement.

9. **Quarter detection: rolling 90-day cadence per site.** Calendar quarters create artificial clustering for staggered site launches. Rolling cadence matches the ledger's per-site state model.

10. **Wrapper approval gate: require explicit `--apply`.** The wrapper may print a summary by default, but ledger mutation should happen only when the operator passes an explicit apply flag. The engine itself never mutates the ledger.

I would keep the handoff bundle mostly as written, but make four synthesis edits:

1. Say "hybrid selection, per-page output" for internal linking so implementers do not build a cluster-only artifact.
2. Require fixture or prompt-manipulation hooks for LLM validation tests. The plan already drops byte identity, but tests still need controlled invalid suggestions.
3. Make the approved-authority pool schema carry enough evidence fields for operator review, such as source URL, topic category, authority rationale, and last-curated timestamp.
4. Keep Claude's useful process warning explicit: no cross-leaf schema or status-report changes are silently edited from this leaf. They are coordination asks unless the implementation plan later names a permitted owner handoff.

# Risks

1. **The old brief can leak back into implementation.** The previous reasoning had calendar grids, replay, canonical JSON, cross-site interlinking, and voice drift. Smallest fix: keep the absence checks in Workstream A and acceptance criteria, and make synthesis state that those features are intentionally removed.

2. **LLM ideation can make tests flaky if the seam is vague.** The plan permits LLM output, but validation tests still need repeatable bad and good examples. Smallest fix: require fixture providers or prompt-manipulation hooks that can force sibling-domain, self-target, self-replacement, cap-overflow, and banned-domain violations.

3. **Approved authority pools can become a quality bottleneck.** Operator-curated pools are the right v1 choice, but a thin schema could allow low-quality or stale targets. Smallest fix: require evidence and curation metadata in `data/approved-authority-pool.schema.json` and surface stale-pool errors in preflight.

4. **Status report integration may still expect the earlier mixed suggestion shape.** Leaf 13 needs to render five per-site sections, not cross-site interlinking or calendar content. Smallest fix: file the Leaf 13 coordination ask from this corrected plan and include a fixture produced by this engine in the status-report integration test.

5. **The wrapper can accidentally become the real engine.** Cadence detection and ledger patch application belong in the wrapper, but suggestion generation, validation, and audit emission belong in the generated skill. Smallest fix: implementation tests should prove the engine writes only its allowed artifacts, and wrapper tests should prove ledger mutation requires `--apply`.

6. **The citation requirement for cadence defaults may expand the leaf.** The plan asks for at least three published case studies per band. That is useful for calibration, but implementation should not turn this into live research or runtime behavior. Smallest fix: keep citations as static sidecar documentation and structured metadata, not execution logic.

# Simpler Alternative

If this leaf has to shrink, keep the same artifact and schema but ship only three suggestion classes in v0.5: new articles, refresh-without-rewrite, and internal linking. Emit typed empty arrays with explicit `not_generated_reason` for outbound-authority links and dilutor refresh.

I do not recommend that as the default because Leaf 13's Maintenance Suggestions block is supposed to show all five classes, and the user explicitly added outbound authority linking in the scope correction. It is only a fallback if coordination on approved pools is blocked.

The parts I would not cut are the meta-create path, the `09-maintenance/drip-suggestions.json` artifact, the audit log, the no-satellite-sibling-targeting invariant, dry-run mode, and the wrapper `--apply` boundary.

# Checklist

- [ ] Synthesis confirms this is a per-site ideation engine, not a deterministic cross-site calendar engine.
- [ ] Synthesis keeps all five corrected suggestion classes.
- [ ] Synthesis states that no satellite-network site may ever be proposed as a hyperlink target from another satellite-network site.
- [ ] Synthesis resolves internal linking as hybrid selection with concrete per-page output.
- [ ] Synthesis resolves outbound-authority pool sourcing as operator-curated static pool for v1.
- [ ] Synthesis resolves anchor text as LLM-generated and schema-validated.
- [ ] Synthesis resolves the internal-link recency window to 6 months by default.
- [ ] Synthesis resolves per-quarter caps as hard caps.
- [ ] Synthesis resolves audit logging as one network-level JSONL entry per run with per-site detail.
- [ ] Synthesis resolves mid-quarter persona changes as wrapper-triggered reruns with logged trigger reason.
- [ ] Synthesis resolves pool overlap as allowed by domain while preserving banned-domain, sibling-domain, and no-self-replacement validation.
- [ ] Synthesis resolves quarter detection as rolling 90-day cadence per site.
- [ ] Synthesis resolves wrapper ledger updates as requiring explicit `--apply`.
- [ ] Handoff keeps `meta-create-skill` as the only creation path for SKILL.md and subroutine scaffolding.
- [ ] Handoff excludes `finalize/update-ledger`, `mapping/suggest-voice-drift`, cross-site `mapping/suggest-interlinking`, `prep/build-calendar-grid`, `prep/load-interlink-history`, and `phases/replay`.
- [ ] Handoff includes fixture or prompt-manipulation hooks for validation-path tests.
- [ ] `data/approved-authority-pool.schema.json` requires enough curation metadata for operator review.
- [ ] Leaf 1 coordination ask includes `09-maintenance/`, `drip_cadence`, `drip_state`, `drip_last_run_ts`, and approved-authority-pool location.
- [ ] Leaf 5 coordination ask keeps dilutor live verification available to the future drafting skill.
- [ ] Leaf 9 coordination ask records drip-output quality audit as a v2 extension.
- [ ] Leaf 13 coordination ask updates the status report to five per-site Maintenance Suggestions sections.
- [ ] Leaf 16 coordination ask adds `09-maintenance/` to tear-down enumeration.
- [ ] Acceptance criteria include fixture coverage for every `(current_state, drip_state)` classifier cell.
- [ ] Acceptance criteria include validation failures for sibling-domain outbound authority, internal-link self-target, dilutor self-replacement, banned domain, and cap overflow.
- [ ] Acceptance criteria include dry-run no-write proof and wrapper `--apply` proof.

## Rebuttal Addendum

Claude's scope-corrected independent position is strong and mostly compatible with my own. The important shared ground is now clear: this is a per-site ideation engine, not a deterministic cross-site planner; v1 keeps all five suggestion classes; outbound-authority sourcing is operator-curated; LLM-generated anchor text is acceptable; hard caps are the right artifact boundary; the audit log should be one network-level JSONL stream; rolling per-site cadence is better than calendar quarters; and ledger mutation belongs behind the wrapper's explicit `--apply`.

Where I agree outright:

1. **Leaf 1 needs a page-inventory contract.** Claude is right that `prep/load-page-inventory` cannot remain ambient. Synthesis should add the page-inventory path, schema, and freshness metadata to the Leaf 1 coordination ask. Without that, internal-linking quality depends on an input the plan has not pinned.

2. **Persona provenance needs schema versioning.** I originally called out `persona_id`; Claude's `persona_schema_version` addition is a useful tightening. The downstream drafting skill needs enough provenance to reject incompatible old suggestions instead of guessing.

3. **Pool freshness belongs in the artifact story.** I agree with recording `last_curated_at` for authority and dilutor pools and documenting curation cadence in `kit/quickref.md`. That keeps the engine read-only while still making stale pools visible.

4. **The two-axis classifier should become an explicit table.** Claude's cross-product table ask is the right synthesis edit. The current prose names the major cells, but a table is harder for implementation to misread.

5. **Persona changes need a concrete detection mechanism.** Comparing a recorded `persona_content_hash` is a good default. I would record both `persona_content_hash` and `persona_schema_version` in the audit log and per-site artifact provenance.

Where I would modify Claude's position:

1. **Internal linking should be "per-page output, cluster-aware selection allowed."** Claude rejects hybrid as over-engineering, and I agree the output must not become cluster-level. My "hybrid" recommendation was not a new artifact shape; it was a selection heuristic allowance so a small site does not over-serve one topic cluster. Synthesis can avoid ambiguity by saying: output is per-page source/target suggestions; implementation may use topic tags to diversify selection but must not add a cluster-plan artifact.

2. **Prompt-template versioning should be enforced locally before becoming framework-wide.** Claude proposes a `framework:verify` extension that rejects template edits without version bumps. The intent is good, but that is a broader framework rule than this leaf should silently add. Synthesis should require template files with version headers and skill-local verification. A framework-wide hook can be a follow-up coordination ask only if the implementation plan names an owner.

3. **Do not add warnings where the plan promises hard preflight behavior.** Claude says stale page inventory should warn if older than a threshold. For an ideation artifact consumed by the status report, stale source inventory is not harmless. Synthesis should either make freshness threshold failure a hard preflight error or explicitly mark it as an operator-overridable wrapper option. I prefer hard fail by default.

4. **Network-config schema compatibility is a Leaf 1 contract, not a new local version regime.** Claude's minimum compatible network-config schema version is useful if Leaf 1 already exposes schema versions. If not, this leaf should not invent parallel versioning. The coordination ask should say: consume Leaf 1's declared schema version when available; otherwise rely on schema validation at preflight.

5. **The simpler alternative should remain documented as a blocked fallback.** Claude rejects all simpler alternatives because the brief is already well trimmed. I agree the default ship should keep all five classes. I still think the plan can retain a narrow fallback: if approved-pool coordination is blocked, ship the stable artifact with typed empty arrays for the two pool-dependent classes rather than blocking internal-linking and new-article value. That fallback should require an explicit blocked status, not become the default v1.

Net: synthesis should mostly adopt Claude's refinements, while keeping the planning contract scoped. Add page-inventory and provenance precision, add pool freshness metadata, add the classifier table, keep per-page internal-linking output, use skill-local prompt-template version checks, and avoid silently creating new framework-wide verification or schema-versioning obligations from this leaf.

## Rebuttal of Rebuttal Addendum

Claude's rebuttal-of-rebuttal mostly lands where synthesis should land. The extra round confirms that the corrected planning brief no longer has a material product-shape dispute: all five suggestion classes stay, cross-site hyperlinks stay forbidden, LLM ideation stays allowed, and the engine/wrapper boundary stays intact.

I would adopt these Claude integrations directly:

1. **Authority-pool evidence fields.** `data/approved-authority-pool.schema.json` should require enough review evidence to make operator curation auditable: source URL, topic category, authority rationale, and `last_curated_at`. The audit log should surface pool freshness.

2. **Planning-level LLM test seam.** The planning brief should require fixture providers or prompt-manipulation hooks for validation-path tests, so sibling-domain, self-target, self-replacement, cap-overflow, and banned-domain failures are deterministic even though production ideation uses an LLM.

3. **Static citation scope.** Cadence citations belong in `data/cadence-defaults.sources.md` and structured metadata. The engine should never perform live citation lookup or runtime web research.

4. **Persona provenance.** `persona_content_hash`, `persona_schema_version`, and an audit-log `trigger_reason` field should be part of the provenance story. This cleanly separates "persona content changed" from "scheduled quarterly run" and from operator-forced reruns.

5. **Classifier table.** Synthesis should add an explicit `(current_state, drip_state)` cross-product table. This is a cheap way to prevent implementation fallthrough.

The remaining synthesis wording should be tightened in three places:

1. **Prompt-template versioning should not silently become a framework-wide gate.** Claude still frames a `framework:verify` extension as the right enforcement path. I agree with the invariant: template content changes must bump a declared prompt-template version. I do not agree that this leaf should create a global verification rule without an explicit owner. Synthesis should require versioned prompt-template files and a skill-local verification check as the v1 contract. A broader `framework:verify` hook can be filed as a coordination follow-up if the implementation plan names the owner and scope.

2. **Page-inventory freshness should not be warning-only by default.** Claude defends a `last_synced_at` freshness warning. For this engine, stale inventory can directly produce wrong internal-link suggestions that Leaf 13 renders as actionable maintenance. The safer v1 contract is: missing inventory path, schema mismatch, or stale inventory beyond the configured threshold fails preflight. If synthesis wants an operator override later, that should be explicit and visible in the audit log; it should not be the default path.

3. **The v0.5 fallback must remain a blocked fallback, not a parallel success path.** I agree with Claude that my three-class fallback is the only practical degradation path if approved-pool coordination blocks the two pool-dependent classes. But if that fallback is invoked, the phase should record the reason as blocked or explicitly user-approved scope reduction. It should not satisfy the normal five-class acceptance criteria by emitting typed empty arrays for user-requested classes.

Net after this extra round: no user decision is needed. Planning synthesis should adopt the shared corrected shape, integrate Claude's provenance and upstream-contract refinements, keep prompt-template enforcement local unless a separate framework owner is named, make page-inventory staleness a hard preflight failure by default, and document the three-class fallback only as a blocked or explicitly approved degradation path.

## Addendum Log

- 2026-05-09: Independent planning position and rebuttal addendum written against the original brief (cross-site interlinking, voice-drift rotation, byte-for-byte determinism). Both are preserved in git history but no longer canonical.
- 2026-05-09: User scope correction received. Plan rewritten. Consultant file reset to pending state. Independent position required redraft from the new `planning/plan.md`.
- 2026-05-09: New Codex planning position written from the scope-corrected `planning/plan.md` plus user-requested context from Claude's superseded addendum. Prior rebuttal remains reset to pending because the independent position changed materially.
- 2026-05-09: Scope-corrected Codex rebuttal addendum written against Claude's scope-corrected independent planning position only. Claude's rebuttal addendum was not read or answered.
- 2026-05-09: Extra planning rebuttal-of-rebuttal addendum written at explicit user request. It responds to Claude's rebuttal addendum and narrows synthesis around prompt-template enforcement scope, hard page-inventory freshness preflight, and the three-class fallback as blocked or explicitly approved degradation only.
