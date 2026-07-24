# Planning Brief

Seed: `issues/open/resume-canon-provenance.md`

## User Intent Snapshot

Requested change: Make compact-boundary park/resume carry decision *provenance*, so orchestrator judgment calls stop resuming with operator-grade authority.
Outcome sought: Register entries tagged by authority (`operator` / `framework` / `judgment`); on resume, boundary-touching `judgment` entries are re-grounded against framework docs before re-use instead of silently inherited.
Why this matters now: A wrong orchestrator artifact-placement judgment survived a dozen parks/resumes byte-exact and was inherited by six blueprint phases; every integrity check passed while the decision itself was never re-examined.
Constraints and exclusions: Operator authority is final (never re-validated); digest verification stays byte-exact and unchanged; resume must not become a full re-derivation; the placement error itself is a separate seed (artifact-root-enforcement) — this issue is the propagation vector only.
Decision trigger: Approve the synthesized planning brief; the five materialization forks (attach point, boundary marking, versioning, enforcement lane, sibling sequencing) are already operator-settled per the grill pass.

## Scope

- `.claude/schemas/resume-state.schema.yaml` — new `decisions_register` array (per-entry `decision`, `authority`, `evidence`, `touches_boundary`), version bump to `1.1.0`.
- `.claude/hooks/validation/validate-yaml-frontmatter.ts` — accept the explicit version set {`1.0.0`, `1.1.0`} for resume-state; `1.0.0` artifacts are treated as fully untagged.
- `.claude/skills/admin-create-resume-state/SKILL.md` — authoring obligation to classify entries at park time.
- `.claude/workflow/orchestrator/compact-boundary-resume.md` (and the mirrored resume steps in `startup.md`'s Session Resume Protocol) — re-grounding step for boundary-touching `judgment` entries.
- Validation/fixture lane: `.claude/hooks/tests/test-resume-state-contract.ts`, `.claude/skills/admin-create-resume-state/kit/fixtures/`.

## Non-Goals

- No change to parked-handoff digest/path/timestamp/proceed verification.
- No re-validation of operator decisions.
- No new artifacts, no new skills.
- No fix for the artifact placement rule itself (separate seed).
- No redesign of park shapes (`resume-dispatch-semantics` seed owns armed-gate vs re-entry-reference).
- No hook/predicate enforcement of the re-grounding step in this issue — prose-first with a recorded check; hook backing is an explicit follow-up candidate only if prose proves insufficient.
- No retro-tagging of decisions hiding in `open_items_register` descriptions or body prose of existing `1.0.0` artifacts; they degrade wholesale to untagged (= `judgment`).

## Deliverables

- Schema `1.1.0`: new `decisions_register` array whose items carry `decision` (string), `authority` (enum `operator`/`framework`/`judgment`), `evidence` (operator quote or doc path), and `touches_boundary` (boolean; absent/unclear defaults to `true`).
- Validator update: resume-state accepts the explicit version set {`1.0.0`, `1.1.0`}; `1.0.0` degrades to fully-untagged (= `judgment`) semantics.
- Parking-skill authoring contract update (classification + boundary-flag obligation, log evidence).
- Resume runbook + startup protocol re-grounding step, scoped to `judgment` entries with `touches_boundary: true`, prose-enforced with the check recorded so skipping it is auditable.
- Fixture reproducing the seed failure: wrong artifact-placement judgment in a register is caught at resume, not inherited.
- Regression: operator/framework entries and non-boundary judgment entries resume with zero added friction.

## Inputs Reviewed

- Seed report `issues/open/resume-canon-provenance.md`.
- `.claude/schemas/resume-state.schema.yaml` (live schema, v1.0.0).
- `.claude/skills/admin-create-resume-state/SKILL.md` (park-time authoring contract).
- `.claude/workflow/orchestrator/compact-boundary-resume.md` (resume runbook).
- `.claude/workflow/orchestrator/startup.md` Session Resume Protocol (resume gate steps).
- `.claude/hooks/validation/validate-yaml-frontmatter.ts` (schema validator: exact-version check, enum + item_fields support).
- Sibling seed `issues/open/resume-dispatch-semantics.md` (overlapping surfaces).

## Findings

- Confirmed gap: the schema carries no authority/provenance field anywhere; the runbook and startup gate verify only path, digest, timestamp, and `proceed: false`.
- The schema has **no dedicated field for carried decisions at all**. Decisions can only ride inside `open_items_register[].description` free prose, `next_phase_dispatch_cue`, `operator_authorizations_carried_forward`, or untyped body prose. The seed's phrase "register entry shape" underdetermines the attach point.
- `open_items_register` items already carry a `category` enum (`blocker`/`followup`/`operator_question`/`verification`/`deferred`) and the validator already supports nested `item_fields` enum validation — adding `authority` as an item field is mechanically cheap.
- The validator enforces an **exact single-version match** (`docVersion === currentVersion` for resume-state). A naive bump to `1.1.0` makes every existing untagged artifact hard-fail validation rather than degrade gracefully — this clashes with the seed's degradation requirement and must be resolved (optional-field-within-version vs multi-version acceptance).
- `operator_authorizations_carried_forward` is already implicitly `operator`-provenance; `last_green_verdicts` is already implicitly `framework`-provenance (verified verdicts). Only unstructured decision content lacks provenance.
- Sibling seed `resume-dispatch-semantics` proposes its own schema discriminator (`parked_handoff_role`) plus edits to the same skill and runbook. Two independent schema bumps to the same file need sequencing.
- Enforcement reality: schema shape is hook-enforced (`validate-yaml-frontmatter.ts` on write); resume behavior (runbook steps) is orchestrator-followed prose. The re-grounding gate's enforcement lane (prose-only vs hook-backed) is an open fork.

## Decision Framing

All five materialization forks are operator-settled (grill pass, 2026-07-24); they are recorded here as locked decisions and are not re-opened by consultant positions:

- Fork A — attach point: **settled — new `decisions_register` array** (`decision`, `authority`, `evidence`, `touches_boundary`). Decisions become first-class structured data; untaggable prose decisions were the laundering channel this issue closes.
- Fork B — boundary marking: **settled — park-time `touches_boundary` flag** stamped by the parking skill, with conservative default: absent or unclear = `true` (gets re-grounded). Resume stays deterministic; a lazy classifier fails safe.
- Fork C — versioning: **settled — bump to `1.1.0` and teach the validator to accept {`1.0.0`, `1.1.0`}**, with `1.0.0` treated as fully untagged (= `judgment`). Honest version signal, existing parks stay resumable, complies with the `admin-schema-sync` unbumped-edit gate.
- Fork D — enforcement lane: **settled — prose-first with a recorded re-grounding check**; the recording requirement makes skipping auditable. Hook/predicate backing is a named follow-up candidate only if prose proves insufficient.
- Fork E — sibling sequencing: **settled — sequence with `resume-dispatch-semantics`; whichever issue is further along lands first**, and the second rebases onto the schema version the first established. No merge of the two issues.

## Detailed Checklist

- [ ] Schema workstream
  - [ ] Add `decisions_register` array to `resume-state.schema.yaml` with item fields `decision` (string), `authority` (enum `operator`/`framework`/`judgment`), `evidence` (string), `touches_boundary` (boolean, conservative-default `true` semantics).
  - [ ] Bump `_schema_version` values to include `1.1.0`.
  - [ ] Keep `operator` entries carrying quote evidence and `framework` entries carrying doc-path evidence per seed.
- [ ] Validator workstream
  - [ ] Teach `validate-yaml-frontmatter.ts` to accept the explicit resume-state version set {`1.0.0`, `1.1.0`} in place of the single exact-version check.
  - [ ] Preserve hard-fail behavior for versions outside the set and for malformed `decisions_register` items.
- [ ] Parking skill workstream
  - [ ] Add classification + `touches_boundary` flagging obligation to `admin-create-resume-state` Step 3.
  - [ ] Log evidence of classification in the Step 5 log sections.
- [ ] Resume gate workstream
  - [ ] Add prose re-grounding step to `compact-boundary-resume.md` Resume After Compact: `judgment` + `touches_boundary: true` entries re-checked against the relevant grounding doc before first re-use.
  - [ ] Mirror in `startup.md` Session Resume Protocol steps 3–4 vicinity.
  - [ ] Define where the re-grounding check is recorded so a skipped check is visible/auditable.
- [ ] Verification workstream
  - [ ] Fixture: register with wrong artifact-placement `judgment` entry → caught at resume.
  - [ ] Fixture: untagged legacy register → treated as `judgment`.
  - [ ] Regression: operator/framework/non-boundary-judgment entries resume friction-free.
  - [ ] Wire into existing lanes (`test-resume-state-contract.ts`, skill kit fixtures, `hooks:verify`).
- [ ] Preservation constraints
  - [ ] Digest/path/timestamp/proceed verification unchanged.
  - [ ] `admin-create-resume-state` halt codes unchanged.
  - [ ] `selected_extension_ids` recovery rule untouched.

## Acceptance Criteria

- Schema `1.1.0` accepts and validates `decisions_register` with the three-value `authority` enum and `touches_boundary` flag; untagged entries and whole `1.0.0` artifacts are treated as `judgment`, and existing `1.0.0` parks still validate.
- Parking skill writes classified registers; its log shows the classification happened.
- On resume, a `judgment`-tagged entry naming an artifact path or ownership boundary is re-grounded against framework docs before any dependent dispatch, and the re-grounding is recorded.
- A fixture reproduces the seed failure: a register carrying a wrong artifact-placement judgment is caught at resume rather than inherited.
- Operator-authorized decisions resume with zero added friction.

## Done Means

A parked register distinguishes who authorized each carried decision, and resuming re-checks only the risky minority (boundary-touching orchestrator judgment) against framework docs before re-adopting it — with everything else exactly as cheap as today.

## Grounding Anchors

- `.claude/schemas/resume-state.schema.yaml` - live register field inventory; confirmed absence of any authority field and of any dedicated decisions field.
- `.claude/skills/admin-create-resume-state/SKILL.md` - park-time authoring contract (Steps 3–5) that would carry the classification obligation.
- `.claude/workflow/orchestrator/compact-boundary-resume.md` - resume verification vocabulary (path/digest/timestamp/proceed) confirming the gap.
- `.claude/workflow/orchestrator/startup.md` - Session Resume Protocol steps that mirror the resume gate.
- `.claude/hooks/validation/validate-yaml-frontmatter.ts` - schema enforcement mechanics: exact-version check, enum + nested `item_fields` validation.
- `.claude/docs/reference-index.md` - lookup surface for skill/runbook/schema rows (read, partial: skills section consulted; unrelated build/satellite rows skipped).
- `issues/.scripts/lifecycle.ts` - issue-state creation surface used for materialization.

## Doc/Code Tensions

- Seed's "extend the resume-state register entry shape" presumes a register that carries decisions; the live schema has no decisions field — only `open_items_register` (categorized open items), `operator_authorizations_carried_forward`, `last_green_verdicts`, and free body prose. The attach point is a real design fork, not a mechanical edit.
- Seed's "schema-version the change so existing untagged registers degrade gracefully" conflicts with `validate-yaml-frontmatter.ts`, which hard-fails any resume-state whose `_schema_version` differs from the single current version. Graceful degradation requires either an optional field without version-gating semantics or validator multi-version support.
- Seed's own confirmed gap holds: `compact-boundary-resume.md` and `startup.md` verify artifact integrity only; no authority vocabulary exists anywhere on the resume path.
- Sibling seed `resume-dispatch-semantics.md` independently modifies the same schema, skill, and runbook; unsequenced, the two issues collide on `_schema_version` and on `admin-create-resume-state` step wording.

## Addendum Log

- Imported from portable seed `issues/open/resume-canon-provenance.md`; planning grill pass requested by operator at import.
- Grill round 1 (2026-07-24): operator approved all five recommended fork resolutions (decisions_register attach point, park-time boundary flag, dual-version validator acceptance, prose-first recorded re-grounding, sequenced sibling landing); integrated into scope, deliverables, decision framing, checklist, and acceptance criteria.
