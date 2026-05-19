# Position

Codex's implementation position is that this issue should be executed as a contract-first framework change, not as a visual-design refactor. The synthesized planning decision is sound, but the current `implementation/plan.md` is still partly scaffold-era: it still names the deferred `admin-bootstrap-impeccable-contract` skill as done-means work and still carries the older partially-active rollout language. Implementation synthesis must repair that brief before execution, otherwise the implementer could satisfy stale checklist text while violating the approved planning decision.

The smallest safe execution path is:

1. Land the shared impeccable design contract and its deterministic fixture verifier first.
2. Create `test-audit-design-impeccable` through `meta-create-skill`, using the live partitioned skill contract instead of hand-authoring a parallel skill shape.
3. Wire the local `validation/anti-ai-design-smell` target to the shared contract, browser connector, audit artifacts, workspace exceptions, and pass-2 HALT semantics.
4. Migrate the existing design-side doctrine and visual-validation surfaces to the new contract.
5. Activate the audit uniformly across every affected blueprint only after the contract and fixture verifier prove the pass-1 surface.

This preserves the framework hierarchy of workspace -> blueprint -> phase -> skill -> subroutine and keeps deeper verification as an explicit adjacent phase before checkpoint review (`.claude/docs/framework-overview.md`, `.claude/docs/phase-lifecycle.md`). It also respects the skill shape rule that selected subroutine targets travel through plural ordered `subroutines:` fields, with `SKILL.md` only doing local planning when no target is supplied (`.claude/workflow/skill-shape-contract.md`).

# Recommended Direction

Implementation synthesis should first rewrite `implementation/plan.md` so the execution contract exactly matches the synthesized planning brief. In particular, remove `admin-bootstrap-impeccable-contract` from done means, replace the old "PR 1 active on one blueprint / PR 2 remaining blueprints" wording with dormant contract plus calibration plus uniform activation, and make the `threshold.state: requires-calibration` verdict semantics explicit.

For the implementation itself, I recommend the following concrete shape.

## 0. Brief Repair Before Code

- Treat `planning/plan.md` as the inherited decision source.
- Update the implementation brief before code execution so it no longer promises the deferred bootstrap skill.
- Record a dedicated implementation risk that `threshold.state: requires-calibration` findings must not silently become either hard blockers or ignored warnings. The verifier should surface them as calibration findings with a nonblocking verdict until a numeric threshold is present.
- Preserve the planning decision that pass-2 is documented and fixture-proved in HALT mode, not live model judging.

## 1. Shared Library And Fixture Verifier

Create `.claude/skills/_shared/libraries/impeccable-design-contract/` in the same durable-library style as `humanizer-contract`: index, runtime contract, caveat, exceptions, bibliography, provenance, rule files, heuristic files, reference files, and fixtures. Shared framework reference libraries belong under `.claude/skills/_shared/libraries/` (`.claude/docs/architecture.md`, `.claude/docs/reference-index.md`).

The `INDEX.md` resolver should use framework severity tokens for enforcement and carry upstream P-band information only as `upstream_band` provenance. That follows the existing `humanizer-contract` pattern and avoids inventing a second severity vocabulary inside framework reports.

Use a fixture verifier owned by the new audit skill or the shared library, with a package script such as `test:audit-design-impeccable` wired into `framework:verify`. I would implement the verifier in TypeScript under Bun rather than Python for this issue because the repo already has `node-html-parser`, `postcss`, `js-yaml`, and TypeScript verification scripts in the main package, and design pass-1 needs HTML/CSS parsing rather than text-only checks.

## 2. Audit Skill Shape

Create `.claude/skills/test-audit-design-impeccable/` through `meta-create-skill`, not by copying a folder manually. `meta-create-skill` is the framework-native creator for new skill folders and its live contract includes folder scaffolding, placeholder scanning, skill-shape scan, typecheck, and framework verification (`.claude/docs/creating-components.md`, `.claude/skills/meta-create-skill/SKILL.md`, `.claude/workflow/skill-shape-contract.md`).

Use `output-type: artifact`, matching `test-audit-deliverable`, because the new gate emits `impeccable-audit.json` and `impeccable-audit.md` artifacts rather than only a terse PASS/FAIL log. Include a `## Subroutines` row for `validation/anti-ai-design-smell`. I recommend every blueprint audit phase select that target explicitly:

