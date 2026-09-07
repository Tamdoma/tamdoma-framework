# Position

Interview scan: material fuzz: none; scope, decision triggers, acceptance criteria, non-goals, and risk/rollout posture scanned.

### C1 — Prep routing is the root defect

Recommendation: Treat the defect as a prep-routing contradiction, not a unit-writer defect.
Evidence: `.claude/skills/write-content/SKILL.md:unit_execution.allowed_prep` excludes `research/page-section-intelligence`, while `.claude/skills/write-content/SKILL.md:Step 0.7` advertises it as the `_content-research.yaml` producer. `.claude/skills/write-content/kit/contracts.md:prep -> units -> finalize` requires shared inputs to be embedded during prep.
Smallest safe change: Repair the existing prep dispatch and extraction handoff without changing unit-writer reads.
Verify: The allowed prep set and process order name the same research producer before extraction.

### C2 — Route the existing producer before extraction

Recommendation: Add `research/page-section-intelligence` to the existing prep allowlist before `prep/extract-unit-specs`.
Evidence: `.claude/skills/write-content/SKILL.md:Subroutines` advertises the Step 0.7 producer, and `.claude/skills/write-content/subroutines/research/page-section-intelligence.md:Output` defines `_content-research.yaml`.
Smallest safe change: Pass the produced artifact path into extraction through the existing prep sequence with no new operator interaction.
Verify: A normal prep dispatch writes `_content-research.yaml` before `extract-unit-specs` starts.

### C3 — Preserve the always-produced invariant

Recommendation: Enforce and clarify the always-produced invariant instead of withdrawing it.
Evidence: `.claude/skills/write-content/subroutines/research/page-section-intelligence.md:Degraded-Mode Fallback` says `_content-research.yaml` is always produced, including `domain_only` output.
Smallest safe change: Require the artifact at the prep boundary while retaining complete, degraded, and domain-only statuses as valid output states.
Verify: Degraded or domain-only research still writes a schema-shaped artifact, while an absent artifact is not accepted.

### C4 — Reject only the blanket-null aggregate

Recommendation: Add one non-vacuous aggregate guard after unit specs are assembled.
Evidence: `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md:Step 6.5` currently reports missing depth data without halting, while its generated spec template permits `content_research` to be null.
Smallest safe change: Halt only when at least one spec exists and every spec has `content_research: null`, naming `_content-research.yaml` and `research/page-section-intelligence`.
Verify: Empty projects are not rejected, mixed null/non-null projects pass, and an all-null non-empty project receives the named halt.

### C5 — Make the waiver explicit and auditable

Recommendation: Permit blanket-null output only through a structured prep waiver, not a boolean bypass.
Evidence: The issue brief requires a recorded operator decision, and `.claude/skills/write-content/SKILL.md:Validation Contract` currently treats content research as optional context without a waiver shape.
Smallest safe change: Define `content_research_waiver` with non-empty `reason` and `decided_by`; proceed only with both fields and emit a warning naming the artifact, producer, reason, and owner.
Verify: An incomplete or absent waiver halts, while a complete waiver proceeds and is logged at warning severity.

### C6 — Keep per-page nulls and unit contracts unchanged

Recommendation: Replace only blanket-null advisory acceptance with the aggregate error-or-warning rule.
Evidence: `.claude/skills/write-content/kit/contracts.md:Spec-First Principle` makes prep responsible for embedding shared inputs, while `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md:Step 6.5` explicitly distinguishes null and empty depth data.
Smallest safe change: Keep `content_research` optional in unit specs, leave individual nulls advisory, and preserve closed-world unit-writer access.
Verify: Individual nulls and mixed projects retain current behavior, and no unit-writer contract surface changes.

### C7 — Extend the existing lookup index

Recommendation: Add producer and artifact entries to the existing reference index only.
Evidence: `.claude/docs/reference-index.md:Skills` already indexes `write-content/` and `prep/extract-unit-specs.md` but not `research/page-section-intelligence.md` or `_content-research.yaml`.
Smallest safe change: Add rows identifying the producer path and artifact path, with no new documentation surface.
Verify: Both paths are discoverable in `.claude/docs/reference-index.md`, and no nonexistent operations document is referenced.

### C8 — Verify runtime-shaped scenarios

Recommendation: Verify routing, artifact state, waiver severity, and null-shape boundaries rather than checking prose presence alone.
Evidence: `.claude/skills/write-content/subroutines/research/page-section-intelligence.md:Output` defines the artifact schema, and `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md:Step 6.5` owns the current severity report.
Smallest safe change: Cover normal, missing or unmapped, waived, mixed, and degraded scenarios, then run `bun run framework:verify`.
Verify: Normal prep produces non-null research, named failures refuse, waivers warn, mixed nulls pass, degraded output remains valid, and framework verification passes.

# Recommended Direction

Make the existing research producer mandatory and ordered before extraction, then reject only the blanket-null aggregate state unless a structured waiver is recorded at warning severity. Preserve optional per-page research and the closed-world unit-writer contract.

# Simpler Alternative

