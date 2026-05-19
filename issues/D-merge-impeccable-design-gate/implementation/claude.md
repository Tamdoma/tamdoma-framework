# Position

Execute the synthesized planning brief in two PRs as specified — dormant library + per-skill consolidation in PR 1, uniform blueprint activation + principles binding + workspace exceptions in PR 2 — but bind the execution to six live-surface contracts the planning brief named only generically. Those six bindings are what turn the planning decision into a deterministic execution plan rather than a directional one. They are:

1. **Halt-code grammar mirrors the live precedent exactly.** `test-audit-backlink-portfolio/subroutines/validation/anti-ai-smell.md` lines 87–89, 188–189 use the framework's standard `VALIDATION_*` halt-code grammar: `HALT: VALIDATION_FAIL: anti-ai-smell`, `HALT: VALIDATION_BLOCKED: anti-ai-smell: pass-2 runtime cannot enforce structured output`, `VALIDATION_OK: anti-ai-smell` on success. The synthesized plan introduces `IMPECCABLE_BLOCKED` and `IMPECCABLE_PASS_2_HALT_MODE` as if they were halt codes. They are not the same shape as the live precedent. The implementation must use `VALIDATION_FAIL: anti-ai-design-smell`, `VALIDATION_BLOCKED: anti-ai-design-smell: pass-2 runtime cannot enforce structured output`, and `VALIDATION_OK: anti-ai-design-smell`. The word "impeccable" is the library name and the audit-artifact name; it is not the halt-code prefix. This is a framework-fit correction.

2. **Pass-2 HALT mode is structurally enforced by skill frontmatter, not a custom environment variable.** The new `test-audit-design-impeccable` skill's frontmatter inherits `disable-model-invocation: true` from the `test-audit-deliverable` precedent (the seed's "Focused-change default" rule does not apply to `test-` skills, so the inheritance comes from precedent matching, not the meta-create-skill rule table). That single frontmatter line is the structural reason pass-2 cannot run live LLM calls. The validator's HALT-mode guard reads "if model invocation is disabled, emit `VALIDATION_BLOCKED: anti-ai-design-smell: pass-2 runtime cannot enforce structured output` and exit" — this mirrors the live precedent at `validation/anti-ai-smell.md` lines 85–89. The synthesized plan's `IMPECCABLE_PASS_2_HALT_MODE` env-var framing should be dropped in favor of the structural mechanism that already exists.

3. **The fixture verifier ships as a skill-local `test:audit-design-impeccable` npm script, not wired into `framework:verify` directly.** `package.json` `framework:verify` (line 24) is a curated aggregate of `hooks:verify`, `contracts:verify`, `skills:scan`, `integrations:verify`, and `test:satellite-network-blueprint` — not a generic fixture-runner. The live precedent for skill-local fixture runners is `test-audit-pbn-network` (package.json line 20) which exposes `test:audit-pbn-network` invoking `.claude/skills/test-audit-pbn-network/test/run-fixtures.ts`. The new audit skill should ship `test:audit-design-impeccable` as a package.json script and `.claude/skills/test-audit-design-impeccable/test/run-fixtures.ts` as the runner, exercising the corpus at `.claude/skills/_shared/libraries/impeccable-design-contract/fixtures/` (`.claude/workflow/skill-shape-contract.md`). Whether to also pull it into the `framework:verify` aggregate is a small follow-up decision the PR can make in either direction; the precedent (test-audit-pbn-network is not in the aggregate either) suggests "ship as standalone script first, evaluate aggregate inclusion later."

4. **The validator's audit-artifact JSON schema must include the `pass_2_applicability` field per rule the synthesized plan named at lines 119, 143, 252, 273.** The field shape is `{ "applicable" | "non_applicable", reason?: string }`. The live precedent at `validation/anti-ai-smell.md` does not have an analogous field (the backlink-portfolio reports are always renderable), so this is a net-new schema element. It belongs in `impeccable-audit.json` per-rule output records and is documented in `two-pass-audit.md`'s expected-artifacts section. The validator never blocks on a `non_applicable` rule; it always blocks on `applicable` pass-1 findings with `failure_output.blocks_phase: true`.

5. **Browser routing matches the framework default-routing contract.** Per `.claude/docs/browser-default.md` (named in planning as a constraint), the validator dispatches captures through `connectors/browser-automation` or a registered `browser_packs:` recipe. The synthesized plan locks this; the implementation must encode the dispatch surface choice — connector call vs registered recipe pack — once the implementer inspects whether a 1440-desktop / 390-mobile recipe already exists or whether a new pack must be registered (Phase A inventory item).

6. **Blueprint surgery is derived from one canonical phase list, not blueprint-by-blueprint authoring.** The list is the six checkpointable `design-`-prefixed skill phase entries: `design-create-design-system`, `design-create-mockup`, `design-create-components`, `design-create-compositions`, `design-pick-from-pool`, `design-bootstrap-image-slots`. Every blueprint that contains any of these phases gets an audit phase inserted immediately after. The `composition-maps` edge case (`checkpoint: false` in `local-business-website.md` line 68) is resolved by the existing `test-verify` precedent — verify phases insert after non-checkpoint phases too (`development-foundation-verify` runs after the parallel data/component cohort, which both carry `checkpoint: false`). So the rule is "after every `design-`-prefixed phase," not "after every `design-` phase that has its own checkpoint."

Everything else the synthesized planning brief commits to ships as written.

# Recommended Direction

PR 1 and PR 2 ordered by reviewability, calibration safety, and framework-fit compliance. Phase 0 (framework-primitive grounding) runs before any creation work and is non-negotiable per the synthesized plan's Phase 0 contract.

