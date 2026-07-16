# Planning Brief

Imported seed: `issues/open/handoff-envelope-ownership.md`

## User Intent Snapshot

Requested change: Establish single ownership of the handoff envelope definition so that every framework skill declaring a skill-local handoff schema accepts a handoff valid under the published definition surface, and fix the manifest input-type vocabulary gap that blocks the same skill's dispatch.

Outcome sought: The set of handoffs the orchestrator can legally emit and the set each skill will accept always intersect. A blueprint walk never strands at a phase because two framework-owned validators demand mutually exclusive handoff shapes.

Why this matters now: An operator's production cutover is stranded at its terminal checkpoint phase. Three of four skills carrying skill-local handoff schemas are provably undispatchable through the canonical spawn lane, and nothing in the framework detects or reports this class of regression.

Constraints and exclusions: Do not relax the orchestrator's handoff validator; do not fix per-skill or per-field; do not weaken skill `inputs` validation strictness; consumer-side configuration is out of scope.

Decision trigger: Ownership is operator-locked — the published definition surface (`handoff-schema.md`) owns the envelope; skill-local schemas own `inputs` only. Planning must settle the enforcement mechanism that prevents a skill schema from contradicting the envelope, because that choice shapes every downstream fix.

## Observed Symptom

Dispatching a skill that carries a skill-local handoff JSON Schema fails in one of two mutually exclusive ways:

- A handoff carrying the canonical envelope is rejected by the skill's own schema (`additionalProperties: false` at the handoff root and inside `outputs`). The skill halts `INVALID_HANDOFF` in its handoff parser before any phase logic runs, so no execution log is written and the orchestrator's log-reading verification has nothing to read.
- A handoff omitting the envelope to satisfy the skill schema is blocked by the orchestrator's PreToolUse handoff validator before the skill is reached.

A single dispatch produced ten simultaneous schema violations: eight root-level envelope fields plus two `outputs` fields. The skill-owned `inputs` payload was fully valid throughout; only the envelope — the part the skill does not own — was contested.

Verified against live surfaces in this import pass:

- `dev-cf-workers-deploy/data/deploy-handoff.schema.json` — root permits only `$schema`, `objective`, `subroutines`, `outputs`, `inputs`; `additionalProperties: false` at root (line 124) and inside `outputs` (line 19). Rejects `id`, `mode`, `skill`, `user_confirmation`, `blueprint`, `phase`, `scope`, `verified_inputs` at root and `deliverable_path`/`deliverable_dir`/`ownership` in `outputs`.
- `cast-draft-changelog/data/handoff.schema.json` — root permits only `$schema`, `objective`, `inputs`, `outputs`; strict at root (line 5) and `outputs` (line 91).
- `dev-lens-connector/data/lens-connector-handoff.schema.json` — root additionally permits `mode` and `subroutines`; strict at root (line 137) and `outputs` (line 29).
- `dev-anonymize-dom/schemas/handoff.schema.json` — `additionalProperties: true` at root and `outputs`; unaffected. This is the in-tree target shape.

The orchestrator's validator (`.claude/hooks/validation/validate-handoff-schema.ts`) requires `outputs.log_path` and `outputs.deliverable_path` XOR `outputs.deliverable_dir` unconditionally (lines 1016–1025), so the intersection between what it emits and what the three strict schemas accept is empty.

## Expected Behavior

A handoff written to the framework's declared handoff schema (`.claude/workflow/orchestrator/handoff-schema.md`, Core Fields tier) is accepted by any framework skill that declares itself invocable through the canonical spawn lane. A skill-local schema constrains only the part of the handoff the skill owns and interprets — its `inputs` — and does not adjudicate envelope fields the orchestrator is required to supply. The set of handoffs the orchestrator can legally emit and the set a skill will accept always intersect.

## Scope

- Ownership of the handoff envelope definition, and what enforces it.
- Whether skill-local handoff schemas may assert `additionalProperties: false` at the handoff root or inside `outputs` at all.
- The drift between the published definition surface and every skill-local schema that re-derives it (three strict schemas, mutually inconsistent permitted root sets).
- Conformance coverage asserting that a handoff valid under the definition surface is accepted by each skill that declares a skill-local schema.
- The manifest input-type vocabulary gap: `dev-cf-workers-deploy/SKILL.md` declares `build_poll_budget_seconds` with `type: integer` (line 107), which is absent from the validator's `ALLOWED_TYPES` (`string, path, boolean, number, array, enum, object` — `validate-handoff-schema.ts:74`) while `integer` is legal in JSON Schema. Decide admit-vs-map, and make the mismatch an authoring-time validation error rather than a dispatch-time one.

## Non-Goals

