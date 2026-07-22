# Seeded Issue

## User Intent Snapshot

An operator pulled a framework update, activated the Lens partner identity through the
documented activation skill, supplied the documented partner credential, and ran the
connector's own read-only preflight subroutine. Every operator-side precondition was
satisfied. The preflight still could not pass, and could not record that it had run.

## Observed Symptom

The Lens connector skill cannot complete a single subroutine end-to-end as shipped.
Three independent gates refuse it, each for a different reason:

1. **Identity comparison refuses a correctly activated identity.** The connector's
   read-only preflight compares the live partner record's *display name* field against
   the value the partner-identity YAML holds. The activation skill that owns that YAML
   contractually defines the stored value as the partner *id*, explicitly "not the Lens
   display name". A live partner record returns a lowercase-slug `id` and a distinct
   human-readable `name`. The YAML correctly holds the `id`; the preflight compares it
   against `name`; the comparison fails and the subroutine halts with an invalid-identity
   halt code.

2. **The skill cannot write its own execution log.** The skill declares an artifact
   output type in its frontmatter, and the skill registry resolves it accordingly. The
   orchestrator-write validation gate permits a write into the canonical
   `logs/<category>/<skill>/` lane only when the resolved output type is the log type.
   All six of the skill's subroutines produce a log as their only durable output, and the
   skill's own validation checklist requires that an execution log be written to the
   handoff's declared log path. The write is refused every time.

3. **The skill's own shipped fixture fails the framework's handoff validator.** The
   handoff-outputs validator unconditionally requires either a deliverable path or a
   deliverable directory on every handoff. The connector's shipped example handoff
   fixture declares only a log path. A read-only subroutine legitimately produces no
   deliverable, so there is no honest value to supply.

## Expected Behavior

A skill that ships in the framework can be invoked through the canonical spawn lane,
execute its documented subroutines, satisfy its own stated validation checklist, and
write its declared outputs — without the operator editing skill frontmatter, hook code,
hook state, or the registry to force it through.

Specifically:

- An identity recorded exactly as its owning skill's contract specifies must satisfy
  every downstream consumer's verification of that identity.
- A skill whose subroutines produce only logs must be able to write those logs.
- A fixture the framework ships must pass the validators the framework enforces.

## Violated Intent

The framework's enforcement surfaces exist to catch contract violations by callers. Here
they are correctly enforcing contracts that the shipped artifacts themselves violate. The
gates are working; the declarations are wrong. That inverts the intent: enforcement is
supposed to make a correctly-followed contract safe, not make a correctly-followed
contract impossible.

The operator experience is the diagnostic. A correct activation produced a halt naming
the operator's identity as invalid, which invites exactly the wrong repair — rewriting a
correct durable identity into an incorrect one through the activation skill's explicit
correction lane, breaking partner-scoped addressing downstream. A refused gate that
recommends a destructive fix is worse than a gate that simply fails.

## Why This Is Systemic

Not a local misconfiguration. Every element is framework-owned and ships identically to
every install:

- The comparison-field mismatch is between two shipped skill contracts, and reproduces
  for any tenant whose partner id differs from its display name — the normal case, since
  one is a lowercase slug and the other is human-readable. Only a tenant whose id and
  display name happen to be byte-identical would pass.
- The log-write refusal derives from declared frontmatter plus a registry mapping plus a
  validation rule, all framework-owned, with no operator input.
- The failing fixture is framework-authored and framework-validated.

No project state, credential, or local edit participates in any of the three.

The deeper pattern is a **missing closure check between a skill's declarations and the
gates that enforce them**. Nothing in the framework verifies that a skill's declared
output type admits the writes its subroutines must perform, that a consumer's identity
comparison names the same field its producer's contract populates, or that shipped
fixtures satisfy the validators they will be judged by. Each of the three defects is an
instance of that one missing check, which is why they shipped together and why a fourth
instance is likely elsewhere.

## Broken Systemic Contract

**A shipped skill's declared contracts must be mutually satisfiable and must agree with
the enforcement surfaces that gate them.**

Three sub-contracts, each independently broken:

- *Producer/consumer field agreement*: when one skill owns a state file and defines which
  remote field its stored value corresponds to, every consumer verifying that state must
  compare against that same field.
- *Output-type/write-lane closure*: a skill's declared output type must admit the writes
  its subroutines are contractually required to perform, including its own execution log.
- *Fixture/validator closure*: a fixture shipped as a usable example must satisfy the
  validators that run against real invocations of the same shape.

## Scope Of The Problem

In scope — the systemic closure failures:

- The producer/consumer field-agreement defect in the partner-identity verification path.
- The output-type/write-lane closure defect preventing a log-producing skill from writing
  logs.
- The fixture/validator closure defect in the shipped handoff fixture.
- The absence of any automated check that would have caught all three before merge.

Out of scope:

- The unconditional deliverable requirement itself may be correct policy; whether
  read-only subroutines warrant an exemption, or whether such handoffs should declare a
  deliverable some other way, is a design question this issue surfaces but does not
  settle.
- Any single install's partner identity, credentials, or environment.