## Phase 0 — Framework-primitive grounding (gate)

1. Read `.claude/skills/meta-create-skill/SKILL.md` in full. Confirm the handoff-JSON input contract, the `Universal Rules` table (especially "Required scaffolding" and "Focused-change default"), and the `Prohibited Operations` row forbidding skill creation outside this surface (`.claude/workflow/skill-shape-contract.md`).
2. Read `.claude/skills/meta-create-skill/kit/skill-template.md` and `kit/partitioned-skill-template.md`. The new audit skill uses the partitioned template (it advertises one local subroutine target).
3. Read `.claude/skills/test-audit-deliverable/SKILL.md` for the `test-audit-*` precedent. Record that the precedent does **not** carry `targeted/apply-change` in its subroutine table; therefore the new skill omits it. The "Focused-change default" rule applies only to `arch-`, `design-`, `dev-`, `write-` (`.claude/workflow/skill-shape-contract.md`).
4. Read `.claude/skills/test-audit-backlink-portfolio/subroutines/validation/anti-ai-smell.md` end-to-end. This is the load-bearing precedent for halt-code grammar, structured-output schema declaration, model-invocation guard, and the "if disable-model-invocation, HALT pass-2" pattern.
5. Confirm `.claude/skills/meta-update-skill-subroutines/` is **not** invoked in this issue. The per-skill `design-create-mockup/subroutines/validation/visual-validation.md` migration is an in-place edit to an existing subroutine file, not a new subroutine addition (`.claude/workflow/skill-shape-contract.md`).

## PR 1 — Dormant library + per-skill consolidation + new skill (no blueprint surgery)

### Phase A — Pre-work and inventory

1. **License check.** Verify `pbakaus/impeccable`'s license permits redistribution. Record license SHA and retrieval timestamp. Block PR 1 if incompatible.
2. **Upstream inventory at pinned commit.** Enumerate every file in `pbakaus/impeccable/.claude/skills/impeccable/` at a pinned commit. Record commit hash + full file list in a draft `upstream-provenance.json`.
3. **Browser-recipe inventory.** Inspect existing `browser_packs:` recipes for a 1440-desktop / 390-mobile capture pattern. If one exists, the validator references it by `pack_id`; if not, register a new pack as part of PR 1 (`.claude/docs/browser-default.md`).
4. **Blueprint inventory.** Enumerate every blueprint in `.claude/workspaces/{global,landing-pages,pitch,seo,website}/blueprints/` that contains a `design-`-prefixed phase. Record the canonical list in a draft PR-2 surgery plan but do not edit any blueprint files in PR 1.

### Phase B — Shared library scaffold

5. Create `.claude/skills/_shared/libraries/impeccable-design-contract/` mirroring the humanizer-contract folder byte-for-byte:
   - `INDEX.md` with resolver frontmatter following the humanizer-contract `resolver:` shape: per-rule `rule_id`, `category`, `severity` (framework token), `binds_to_pass`, `file`, `threshold.state`, `failure_output.blocks_phase`, plus the new `upstream_band` (P0/P1/P2/P3) provenance field. The `## Severity contract`, `## Pass contract`, and `## Cumulative-signals caveat` sections mirror humanizer-contract verbatim.
   - `SKILL.md` carrying the vendored upstream `impeccable` skill definition with attribution headers (`mirrored_from`, `commit_sha`, `license`, `license_sha`, `retrieved_at`).
   - `two-pass-audit.md` documenting pass ordering, expected artifacts (with the new `pass_2_applicability` field per rule), failure semantics, halt codes (using the `VALIDATION_*` grammar from item 1 in `# Position`), and the P-band → framework-severity mapping table.
   - `bibliography.md`, `caveat.md`, `exceptions.md` (zero-entry default), `upstream-provenance.json` (commit hash + license SHA + retrieval timestamp + full vendored file inventory with per-file attribution lines).
