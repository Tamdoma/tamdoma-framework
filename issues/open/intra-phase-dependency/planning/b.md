# Position

Interview scan:
- scope: no material fuzz — the brief limits the repair to inferred intra-phase provenance and evidence-proven fallout.
- decision triggers: no material fuzz — success is a legal two-subroutine blueprint handoff without a fabricated findings file.
- acceptance criteria: no material fuzz — positive, ordering, mismatch, external-input, and shipped-blueprint coverage are derivable from the locked criteria.
- non-goals: no material fuzz — staged dispatch, contract vocabulary, exact-count relaxation, and orchestrator write authority are explicitly excluded.
- risk/rollout posture: no material fuzz — this is dispatch-time validation with fail-closed regression coverage and no migration.

### C1
Recommendation: Derive intra-phase path provenance from the selected subroutines in order, comparing each required path input's concrete handoff value only against outputs declared by earlier subroutines.
Evidence: The validator already preserves selection order and already has the exact output-path primitives needed for template substitution, shape-aware containment, and normalization; the current manifest merge is the point where origin is lost. (`.claude/hooks/validation/validate-handoff-schema.ts:resolveEffectiveInputManifest`; `.claude/hooks/infrastructure/subroutine-registry.ts:substituteTemplateSegments`; `.claude/hooks/infrastructure/subroutine-registry.ts:outputPathSatisfiesDeclaredPath`)
Smallest safe change: Add one pure resolver in `validate-handoff-schema.ts` that walks canonical subroutine entries, evaluates each subroutine's active required path inputs against accumulated earlier `outputs_written`, and returns the matched input keys for this handoff without changing any authored manifest or frontmatter shape.
Verify: A handoff where `findings_path` equals `[deliverable_dir]/findings.json` is classified as in-phase only when ingest precedes triage.

### C2
Recommendation: Exempt a matched in-phase path only from the pre-dispatch filesystem-existence check; retain required-value checks, path-security validation, and `verified_inputs` membership.
Evidence: Existence is enforced in `validatePathInput`, while membership is a separate `validateVerifiedInputs` concern, so the guarantee can be narrowed without weakening external inputs. (`.claude/hooks/validation/validate-handoff-schema.ts:validatePathInput`; `.claude/hooks/validation/validate-handoff-schema.ts:validateVerifiedInputs`)
Smallest safe change: Route matched keys through a dedicated forward-path validator that applies the existing path-security and applicable path-class checks but does not call `fs.existsSync`; leave `validateVerifiedInputs` unchanged.
Verify: The matching absent forward path passes only when listed in `verified_inputs`; omitting the listing still produces the existing blocking error.

### C3
Recommendation: Make provenance exact and fail closed: actual resolved paths must match, producer order must precede consumer order, and malformed or unresolved output declarations must never grant an exemption.
Evidence: The live producer writes `[deliverable_dir]/findings.json`, while the consumer takes a separate `findings_path`, so matching by key name would not solve the real phase and matching by basename would be unsafe. (`.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md:outputs_written`; `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md:inputs.required`)
Smallest safe change: Reuse `loadSubroutineOutputsWrittenResult` and shape-aware path matching; grant provenance only for a parsed, fully substituted prior declaration whose resolved authority contains or equals the consumer value.
Verify: Reversed order, a different `findings_path`, an unresolved output template, and an absent external path all retain blocking errors.

### C4
Recommendation: Turn the existing shipped-blueprint property test from an issue waiver into the main regression proof, backed by focused validator cases.
Evidence: The property suite currently skips `seo/technical-seo-audit:seo-analysis` through `SIBLING_BLOCKED_PHASES`, while its handoff generator independently materializes every path input and therefore cannot yet model a forward-produced input. (`.claude/hooks/tests/test-blueprint-output-declarations.ts:SIBLING_BLOCKED_PHASES`; `.claude/hooks/tests/test-blueprint-output-declarations.ts:manifestValue`; `.claude/hooks/tests/test-blueprint-output-declarations.ts:dispatchHandoff`)
Smallest safe change: Teach the test handoff builder to wire consumer path values from prior declared outputs without creating those targets, remove this issue's skip, and add focused pass/fail cases beside existing subroutine-contract validation.
Verify: The targeted blueprint property suite passes with no `findings.json` fixture, and the full hook verification remains green.

