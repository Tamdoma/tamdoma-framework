# Seeded Framework Issue

**Slug:** `P-draft-schema-version-gating`
**Ownership:** framework-owned
**Seeded from:** a Tamdoma consumer project during an `/admin-factory-update` run
**Severity framing:** no consumer harm occurred; the defect is in the *mechanism*, not in the change that exposed it

## User Intent Snapshot

The operator ran `/admin-factory-update` to pull upstream framework changes. The composed flow gates on a structural delta and, when schemas change, runs `admin-schema-sync` before reconciliation. The operator expected the framework's version-aware gating to tell them whether a schema change needed their review. It could not — the signal it keys on was never emitted.

## Observed Symptom

An upstream framework update changed a schema's **content** without changing its **declared version**.

The update extended a schema's operation enum with two new values while the schema's own `version:` field stayed at `"1.0.0"` — byte-identical before and after the merge range.

`admin-schema-sync` classified this as an auto-apply change and proceeded without prompting. It was not wrong to do so: it had no signal to gate on.

## Expected Behavior

`admin-schema-sync`'s entire contract is version-aware update logic keyed off the schema's **declared** semantic version:

| Declared change | Contracted behavior |
|---|---|
| Patch (`1.0.x`) | Auto-update — typos, clarifications |
| Minor (`1.x.0`) | **Show diff, confirm before applying** |
| Major (`x.0.0`) | **Show migration guide, require explicit decisions** |

An additive enum extension is semantically a **minor** change. It should have moved the schema to `1.1.0`, which would have triggered the show-diff-and-confirm gate and put the change in front of the operator.

Because the version never moved, the gate never fired.

## Violated Framework Intent

The framework's intent is that consumers are **protected from silently absorbing schema changes they should have reviewed**. That is the entire reason the minor and major tiers exist — they are confirmation and migration gates, not decoration.

The intent is violated not by any single change, but by the fact that **the gate's trigger is a field nothing enforces.** The confirmation and migration gates that `admin-schema-sync` exists to enforce are only as reliable as the discipline of hand-bumping a version string upstream — and nothing in the framework checks that discipline was followed.

## Why This Is Framework-Owned

Every surface involved lives under `.claude/` — the schema, the skill contract, and the (absent) enforcement. None are consumer-authored. The framework can fix this without any knowledge of consumer-app internals, and the defect reproduces for **every consumer of every future schema change** shipped without a bump.

## Broken Systemic Contract

**A gate whose trigger condition is maintained by convention rather than enforcement is not a gate.**

Two structural observations make this more than a one-off process slip:

**1. Nothing enforces the bump.** There is no check — in the hook test suite or elsewhere — asserting that a content change to a schema file must also change that schema's `version:` field. The discipline is entirely manual.

**2. `admin-schema-sync` has no deterministic core to enforce it with.** The skill is a **single `SKILL.md`** — prose instructions only, no scripts directory. This is conspicuous against its siblings in the same composed flow, which *do* carry deterministic cores:

- `admin-factory-update` → `scripts/run-delta-scan.ts` (deterministic front-gate over the two-tree merge range)
- `admin-apply-framework-update` → `scripts/run-reconcile.ts` (deterministic set-aware reconciliation core)
- `admin-schema-sync` → **nothing**

So the one skill in the update chain whose job is to *decide whether the operator must be consulted* is the one with no deterministic enforcement behind its decision. Its gating is a model instruction that reads a field the framework never validates.

The failure mode this leaves open: **a future breaking schema change shipped without a version bump would silently auto-apply** — precisely the outcome the major-version migration-guide gate was designed to prevent.

## Scope Of The Framework Problem

In scope:

- The absence of any enforcement that a schema content change moves the schema's declared version.
- `admin-schema-sync`'s reliance on a declared version it cannot trust, with no content-level fallback.
- The asymmetry whereby the update chain's other admin skills carry deterministic cores and this one does not.

Out of scope:

- The specific enum extension that exposed this. It was harmless (see below) and needs no remediation.
- Any consumer-app remediation.

## Recommended Direction

This is a **design fork for the framework owner**, not a defect with one obvious patch. Three options, not mutually exclusive:

**(a) Enforce the bump upstream.**
A CI check: any content change to a file under `.claude/schemas/` must also change that file's `version:` field. Cheap, catches the problem at the source, but protects only against *this* framework's own discipline slipping — it does nothing for a consumer who has already taken an unbumped change.

**(b) Make `admin-schema-sync` content-aware — the defense-in-depth option.**
Diff the schema body across the merge range. If the body changed but the declared version did not, **refuse to classify as auto-apply**; escalate to at least the minor show-diff-and-confirm gate. This protects consumers *even when upstream discipline slips*, which is the whole point of a consumer-side gate. It also gives the skill a reason to grow the deterministic core its siblings already have.

