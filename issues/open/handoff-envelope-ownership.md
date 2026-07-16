# Seeded Framework Issue

## User Intent Snapshot

An operator authorized the final checkpoint phase of a blueprint walk — a
production cutover — and asked the orchestrator to dispatch it. The orchestrator
could not. The phase's skill cannot accept any handoff the orchestrator is
permitted to emit, because two framework-owned validators sitting on the same
handoff demand mutually exclusive shapes. The operator's walk is stranded at its
terminal phase with no framework-legal path forward.

## Observed Symptom

Dispatching a skill that carries a skill-local handoff JSON Schema fails in one
of two ways, depending on which validator wins the race:

- If the handoff carries the canonical envelope, the skill's own schema rejects
  it. The skill halts `INVALID_HANDOFF` inside its handoff parser, before any
  phase logic runs. Because the halt precedes the skill's own success and
  failure writers, no execution log is produced at all — the orchestrator's
  log-reading verification step has nothing to read.
- If the handoff omits the envelope to satisfy the skill's schema, the
  orchestrator's PreToolUse handoff validator blocks the spawn before the skill
  is ever reached.

The rejection is not a near-miss. A single dispatch produced ten simultaneous
schema violations: eight root-level envelope fields plus two output fields.

Critically, the skill's `inputs` payload was fully valid throughout. Only the
envelope — the part the skill does not own — was contested.

## Expected Behavior

A handoff written to the framework's declared handoff schema should be accepted
by any framework skill that declares itself invocable through the canonical
spawn lane. A skill-local schema should constrain the part of the handoff the
skill owns and interprets — its `inputs` — and should not adjudicate envelope
fields that the orchestrator is required to supply.

Whatever the resolution, one property must hold: the set of handoffs the
orchestrator can legally emit and the set a skill will accept must intersect. At
present, for three skills, that intersection is provably empty.

## Violated Framework Intent

The framework's runtime model is a single deterministic contract: the
orchestrator resolves inputs, writes a handoff, and delegates through the
canonical spawn lane, where PreToolUse validates the invocation. The handoff is
the interface between orchestrator and skill, and the framework publishes one
definition surface for it.

A skill privately redefining that interface — and rejecting the very fields the
definition surface marks as required in every handoff — inverts the contract. It
converts the shared interface into a per-skill dialect that no caller can
discover without reading each skill's private schema and reconciling it by hand.

The deeper violated intent is determinism. The framework's promise is that a
handoff conforming to the published schema is dispatchable. That promise is
currently false, and it fails closed and silently: nothing surfaces the
divergence until an operator is standing at a gated production checkpoint.

## Why This Is Framework-Owned

Reproduction requires only framework-owned surfaces: a skill manifest, that
skill's local handoff schema, the orchestrator's handoff validator, and a
handoff. No consumer-project internals participate. The contested fields are
framework envelope fields; the skill-owned `inputs` payload validates cleanly.

The consumer supplied only the trigger: reaching a phase whose skill carries a
strict skill-local schema. Any consumer dispatching any of the affected skills
hits the identical deadlock at the identical point.

## Broken Systemic Contract

The framework declares one handoff definition surface and then permits skills to
contradict it privately, with nothing binding the two together.

The definition surface marks a Core Fields tier as required in every handoff,
including `id`, `mode`, `skill`, and `user_confirmation`, and defines an
`outputs` object carrying deliverable path or directory plus optional ownership.
The orchestrator's validator enforces exactly this: it requires `skill`,
requires `outputs.log_path`, requires `outputs.deliverable_path` XOR
`outputs.deliverable_dir` unconditionally, and validates `outputs.ownership`.

Skill-local schemas independently re-derive the permitted field set. A survey of
every skill-local handoff schema in the framework shows the drift is the norm,
not an outlier:

- Three of four assert `additionalProperties: false` at the handoff root and
  again inside `outputs`, permitting only `log_path` there. All three therefore
  reject the required envelope. All three are undispatchable.
- One asserts `additionalProperties: true` at both levels. It is unaffected.
  This is the pattern that already works, in-tree, today.

The permitted root sets across the three strict schemas are mutually
inconsistent — one allows `subroutines`, another allows `subroutines` and `mode`,
a third allows neither. That divergence is diagnostic: it is not four
expressions of one contract, it is four independent guesses. The schema that
permits `mode` and nothing else of the envelope is the fossil record of this bug
being encountered and patched one field at a time, without recognizing the
class.