### C5
Recommendation: Keep runtime and authored contracts unchanged; do not add placeholders, provenance fields, staged execution, or a post-hoc waiver list.
Evidence: The blueprint intentionally declares ingest then triage in one ordered phase, and both subroutine contracts already provide enough path data to prove the dependency. (`.claude/workspaces/seo/blueprints/technical-seo-audit.md:phases.seo-analysis`; `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md:outputs_written`; `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md:inputs.required`)
Smallest safe change: Confine production edits to handoff validation and edit only tests proven necessary by the resulting coverage failures.
Verify: Git diff contains no changes to blueprint order, subroutine contracts, orchestrator-write enforcement, or the exact-count continuity rule.

# Recommended Direction

Implement C1-C5 as a narrow validation-context change. Preserve the effective manifest as the source of required input vocabulary, but carry a separately derived set of path keys whose concrete values are proven outputs of earlier selected subroutines. Use that set only when selecting existence-validating versus forward-path-validating behavior.

This is safer than deleting matched entries from `resolveEffectiveInputManifest`: deletion would also suppress required-value and verification checks. It is simpler than adding provenance to authored contracts because the existing sequence and `outputs_written` declarations already contain the needed evidence.

# Risks

- Directory-shaped declarations can legitimately authorize descendants; use the existing shape-aware matcher rather than string-prefix logic.
- A repeated input key used before and after production must remain external if any active required occurrence needs it before the first matching producer. The resolver must track occurrence order, not blindly mark a key after seeing any match.
- Optional and variant manifests must preserve current activation semantics; provenance should be evaluated against the same active entries the validator actually validates.
- Test helpers can create a false pass by materializing the forward target. The focused positive case must assert the target does not exist immediately before validation.
- Existing malformed-output diagnostics must remain authoritative; provenance inference must not catch or reinterpret loader failures.

# Simpler Alternative

The tempting alternative is to skip `fs.existsSync` for every required path in a multi-subroutine phase. Reject it: sequence length is not provenance, and that would silently weaken unrelated external inputs.

The smallest correct alternative is C1-C2: derive exact prior-output matches and bypass existence only for those matches. No new schema, marker, dispatch mode, or write authority is needed.

# Checklist

1. Resolve ordered forward dependencies. Basis: C1, C3. Verify: focused validator tests prove prior-only, exact resolved-path matching.
   - [ ] In `.claude/hooks/validation/validate-handoff-schema.ts`, add a pure helper over the canonical subroutine order, handoff inputs, active required path entries, and accumulated prior outputs.
   - [ ] Reuse `loadSubroutineOutputsWrittenResult`, `substituteTemplateSegments`, `declaredOutputShape`, and `outputPathSatisfiesDeclaredPath`; do not duplicate normalization or containment rules.
   - [ ] Do not grant provenance for missing, absent, malformed, or unresolved `outputs_written` entries.
   - [ ] Ensure an earlier required occurrence of the same key prevents a key-wide exemption.

2. Narrow only existence enforcement. Basis: C2. Verify: focused tests retain missing-value, unsafe-path, and unlisted-`verified_inputs` errors.
   - [ ] Thread the derived provenance into manifest value validation without changing exported direct-call behavior for callers that provide only a manifest.
   - [ ] Add a dedicated forward-path validation expression that keeps path security and relevant path-class validation but omits filesystem existence.
   - [ ] Leave `validateVerifiedInputs`, external path behavior, orchestrator-write enforcement, and blueprint continuity unchanged.

3. Add targeted regressions. Basis: C2, C3. Verify: `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts`.
   - [ ] Pass: absent `findings_path` exactly equals ingest's resolved prior output and remains listed in `verified_inputs`.
   - [ ] Fail: the same key is omitted from `verified_inputs`.
   - [ ] Fail: producer and consumer order is reversed.
   - [ ] Fail: consumer path differs from the resolved declaration.
   - [ ] Fail: an unrelated external required path is absent.
   - [ ] Fail closed: prior output declaration is unresolved or malformed.

