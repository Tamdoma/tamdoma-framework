# Position

The approved planning decision is executable with a narrow schema/validator/runbook patch, but the implementation brief is still a scaffold and must be synthesized into an ordered contract before execution. The safest implementation order is validator and schema together, then authoring and resume prose, then deterministic regressions and index repair. This prevents an intermediate design from treating accepted `1.0.0` artifacts as generic legacy documents and silently bypassing all field validation. The live validator currently returns success immediately for any legacy schema after the resume-state exact-version check, while `predicateResumeStateArtifact` delegates resume-state schema validity to that validator. (`.claude/hooks/validation/validate-yaml-frontmatter.ts` — `validateFrontmatter`; `.claude/hooks/validation/freshness-predicates.ts` — `predicateResumeStateArtifact`)

The implementation should preserve the planning synthesis literally where it settled behavior: `touches_boundary` remains optional in schema shape but conservative in resume semantics; `decisions_register` is required only for `1.1.0`; both accepted versions receive full validation; operator authorizations and prior framework verdicts never enter semantic re-grounding; and rejected boundary judgments stop dependent dispatch before authorization is requested. The schema validator already supports nested string, enum, and boolean item fields and makes nested fields required unless `required: false`, so no new schema abstraction is needed. (`.claude/hooks/validation/validate-yaml-frontmatter.ts` — `SchemaItemFieldRules` and nested `item_fields` validation)

The prose-first semantic lane should remain prose-first. `evaluateResumeReadiness` already owns six deterministic freshness and integrity predicates; adding a semantic seventh predicate would contradict the approved scope because judging framework evidence is not a deterministic frontmatter check. (`.claude/hooks/validation/freshness-predicates.ts` — `evaluateResumeReadiness`)

# Recommended Direction

1. In `.claude/hooks/validation/validate-yaml-frontmatter.ts`, special-case resume-state accepted versions before calculating generic compatibility mode. Reject missing or unsupported versions, allow only `1.0.0` and `1.1.0`, and ensure either accepted version reaches the ordinary required-field and field-rule loops. In that required-field loop, skip only `decisions_register` when the accepted resume-state version is `1.0.0`. Do not add a general per-field versioning framework.
2. In `.claude/schemas/resume-state.schema.yaml`, bump the schema to `1.1.0`, widen `_schema_version.values`, add `decisions_register` to `required_fields`, and define its four nested fields. Set only `touches_boundary.required: false`; encode the authority-specific evidence meaning and absent-means-true policy in descriptions.
3. Update `.claude/skills/admin-create-resume-state/SKILL.md` at the existing Step 3 and Step 5 extension points. Require newly authored parks to use `1.1.0`, classify every carried decision in `decisions_register`, prohibit decision laundering through the dispatch cue/open-item/body surfaces, and report classification counts without adding halt codes. The current skill already centralizes resume-state writing in Step 3 and verification logging in Step 5. (`.claude/skills/admin-create-resume-state/SKILL.md` — `### Step 3: Write Resume State` and `### Step 5: Emit Log`)
4. Insert matching re-grounding language into both resume protocols immediately after integrity verification and before dispatch-cue presentation or operator choices. Keep the legacy `1.0.0` scan bounded to the dispatch cue and actionable open items, and make a rejected verdict prevent dependent authorization until repaired or explicitly decided by the operator. The current compact runbook presents the cue immediately after verification, while startup presents options before its recovered-state summary, so both need insertion rather than an appended note. (`.claude/workflow/orchestrator/compact-boundary-resume.md` — `## Resume After Compact`; `.claude/workflow/orchestrator/startup.md` — `## Session Resume Protocol`)
5. Extend `.claude/hooks/tests/test-resume-state-contract.ts` using its existing fixture writer and assertion style. Add a `decisionsRegisterYaml` option rather than introducing a second artifact builder, retain `1.0.0` as the default for legacy compatibility cases, and pass `1.1.0` explicitly for new-register cases. Test the validator directly for schema-shape cases and the dispatch result for the malformed-`1.0.0` digest regression.
6. Add one scenario fixture beside the existing park/resume ceremony fixtures and register it in their README. Treat it as documentation of the semantic obligation, not proof that prose judgment was automatically executed. (`.claude/skills/admin-create-resume-state/kit/fixtures/README.md` — fixture inventory)
7. Repair the validator description in `.claude/docs/reference-index.md`, then run the focused resume-state test, `bun run hooks:typecheck`, and `bun run hooks:verify`.

# Risks

- **Validation bypass:** Computing `isLegacy` unchanged for resume-state `1.0.0` will still enter the generic success short-circuit. The malformed-digest `1.0.0` regression must fail before this implementation is considered correct.
- **Double rejection:** Widening only the special-case accepted set but not `_schema_version.values` causes `1.1.0` to fail later in ordinary enum validation. (`.claude/schemas/resume-state.schema.yaml` — `_schema_version`; `.claude/hooks/validation/validate-yaml-frontmatter.ts` — enum validation)
- **Over-broad requiredness exemption:** Skipping the whole required-field loop for `1.0.0` recreates the bypass. The exemption must be the single `decisions_register` field.
- **Boundary-default inversion:** Omitting `required: false` from `touches_boundary` makes it required under the current nested-field validator, contrary to the approved absent-means-true contract.
- **Prose drift:** If startup and compact-boundary wording differ on scope, report timing, or rejection consequences, resume behavior becomes entrypoint-dependent.
- **False automation claim:** Static language assertions can prove the runbook contains the obligation, but cannot prove an orchestrator made the correct semantic judgment.
- **Sibling collision:** `resume-dispatch-semantics` must rebase its schema version work after this accepted-version mechanism lands; implementing both independently risks conflicting version numbers and repeated validator edits.