The absent contract is ownership of the envelope. Nothing declares which surface
owns the envelope definition, nothing prevents a skill schema from contradicting
it, and no conformance test asserts that a schema-conformant handoff is
acceptable to the skills that receive one. Each skill re-deriving the field list
by hand guarantees drift; the only question is when each one is discovered.

A separable aggravating factor, worth splitting during planning: the framework's
own update reconciliation classifies workspaces by typed liveness and stale skill
references. It does not verify that an active phase's skill can still accept a
conformant handoff. A schema-shape regression is therefore invisible to it, and
it will report a deadlocked workspace as clean.

## Scope Of The Framework Problem

In scope:

- ownership of the handoff envelope definition, and what enforces it
- whether skill-local handoff schemas may assert `additionalProperties: false`
  at the handoff root or inside `outputs` at all
- the drift between the published definition surface and every skill-local
  schema that re-derives it
- conformance coverage asserting that a handoff valid under the definition
  surface is accepted by each skill that declares a skill-local schema
- the manifest input-type vocabulary gap described below

Out of scope:

- the orchestrator's handoff validator's own requirements. It enforces the
  published contract that other skills depend on; it is the surface being
  contradicted, not the contradiction.
- per-skill `inputs` validation. The affected schemas validate their action
  branches with `unevaluatedProperties: false` and should continue to.
- the reconciliation detection gap, which is real but a separate systemic issue.
- any consumer-side deployment configuration, credential, or infrastructure
  state.

## Recommended Direction

Settle the ownership question first, because it decides the fix: which surface
owns the handoff envelope, and what mechanism prevents a skill from
contradicting it?

The defensible reading is that the published definition surface owns the
envelope and skill-local schemas own `inputs`. Under that reading, a skill-local
schema must not assert `additionalProperties: false` at the handoff root or
inside `outputs`, because both are envelope territory. The in-tree schema that
already sets `additionalProperties: true` at both levels demonstrates the target
shape; the fix aligns the other three to it while leaving their `inputs`
branches strict.

Prefer publishing a shared envelope fragment that skill-local schemas reference,
rather than each schema re-listing permitted fields. Re-derivation by hand is
the mechanism that produced the drift; removing it removes the recurrence. A
referenced fragment also makes envelope evolution a single edit instead of a
fan-out across every skill schema.

Add conformance coverage that fails when a skill-local schema rejects a handoff
valid under the definition surface. Fixture-level coverage is sufficient and
would have caught this on the day it was introduced rather than a month later at
a production gate.

Treat the manifest input-type vocabulary gap as a distinct fix in the same area:
one skill's manifest declares an input type absent from the framework's manifest
type vocabulary, so the manifest fails validation and the spawn is blocked. The
same keyword is simultaneously legal in the skill's own JSON Schema, where the
JSON Schema vocabulary defines it. Two vocabularies share a keyword with no
bridge and no cross-check. Decide whether the manifest vocabulary should admit
the keyword or whether manifests must map it, then make the mismatch a
validation error at authoring time rather than at dispatch time.

If instead the framework intends skills to constrain the whole handoff, then the
definition surface's required-in-every-handoff tier is what is wrong, and the
envelope contract must be rewritten explicitly rather than left contradicted by
implementations. The two surfaces must not continue to disagree silently.

## Acceptance Criteria

- [ ] A handoff valid under the published definition surface is accepted by
      every skill that declares a skill-local handoff schema.
- [ ] No skill-local handoff schema rejects an envelope field that the
      definition surface marks required in every handoff.
- [ ] Skill-owned `inputs` validation remains strict; a genuinely malformed
      `inputs` payload still halts with the skill's typed halt code.
- [ ] The envelope's permitted field set exists in exactly one place, and skill
      schemas reference it rather than restating it.
- [ ] Conformance coverage fails when a skill-local schema rejects a
      definition-surface-conformant handoff, and that coverage fails against the
      pre-fix schemas.
- [ ] A skill manifest declaring an input type outside the manifest vocabulary
      is rejected at authoring time with a diagnostic naming the key and the
      permitted vocabulary — not at dispatch time.
- [ ] A blueprint phase whose skill carries a skill-local handoff schema
      dispatches through the canonical spawn lane with no hand-editing of any
      framework-owned file.

## Constraints And Exclusions

- Do not resolve this by relaxing the orchestrator's handoff validator. It
  enforces the published envelope contract that the rest of the framework
  depends on.
- Do not resolve this per-skill or per-field. Permitting one more envelope field
  in one schema is precisely the patch that produced the current inconsistent
  state; the gap is structural.