6. Author `rules/` with one file per pass-1 rule from the synthesized plan's detector-class split:
   - **Six regex-detectable, fully active:** `side-stripe-borders.md`, `glassmorphism.md`, `gradient-text.md`, `generic-neutral-body-color.md`, `backdrop-blur-overlay.md`, `broken-clip-path.md`. Each carries `threshold.state: not_applicable` (mirrors humanizer-contract's `hard-fail` rule shape), `severity: hard-fail`, `failure_output.blocks_phase: true`.
   - **Four AST-density-capped, `threshold.state: requires-calibration`:** `identical-card-grids.md`, `hero-metric-template.md`, `duplicate-stat-row.md`, `nested-card-surface.md`. Each carries `severity: density-capped`, `failure_output.blocks_phase: true`, `failure_output.references_caveat: true`, `TBD` numeric thresholds (per the humanizer-contract `requires-calibration` precedent at `INDEX.md` lines 87–101).
   - **Two judgment-class, deferred to pass-2 heuristics:** `centered-stack-default` and `modal-first-trigger` move to `heuristics/` with the deferral documented in `INDEX.md` per the synthesized plan.
7. Author `heuristics/` with `color-theory.md`, `typography-laws.md`, `layout-rhythm.md`, `motion-restraint.md`, `surface-confirmation.md`, `persona-red-flags.md`, plus the two deferred judgment-class rules. Vendor verbatim where upstream coverage exists; framework-author the remainder.
8. Vendor `reference/` from the Phase A inventory with per-file attribution headers.
9. Author `fixtures/` with sequentially numbered case folders mirroring `test-audit-backlink-portfolio/kit/fixtures/validation/anti-ai-smell/` (e.g., `01-clean-design/`, `02-side-stripe-border/`, `03-glassmorphism-card/`, ...). Each case folder contains a fixture HTML/CSS payload and an `expected.json` shape. Author the case index at `fixtures/INDEX.md`.

### Phase C — New skill via `meta-create-skill`

10. Author the handoff JSON at `.spec/tmp/test-audit-design-impeccable.handoff.json`. Schema `$schema: handoff-v1`. Populate per the synthesized Phase C inputs verbatim: `name: test-audit-design-impeccable`, `output-type: artifact`, 40–80-word `description` per `libraries/semantic-description-guide.md`, 5–10 `process-steps`, 3+ `validation-checks`, `subroutines: ["validation/anti-ai-design-smell"]`.
11. Do **not** include `targeted/apply-change` in the subroutines array. Precedent in `test-audit-deliverable/SKILL.md` lines 240–248 omits it; `meta-create-skill`'s "Focused-change default" rule does not auto-include it for `test-`.
12. Invoke `meta-create-skill` via the standard skill-invocation path. Honor `disable-model-invocation: true` and `context: fork`. Pass the handoff JSON path as `$ARGUMENTS`.
13. Verify `meta-create-skill`'s Final Verification block: the new skill folder exists with `SKILL.md`, `kit/quickref.md`, `scripts/.gitkeep`, no placeholders remain, the execution log was written to the handoff `outputs.log_path`. Then run `bun run skills:scan --json`, `bun run hooks:typecheck`, and `bun run framework:verify` and confirm all pass.
14. Author the local validator body at `.claude/skills/test-audit-design-impeccable/subroutines/validation/anti-ai-design-smell.md`. Mirror the structure of `test-audit-backlink-portfolio/subroutines/validation/anti-ai-smell.md` end-to-end:
   - `## Purpose` block.
   - `## Required Inputs` table (design-phase artifacts: HTML, CSS, token YAML, component manifest, composition JSON; `run_root`).
   - `## Pass 1 Contract` loading `.claude/skills/_shared/libraries/impeccable-design-contract/INDEX.md` and every rule where `binds_to_pass == 1`, with the same severity table.
   - `## Pass 2 Contract` invoking the LLM judge against rendered captures, with the model alias block, `disable-model-invocation: true` HALT-mode guard, and the structured-output enforcement requirement.
   - `## Pass 2 Prompt` block authored from the seed's heuristic rubric (color-theory, typography-laws, layout-rhythm, motion-restraint, surface-confirmation, persona-red-flags).
   - `## Structured-output schema` as TypeScript interfaces mirroring the live precedent's `Pass2Finding` / `Pass2Verdict` shape, adapted for design findings.
   - `## Failure Record` with the failure case enum mirroring the live precedent: `RULE_SCHEMA_MISMATCH`, `HARD_FAIL_MATCH`, `DENSITY_CAP_EXCEEDED`, `PASS_2_MEDIUM_HIGH`, `PASS_2_STRUCTURED_OUTPUT_INVALID`, plus the new `PASS_2_NON_APPLICABLE_INVALID_REASON` if the validator's applicability field carries an unrecognized reason.
   - `## Procedure` enumerating the steps the live precedent enumerates (load INDEX.md → validate schemas → run pass 1 → dispatch screenshots through `connectors/browser-automation` or registered pack → check `disable-model-invocation` → if disabled HALT pass-2 → otherwise run pass-2 with structured output → write audit JSON and MD → emit findings → HALT `VALIDATION_FAIL` on any failure → emit `VALIDATION_OK` on success).
   - `## Verification` checklist mirroring the live precedent's verification block.
   - `## HALT Conditions` listing `MISSING_INPUT: <key>`, `VALIDATION_BLOCKED: anti-ai-design-smell: pass-2 runtime cannot enforce structured output`, `VALIDATION_FAIL: anti-ai-design-smell`.
15. Document the "promote to `_shared/subroutines/` on second-caller appearance" rule inline in the validator file. Note that promotion routes through `meta-update-skill-subroutines`.
16. Clean up the temporary handoff JSON.

### Phase D — Per-skill consolidation

17. Migrate `design-create-mockup/libraries/aesthetic-doctrine.md` content into the shared library where appropriate (any anti-slop bans not already covered by upstream go into a new framework-authored rule under `rules/`; positive aesthetic guidance stays attached to the design-system phase as discovery-answer ownership). Replace the file with a thin redirect: `See: .claude/skills/_shared/libraries/impeccable-design-contract/` plus a one-line summary.
18. Apply the same migration to `design-create-components/libraries/aesthetic-doctrine.md`.
19. Migrate `design-create-mockup/subroutines/validation/visual-validation.md` to invoke the new audit skill's local validator. Preserve the existing input/output shape so the parent skill's subroutine dispatch is unaffected. Verify zero behavioral drift across the affected skills' fixtures.

### Phase E — Reference-index registration (PR 1 close)

20. Update `.claude/docs/reference-index.md`:
    - Register `_shared/libraries/impeccable-design-contract/` under `## Shared` with `Related Docs` pointing at `_principles/principles-design.md`, `design-create-mockup`, `design-create-components`, `design-create-design-system`, `design-create-compositions`.
    - Register `test-audit-design-impeccable` under `## Skills` with wording that explicitly says "registered; blueprint activation pending PR 2."
21. Add a `test:audit-design-impeccable` script to `package.json` invoking `.claude/skills/test-audit-design-impeccable/test/run-fixtures.ts`. The runner exercises the fixture corpus against the validator with `disable-model-invocation: true` (pass-2 always HALTs) and confirms pass-1 detector results match `expected.json` per case.
22. **PR 1 stops here.** Library, validator, new skill, per-skill redirects, visual-validation migration, reference-index registration, fixture corpus, fixture runner. No blueprint surgery, no principles binding, no phase-lifecycle wording change, no workspace exceptions doc.

## PR 2 — Uniform blueprint activation + principles + workspace exceptions

### Phase F — Blueprint surgery (canonical-list driven)

23. From the Phase A blueprint inventory, derive the canonical insertion list: for every blueprint that contains any `design-`-prefixed phase, insert one audit phase line immediately after each such phase. Phase-line shape:

    ```yaml
    - name: <design-phase-name>-impeccable-audit
      skill: test-audit-design-impeccable
      checkpoint: false
    ```

    The audit phase is `checkpoint: false`, gated by the parent design phase's checkpoint (per the synthesized plan and the `test-verify` precedent in `local-business-website.md` lines 47–52, 91–97).

24. Apply the canonical insertion across every blueprint in the inventory in one merge (or split into PR 2A/PR 2B along clean blueprint groupings if the change footprint exceeds a reviewable threshold per the synthesized plan's optional refinement). Each sub-PR keeps the gate fully active or fully inactive for every blueprint in its scope.

25. The audit phase line has no `subroutines:` override. The new skill's `SKILL.md` advertises `validation/anti-ai-design-smell` as a local subroutine target; blueprint phase lines do not need to repeat the target unless they want to omit it (they don't).

### Phase G — Principles, phase-lifecycle, workspace exceptions

26. Update `.claude/skills/_principles/principles-design.md` with a section binding the design domain to `impeccable-design-contract` as the authoritative anti-AI-slop quality bar. Mirror the wording posture of `_principles/principles-write.md`'s humanizer-contract binding.
27. Update `.claude/docs/phase-lifecycle.md` to add "after every design-prefixed phase" to the documented common placements for adjacent verification phases.
28. Update `.claude/docs/reference-index.md` to remove the "registered; blueprint activation pending PR 2" qualifier on the audit-skill row.
29. Author the workspace-exceptions convention doc under `.claude/docs/` describing the per-occurrence justification shape and the `.spec/workspaces/<name>/impeccable-exceptions.md` runtime path. Confirm the validator's waiver-surfacing behavior in the audit report (validator reads the waiver file if it exists; surfaces matched waivers under a `waivers:` section in the audit-artifact JSON with the justification text quoted verbatim).

### Phase H — End-to-end verification

30. Verify detector-class split: six regex-detectable pass-1 rules ship fully active; four AST-density-capped pass-1 rules ship in `threshold.state: requires-calibration` (non-blocking until calibration evidence accrues); two judgment-class rules deferred to pass-2 heuristics with the deferral documented in `INDEX.md`.
31. Verify pass-2 HALT mode end-to-end: invoke the validator against a fixture case; confirm it emits `VALIDATION_BLOCKED: anti-ai-design-smell: pass-2 runtime cannot enforce structured output` and exits non-zero.
32. Verify halt behavior end-to-end on at least one design-phase path per affected blueprint family (website, landing-pages, pitch, seo). Use a fixture case that triggers a hard-fail pass-1 rule (e.g., `glassmorphism`) and confirm the orchestrator halts at the audit phase.
33. Verify `bun run framework:verify` passes. Verify `bun run hooks:typecheck` passes. Verify `bun run skills:scan --json` reports no skill-shape violations on the new skill.
34. Verify the two `aesthetic-doctrine.md` redirects resolve correctly and `design-create-mockup/subroutines/validation/visual-validation.md` invokes the new validator with zero behavioral regression on its fixture set.

# Risks

1. **Halt-code grammar drift.** The synthesized plan refers to `IMPECCABLE_BLOCKED` and `IMPECCABLE_PASS_2_HALT_MODE` as halt codes. If the implementer copies those strings verbatim instead of using the framework-standard `VALIDATION_FAIL: anti-ai-design-smell` and `VALIDATION_BLOCKED: anti-ai-design-smell: <reason>` grammar from the live precedent at `validation/anti-ai-smell.md` lines 87–89, the new validator's halt codes will not match the orchestrator's halt-code parser conventions. Mitigation: bind halt-code grammar to the live precedent in PR 1; surface the divergence in `two-pass-audit.md` as the planning-brief tension it is.

2. **`pass_2_applicability` schema surface area.** The synthesized plan introduces a new schema field with no live precedent (the backlink-portfolio reports are always renderable). The risk is downstream consumers — audit-report renderers, the orchestrator's halt-code parser, the workspace-exceptions surfacer — not knowing about the new field. Mitigation: declare the field in `two-pass-audit.md`'s expected-artifacts section; ship a fixture case that exercises it (`fixtures/<NN>-non-applicable-svg-slot/`).

3. **AST-density-capped rule false-positive halts on day one.** Four pass-1 rules ship with `threshold.state: requires-calibration`. The synthesized plan accepts the risk because density-capped rules with `requires-calibration` state are non-blocking until calibration evidence accrues — matching the humanizer-contract precedent at `INDEX.md` lines 87–101. Mitigation: confirm in PR 1 that the validator's `threshold.state` handling honors `requires-calibration` as non-blocking, not as default-block. The live `validation/anti-ai-smell.md` lines 64–69 reads the state field and applies the correct gating; the new validator must do the same.

4. **Blueprint surgery drift across 4–6 blueprints.** The PR 2 footprint is the largest single-PR change in this issue (potentially 16–24 phase-line insertions). Risk: subtle divergence in phase naming, scope tags, or insertion position. Mitigation: derive every insertion from the Phase A canonical phase list; use a one-pass insertion script if practical; PR 2A/PR 2B split is the relief valve if review burden requires.

5. **License-incompatibility blocks PR 1.** Phase A item 1 is non-negotiable. If `pbakaus/impeccable`'s license forbids redistribution, the entire vendoring strategy halts and the operator must reauthor heuristics from scratch (out of scope as written). Mitigation: license check is the first executable Phase A task; planning-approval was conditioned on this gate.

6. **Browser-recipe registration is a side-quest.** If no 1440-desktop / 390-mobile recipe exists, the implementer must register one as part of PR 1. Risk: scope creep into browser-pack schema work the issue did not anticipate. Mitigation: Phase A item 3 surfaces this early; if a new pack is required, the registration follows the existing `browser_packs:` schema documented in the framework rather than inventing a new shape.

7. **`meta-create-skill` Final Verification dependency on a runtime that may be slow or flaky.** The Final Verification block requires `bun run skills:scan --json`, `bun run hooks:typecheck`, and `bun run framework:verify` to pass. Risk: if any of these fail for reasons unrelated to the new skill (pre-existing CI breakage, transient flake), the new-skill creation is blocked. Mitigation: run these three commands locally before invoking `meta-create-skill`, fix any pre-existing breakage as a separate concern before starting Phase C.

8. **`anti-ai-smell` precedent path inconsistency in the planning brief.** Planning's Findings line 92 says "the same shape as `analysis/anti-ai-smell`" but the live file is at `validation/anti-ai-smell.md`. This is a stale doc reference in the planning brief, not an execution decision. Risk: an implementer copying the precedent might look for a non-existent `analysis/anti-ai-smell` file. Mitigation: the implementation position records the correct path; no plan edit needed.

# Simpler Alternative

A regex-only-pass-1, single-script-runner, no-vendoring variant exists:

- Skip the vendored `reference/` tree entirely. Author the six regex-detectable rules directly in `rules/`.
- Skip `heuristics/` and `SKILL.md` (no upstream skill to vendor — the library is framework-original).
- Skip the four AST-density-capped rules. Skip the two judgment-class rules.
- Skip pass-2 dispatch entirely; the validator only runs pass-1.
- Skip the workspace exceptions doc (no rules to waive in the minimum-viable variant).

This drops the change from ~50–80 files to ~20–25. Still satisfies the operator's bug-fixing intent for the highest-blast-radius regex tells (side-stripe borders, glassmorphism, gradient text, generic neutral body color, backdrop-blur overlay, broken clip-path).

This fails Acceptance Criteria 1, 8, 9 (no AST-density-capped rules; no pass-2 HALT-mode; no fixture corpus for non-regex rules), Acceptance Criterion 11 (no workspace exceptions surface), and abandons the framework-symmetry argument that justified the contract change in the first place. The synthesized planning brief explicitly does not endorse this shape. Claude does not recommend it; it is named here as a contingency only if license verification or upstream inventory blocks PR 1.

# Checklist

## Phase 0 — Framework-primitive grounding

- [ ] Read `.claude/skills/meta-create-skill/SKILL.md` in full; confirm input contract, Universal Rules, Prohibited Operations.
- [ ] Read `kit/skill-template.md` and `kit/partitioned-skill-template.md`.
- [ ] Inspect `test-audit-deliverable/SKILL.md`; confirm precedent omits `targeted/apply-change`.
- [ ] Read `test-audit-backlink-portfolio/subroutines/validation/anti-ai-smell.md` end-to-end.
- [ ] Read `.claude/workflow/skill-shape-contract.md` sections on `Mode-Independent Dispatch`, `Omitted-Target Local Planning`, `SKILL.md Allowed Content`, `Plural Subroutines Field`.
- [ ] Confirm `meta-update-skill-subroutines` is not needed for this issue.

## PR 1 — Phase A: Pre-work and inventory

- [ ] License verification on `pbakaus/impeccable`; record SHA + timestamp.
- [ ] Upstream file inventory at pinned commit; draft `upstream-provenance.json`.
- [ ] Browser-recipe inventory for 1440-desktop / 390-mobile capture pattern; register new pack if absent.
- [ ] Blueprint inventory across `.claude/workspaces/{global,landing-pages,pitch,seo,website}/blueprints/` for `design-`-prefixed phases.

## PR 1 — Phase B: Shared library scaffold

- [ ] `.claude/skills/_shared/libraries/impeccable-design-contract/INDEX.md` with full resolver frontmatter including `upstream_band` field.
- [ ] `SKILL.md` vendored with attribution headers.
- [ ] `two-pass-audit.md` with pass ordering, expected artifacts (including `pass_2_applicability` schema), failure semantics, halt codes (using `VALIDATION_*` grammar), P-band → severity mapping.
- [ ] `bibliography.md`, `caveat.md`, `exceptions.md` (zero-entry), `upstream-provenance.json`.
- [ ] `rules/` with 10 files (6 regex + 4 AST-density-capped, judgment-class moved to `heuristics/`).
- [ ] `heuristics/` with 6 named topics plus the 2 deferred judgment-class rules.
- [ ] `reference/` vendored per Phase A inventory with attribution headers.
- [ ] `fixtures/` with sequentially numbered case folders and `INDEX.md`.

## PR 1 — Phase C: New skill via `meta-create-skill`

- [ ] Author handoff JSON at `.spec/tmp/test-audit-design-impeccable.handoff.json`.
- [ ] Populate handoff inputs including `subroutines: ["validation/anti-ai-design-smell"]`; do not include `targeted/apply-change`.
- [ ] Invoke `meta-create-skill`; honor `disable-model-invocation: true` and `context: fork`.
- [ ] Verify `meta-create-skill` Final Verification (skill folder, `SKILL.md`, `kit/quickref.md`, `scripts/.gitkeep`, no placeholders, execution log, `bun run skills:scan --json`, `bun run hooks:typecheck`, `bun run framework:verify`).
- [ ] Author local validator body at `subroutines/validation/anti-ai-design-smell.md` mirroring the live precedent's section structure, with `VALIDATION_*` halt grammar, `disable-model-invocation` HALT-mode guard, full structured-output schema, `Pass2Finding`/`Pass2Verdict` interfaces, failure-case enum.
- [ ] Document the "promote to `_shared/subroutines/` on second-caller appearance" rule inline.
- [ ] Clean up the temporary handoff JSON.

## PR 1 — Phase D: Per-skill consolidation

- [ ] Migrate `design-create-mockup/libraries/aesthetic-doctrine.md` to redirect.
- [ ] Migrate `design-create-components/libraries/aesthetic-doctrine.md` to redirect.
- [ ] Migrate `design-create-mockup/subroutines/validation/visual-validation.md` to invoke the new validator; verify zero behavioral drift on its fixtures.

## PR 1 — Phase E: Reference-index registration

- [ ] Register library under `## Shared` with `Related Docs`.
- [ ] Register new skill under `## Skills` with "registered; blueprint activation pending PR 2" qualifier.
- [ ] Add `test:audit-design-impeccable` script to `package.json` invoking the skill-local `test/run-fixtures.ts`.

## PR 2 — Phase F: Blueprint surgery

- [ ] Apply canonical-list insertions across every blueprint in the Phase A inventory using the documented phase-line shape.
- [ ] PR 2A/PR 2B split applied only if combined footprint exceeds reviewable threshold; each sub-PR keeps the gate fully active or fully inactive for every blueprint in scope.

## PR 2 — Phase G: Principles, phase-lifecycle, workspace exceptions

- [ ] `_principles/principles-design.md` binds `impeccable-design-contract`.
- [ ] `.claude/docs/phase-lifecycle.md` adds "after every design-prefixed phase."
- [ ] `.claude/docs/reference-index.md` removes the "blueprint activation pending PR 2" qualifier.
- [ ] Workspace-exceptions convention doc under `.claude/docs/`; runtime path `.spec/workspaces/<name>/impeccable-exceptions.md`; validator surfaces waivers in the audit-artifact JSON.

## PR 2 — Phase H: End-to-end verification

- [ ] Detector-class split verified (6 regex / 4 AST-density-capped / 2 judgment-deferred).
- [ ] Pass-2 HALT mode end-to-end verified.
- [ ] Halt behavior end-to-end on at least one design-phase path per blueprint family.
- [ ] `bun run framework:verify`, `bun run hooks:typecheck`, `bun run skills:scan --json` all pass.
- [ ] `aesthetic-doctrine.md` redirects resolve; `visual-validation.md` invokes new validator with zero regression.

## Rebuttal Addendum

Codex's independent implementation position lands on the same execution architecture Claude proposed: dormant library + per-skill consolidation + new skill in PR 1, uniform blueprint activation + principles + workspace exceptions in PR 2; shared library mirroring humanizer-contract; framework severity tokens with `upstream_band` provenance; pass-2 HALT mode; meta-create-skill as the creation surface; `test-audit-deliverable` as the precedent; `output-type: artifact`; aesthetic-doctrine migration to redirects; principles-design binding; license-verification + pinned-commit + attribution-headers vendoring; bootstrap-skill deferred to follow-up; artifact-class applicability via `pass_2_applicability`; workspace-exceptions split between convention doc and `.spec/workspaces/<name>/` runtime path; browser routing through `connectors/browser-automation` or a registered `browser_packs:` recipe; validator as a leaf executor; rule-schema validation before rule application. Treat all of those as bidirectional consensus. The points below are where Codex's independent position lands material corrections or genuine disagreements with Claude's independent position.

**A. Implementation brief is stale — concede; flag for the synthesis pass.** Codex correctly observes that `implementation/plan.md` still names `admin-bootstrap-impeccable-contract` in `## Done Means` (line 65: "The `admin-bootstrap-impeccable-contract` skill is registered in `.claude/docs/reference-index.md` and successfully exercised against `pbakaus/impeccable` upstream") and still carries the older "PR 1 active on one blueprint" rollout language in `## Rollout Notes` (lines 57–60). Both contradict the synthesized planning brief, which defers the bootstrap skill to a follow-up issue (planning `## Decisions` Fork 5 resolution + planning Decision item 10) and adopts dormant-library-then-uniform rollout (planning Decision item 8). Claude's independent position worked from `planning/plan.md` as the canonical source and did not call this gap out. The synthesis pass should repair the implementation brief before any execution work begins: remove `admin-bootstrap-impeccable-contract` from `## Done Means`, replace `## Rollout Notes` with the dormant-then-uniform shape, and explicitly define `threshold.state: requires-calibration` verdict behavior (non-blocking until calibration evidence accrues) in `## Implementation Scope` so the verifier emits calibration findings rather than hard blocks for the four AST-density rules on day one.

**B. Blueprint phase-line subroutine selection — concede; switch to explicit selection.** Codex's recommended phase-line shape is:

```yaml
- name: <source-phase-name>-impeccable-audit
  skill: test-audit-design-impeccable
  checkpoint: false
  subroutines:
    - validation/anti-ai-design-smell
```

Claude's position #25 said the blueprint phase line should omit `subroutines:` and let `SKILL.md` advertise the local target. Codex is right on framework-fit grounds: the `test-verify` precedent in `local-business-website.md` carries explicit `subroutines:` arrays per phase line (planning `## Findings` item 4 records that "each carries its own `subroutines:` array of `verify/*` items"). The blueprint reader should not have to load `SKILL.md` to see what the phase dispatches. The skill-shape contract's `Mode-Independent Dispatch` plus `Omitted-Target Local Planning` rules allow either shape, but the live precedent for adjacent verification phases is explicit selection. Concede: revise PR 2 step 25 to require the explicit `subroutines:` array on every audit phase line.

**C. Input manifest follows `test-verify` shape — concede.** Codex correctly observes that the validator's input contract should be `phase_handoff_path` (the design phase's handoff JSON) plus `run_root`, not Claude's enumerated list of artifact file types (HTML, CSS, token YAML, component manifest, composition JSON). The handoff JSON carries the artifact paths internally per the framework's phase-handoff convention; the validator dereferences the handoff to find them. This is the framework-fit shape and Claude's enumerated-types phrasing was an over-specification. Revise PR 1 step 14 `## Required Inputs` table to: `phase_handoff_path` (required), `run_root` (required), `previous_phase_handoff_path` (optional, only when a rule needs upstream comparison). The validator reads the handoff and resolves artifact paths from there.