Routing the producer without an aggregate guard is smaller but unsafe because a missing artifact or mapping failure could still pass silently. Adding only the guard would detect failure but would leave normal prep unable to satisfy the advertised invariant.

# Checklist

- [ ] Reconcile the documented prep hierarchy with the live routing contradiction before changing behavior. Smallest safe change: treat this as prep wiring, not a unit contract revision. Basis: C1.
- [ ] Add the existing producer to `allowed_prep`, order it before extraction, and pass its artifact path forward automatically. Basis: C2.
- [ ] Update the producer contract only enough to make mandatory prep invocation and degraded-output behavior explicit. Basis: C3.
- [ ] Add a non-vacuous all-specs-null check and a deterministic error naming `_content-research.yaml` and `research/page-section-intelligence`. Basis: C4.
- [ ] Define the structured waiver with `reason` and `decided_by`; log its use at warning severity with named context. Basis: C5.
- [ ] Keep individual null fields advisory and leave unit specs and unit-writer data access unchanged. Basis: C6.
- [ ] Add producer and artifact rows to the existing reference index only. Basis: C7.
- [ ] Exercise normal, missing, waived, mixed, and degraded scenarios, then run `bun run framework:verify`. Basis: C8.

## Decision Table

| Fork | Decision | Choice | Why | Risk | Claims |
|---|---|---|---|---|---|
| F1 | Satisfy or withdraw the always-produced invariant | Satisfy it by routing the existing producer before extraction | The producer and Step 0.7 already exist; the allowlist is the contradictory surface | Incorrect ordering could still leave extraction without the artifact | C1, C2, C3 |
| F2 | Enforcement boundary | Aggregate check in `extract-unit-specs` after spec assembly | Prep owns shared-data propagation and can distinguish blanket null from isolated nulls | A vacuous check could reject an empty project | C4, C6 |
| F3 | Blanket-null behavior | Error without waiver; warning with a complete structured waiver | Makes silent whole-project failure unreachable while retaining an explicit operator escape | A weak boolean waiver would recreate silent acceptance | C5 |
| F4 | Per-page null behavior | Preserve current optional handling | Acceptance excludes mixed and individual null states from the new halt | Broad enforcement would change the unit contract and unrelated quality policy | C4, C6 |
| F5 | Invariant documentation | Enforce and clarify rather than remove | Degraded research already has a defined artifact representation | Confusing degraded output with missing output could cause unnecessary refusal | C3 |
| F6 | Discoverability | Index both producer and artifact in the existing reference index | The current index covers the writing skill and extractor but not this producer path | Inventing another documentation surface would widen scope | C7 |
| F7 | Proof of completion | Scenario verification plus `bun run framework:verify` | Static edits alone do not prove routing order, severity, or waiver behavior | Missing mixed/degraded cases could introduce regressions | C8 |

## Outside Frame

- Local guide rewriting.
- Changes to the closed-world unit-writer contract.
- General quality, tone, or writing-rule changes.
- Changes to the targeted remediation lane.
- Changes to the non-blocking content-depth advisory.
- Style-enforcement work sharing `write-content/SKILL.md`.
- Lifecycle code or a new operations document.

## Rebuttal Addendum

### Rebuttal Round 1

- a-F1: Adopt. Amend b-C1 and b-C2 to keep the producer as Step 0.7 startup work, not add it to `allowed_prep`; the partition guard rejects `research/*` before consulting that allowlist. `.claude/hooks/validation/validate-parallel-execution.ts:isAllowedPrepSubroutine`
- a-F2: Adopt as the routing gate. Amend b-C2 and b-C3 to require prep-scoped `content_research_path` provenance from the producer's declared `outputs_written`. Retain b-C4 and b-C5 as the later aggregate backstop because handoff validation proves artifact reachability, not that extracted specs avoid blanket-null research. `.claude/hooks/validation/validate-handoff-schema.ts:activeVariantInputs,resolveInPhaseInputProvenance`
- a-F3: Adopt. Amend b-C4 and b-C5 so the aggregate refusal and waiver replace the Step 6.5 `content_research` incident entry; its page-type filter can omit whole local projects and its per-field severity cannot identify routing failure. `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md:Step 6.5`

Alignment responses:

- A4: adopt - Machine-readable `outputs_written` is required for handoff provenance, and the producer currently has only a prose invariant. `.claude/skills/write-content/subroutines/research/page-section-intelligence.md:Output`
- A5: adopt - The extractor is the actual consumer; naming unit writers is inaccurate, and changing their contracts is explicitly excluded. `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md:Step 2.6; .claude/skills/write-content/SKILL.md:Step 0.7`
- A6: out-of-scope - The missing `wireframes_path` is a separate handoff defect and is not required to restore content-research reachability. `.claude/workflow/orchestrator/parallel.md:Prep Phase Handoff; .claude/skills/write-content/SKILL.md:Input Manifest`

## Addendum Log

- Initial independent slot-b planning position.
- 2026-08-24: unified rebuttal round 1 adopted the startup-step boundary, the handoff provenance gate, and removal of the Step 6.5 content-research incident entry.