```yaml
- name: <source-phase-name>-impeccable-audit
  skill: test-audit-design-impeccable
  checkpoint: false
  subroutines:
    - validation/anti-ai-design-smell
```

That mirrors the existing `test-verify` adjacent-phase pattern and avoids relying on local planning for a gate whose purpose is known at blueprint-author time (`.claude/workflow/skill-shape-contract.md`, `.claude/docs/phase-lifecycle.md`).

The input manifest should stay close to `test-verify`: required `phase_handoff_path` for the design phase being audited, optional `previous_phase_handoff_path` only where a specific rule needs upstream comparison, and output paths supplied by the orchestrator. Do not require per-blueprint bespoke inputs.

## 3. Validator Behavior

The local validator at `subroutines/validation/anti-ai-design-smell.md` should be a leaf executor. It should not spawn another skill, infer sibling work, or read unrelated workspace state. It should:

- Load the shared `impeccable-design-contract/INDEX.md`.
- Validate rule shape before applying rules, halting on schema drift rather than skipping unknown rules.
- Run pass-1 over source artifacts: HTML, CSS, token files, component manifests, composition JSON, and any source artifact named by the audited phase handoff.
- Use `connectors/browser-automation` or a registered `browser_packs:` recipe for screenshot capture, never raw `browser-core` calls (`.claude/docs/browser-default.md`).
- Emit `impeccable-audit.json` and `impeccable-audit.md`.
- Apply workspace exceptions only after findings are produced, so waived findings remain visible in the report.
- Halt on unwaived blocking pass-1 findings.
- Halt pass-2 with `HALT: VALIDATION_BLOCKED: impeccable-design: pass-2 runtime cannot enforce structured output` until structured-output enforcement is actually available.

The pass-2 artifact should still be real in HALT mode: include a fixture proof file analogous to `pass-2-stability.json` in the backlink audit validator, showing which fixtures are blocked because live structured output is unavailable.

## 4. Existing Design Surface Migration

Migrate the two duplicated aesthetic doctrine files to redirects into the new shared library. Keep the redirect wording short and current-state oriented; the doctrine files should no longer carry independent anti-slop rule bodies.

Update `design-create-mockup/subroutines/validation/visual-validation.md` and `design-create-components/subroutines/validation/visual-validation.md` so their browser language remains connector-first and so they point at the new audit gate for anti-slop enforcement. These subroutines already use `connectors/browser-automation`, but their references still describe the underlying operation surface in a way that can drift toward raw adapter language. The implementation should align those references with the connector-first policy (`.claude/docs/browser-default.md`).

Update `_principles/principles-design.md` with the same kind of category-principles binding that `_principles/principles-write.md` already gives to `humanizer-contract`. Category principles are the "why"; the executable audit skill and shared library are the enforcement surface.

## 5. Blueprint Activation

Use structured frontmatter parsing for blueprint edits. The blueprint schema already admits ordinary phase entries with `name`, `skill`, `checkpoint`, optional `scope`, optional `subroutines`, and optional `browser_packs`, so no schema change is needed for the audit phase itself (`.claude/schemas/blueprint.schema.yaml`).

Insert one `checkpoint: false` audit phase immediately after every checkpointable or phase-advancing `design-` skill that produces a design artifact:

- `design-create-design-system`
- `design-create-mockup`
- `design-create-components`
- `design-create-compositions`
- `design-pick-from-pool`
- `design-bootstrap-image-slots`

Use artifact-class applicability inside the validator, not blueprint-specific opt-outs. Token-only or deterministic SVG artifacts still run pass-1 and report `pass_2_applicability: non_applicable` with a reason.

Also update blueprint body tables or diagrams that enumerate phase numbers. The frontmatter is the runtime surface, but stale narrative phase tables become maintenance traps during future issue work.

# Risks

