# Planning Brief

Seed: `issues/open/resume-canon-provenance.md`

## User Intent Snapshot

Requested change: Make compact-boundary park/resume carry decision *provenance*, so orchestrator judgment calls stop resuming with operator-grade authority.
Outcome sought: Register entries tagged by authority (`operator` / `framework` / `judgment`); on resume, boundary-touching `judgment` entries are re-grounded against framework docs before re-use instead of silently inherited.
Why this matters now: A wrong orchestrator artifact-placement judgment survived a dozen parks/resumes byte-exact and was inherited by six blueprint phases; every integrity check passed while the decision itself was never re-examined.
Constraints and exclusions: Operator authority is final (never re-validated); digest verification stays byte-exact and unchanged; resume must not become a full re-derivation; the placement error itself is a separate seed (artifact-root-enforcement) — this issue is the propagation vector only.
Decision trigger: Approve this synthesized planning brief; the five materialization forks (attach point, boundary marking, versioning, enforcement lane, sibling sequencing) are already operator-settled per the grill pass, and the six encoding forks below are resolved by this synthesis.

## Scope

- `.claude/schemas/resume-state.schema.yaml` — new `decisions_register` array (per-entry `decision`, `authority`, `evidence`, `touches_boundary`), `version:` bump to `1.1.0`, `_schema_version` enum widened to both accepted versions.
- `.claude/hooks/validation/validate-yaml-frontmatter.ts` — accept the explicit version set {`1.0.0`, `1.1.0`} for resume-state, with both versions running the full field-validation body; only the `decisions_register` required-field check is version-gated.
- `.claude/skills/admin-create-resume-state/SKILL.md` — park-time classification obligation, anti-laundering clause, classification evidence in the log.
- `.claude/workflow/orchestrator/compact-boundary-resume.md` (and the mirrored steps in `startup.md`'s Session Resume Protocol) — re-grounding step for boundary-touching `judgment` entries, its report placement, and the consequence of a rejected verdict.
- Validation/fixture lane: `.claude/hooks/tests/test-resume-state-contract.ts`, `.claude/skills/admin-create-resume-state/kit/fixtures/`.
- `.claude/docs/reference-index.md` — the validator row's "strict resume-state versioning" description becomes wrong on landing.

## Non-Goals

- No change to parked-handoff digest/path/timestamp/proceed verification.
- No re-validation of operator decisions. `operator_authorizations_carried_forward` and `last_green_verdicts` are explicitly outside the re-grounding scope at every schema version.
- No new artifacts, no new skills, no post-resume artifact.
- No mutation of `resume-state.md` during resume.
- No fix for the artifact placement rule itself (separate seed).
- No redesign of park shapes (`resume-dispatch-semantics` seed owns armed-gate vs re-entry-reference).
- No hook/predicate enforcement of the re-grounding step in this issue — prose-first with a recorded check; a seventh predicate is named as a follow-up shape only, and the existing six-predicate chain is unchanged.
- No retro-tagging of decisions hiding in `open_items_register` descriptions or body prose of existing `1.0.0` artifacts; they degrade wholesale to untagged (= `judgment`).
- No general per-field, per-version requiredness framework in the validator. The `decisions_register` version gate is a named special case sized like the existing resume-state special case.

## Deliverables

- Schema `1.1.0`: new `decisions_register` array whose items carry `decision` (string, required), `authority` (enum `operator`/`framework`/`judgment`, required), `evidence` (string, required for all three authority values), and `touches_boundary` (boolean, explicit `required: false`; absent or unclear means `true`).
- Schema `_schema_version` enum widened to `["1.0.0", "1.1.0"]` alongside the `version:` bump.
- Validator update: resume-state accepts the explicit version set {`1.0.0`, `1.1.0`}; **both accepted versions run the full field-validation body** and neither reaches the generic legacy short-circuit. `1.0.0` degrades to fully-untagged (= `judgment`) semantics at the runbook layer, not by skipping validation.
- Parking-skill authoring contract update: classification obligation, `touches_boundary` stamping, authority-appropriate evidence, an explicit prohibition on carrying decisions outside `decisions_register`, and classification counts in the park log.
- Resume runbook + startup protocol re-grounding step, scoped to `judgment` entries with `touches_boundary` true or absent, reported before the operator is asked to choose, with a rejected verdict halting dependent dispatch.
- Test lane split into deterministic schema/language assertions and a scenario-level acceptance note, with the legacy-acceptance regression as the highest-value new case.
- Regression: operator/framework entries and non-boundary judgment entries resume with zero added friction.

## Inputs Reviewed

- Seed report `issues/open/resume-canon-provenance.md`.
- `.claude/schemas/resume-state.schema.yaml` (live schema, v1.0.0).
- `.claude/skills/admin-create-resume-state/SKILL.md` (park-time authoring contract).
- `.claude/workflow/orchestrator/compact-boundary-resume.md` (resume runbook).
- `.claude/workflow/orchestrator/startup.md` Session Resume Protocol (resume gate steps).
- `.claude/hooks/validation/validate-yaml-frontmatter.ts` (schema validator: exact-version check, legacy short-circuit, enum + item_fields support).
- `.claude/hooks/validation/freshness-predicates.ts` (resume readiness predicate chain).
- `.claude/hooks/tests/test-resume-state-contract.ts` (existing resume-state regression suite).
- `.claude/docs/reference-index.md` (index rows for every file this issue edits).
- Sibling seed `issues/open/resume-dispatch-semantics.md` (overlapping surfaces).
- Both planning consultant positions and both rebuttal addendums.

## Findings

- Confirmed gap: the schema carries no authority/provenance field anywhere; the runbook and startup gate verify only path, digest, timestamp, and `proceed: false`.
- The schema has **no dedicated field for carried decisions at all**. Decisions can only ride inside `open_items_register[].description` free prose, `next_phase_dispatch_cue`, `operator_authorizations_carried_forward`, or untyped body prose. The seed's phrase "register entry shape" underdetermines the attach point.
- `open_items_register` items already carry a `category` enum (`blocker`/`followup`/`operator_question`/`verification`/`deferred`) and the validator already supports nested `item_fields` enum validation — adding `authority` as an item field is mechanically cheap.
- The validator enforces an **exact single-version match** for resume-state and returns immediately on mismatch. A naive bump to `1.1.0` makes every existing untagged artifact hard-fail rather than degrade gracefully.
- **The obvious minimal fix for that is a trap.** Immediately after the resume-state exact-version check, a generic legacy branch returns `{ errors: [] }` — success with no required-field, pattern, or nested-item validation at all. Relaxing only the resume-state check drops every `1.0.0` artifact into that branch, and `predicateResumeStateArtifact` delegates its entire schema check to this validator. The resume gate would report `resume_state_artifact: ok` on an artifact it never validated: strictly worse than today, and an inversion of this issue's intent.
- **Nested item fields are required by default.** The validator errors with `<field>[i].<name>: required field is missing` unless the schema sets `required: false`. A plain boolean `touches_boundary` would hard-fail every park that omits it, converting the settled conservative default into a park-time regression.
- `_schema_version` is validated twice: by the resume-state special case and by the ordinary field-level enum check against the schema's `values:` list. Both must accept the version set or a valid `1.1.0` artifact fails on the second check.
- An existing regression asserts the current error text verbatim (`blocks resume artifact with legacy schema version` asserts `_schema_version: must be "1.0.0"`), and the suite's fixture builder defaults to `schemaVersion '1.0.0'`. This issue changes that message and must update the assertion.
- `operator_authorizations_carried_forward` is already implicitly `operator`-provenance and is a required top-level field; `last_green_verdicts` is already implicitly `framework`-provenance. Only unstructured decision content lacks provenance.
- Sibling seed `resume-dispatch-semantics` proposes its own schema discriminator (`parked_handoff_role`) plus edits to the same skill and runbook. Two independent schema bumps to the same file need sequencing.
- **Enforcement reality (corrected).** Artifact integrity and resume readiness are *predicate-enforced*: `evaluateResumeReadiness` composes six named checks that block the canonical dispatch lane, and the runbook prose mirrors that chain rather than substituting for it. Only the *new semantic act* — reading framework evidence and judging whether a carried decision is still valid — is prose-followed, because hook backing was expressly excluded. The earlier "resume behavior is prose" framing was too broad.
- **Recording has no existing home.** Neither resume runbook writes a post-resume artifact, and rewriting the parked artifact during resume would fight the `prepared_at` freshness comparison and trip the parking skill's own stale-artifact reconciliation. The recording surface must therefore be a report into an existing operator-facing step.
- **Ordering defect in the obvious recording anchor.** In `startup.md`'s Session Resume Protocol, step 8 presents resume options and step 9 summarizes recovered state. A verdict delivered at step 9 reaches the operator *after* they have been asked to choose.

## Judge Synthesis

Both positions accept the five settled forks and differ only on encoding. Six encoding forks were live; all six resolve on evidence, and none needs an operator call.

**1. `touches_boundary` encoding — resolved for Codex.** Claude's independent position argued the field should be required so "absent" becomes unrepresentable. Codex's counter is normatively correct and Claude conceded it in rebuttal: Fork B settled the words "absent or unclear = `true`", and requiring the field *deletes* the absent case rather than encoding it, which narrows an operator-settled contract. The faithful encoding is `required: false` plus identical absence-means-`true` language in both resume protocols. Claude's underlying concern survives as a test obligation, not a schema change.

**2. Validator instruction wording — resolved for Claude, adopted by Codex in rebuttal.** Codex's independent position asked to "treat `1.0.0` as legacy" and "bypass `1.1.0` field requirements". That vocabulary maps onto a live branch that returns success without validating anything, and the resume gate delegates its whole schema check to it. Codex adopted the correction outright. The instruction is therefore stated in code terms: both accepted versions run the full field-validation body; only the `decisions_register` required-field check is version-gated. The regression proving a malformed `1.0.0` digest still blocks is the single most important new test in this issue.

**3. Legacy `1.0.0` re-grounding scope — merged, closer to Claude.** Codex asked resume to evaluate *all* legacy `1.0.0` carried decision content as boundary-touching judgment. The conservative principle is right, but the rule as stated fails twice: a `1.0.0` artifact has no enumerable decision list (that absence *is* this issue's founding finding), so "all carried decision content" has no bounded input set; and it would sweep `operator_authorizations_carried_forward` — a required top-level field the Findings already treat as implicitly operator-provenance — into re-grounding, contradicting the hard constraint that operator authority is never re-validated. Merged rule: keep Codex's conservative default, bound it to what is enumerable and about to be used — the `next_phase_dispatch_cue` and the `open_items_register` entries the resuming session is about to act on — with `operator_authorizations_carried_forward` and `last_green_verdicts` explicitly excluded at every version.

**4. Recording surface — merged, Codex's surface class at Claude's placement.** Both converge on reporting into an existing step rather than a new artifact, for the same reason. Codex named `startup.md` step 9; live, step 8 already presents resume options, so step 9 is too late to inform a choice. The report goes after step 4 (parked-handoff verification) and before step 8 in `startup.md`, and between step 4 and step 5 (dispatch-cue presentation) in `compact-boundary-resume.md`. Skipping it is visible because the operator is asked to authorize without having seen a report.

**5. Rejected-verdict consequence — adopted from Codex.** Claude specified where the outcome is reported but never what `rejected` *does*. Codex's rule — halt dependent dispatch until the recovered next action is repaired or the operator explicitly decides it — closes that hole and composes with the existing shape: the runbook already gates dispatch on explicit operator authorization, so "halt" is a refusal to request that authorization, not a new gate.

**6. Test classes and the anti-laundering clause — adopted from Codex.** No static fixture can prove an orchestrator *semantically* rejects a bad judgment; the acceptance criteria must separate deterministic (shape validates, runbook language present) from scenario-level (the judgment call itself). And newly authored `1.1.0` parks must be forbidden from hiding decisions in `open_items_register` or body prose — without that clause `decisions_register` is opt-in and the laundering channel stays open.

Both positions independently reached the same conclusions on register shape, on `evidence` being required for all three authority values with `judgment` carrying an inference basis, and on sibling ordering. On ordering, Fork E's stated tiebreak (further-along issue lands first) does not resolve — both issues are at `P-draft` — so the engineering tiebreak applies: this issue changes the versioning *mechanism*, so it lands first and the sibling's bump becomes a one-line set extension. Reversed, the sibling ships a second single-version bump and this issue rewrites the mechanism and the assertion string twice.

## Decision

Implement the five settled forks with these encodings:

- **Schema.** Add `decisions_register` (array) with item fields `decision` (string), `authority` (enum, three values), `evidence` (string) — all required — and `touches_boundary` (boolean, explicit `required: false`). Bump `version:` to `1.1.0` and widen the `_schema_version` enum `values:` to `["1.0.0", "1.1.0"]`. `decisions_register` is required at `1.1.0`; an empty list is the valid "no carried decisions" park.
- **Validator.** Replace the resume-state single-version equality check with an accepted-set membership test that **falls through to the full field-validation body**, explicitly not to the generic legacy short-circuit. Versions outside the set keep today's hard fail. Gate only the `decisions_register` required-field check on `1.1.0`, as a named special case.
- **Parking skill.** Extend Step 3's required-frontmatter list with `decisions_register`, the classification obligation, authority-appropriate evidence (`operator` = quote, `framework` = doc path, `judgment` = inference basis), the `touches_boundary` stamp, and the prohibition on carrying decisions outside the register. Extend Step 5's verification notes with classification counts.
- **Resume gate.** Add the re-grounding step scoped to `judgment` entries whose `touches_boundary` is true or absent. Report each re-grounded decision, the framework path consulted, and a `confirmed`/`rejected` verdict *before* the operator is asked to choose or authorize. A `rejected` verdict halts dependent dispatch until the recovered next action is repaired or the operator explicitly decides it. On `1.0.0` artifacts, apply the bounded legacy rule from Judge Synthesis fork 3.
- **Sequencing.** Land before `resume-dispatch-semantics`; the sibling rebases onto the accepted-version set this issue establishes.

## Dependencies

- `resume-dispatch-semantics` must not bump `resume-state.schema.yaml` before this issue lands. Its `parked_handoff_role` work rebases onto the accepted-version set rather than assuming `1.1.0` is still the next free version.
- `admin-schema-sync`'s unbumped-edit gate is the reason the version bump is not optional; a schema content edit without a bump requires operator confirmation.

## Detailed Checklist

- [ ] Schema workstream
  - [ ] Add `decisions_register` to `fields` in `.claude/schemas/resume-state.schema.yaml` as `type: array` with `item_fields`: `decision` (string), `authority` (enum `operator`/`framework`/`judgment`), `evidence` (string), `touches_boundary` (boolean, `required: false`).
  - [ ] Add `decisions_register` to `required_fields` and confirm the validator's version gate is what keeps `1.0.0` from failing on it.
  - [ ] Bump `version:` to `1.1.0`.
  - [ ] Widen the `_schema_version` field enum `values:` to `["1.0.0", "1.1.0"]` — the field-level enum check runs independently of the resume-state special case.
  - [ ] Document in the item description that `evidence` carries a quote for `operator`, a doc path for `framework`, and the inference basis for `judgment`.
  - [ ] Document that absent `touches_boundary` means `true`.
- [ ] Validator workstream
  - [ ] Replace the resume-state `docVersion !== currentVersion` equality check in `validateFrontmatter` with an accepted-set membership test over {`1.0.0`, `1.1.0`}.
  - [ ] Ensure an accepted resume-state version cannot reach the generic legacy short-circuit that returns `{ errors: [] }`; verify by inspection that the fall-through lands in the required-fields loop.
  - [ ] Gate the `decisions_register` required-field check on `1.1.0` as a named special case; do not introduce a general per-field version mechanism.
  - [ ] Preserve hard-fail for versions outside the set and for malformed `decisions_register` items.
  - [ ] Preserve the existing missing-`_schema_version` error path.
- [ ] Parking skill workstream
  - [ ] Add `decisions_register` to Step 3's required frontmatter list in `.claude/skills/admin-create-resume-state/SKILL.md` with the classification obligation.
  - [ ] State the authority-appropriate evidence rule for all three values.
  - [ ] State the `touches_boundary` stamping obligation and that unclear resolves to `true`.
  - [ ] Add the anti-laundering clause: carried decisions must not be recorded only in `open_items_register` descriptions, `next_phase_dispatch_cue`, or body prose.
  - [ ] Add classification counts to Step 5's verification notes so the park log shows classification happened.
  - [ ] Confirm no new halt code is needed; classification shortfall is not a halt condition.
- [ ] Resume gate workstream
  - [ ] Insert the re-grounding step into `## Resume After Compact` in `.claude/workflow/orchestrator/compact-boundary-resume.md` between step 4 (parked-handoff verification) and step 5 (dispatch-cue presentation).
  - [ ] State the report contents: decision, framework path consulted, `confirmed` or `rejected` verdict.
  - [ ] State the rejected-verdict consequence: dependent dispatch halts until the recovered next action is repaired or the operator explicitly decides it; authorization is not requested until then.
  - [ ] State the bounded legacy rule for `1.0.0` artifacts: re-ground the `next_phase_dispatch_cue` and the `open_items_register` entries about to be acted on; exclude `operator_authorizations_carried_forward` and `last_green_verdicts`.
  - [ ] Mirror all of the above into `## Session Resume Protocol` in `.claude/workflow/orchestrator/startup.md`, placed after step 4 and before step 8.
  - [ ] Leave the six-predicate chain in `.claude/hooks/validation/freshness-predicates.ts` unchanged; name the seventh predicate as the follow-up shape only.
- [ ] Verification workstream — deterministic
  - [ ] Update the `blocks resume artifact with legacy schema version` assertion string in `.claude/hooks/tests/test-resume-state-contract.ts`; check the fixture builder's `schemaVersion` default while there.
  - [ ] **Highest priority:** a `1.0.0` artifact with a malformed `next_phase_handoff_digest` still blocks — proves the accepted set did not disable field validation.
  - [ ] A `1.0.0` artifact with no `decisions_register` validates and resumes.
  - [ ] A `1.1.0` artifact with a bad `authority` value blocks with a `decisions_register[0].authority` message.
  - [ ] A `1.1.0` entry omitting `touches_boundary` validates (proves the `required: false` annotation is present).
  - [ ] A `1.1.0` artifact missing `decisions_register` entirely blocks.
  - [ ] An unsupported version (e.g. `1.2.0`) still hard-fails.
  - [ ] Runbook language assertions: both resume protocols contain the absence-means-`true` rule, the report contents, and the rejected-verdict consequence.
  - [ ] `bun run hooks:typecheck` and `bun run hooks:verify` green.
- [ ] Verification workstream — scenario-level
  - [ ] Seed-failure fixture in `.claude/skills/admin-create-resume-state/kit/fixtures/` following the existing fixture naming pattern: a register carrying a wrong artifact-placement `judgment` entry.
  - [ ] Record explicitly that the fixture proves the *shape and the runbook obligation*, not that an orchestrator semantically rejects the judgment; the semantic rejection is scenario/manual verification under the prose-first lane.
- [ ] Docs workstream
  - [ ] Update the `.claude/hooks/validation/validate-yaml-frontmatter.ts` row in `.claude/docs/reference-index.md` — "strict resume-state versioning" becomes wrong on landing.
  - [ ] Re-check the `resume-state.schema.yaml`, `admin-create-resume-state`, `compact-boundary-resume.md`, `startup.md`, and `test-resume-state-contract.ts` index rows after implementation.
- [ ] Preservation constraints
  - [ ] All six existing resume predicates unchanged in behavior and in failure-message predicate names.
  - [ ] Digest, path, timestamp, and `proceed` verification untouched.
  - [ ] `admin-create-resume-state` halt codes unchanged.
  - [ ] `selected_extension_ids` recovery rule untouched.
  - [ ] `resume-state.md` is never mutated during resume.

## Acceptance Criteria

- Schema `1.1.0` validates `decisions_register` with the three-value `authority` enum, required `evidence`, and an optional `touches_boundary`; an entry omitting `touches_boundary` validates and is named by both resume protocols as re-grounding-required.
- Existing `1.0.0` parks still validate **through the full field-validation body**: a `1.0.0` artifact with a malformed digest still blocks the canonical dispatch lane.
- Whole `1.0.0` artifacts are treated as untagged (= `judgment`) at the runbook layer, with re-grounding bounded to the dispatch cue and the open items about to be acted on.
- Parking skill writes classified registers, prohibits decisions outside the register, and its log shows the classification counts.
- Both resume protocols require, in prose, that boundary-touching `judgment` entries are re-grounded against framework docs and that the decision, consulted path, and verdict are reported before the operator is asked to choose or authorize; a `rejected` verdict halts dependent dispatch.
- The deterministic test lane asserts schema behavior and the presence of that runbook language. Semantic rejection of a wrong judgment is a scenario-level acceptance check, not an automated assertion — this is stated, not implied.
- Operator-authorized decisions and verified verdicts resume with zero added friction and are never re-grounded.

## Done Means

A parked register distinguishes who authorized each carried decision, and resuming re-checks only the risky minority (boundary-touching orchestrator judgment) against framework docs before re-adopting it — reporting the result before the operator is asked to choose — with everything else exactly as cheap as today.

## Grounding Anchors

- `.claude/schemas/resume-state.schema.yaml` - live field inventory; confirmed absence of any authority or decisions field, and confirmed `operator_authorizations_carried_forward` is a required top-level field.
- `.claude/hooks/validation/validate-yaml-frontmatter.ts` - `validateFrontmatter`: resume-state exact-version early return, the generic legacy short-circuit that follows it, field-level enum checks, and nested `item_fields` requiredness.
- `.claude/hooks/validation/freshness-predicates.ts` - `predicateResumeStateArtifact` delegating schema validity to the validator; `evaluateResumeReadiness` composing the dispatch-blocking chain.
- `.claude/hooks/tests/test-resume-state-contract.ts` - the `blocks resume artifact with legacy schema version` assertion and the fixture builder's version default.
- `.claude/skills/admin-create-resume-state/SKILL.md` - park-time authoring contract (Steps 1, 3, 5) that carries the classification obligation and the stale-artifact reconciliation.
- `.claude/workflow/orchestrator/compact-boundary-resume.md` - `## Resume After Compact` step order: verification, dispatch-cue presentation, authorization gate.
- `.claude/workflow/orchestrator/startup.md` - `## Session Resume Protocol` step order, including the step-8-before-step-9 ordering defect.
- `.claude/skills/admin-schema-sync/SKILL.md` - unbumped-content-edit gate that makes the version bump non-optional.
- `.claude/docs/reference-index.md` - lookup surface and drift check for every row this issue edits (read, partial: resume/validator/schema/skill rows consulted; unrelated build and satellite rows skipped).
- `issues/.scripts/lifecycle.ts` - issue-phase resolution used for the sibling-sequencing tiebreak.

## Doc/Code Tensions

- **Corrected this pass.** The earlier Finding that "resume behavior is orchestrator-followed prose" while only schema shape is hook-enforced is too broad. Live, artifact integrity and resume readiness are predicate-enforced by `evaluateResumeReadiness`, which blocks the canonical dispatch lane, and the runbook prose mirrors that chain. Only the new semantic act — judging whether a carried decision is still valid — is prose-followed in this issue, because hook backing was expressly excluded. The correct split is: integrity/readiness predicate-enforced, provenance re-grounding prose-enforced.
- **Confirmed trap.** Seed's "schema-version the change so existing untagged registers degrade gracefully" cannot be satisfied by relaxing the resume-state version check alone. `validateFrontmatter` follows that check with a legacy branch returning `{ errors: [] }`, and `predicateResumeStateArtifact` delegates its whole schema check there — so the smallest diff yields a gate that passes without validating. Graceful degradation must be implemented as full validation for both accepted versions plus a version-gated `decisions_register` requirement.
- **Corrected consultant premise.** Nested item fields are required by default in the live validator (`<field>[i].<name>: required field is missing` unless `required: false`), not skipped by default. The optional `touches_boundary` therefore needs that exact annotation; without it, the settled conservative default becomes a park-time hard failure.
- **Ordering defect.** `startup.md` step 8 presents resume options and step 9 summarizes recovered state, so the recovered-state summary is not a usable place to report a verdict the operator's choice depends on. The report is placed after step 4 and before step 8.
- **Double version check.** `_schema_version` is validated both by the resume-state special case and by the ordinary field-level enum against the schema's `values:` list. Widening only the special case leaves valid `1.1.0` artifacts failing the second check.
- Seed's "extend the resume-state register entry shape" presumes a register that carries decisions; the live schema has no decisions field — only `open_items_register`, `operator_authorizations_carried_forward`, `last_green_verdicts`, and free body prose. The attach point was a real design fork, settled as a new `decisions_register` array.
- Seed's confirmed gap holds: `compact-boundary-resume.md` and `startup.md` verify artifact integrity only; no authority vocabulary exists anywhere on the resume path.
- Sibling seed `resume-dispatch-semantics.md` independently modifies the same schema, skill, and runbook; unsequenced, the two issues collide on `_schema_version` and on `admin-create-resume-state` step wording.
- **Index drift to repair on landing.** The `.claude/hooks/validation/validate-yaml-frontmatter.ts` row reads "strict resume-state versioning", accurate today and wrong after the accepted-version set lands. All other index rows for files this issue touches were spot-checked against live reality this pass and match, including the `freshness-predicates.ts` row's "canonical spawn-lane dispatch blocking" — the index never claimed the resume path was prose-only.

## Addendum Log

- Imported from portable seed `issues/open/resume-canon-provenance.md`; planning grill pass requested by operator at import.
- Grill round 1 (2026-07-24): operator approved all five recommended fork resolutions (decisions_register attach point, park-time boundary flag, dual-version validator acceptance, prose-first recorded re-grounding, sequenced sibling landing); integrated into scope, deliverables, decision framing, checklist, and acceptance criteria.
- Planning synthesis: merged both independent positions and both rebuttal addendums. Resolved six encoding forks — `touches_boundary` optional with explicit `required: false` (Codex), validator instruction stated in code terms with no legacy short-circuit (Claude, adopted by Codex), bounded legacy `1.0.0` re-grounding scope (merged, closer to Claude), report placed before the operator's choice rather than at the recovered-state summary (merged), rejected-verdict dispatch halt (Codex), test-class split and anti-laundering clause (Codex). Corrected the enforcement-reality Finding, corrected the acceptance criterion that overclaimed automated coverage, and recorded the double version check and the startup ordering defect found during this pass. Settled forks not reopened.