- The orchestrator's handoff validator's own requirements. It enforces the published contract; it is the surface being contradicted, not the contradiction.
- Per-skill `inputs` validation. The affected schemas validate their action branches with `unevaluatedProperties: false` and should continue to.
- The update-reconciliation detection gap (reconciliation classifies a schema-deadlocked workspace as clean). Real, but a separate systemic issue to be seeded independently.
- Any consumer-side deployment configuration, credential, or infrastructure state.

## Deliverables

- Envelope ownership decision recorded and enforced: skill-local schemas aligned so a definition-surface-valid handoff passes all four.
- A single-place envelope permitted-field definition (mechanism to be decided in planning: shared referenced fragment vs. permissive-root rule), with skill schemas no longer restating envelope fields by hand.
- Conformance coverage (fixture-level) that replays a definition-surface-valid handoff against every skill-local handoff schema and fails on rejection; demonstrably fails against the pre-fix schemas.
- Manifest vocabulary fix for `type: integer` plus an authoring-time validation error naming the offending key and the permitted vocabulary.
- Documentation alignment: the definition surface, `skill-shape-contract.md`, and the reference index describe the settled ownership relationship.

## Inputs Reviewed

- Imported seed report: `issues/open/handoff-envelope-ownership.md` (also recorded as lifecycle `seed_path`).
- `.claude/docs/reference-index.md` (Skills section; partial read of the 607-line index scoped to the cited skill rows).
- `.claude/workflow/orchestrator/handoff-schema.md` (full read).
- `.claude/workflow/skill-shape-contract.md` (targeted read, line 136).
- `.claude/hooks/validation/validate-handoff-schema.ts` (targeted reads: `ALLOWED_TYPES`, manifest entry validation, outputs XOR requirement).
- All four skill-local handoff schemas and `dev-cf-workers-deploy/SKILL.md` frontmatter.

## Findings

- The definition surface's Core Fields tier marks `$schema`, `id`, `mode`, `skill`, `inputs`, `outputs`, `user_confirmation` as required in every handoff (handoff-schema.md, Core Fields).
- Three of four skill-local schemas are strict at root and `outputs` and therefore reject required Core Fields; their permitted root sets are mutually inconsistent (`subroutines` only / `mode`+`subroutines` / neither), which evidences independent per-field patching rather than one shared contract.
- One in-tree schema (`dev-anonymize-dom`) is permissive at both levels and works today — the target shape exists in-tree.
- The orchestrator validator enforces the envelope fields needed by the canonical spawn lane, including `$schema`, `skill`, the output-path contract, and `user_confirmation.proceed`; the three strict schemas reject fields from that enforced subset, so their acceptance space still cannot intersect a validator-accepted canonical handoff. The published Core Fields tier is broader than the hook's unconditional required-field checks; that existing doc/code gap is recorded below and is not part of this issue's validator-change scope.
- Sharpened during import grounding: the seed's manifest-vocabulary example is `type: integer` on `build_poll_budget_seconds` (`dev-cf-workers-deploy/SKILL.md:107`). The live `ALLOWED_TYPES` already includes `enum`, so the `deploy_action: enum` declaration is legal; only `integer` is out-of-vocabulary.
- Nothing declares which surface owns the envelope definition, nothing prevents a skill schema from contradicting it, and no conformance test asserts a schema-conformant handoff is acceptable to receiving skills.

## Recommended Direction

Ownership is settled by operator decision: the published definition surface owns the envelope; skill-local schemas own `inputs`. Under that reading a skill-local schema must not assert `additionalProperties: false` at the handoff root or inside `outputs`. Align the three strict schemas to the in-tree permissive pattern while leaving their `inputs` action-branch strictness intact. The inverse reading (skills constrain the whole handoff) is closed and is not re-opened in consultant positions.

The enforcement mechanism is the open planning fork: a shared envelope fragment that skill-local schemas `$ref`, versus a permissive-root rule (no envelope restatement at all) enforced by conformance coverage. Both remove hand re-derivation of the envelope field list — the mechanism that produced the drift. Consultants weigh the two on host-codebase fit. Add fixture-level conformance coverage that fails when any skill-local schema rejects a definition-surface-valid handoff.

Treat the manifest vocabulary gap as a distinct fix in the same issue (operator-locked: one issue, no series split). The resolution is operator-locked to admit: add `integer` to `ALLOWED_TYPES` with integer-specific validation, so the same keyword can never again be legal in JSON Schema but illegal in the manifest vocabulary. Surface any remaining out-of-vocabulary type at authoring time with a diagnostic naming the key and permitted vocabulary.

## Decision Framing

Settled by operator (grill round, 2026-07-16) — not re-opened during consultant passes:

