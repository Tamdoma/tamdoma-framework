# Position

Interview scan: material fuzz: none; scope, decision triggers, acceptance criteria, non-goals, and risk/rollout posture scanned.

1. **C1.** The defect is a prep-routing contract contradiction, not a unit-writer defect. `.claude/skills/write-content/SKILL.md:unit_execution.allowed_prep` excludes `research/page-section-intelligence`, while `.claude/skills/write-content/SKILL.md:Step 0.7` advertises it as the `_content-research.yaml` producer. `.claude/skills/write-content/kit/contracts.md:prep -> units -> finalize` requires shared inputs to be embedded during prep, so enforcement belongs before unit execution.

2. **C2.** Add `research/page-section-intelligence` to the existing prep allowlist and dispatch it before `prep/extract-unit-specs`. Pass the resulting `_content-research.yaml` path into extraction automatically. This uses the advertised Step 0.7 path, preserves sequential batch prep, and requires no new operator interaction.

3. **C3.** Keep and enforce the always-produced invariant rather than withdrawing it. `.claude/skills/write-content/subroutines/research/page-section-intelligence.md:Invariant` already requires `_content-research.yaml` for complete and degraded research. Its contract should state that prep-scope dispatch invokes it before extraction and that degraded output is valid, while an absent artifact is not.

4. **C4.** Add one aggregate guard at the extraction boundary after unit specs are assembled: when at least one spec exists and every spec has `content_research: null`, halt deterministically. The error must name `_content-research.yaml` and `research/page-section-intelligence`. Do not halt for a mixed project or an individual null field.

5. **C5.** Permit blanket-null output only through an explicit structured prep waiver, not a boolean bypass. The smallest sufficient form is `content_research_waiver` with non-empty `reason` and `decided_by` fields. When used, extraction proceeds and emits a warning containing the artifact, producer, reason, and decision owner. Without that complete waiver, blanket-null remains an error.

6. **C6.** Replace `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md:Step 6.5` blanket-null advisory behavior with the aggregate error-or-warning rule while retaining existing per-page null handling. Keep `content_research` optional in emitted unit specs and do not change `.claude/skills/write-content/kit/contracts.md` or unit-writer access rules.

7. **C7.** Add lookup entries for `.claude/skills/write-content/subroutines/research/page-section-intelligence.md` and `_content-research.yaml` in `.claude/docs/reference-index.md`, identifying the former as producer and the latter as its prep artifact. Do not add or reference a nonexistent operations document.

8. **C8.** Verification must cover the routing and state boundary, not prose presence alone: normal prep produces the artifact and non-null research without another prompt; missing or unmapped research causes the named halt; a complete waiver proceeds at warning severity; mixed null/non-null specs do not trigger the aggregate guard; degraded research still writes the artifact. Finish with `bun run framework:verify`.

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

Pending. No rebuttal is owed in this initial independent pass.

## Addendum Log

- Initial independent slot-b planning position.