**D. Pass-2 stability proof file — concede; precedent-bound.** Codex flags that the backlink-portfolio validator ships a `pass-2-stability.json` fixture proof showing which fixtures HALT because live structured output is unavailable, and recommends the new validator do the same. Claude's independent position named the fixture corpus but did not name the stability-proof file. The summary context confirms `pass-2-stability.json` exists in the live precedent. Concede: add `fixtures/pass-2-stability.json` to PR 1 Phase B item 9 — one entry per fixture case recording the expected `VALIDATION_BLOCKED: anti-ai-design-smell: pass-2 runtime cannot enforce structured output` HALT.

**E. Migrate `design-create-components/subroutines/validation/visual-validation.md` too — concede conditionally.** Codex notes both `design-create-mockup` and `design-create-components` carry a `subroutines/validation/visual-validation.md`. Claude's position addressed only the mockup version (matching the planning brief's `## Findings` item 5, which names only the mockup version). If the components version also exists, it carries the same shape and the same migration applies. The implementer's Phase A inventory pass must check both paths; if both exist, both migrate. Revise PR 1 Phase D items to inventory both paths and migrate whichever exist.

**F. Blueprint narrative phase tables — concede; add to Phase F.** Codex correctly observes that blueprint files often contain narrative body sections or tables enumerating phases textually outside the YAML frontmatter. Inserting audit phases into the frontmatter while leaving narrative tables stale creates a maintenance trap. Concede: PR 2 Phase F gains an explicit sub-step — "after each frontmatter insertion, scan the blueprint body for narrative phase tables, diagrams, or enumerated lists that name design phases; update them to reflect the inserted audit phases." Scope is limited to blueprints that have such tables; not every blueprint will have one.