- Envelope ownership: the definition surface (`handoff-schema.md`) owns the envelope; skill-local schemas own `inputs` only.
- Manifest vocabulary: admit `integer` into `ALLOWED_TYPES` with integer-specific validation; do not remap the manifest to `number`.
- Issue shape: one issue with distinct workstreams; no series split.

Open forks for the consultant round:

- Enforcement mechanism: shared `$ref` envelope fragment vs. permissive-root rule plus conformance tests vs. both. Where does the single-place definition live, and how do the four schemas consume it?
- Where does conformance coverage live and run (existing `framework:verify` / `hooks:verify` lanes vs. a new fixture runner)?
- Where does the authoring-time manifest-vocabulary check run (existing manifest validation path vs. a verify-lane gate)?

## Detailed Checklist

### Workstream A — Envelope ownership decision
- [ ] Record the operator-locked ownership decision (definition surface owns envelope; skills own `inputs`) in the surface that owns it.
- [ ] Define the prohibition: skill-local handoff schemas must not assert `additionalProperties: false` at the handoff root or inside `outputs`.
- [ ] Decide the single-place mechanism (open fork): shared `$ref` fragment vs. permissive-root rule; name the file location and consumption pattern for each affected schema.

### Workstream B — Schema alignment
- [ ] Align `dev-cf-workers-deploy/data/deploy-handoff.schema.json` to the decided shape; keep `inputs` action-branch strictness unchanged.
- [ ] Align `cast-draft-changelog/data/handoff.schema.json` likewise.
- [ ] Align `dev-lens-connector/data/lens-connector-handoff.schema.json` likewise.
- [ ] Verify `dev-anonymize-dom/schemas/handoff.schema.json` conforms to the decided mechanism (it is already permissive).
- [ ] Verify each skill's typed `INVALID_HANDOFF` halt still fires on genuinely malformed `inputs`.

### Workstream C — Conformance coverage
- [ ] Author fixture(s): a canonical definition-surface-valid handoff per affected skill (envelope complete, valid `inputs`).
- [ ] Add a runner that validates each fixture against its skill-local schema and fails on rejection.
- [ ] Demonstrate the runner fails against the pre-fix schemas (regression proof).
- [ ] Wire the runner into the existing verification lane so it runs on framework verify.

### Workstream D — Manifest vocabulary
- [ ] Admit `integer` into `ALLOWED_TYPES` (`validate-handoff-schema.ts:74`) with integer-specific value validation (operator-locked); leave `dev-cf-workers-deploy/SKILL.md:107` as authored.
- [ ] Make an out-of-vocabulary manifest input type an authoring-time validation error with a diagnostic naming the key and the permitted vocabulary.
- [ ] Confirm no other in-tree manifest declares an out-of-vocabulary input type.

### Workstream E — Documentation and regression
- [ ] Update `handoff-schema.md`, `skill-shape-contract.md`, and the reference index rows to state the settled ownership relationship.
- [ ] Preserve: orchestrator validator requirements unchanged; `inputs` strictness unchanged; `dev-anonymize-dom` behavior unchanged.
- [ ] Verify a blueprint phase whose skill carries a skill-local handoff schema dispatches through the canonical spawn lane with no hand-editing of framework-owned files (fixture-level replay).

## Acceptance Criteria

- [ ] A handoff valid under the published definition surface is accepted by every skill that declares a skill-local handoff schema.
- [ ] No skill-local handoff schema rejects an envelope field that the definition surface marks required in every handoff.
- [ ] Skill-owned `inputs` validation remains strict; a genuinely malformed `inputs` payload still halts with the skill's typed halt code.
- [ ] The envelope's permitted field set is defined in exactly one place, and no skill-local schema restates or contradicts it (whether by `$ref` or by not constraining the envelope at all is the mechanism fork).
- [ ] Conformance coverage fails when a skill-local schema rejects a definition-surface-conformant handoff, and that coverage fails against the pre-fix schemas.
- [ ] A skill manifest declaring an input type outside the manifest vocabulary is rejected at authoring time with a diagnostic naming the key and the permitted vocabulary — not at dispatch time.
- [ ] A blueprint phase whose skill carries a skill-local handoff schema dispatches through the canonical spawn lane with no hand-editing of any framework-owned file.

## Constraints And Exclusions

- Do not resolve this by relaxing the orchestrator's handoff validator; it enforces the published envelope contract the rest of the framework depends on.
- Do not resolve this per-skill or per-field; permitting one more envelope field in one schema is the patch pattern that produced the current inconsistent state.
- Do not weaken `inputs` validation; the action-branch strictness in the affected schemas is correct and load-bearing.
- Do not treat the previously-working dispatch as evidence the contract held; it predated the strictness by one day and would fail identically today.
- Consumer-side configuration and credentials are not framework scope and must not appear in the fix.