- Do not weaken `inputs` validation. The action-branch strictness in the
  affected schemas is correct and load-bearing.
- Do not treat the previously-working dispatch as evidence the contract held. It
  predated the strictness by one day and would fail identically today.
- Consumer-side configuration and credentials are not framework scope and must
  not appear in the fix.

## Framework Context Anchors

### Skills

- `.claude/skills/dev-cf-workers-deploy/data/deploy-handoff.schema.json` — strict
  skill-local schema; the deadlock reproduced here
- `.claude/skills/cast-draft-changelog/data/handoff.schema.json` — strict; same
  class, independently drifted permitted set
- `.claude/skills/dev-lens-connector/data/lens-connector-handoff.schema.json` —
  strict; permits `mode` alone of the envelope, evidencing per-field patching
- `.claude/skills/dev-anonymize-dom/schemas/handoff.schema.json` — permissive at
  root and `outputs`; the in-tree target shape
- `.claude/skills/dev-cf-workers-deploy/SKILL.md` — manifest declaring an input
  type outside the manifest vocabulary

### Documentation

- `.claude/docs/reference-index.md` — required first lookup; located every
  skill-local handoff schema and the definition surface bindings
- `.claude/docs/framework-overview.md` — the ownership model the envelope
  crosses
- `.claude/docs/architecture.md` — framework contract and intent grounding

### Workflow

- `.claude/workflow/orchestrator/handoff-schema.md` — the declared handoff
  definition surface; Core Fields tier and `outputs` contract
- `.claude/workflow/skill-shape-contract.md` — states that the definition
  surface remains the handoff schema definition surface
- `.claude/workflow/orchestrator.md` — the runtime model the handoff mediates
- `.claude/workflow/orchestrator/invoke-contract.md` — canonical invoke
  procedure

### Principles

None consulted. The defect sits at a schema-contract boundary, not in
methodology.

### Root Artifacts

None. No protected root artifact participates.

## Doc/Code Tensions

- The skill-shape contract states that the handoff schema definition surface
  remains the definition surface for handoffs. Three skill-local schemas
  contradict that surface by forbidding fields it marks required in every
  handoff. The doc names a single owner; the code permits four owners with no
  precedence rule. This is the defect, stated as a tension.

- The definition surface's Core Fields tier is introduced as "required in every
  handoff." That claim is false as written for any skill carrying a strict
  skill-local schema — for those skills, four Core Fields are prohibited. Either
  the tier is not universal, or the schemas are wrong. The documentation does not
  admit the exception, and no skill documents that it takes a dialect.

- The reference index describes skill-local handoff schemas as defining the
  handoff "accepted by" their skill, implying the skill's acceptance is a subset
  concern within the framework contract. In practice these schemas define a
  handoff the framework cannot produce, which is a different and undocumented
  relationship.

- Terminology sharpened while authoring: the initial framing called this a
  "malformed handoff." That is wrong and misleads the fix — the handoff is
  well-formed under the framework's published schema, and its skill-owned
  `inputs` payload is valid. The precise framing is a contested envelope with no
  declared owner. A planner reaching for "fix the handoff" will conclude the
  problem is unfixable, because it is: no legal handoff exists.

- Terminology sharpened while authoring: "schema" is ambiguous across this issue
  and must be qualified. Three distinct surfaces are in play — the manifest
  input-type vocabulary, the published handoff definition surface, and
  skill-local JSON Schemas. The manifest-vocabulary defect and the envelope
  defect are different surfaces and must not be merged during planning despite
  both surfacing as one blocked dispatch.

## Sanitized Evidence Summary

During a gated blueprint walk, the terminal checkpoint phase could not be
dispatched: the phase's skill rejected the framework's canonical handoff
envelope through its skill-local schema, while the orchestrator's handoff
validator required that same envelope. Ten simultaneous violations were
reported, all envelope fields; the skill-owned inputs payload was valid.

The skill had been undispatchable through the canonical spawn lane for
approximately one month. A historical, known-good handoff from that skill's last
successful dispatch was replayed against the current skill-local schema and now
fails identically — the strictness landed one day after that dispatch succeeded.
Nothing detected the regression in the interval, including the framework's own
update reconciliation, which classified the affected workspace as clean.

A survey of every skill-local handoff schema in the framework found three of four
strict at both the handoff root and `outputs`, with mutually inconsistent
permitted field sets, and one permissive at both levels and unaffected. This
localizes the gap to an unowned envelope contract that each skill schema
re-derives by hand, rather than to any single skill.