## Recommended Direction

1. **Fix the field-agreement defect at the consumer.** The identity verification step
   should compare the stored value against the partner record's `id` field, matching the
   producing skill's contract. Do not change the producing contract — the stored value is
   the addressing identifier used for login and partner-scoped routes, confirmed by the
   integration guide, and rewriting it would break addressing. Include the comparison
   field explicitly in both contracts' prose so the pairing cannot drift silently again.

2. **Resolve the output-type/write-lane contradiction.** Either the skill's declared
   output type should reflect that its subroutines produce logs, or the write gate should
   admit execution-log writes independent of declared output type. Prefer whichever keeps
   the declared type honest about the skill's *deliverables* while still permitting every
   skill to write its own execution log — an execution log is universal skill machinery,
   not a deliverable, and gating it on deliverable type conflates the two.

3. **Reconcile the fixture with the validator.** Decide whether read-only subroutines are
   exempt from the deliverable requirement or must declare something specific, then bring
   the shipped fixture and the validator into agreement. A fixture that cannot be run is
   worse than no fixture.

4. **Add the missing closure checks** so these classes fail at verification time rather
   than at operator invocation time: declared-output-type versus required write lanes;
   producer-defined field versus consumer comparison field for shared state; shipped
   fixtures versus the validators that will judge them.

## Acceptance Criteria

- An identity recorded per the activation skill's contract passes the connector's
  preflight verification, for a tenant whose partner id and display name differ.
- The preflight's invalid-identity halt can only fire on a genuine identity mismatch, and
  its remediation guidance never recommends rewriting a correct stored identity.
- Every connector subroutine can write its execution log to its handoff's declared log
  path with no frontmatter, hook, registry, or hook-state modification.
- Every shipped handoff fixture passes the handoff validator.
- A verification check fails when a skill's declared output type cannot admit the writes
  its subroutines require.
- A verification check fails when a consumer compares a shared-state value against a
  different field than the producing contract defines.
- A verification check fails when a shipped fixture would be rejected by its validator.

## Constraints And Exclusions

- The stored partner identity must remain the addressing identifier. No fix may resolve
  the mismatch by changing what the producing skill stores.
- Enforcement gates must not be weakened to admit the broken declarations. The
  declarations are wrong; the gates that caught them are working as intended.
- The read-only preflight must remain read-only: no write command, no write
  acknowledgement, no state mutation.
- No fix may require operators to edit framework-owned skill frontmatter, hook code, hook
  state, or the registry in their own installs.
- Excluded: any per-install remediation. This issue is the framework contract only.

## Sanitized Evidence Summary

A framework update introduced a connector skill whose declared contracts its own
enforcement surfaces refuse. Following the documented activation and preflight sequence
exactly, with all operator preconditions satisfied, the preflight halted claiming a
correctly-recorded identity was invalid — because the consumer compared the stored value
against a different remote field than the producing contract populates. The same
subroutine could not write its execution log, because the skill's declared output type
does not admit writes into the log lane its subroutines require. The skill's own shipped
handoff fixture would be rejected by the framework's handoff validator for omitting a
deliverable that a read-only subroutine cannot honestly supply.

The connecting thread: nothing verifies that a skill's declarations, its subroutines'
required writes, its consumers' comparisons, and its shipped fixtures all close against
the gates that enforce them.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/skills/dev-lens-connector/SKILL.md`
- `.claude/skills/dev-lens-connector/subroutines/connectors/doctor.md`
- `.claude/skills/dev-lens-connector/fixtures/handoffs/client-review.json`
- `.claude/skills/admin-activate-partner/SKILL.md`
- `.claude/hooks/validation/validate-orchestrator-work.ts`
- `.claude/hooks/validation/validate-handoff-schema.ts`
- `.claude/hooks/infrastructure/skill-registry.ts`
- `.claude/workflow/orchestrator/invoke-contract.md`
- `integrations/lens/config.yaml`
- `integrations/lens/README.md`

## Doc/Code Tensions

- **Partner identity field, producer vs consumer.** The activation skill's consumer
  contract states the stored `name` holds the partner `id` and is explicitly "not the
  Lens display `name`". The connector's preflight instructs confirming the returned
  partner `name` matches the stored `name`. Both are prose contracts in shipped skills,
  and they name different remote fields for the same comparison. The integration guide
  independently confirms the partner id is the login identifier and the partner-scoped
  route parameter, resolving the ambiguity in favor of `id`. Resolved term: the stored
  value is the **partner id**; consumers must compare it against the record's `id`.

- **Execution-log obligation vs declared output type.** The connector's validation
  checklist requires an execution log written to the handoff's declared log path. Its
  frontmatter declares an artifact output type, and the orchestrator-write gate admits
  the canonical log lane only for the log output type. The documented obligation and the
  enforced permission contradict each other for every subroutine of this skill.

- **Shipped fixture vs handoff validator.** The connector's example handoff fixture
  declares only a log path. The handoff-outputs validator unconditionally requires a
  deliverable path or deliverable directory. The fixture documents a shape the validator
  rejects.