**G. TypeScript-under-Bun for the verifier — record as consensus.** Codex argues TypeScript over Python because the repo already carries `node-html-parser`, `postcss`, `js-yaml`, and TypeScript verification scripts. Claude's position #21 named the runner as `.claude/skills/test-audit-design-impeccable/test/run-fixtures.ts` (TypeScript by file extension). The `test-audit-pbn-network/test/run-fixtures.ts` precedent is also TypeScript. Both consultants converged on TypeScript-under-Bun; record as consensus.

---

The remaining points are where Claude pushes back on Codex's independent position with evidence.

**H. Fixture verifier directly wired into `framework:verify` — push back; stand on the precedent.** Codex's Section 1 says to wire `test:audit-design-impeccable` into the `framework:verify` aggregate. Claude's position #3 says the opposite: ship `test:audit-design-impeccable` as a skill-local script that is NOT in the aggregate, mirroring `test-audit-pbn-network` (which exposes `test:audit-pbn-network` and is NOT in the `framework:verify` aggregate per `package.json` line 24). The argument for Codex's framing is "if the verifier isn't in `framework:verify`, CI won't exercise it by default." The argument against is that the framework already established a precedent: skill-local fixture runners ship standalone first. Pulling the script into the aggregate is a one-line `package.json` change and can happen later if the operator decides skill-local fixture runners should become part of the curated aggregate. The current precedent leans "ship standalone, evaluate aggregate inclusion as a follow-up." The synthesis pass can resolve either direction, but the precedent-bound default is standalone. Claude's position stands; this is a small fork, not a load-bearing one.