4. Remove the systemic waiver. Basis: C4. Verify: `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-blueprint-output-declarations.ts`.
   - [ ] Update the canonical handoff fixture builder to wire prior outputs into downstream required path inputs without creating the produced target.
   - [ ] Remove `seo/technical-seo-audit:seo-analysis` from `SIBLING_BLOCKED_PHASES` and delete the map if no entries remain.
   - [ ] Assert the technical SEO analysis handoff carries both declared subroutines and validates while its `findings.json` target is absent.
   - [ ] Keep the all-shipped-phase property assertion green; repair only concrete failures it reveals.

5. Run preservation gates. Basis: C4, C5. Verify: all commands exit zero and the diff respects exclusions.
   - [ ] Run `bun run hooks:typecheck`.
   - [ ] Run both targeted suites above.
   - [ ] Run `bun run hooks:verify`.
   - [ ] Inspect `git --no-pager diff` for no blueprint, subroutine-contract, orchestrator-write, or exact-count-rule changes.

## Rebuttal Addendum

### Rebuttal Round 1

Agreement that changes my position:

- I accept a-C7's fallback warning and amend b-C3: provenance must use each subroutine's own manifest only. A missing or unparseable subroutine manifest contributes no candidate; the skill-manifest fallback used for aggregate input enforcement must not be reused for provenance. (`.claude/hooks/validation/validate-handoff-schema.ts:resolveEffectiveInputManifest`)
- I accept a-C9's diagnosis that the last acceptance criterion is literally self-contradictory, but not its proposed replacement. The corrected criterion should be: "Every shipped required path absent before dispatch is either matched to a strictly earlier selected subroutine's resolved declared output or rejected."

Disputed claims:

- **a-C4 and a-C9 — retain disagreement.** An inferred forward path must remain listed in `verified_inputs`; only its existence check changes. The brief explicitly requires the forward reference to be "verified as a well-formed declared path," says the replacement check is stronger than existence, and excludes only the existence precondition—not key listing. (`issues/open/intra-phase-dependency/planning/plan.md:Expected Behavior`; `issues/open/intra-phase-dependency/planning/plan.md:Recommended Direction`)
  - Exempting the key from `verified_inputs` would erase the handoff's record that the orchestrator checked the producer wiring, contrary to the intended provenance-aware meaning.
  - a-C9's proposed fabrication guard therefore tests the opposite behavior. The guard should require the matched key in `verified_inputs` while asserting its target does not exist before validation.

- **a-C5 — retain disagreement.** No new unmatched-path error is needed. If the exemption set contains only exact prior-output matches, every unmatched absent path continues through the existing `validatePathInput` branch and keeps the existing blocking diagnostic. (`.claude/hooks/validation/validate-handoff-schema.ts:validatePathInput`; `.claude/hooks/validation/validate-handoff-schema.ts:validateInputsAgainstManifest`)
  - Adding a second candidate-aware error branch duplicates the guarantee and expands the patch without changing an observable acceptance condition.

- **a-C10 — retain test-placement discretion.** Both named files are already in `hooks:selftest`; registration is not a reason to move selected-subroutine sequence cases out of `test-handoff-schema-subroutine-contracts.ts`. Put direct `verified_inputs` semantics in the verified-inputs suite and ordered registry-backed provenance cases in the subroutine-contract suite. (`package.json:hooks:selftest`)

- **a-C11 — retain disagreement.** Updating `handoff-schema.md` is outside the locked repair because the brief expressly says no contract file is edited. The behavior fix resolves the current code-side divergence without authorizing a broader contract rewrite. (`issues/open/intra-phase-dependency/planning/plan.md:Recommended Direction`)

Resulting amendment: b-C1 through b-C5 stand, with b-C3 strengthened by the no-skill-fallback rule and b-C4's coverage criterion rewritten to the prior-producer-or-rejection property above. The central fork for synthesis is whether forward-produced keys stay in `verified_inputs`; slot B says yes.

## Addendum Log