## Done Means

Every framework skill with a skill-local handoff schema accepts a definition-surface-valid handoff, conformance coverage guards that property permanently, and an out-of-vocabulary manifest input type fails at authoring time — so no blueprint walk can strand again on a contested envelope.

## Grounding Anchors

- `.claude/docs/reference-index.md` — first lookup surface; located every skill-local handoff schema and the definition surface bindings (partial read scoped to cited skill rows).
- `.claude/workflow/orchestrator/handoff-schema.md` — the declared handoff definition surface; Core Fields tier and `outputs` contract.
- `.claude/workflow/skill-shape-contract.md` — line 136 states `handoff-schema.md` remains the handoff schema definition surface.
- `.claude/hooks/validation/validate-handoff-schema.ts` — orchestrator validator: `ALLOWED_TYPES` (line 74), manifest entry type check (lines 309–321), outputs XOR requirement (lines 1016–1025).
- `.claude/skills/dev-cf-workers-deploy/data/deploy-handoff.schema.json` — strict skill-local schema; the deadlock reproduced here.
- `.claude/skills/cast-draft-changelog/data/handoff.schema.json` — strict; independently drifted permitted set.
- `.claude/skills/dev-lens-connector/data/lens-connector-handoff.schema.json` — strict; permits `mode` and `subroutines`, evidencing per-field patching.
- `.claude/skills/dev-anonymize-dom/schemas/handoff.schema.json` — permissive at root and `outputs`; the in-tree target shape.
- `.claude/skills/dev-cf-workers-deploy/SKILL.md` — manifest declaring `type: integer` (line 107), outside the validator vocabulary.

## Doc/Code Tensions

- `handoff-schema.md` marks `$schema`, `id`, `mode`, `skill`, `inputs`, `outputs`, and `user_confirmation` as required in every handoff, while `validateHandoffSchema` unconditionally checks `$schema`, `skill`, the output-path contract, and `user_confirmation.proceed` but does not independently require `id`, `mode`, or `inputs` when no manifest or mode-specific branch supplies that requirement. The earlier brief wording that the hook enforces the published contract "exactly" was therefore too strong. This issue keeps the hook's current requirements unchanged; conformance fixtures must be valid under both the published definition and the live validator.
- `skill-shape-contract.md:136` names `handoff-schema.md` as the single handoff definition surface, but three live skill-local schemas contradict that surface by forbidding fields it marks required in every handoff. The doc names one owner; the code permits four with no precedence rule. Confirmed against all four live schemas this pass — this is the defect, stated as a tension.
- The definition surface's Core Fields tier is introduced as "required in every handoff." Confirmed false as written for any skill carrying a strict skill-local schema: for `dev-cf-workers-deploy`, `id`, `mode`, `skill`, and `user_confirmation` are prohibited at root. Neither surface admits the exception.
- The reference index describes skill-local handoff schemas as defining the handoff "accepted by" their skill, implying a subset relationship within the framework contract; in practice the strict schemas define handoffs the framework cannot produce.
- Reference-index coverage is asymmetric: deploy, changelog, and Lens have direct schema rows, while anonymizer has only a parent-skill row. The implementation wording must update the three existing schema rows and add a direct anonymizer-schema row rather than assume four direct rows already exist.
- Seed divergence resolved during import: the seed implies the `deploy_action` manifest keyword is out-of-vocabulary. Live `ALLOWED_TYPES` (`validate-handoff-schema.ts:74`) includes `enum`; the actual out-of-vocabulary type is `integer` on `build_poll_budget_seconds` (`SKILL.md:107`). The seed's structural claim (two vocabularies share keywords with no bridge or cross-check) holds; the offending keyword is sharpened.
- Vocabulary resolution carried from the seed: this is not a "malformed handoff" — the handoff is well-formed under the published schema and its `inputs` are valid. The precise framing is a contested envelope with no declared owner.

## Addendum Log

- 2026-07-16: Issue imported from portable seed `issues/open/handoff-envelope-ownership.md`; all seed contracts re-verified against live surfaces; manifest-vocabulary example sharpened from `enum` to `integer`.
- 2026-07-16: Planning grill round 1 — operator locked envelope ownership to the definition surface, `integer` admission into `ALLOWED_TYPES`, and single-issue shape; enforcement mechanism left as the consultant fork.
- 2026-07-16: Codex position grounding corrected the brief's claim that the live hook enforces every published Core Field; validator harmonization remains out of scope.
- 2026-07-16: Round-2 rebuttal grounding corrected the reference-index work item from four existing schema rows to three updates plus one new anonymizer-schema row.