**I. HALT-code prefix is the validator name, not the library name — push back; live precedent is decisive.** Codex's Section 3 writes the pass-2 HALT code as `HALT: VALIDATION_BLOCKED: impeccable-design: pass-2 runtime cannot enforce structured output`. Claude's position #1 writes it as `HALT: VALIDATION_BLOCKED: anti-ai-design-smell: pass-2 runtime cannot enforce structured output`. The live precedent at `test-audit-backlink-portfolio/subroutines/validation/anti-ai-smell.md` (lines 87–89, 188–189) uses the validator name as the prefix: `HALT: VALIDATION_BLOCKED: anti-ai-smell: ...`, `HALT: VALIDATION_FAIL: anti-ai-smell`, `VALIDATION_OK: anti-ai-smell`. The framework's halt-code grammar is `VALIDATION_<state>: <validator-name>: <reason>`, not `VALIDATION_<state>: <library-name>: <reason>`. The new validator is `anti-ai-design-smell` (the file at `subroutines/validation/anti-ai-design-smell.md`), so the prefix is `anti-ai-design-smell`, not `impeccable-design`. The word `impeccable` is the library name and the audit-artifact name (`impeccable-audit.json`, `impeccable-audit.md`); it is not the halt-code prefix. The orchestrator's halt-code parser keys on the framework-grammar shape; using a non-validator-name prefix risks parser mismatch. Claude's position stands on grammar fit with the live precedent.