1. **Stale implementation brief risk.** The current implementation scaffold contradicts the synthesized planning brief on bootstrap scope and rollout. That must be fixed before execution planning is approved.
2. **Threshold semantics risk.** The planning brief says strict blocking, but also says four AST-density rules ship in `requires-calibration`. The implementation plan must define the exact verdict for uncalibrated density findings before code is written.
3. **Audit phase handoff risk.** If the new audit skill invents a bespoke input shape instead of following the adjacent `test-verify` pattern, blueprint insertion will become brittle.
4. **Browser routing risk.** The validator must use `connectors/browser-automation` or `browser_packs:`. Raw adapter calls would violate the current browser policy.
5. **Fixture drift risk.** A broad visual-quality validator can become subjective quickly. Keep pass-1 fixtures deterministic, rule-local, and explicit about detector class.
6. **Blueprint documentation drift risk.** Updating only YAML frontmatter would make phase tables and explanatory sections stale.
7. **Upstream provenance risk.** Vendoring upstream material must pin commit hash, license SHA, retrieval timestamp, file inventory, and attribution headers. Do not claim license compatibility without verifying it at implementation time.

# Simpler Alternative

The simpler safe implementation is to finish this issue as a pass-1-only active gate plus pass-2 HALT documentation and fixtures. That means:

- no bootstrap sync skill;
- no live LLM judge;
- no blocking AST-density rules until thresholds are calibrated;
- no schema changes unless a real validator proves one is required;
- one uniformly activated audit phase across all affected blueprints once the deterministic contract is ready.

This still satisfies the root problem: framework-owned design anti-slop checks block before checkpoint review instead of relying on the operator to catch the problem manually.

# Checklist

## Implementation Brief Repair

- [ ] Rewrite `implementation/plan.md` so it inherits the synthesized planning decision, not the seed-era scaffold.
- [ ] Remove `admin-bootstrap-impeccable-contract` from implementation done means.
- [ ] Replace staged single-blueprint activation wording with dormant contract, calibration, and uniform activation.
- [ ] Define `requires-calibration` verdict behavior for AST-density rules.
- [ ] Preserve pass-2 HALT mode as the only pass-2 shipping behavior.

## Shared Contract

- [ ] Create `.claude/skills/_shared/libraries/impeccable-design-contract/`.
- [ ] Add `INDEX.md` with framework `severity`, `upstream_band`, pass binding, threshold state, detector class, and `failure_output`.
- [ ] Add `two-pass-audit.md`, `caveat.md`, `exceptions.md`, `bibliography.md`, and `upstream-provenance.json`.
- [ ] Vendor upstream reference files with attribution headers after license verification.
- [ ] Add rule files for active pass-1 regex rules.
- [ ] Add AST-density rule files with `threshold.state: requires-calibration` and explicit nonblocking calibration semantics.
- [ ] Add pass-2 heuristic files with HALT-only runtime language.
- [ ] Add fixtures covering clean, blocking, waived, uncalibrated, and pass-2-blocked cases.

## Audit Skill

- [ ] Invoke or model `meta-create-skill` for `test-audit-design-impeccable`.
- [ ] Use a partitioned skill shape with `validation/anti-ai-design-smell`.
- [ ] Add a precise input manifest around audited phase handoff paths and audit output paths.
- [ ] Add `kit/quickref.md` and any contract file needed by the validator.
- [ ] Add the local validator as a leaf executor.
- [ ] Emit `impeccable-audit.json` and `impeccable-audit.md`.
- [ ] Include HALT codes for missing inputs, rule schema drift, validation failure, and pass-2 structured-output unavailability.

## Verification Harness

- [ ] Add a deterministic fixture verifier using existing repo dependencies.
- [ ] Add or update package scripts so the verifier runs under `framework:verify`.
- [ ] Verify `bun run skills:scan --json`.
- [ ] Verify `bun run hooks:typecheck`.
- [ ] Verify `bun run framework:verify`.
- [ ] Run a targeted smoke over at least one blueprint family after activation to prove halt behavior.

## Existing Surface Migration

- [ ] Convert `design-create-mockup/libraries/aesthetic-doctrine.md` to a redirect.
- [ ] Convert `design-create-components/libraries/aesthetic-doctrine.md` to a redirect.
- [ ] Update `design-create-mockup/subroutines/validation/visual-validation.md` to reference the new audit gate without changing its visual-validation job.
- [ ] Update `design-create-components/subroutines/validation/visual-validation.md` the same way.
- [ ] Update `.claude/skills/_principles/principles-design.md`.
- [ ] Update `.claude/docs/reference-index.md`.
- [ ] Update `.claude/docs/phase-lifecycle.md`.