# Simpler Alternative

Do not create a reusable schema-version policy layer, a seventh freshness predicate, a post-resume report artifact, or a decision-classification helper. A resume-state-only accepted set, one field-specific requiredness exception, the existing schema item rules, and edits at the existing skill/runbook steps are sufficient. Anything smaller—especially merely relaxing the exact-version comparison—would preserve the generic legacy bypass and fail the root contract.

# Checklist

- [ ] Synthesize `implementation/plan.md` from the approved planning decision before execution; the current file is still pending scaffolding.
- [ ] Implement accepted resume-state versions without allowing either accepted version into generic compatibility mode.
- [ ] Exempt only `decisions_register` from required fields for `1.0.0`.
- [ ] Add schema `1.1.0` register shape with optional `touches_boundary` and widened field enum.
- [ ] Extend existing parking Step 3/Step 5 contracts; add no halt code or parallel authoring path.
- [ ] Insert identical semantic rules before operator choice/authorization in both resume protocols.
- [ ] Reuse the existing test fixture builder and add all approved version/register regressions.
- [ ] Add and index the scenario fixture without presenting it as automated semantic proof.
- [ ] Keep all six existing readiness predicates and digest/path/timestamp/proceed behavior unchanged.
- [ ] Update the validator row in `.claude/docs/reference-index.md` and spot-check all touched rows.
- [ ] Run the focused resume-state contract test, `bun run hooks:typecheck`, and `bun run hooks:verify`.

## Rebuttal Addendum

Claude found three concrete omissions that should be adopted into synthesis.

First, the execution plan must explicitly change the parking skill's Step 3 literal from `_schema_version: "1.0.0"` to `"1.1.0"`. Merely adding `decisions_register` wording would otherwise leave the sole producer authoring legacy artifacts forever, so the version-gated requirement would never activate. This is a real inert-delivery failure, and the live literal is exactly where Claude reports it. (`.claude/skills/admin-create-resume-state/SKILL.md` — `### Step 3: Write Resume State`)

Second, preserve `VALID_RESUME_STATE` in `test-write-lane-reachability.ts` as an independent `1.0.0` compatibility fixture. It supplies useful cross-harness coverage that the new `decisions_register` requirement is not unconditional. (`.claude/hooks/tests/test-write-lane-reachability.ts` — `VALID_RESUME_STATE`)

Third, verification must include the schema-version producer gates, not only `hooks:verify`. Claude is correct that `hooks:verify` expands to hook-local checks and does not include `test:schema-version-bumps` or `test:schema-version-gate`; those appear in the wider framework verification chain and as standalone package scripts. (`package.json` — `hooks:verify`, `hooks:verify:core`, `test:schema-version-bumps`, and `test:schema-version-gate`; `.claude/skills/admin-schema-sync/scripts/run-producer-gate.ts` — `runProducerGate`)

I also adopt Claude's precision that existing tests already expose the legacy-bypass trap after the schema bump: malformed required and nested fields would unexpectedly validate. The new malformed-digest `1.0.0` case remains necessary because it names the preservation contract directly rather than relying on incidental coverage. (`.claude/hooks/tests/test-resume-state-contract.ts` — schema-invalid and nested-field tests)

I do **not** recommend turning the implementation contract into six mandatory commits or landing validator and schema as deliberately separate durable states. The issue contract governs the final coherent patch, and the validator accepted set, schema version/enum, and version-gated requirement are one compatibility unit. Applying and testing them together is simpler and avoids an intermediate source state where code advertises `1.1.0` acceptance while the live schema still declares only `1.0.0`. Claude's ordering insight should survive as edit order inside that workstream—change validator compatibility before activating the bump—not as repository commit policy unsupported by the issue. The final verification, not intermediate commit count, proves safety. (`.claude/hooks/validation/validate-yaml-frontmatter.ts` — `validateFrontmatter`; `.claude/schemas/resume-state.schema.yaml` — `version` and `_schema_version`)

Likewise, a named `VERSIONS_WITHOUT_DECISIONS_REGISTER` collection is optional rather than required. The approved decision asks for one named resume-state special case and explicitly rejects a general per-field version mechanism. An exact `isResumeState && docVersion === '1.0.0' && field === 'decisions_register'` condition is smaller and makes the one historical exemption obvious; the accepted-version set itself remains the sibling's extension point. Synthesis should choose the smallest expression that remains readable rather than adding a second version registry preemptively.

Claude's proposed parking-skill version assertion is valuable if expressed as a focused contract check, but it should not replace direct review of the Step 3 literal. The implementation plan should require both the explicit edit and a deterministic assertion that newly authored parks declare `1.1.0` with `decisions_register`.

## Addendum Log

- Scaffold created at issue import.
- Independent implementation position grounded in the approved planning synthesis and the live schema, validator, resume protocols, fixture lane, and readiness predicates.
- Implementation rebuttal round 1 adopted the producer-version literal, cross-harness legacy fixture, and schema-gate verification corrections while rejecting mandatory multi-commit structure and unnecessary exemption-set abstraction.