---

**Summary for the synthesizer.** Adopt Codex's corrections on points A, B, C, D, E, F. Record G as consensus. Resolve H on the precedent (Claude's position: standalone first). Resolve I on the precedent (Claude's position: validator-name prefix). No other forks remain. The implementation synthesis pass should rewrite `implementation/plan.md` to reflect the synthesized planning decision (concession A repairs the staleness Codex caught) and bake in the six live-surface bindings from `# Position` plus the corrections above. Once that synthesis lands, the issue is ready to advance `I-synth → I-ready`.

## Addendum Log

- **2026-05-19** — Rebuttal addendum written against Codex's independent implementation position only (Standard Review Sequence step 4). Did not read Codex's rebuttal addendum (still pending per the placeholder in `implementation/codex.md`). Recorded bidirectional architecture consensus across the dormant-then-uniform rollout, the shared library shape, framework severity tokens with `upstream_band` provenance, pass-2 HALT mode, meta-create-skill as creation surface, `test-audit-deliverable` precedent, `output-type: artifact`, aesthetic-doctrine redirect migration, principles-design binding, license-verification + pinned-commit + attribution-headers vendoring, bootstrap-skill deferral, artifact-class applicability via `pass_2_applicability`, workspace-exceptions split, browser routing through `connectors/browser-automation`, validator as leaf executor, rule-schema validation before rule application. Conceded six precedent-bound corrections Codex correctly raised: (A) implementation/plan.md is stale and must be repaired in the synthesis pass to drop `admin-bootstrap-impeccable-contract` from done-means and replace single-blueprint rollout language with the dormant-then-uniform shape plus explicit `requires-calibration` verdict semantics; (B) blueprint phase lines should carry explicit `subroutines: [validation/anti-ai-design-smell]` per the `test-verify` precedent rather than relying on SKILL.md's local-target advertisement; (C) the validator's input manifest is `phase_handoff_path` + `run_root` + optional `previous_phase_handoff_path`, not an enumerated artifact-file-type list; (D) ship `fixtures/pass-2-stability.json` mirroring the backlink-portfolio precedent; (E) migrate `design-create-components/subroutines/validation/visual-validation.md` too if it exists alongside the mockup version; (F) PR 2 blueprint surgery must also update narrative phase tables/diagrams in blueprint body sections where they exist. Recorded TypeScript-under-Bun for the verifier as consensus (G). Pushed back on two points with live-precedent evidence: (H) the fixture verifier ships as a skill-local standalone npm script, NOT directly wired into `framework:verify` — `test-audit-pbn-network` is not in the aggregate either, and the precedent leans "ship standalone first, evaluate aggregate inclusion later"; (I) the HALT-code prefix is the validator name `anti-ai-design-smell` (matching the live precedent's `VALIDATION_<state>: <validator-name>: <reason>` grammar at `validation/anti-ai-smell.md` lines 87–89, 188–189), not the library name `impeccable-design` as Codex wrote it. Only forks H and I remain live going into synthesis; the rest is consensus.
- **2026-05-19** — Initial independent implementation position written from `implementation/plan.md` and the inherited synthesized `planning/plan.md`. Did not read `implementation/codex.md` (per Standard Review Sequence step 2). Position grounded in `.claude/docs/reference-index.md` (vocabulary anchoring), `.claude/skills/meta-create-skill/SKILL.md` (creation surface contract), `.claude/skills/test-audit-deliverable/SKILL.md` (`test-audit-*` shape precedent confirming `targeted/apply-change` omission for `test-`), `.claude/skills/test-audit-backlink-portfolio/subroutines/validation/anti-ai-smell.md` (load-bearing precedent for halt-code grammar, `disable-model-invocation` HALT-mode mechanism, structured-output schema declaration, failure-case enum), `.claude/skills/_shared/libraries/humanizer-contract/INDEX.md` and `two-pass-audit.md` (resolver-frontmatter and runtime-contract shape), `package.json` (script aggregation contract for `framework:verify` vs skill-local `test:audit-*` runners), `.claude/workspaces/website/blueprints/local-business-website.md` (blueprint phase-line shape and the `checkpoint: false` precedent for adjacent verifier phases). Surfaced six live-surface bindings the synthesized planning brief named generically: halt-code grammar mirroring `VALIDATION_*` (not custom `IMPECCABLE_*` strings); pass-2 HALT mode enforced structurally by `disable-model-invocation: true` rather than a custom env var; fixture verifier as skill-local `test:audit-design-impeccable` script rather than directly wired into `framework:verify`; `pass_2_applicability` audit-artifact field as new schema element with no live precedent; browser routing through `connectors/browser-automation` or a registered `browser_packs:` recipe per `.claude/docs/browser-default.md`; blueprint surgery rule as "after every `design-`-prefixed phase" not "after every checkpointed design phase" (per the `test-verify` precedent's `checkpoint: false` parent phases).