## Blueprint Activation

- [ ] Identify all blueprint files containing `skill: design-`.
- [ ] Insert `<source-phase-name>-impeccable-audit` phases after affected design phases.
- [ ] Use `skill: test-audit-design-impeccable`, `checkpoint: false`, and `subroutines: [validation/anti-ai-design-smell]`.
- [ ] Preserve existing `parallel-with` cohorts by inserting the audit after the producing phase or after the cohort boundary where needed.
- [ ] Update narrative phase tables and diagrams after frontmatter edits.
- [ ] Verify no blueprint has partial same-family activation after final implementation.

## Rebuttal Addendum

Claude's implementation position improves the execution brief in several useful ways. I agree with four of its corrections outright:

1. The runtime halt strings should follow the live validator precedent: `VALIDATION_BLOCKED: anti-ai-design-smell: pass-2 runtime cannot enforce structured output`, `VALIDATION_FAIL: anti-ai-design-smell`, and `VALIDATION_OK: anti-ai-design-smell`. The `IMPECCABLE_PASS_2_HALT_MODE` wording from planning is acceptable as a policy label or fixture-proof name, but not as a runtime halt-code grammar.
2. `disable-model-invocation: true` belongs in the new `test-audit-design-impeccable` skill frontmatter, matching the existing `test-audit-*` posture and explaining why pass-2 starts in HALT mode.
3. `pass_2_applicability` must be a first-class per-rule audit-artifact field because the design domain includes token-only and deterministic SVG artifacts, unlike the backlink reports.
4. `targeted/apply-change` should not be added to this `test-` skill merely because `meta-create-skill` mentions it for artifact-producing `arch-`, `design-`, `dev-`, and `write-` categories. A test audit skill should stay an audit surface, not a bounded artifact-edit surface (`.claude/docs/creating-components.md`, `.claude/workflow/skill-shape-contract.md`).

The main disagreements are below.

## 1. Blueprint phases should explicitly select the validator target

Claude says the PR 2 audit phase line does not need `subroutines:` because the new skill's `SKILL.md` advertises `validation/anti-ai-design-smell` and can local-plan. I disagree.

The skill-shape contract makes this distinction precise: a blueprint phase with non-empty `subroutines:` is an author-time exact target list, while a phase without `subroutines:` delegates selection to `SKILL.md` local planning (`.claude/workflow/skill-shape-contract.md`). This gate is not an open-ended audit request. The blueprint author knows the exact local target every time: `validation/anti-ai-design-smell`.

Implementation synthesis should require:

```yaml
- name: <design-phase-name>-impeccable-audit
  skill: test-audit-design-impeccable
  checkpoint: false
  subroutines:
    - validation/anti-ai-design-smell
```

That is the more deterministic shape and matches the existing `test-verify` pattern where adjacent verification phases name exact `verify/*` targets. Local planning remains useful for Direct Mode; blueprint gates should not depend on it (`.claude/docs/phase-lifecycle.md`, `.claude/workflow/skill-shape-contract.md`).

## 2. The fixture runner should be part of default framework verification unless synthesis records a deliberate exception

Claude is right that the current `package.json` has standalone fixture scripts such as `test:audit-pbn-network`, and that `framework:verify` is curated rather than a dump of every test script. But this issue is adding a framework-wide quality gate that affects blueprint phase progression, shared libraries, skill shape, browser policy, and docs. The validation docs list skill-specific verification-gate scripts as a framework validation layer, and the synthesized planning acceptance criteria require the fixture verifier to be wired to `bun run framework:verify` or an equivalent skill-local script (`.claude/docs/validation.md`).

My position is: add `test:audit-design-impeccable` as a standalone script, then wire it into `framework:verify` unless implementation synthesis explicitly records why the standalone script is the chosen "equivalent" verification surface. The stronger default is to include it in `framework:verify`, because otherwise the new gate can drift while the repo's default verification stays green.

## 3. Do not create a browser pack merely because a capture recipe is absent