**(c) Treat an unbumped body change as a hard `MANUAL ATTENTION`.**
The most conservative reading: a schema whose content moved without its version moving is, by definition, in an unknown state, and the operator should be told so explicitly.

**Recommended: (b), with (a) as upstream hygiene.** Option (b) is the one that makes the gate trustworthy rather than merely well-intentioned. A consumer-side gate that trusts an upstream-maintained field has no independent power to protect the consumer.

## Acceptance Criteria

- [ ] A schema content change that does not move the schema's declared `version:` field cannot be silently classified as auto-apply by `admin-schema-sync`.
- [ ] `admin-schema-sync` derives its gate decision from evidence it can verify itself (the content diff over the merge range), not solely from a declared field it must take on trust.
- [ ] A check exists — in CI, `framework:verify`, or the hook test suite — that fails when a schema's content changes without its `version:` field changing.
- [ ] The behavior is regression-tested with a fixture: schema body changed, version unchanged → the operator is gated, not auto-applied.
- [ ] The documented version tiers in the skill contract (`patch` / `minor` / `major`) remain the operator-facing model; this issue changes how the tier is *determined*, not what the tiers mean.

## Constraints And Exclusions

- Do not remove or relax the existing version-tier model. The tiers are correct; the trigger is untrustworthy.
- Do not resolve this by making `admin-schema-sync` prompt on *every* schema change. That trades a silent-auto-apply failure for gate fatigue, which decays into reflexive approval — a worse outcome. The gate must remain proportionate.
- The enum extension that exposed this defect requires no remediation and should not be framed as the bug.
- No consumer-app remediation belongs in this issue.

## Sanitized Evidence Summary

- A framework update changed a schema's content (an additive enum extension) while leaving the schema's declared `version:` field byte-identical across the merge range.
- `admin-schema-sync`'s contracted gating — auto-apply for patch, confirm for minor, migrate for major — keys entirely off that declared field, so no confirmation gate fired for a change that was semantically a minor bump.
- **The outcome in this instance was harmless and is reported as such:** the change was additive and backward-compatible; the hook-side canonical operation list already carried the new values (merged in the same range, so no schema/validator drift); the pack test suite passed in full; and no consumer artifact in this project validates against the affected schema at all.
- The defect is the mechanism, not the change: nothing in the framework enforces that a schema content change moves its declared version, and the skill responsible for gating has no deterministic core with which to check — it is the only skill in the update chain that carries prose instructions alone, while its siblings in the same flow each carry a deterministic script core.
- The open failure mode: a future *breaking* schema change shipped without a version bump would silently auto-apply, defeating the migration gate designed to prevent exactly that.

## Framework Context Anchors

### Skills

- `.claude/skills/admin-schema-sync/SKILL.md` — the version-aware update contract (patch/minor/major tiers); the skill's entire surface, prose-only, no scripts
- `.claude/skills/admin-factory-update/` — composed update flow; gates schema-sync on `schema_changed` from its deterministic front-gate
- `.claude/skills/admin-factory-update/scripts/run-delta-scan.ts` — deterministic core sibling (flags `schema_changed`)
- `.claude/skills/admin-apply-framework-update/scripts/run-reconcile.ts` — deterministic core sibling

### Documentation

- `.claude/docs/reference-index.md` — primary lookup surface; rows for `admin-schema-sync` and `run-delta-scan.ts`
- `.claude/docs/framework-overview.md` — framework intent; operator-authority model
- `.claude/docs/architecture.md` — framework intent vs framework contract
- `.claude/docs/validation.md` — deterministic verification doctrine
- `.claude/docs/commands.md` — the documented `admin-schema-sync` command surface

### Workflow

- None consulted for this report.

### Principles

- None consulted for this report.

### Root Artifacts

- `.claude/schemas/browser-pack.schema.yaml` — the schema whose content moved without its version
- `.claude/hooks/infrastructure/pack-manifest-shared.ts` — the hook-side canonical operation list that already carried the new values (evidence of no drift)

## Doc/Code Tensions

1. **The skill contract documents three version tiers with distinct operator-facing consequences, but the framework never validates the field those tiers are read from.** The documented behavior is coherent; its precondition is unenforced. Resolved framework term: this is a **gate-trigger integrity** defect, not a schema defect — the schema change itself was valid.

2. **`validation.md` establishes deterministic verification as framework doctrine, and the update chain's other admin skills each carry a deterministic script core — yet the skill whose sole purpose is deciding whether to gate the operator carries none.** The doctrine and the implementation diverge precisely where operator authority is at stake.

3. **`admin-factory-update` computes `schema_changed` deterministically from the two-tree merge range** (`run-delta-scan.ts`), so the framework *already knows* a schema's content changed — and then hands that fact to a skill that decides what to do about it by reading a self-declared version string instead. The deterministic evidence needed to close this gap is already being computed one step upstream and discarded.