Claude's Phase A says that if no 1440-desktop / 390-mobile capture recipe exists, the implementation should register a new browser pack in PR 1. That overshoots the browser-default policy.

The default policy says routine browser work uses `connectors/browser-automation`; `browser_packs:` are the dedup layer when an already-registered pack matches the workflow (`.claude/docs/browser-default.md`). Absence of a pack is not itself a requirement to author a pack. A new pack should be created only if the implementation finds a reusable browser workflow that deserves promotion under the browser-pack authoring/review contract. For this issue, direct connector calls inside the validator are enough and keep the change smaller.

So the implementation plan should say:

- inspect existing packs;
- use one if it already matches;
- otherwise call `connectors/browser-automation` directly;
- create a new pack only if synthesis intentionally expands scope to browser-pack authoring.

## 4. Rule identifiers should not be over-locked before upstream inventory

Claude lists a concrete six-regex / four-AST / two-judgment rule set. That is useful as a candidate list, but too final for implementation planning. The synthesized planning brief says to vendor upstream where possible, extend only by documented finding, and verify the upstream inventory and license first. Locking names such as `broken-clip-path`, `duplicate-stat-row`, and `nested-card-surface` before the upstream inventory risks inventing framework-original rules under the cover of a vendored-contract issue.

Implementation synthesis should preserve the detector-class split, not Claude's exact file list as binding. The binding rule should be:

- every active pass-1 rule traces to upstream `pbakaus/impeccable`, the seed report's observed symptoms, or an explicitly documented framework-authored extension;
- `INDEX.md` records detector class, framework severity, `upstream_band`, threshold state, and provenance per rule;
- file names may change after license and upstream inventory are complete.

That keeps the implementation honest without losing the execution detail Claude is trying to add.

## 5. Pass-2 HALT should be structural and capability-based

Claude is right to root pass-2 HALT mode in `disable-model-invocation: true`. I would not make the runtime rule only "if model invocation is disabled, halt." The live precedent says pass-2 may run only when the pass-2 handoff can enforce the structured-output schema; otherwise it halts. That distinction matters because a future runtime could enable model invocation but still fail structured-output enforcement.

The design validator should phrase the guard as:

- if structured-output enforcement for the pass-2 schema is unavailable, halt with `VALIDATION_BLOCKED`;
- the initial reason this is unavailable is the skill's `disable-model-invocation: true` frontmatter;
- replacing HALT-mode fixture proof with runtime-capture proof is future work, not part of this issue.

That matches the existing anti-AI-smell validator's contract while avoiding an implementation that accidentally treats "model can run" as enough (`.claude/workflow/skill-shape-contract.md`).

## 6. Keep the stale implementation-brief repair as Phase 0 of synthesis

Claude assumes the synthesized planning brief is already reflected by `implementation/plan.md`, but the implementation scaffold still contains stale text: it names the deferred bootstrap skill in done means and still carries the old partially-active rollout. Claude's position fixes much of that implicitly, but implementation synthesis should make it explicit before code execution.

The final implementation plan should first rewrite `implementation/plan.md` so no implementer can satisfy stale seed-era wording while missing the actual planning decision.

## Bottom Line

Adopt Claude's halt-code grammar, `disable-model-invocation` grounding, `pass_2_applicability` field, no `targeted/apply-change`, and two-PR ordering. Reject or revise three details: blueprint audit phases should explicitly pass `subroutines: [validation/anti-ai-design-smell]`; the fixture verifier should join default framework verification unless a recorded exception says otherwise; and browser-pack creation should not be mandatory when direct connector calls satisfy the browser-default policy. Treat Claude's concrete rule IDs as candidates pending license and upstream inventory, not as the final binding list.

## Addendum Log

- **2026-05-19** - Placeholder scaffold created during initial issue import. Implementation phase is gated on planning synthesis approval.
- **2026-05-19** - Codex independent implementation position written from `implementation/plan.md`, inherited `planning/plan.md`, framework docs, and live skill/blueprint surfaces. Peer implementation file intentionally not read for this independent pass.
- **2026-05-19** - Codex implementation rebuttal addendum written against Claude's independent implementation position only. Claude's rebuttal section was intentionally not read.
