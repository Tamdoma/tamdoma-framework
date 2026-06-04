# Position

The implementation should treat `05s-pr-angle-checkpoint` as a narrow angle-review contract pass: bind the already-approved planning decision to the live `pr-angle-review` manual checkpoint, the campaign runtime-pack artifacts, the `PCC-DLPR-003` handoff boundary, and the existing `browser-core` evidence lane. The live blueprint already names `pr-angle-review` as `skill: manual`, `checkpoint: true`, and `actor: user`; implementation should reuse that gate rather than create a new approval daemon, approval file, or alternate completion flag (`.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`; `.claude/workflow/orchestrator/interaction-checkpoints.md`).

The current implementation brief is too thin for execution. It says to submit through browser-core, extract ideas, present options, and write `selected-angle.md`, but it does not yet name the hook-accepted artifact paths, the exact handoff validation shape, the `04s` input dependency, or the template/schema reconciliation work that planning made central. The implementation plan should be rewritten before execution so the work is testable against the host codebase rather than against prose.

The lowest-complexity implementation is a contract-scaffolding change plus verification, in the same style as the repaired `04s-pr-prompt-intake` implementation. `04s` already proved the campaign runtime root is accepted by `validate-spec-path.ts` and that the prompt-intake to angle-review handoff validates with filled-prompt and browser-evidence references. `05s` should extend that chain by proving the angle-review to research-build handoff can carry `angle-options.md`, `selected-angle.md`, the approval/checkpoint reference, the selected constraints, and browser-run evidence through the same live validator (`.claude/hooks/tests/test-workspace-state-scoping.ts`; `.claude/hooks/validation/validate-handoff-schema.ts`).

The artifact surface is real but underspecified. The runtime pack already has `angle-options.md` and `selected-angle.md` templates, and the umbrella README declares both as required runtime artifacts under `.spec/workspaces/seo/data-led-pr-campaign/<client_slug>/<run_id>/`; however, the templates do not expose the planning-required fields for virality score, crowding risk, difficulty, journalist category, exact operator constraint wording, or checkpoint pointer (`.claude/workspaces/seo/data-led-pr-campaign/README.md`; `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/angle-options.md`; `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/selected-angle.md`). Implementation should either add those fields to the 02p-owned umbrella contract with an explicit migration note, or record this leaf as blocked until the artifact-contract owner accepts them. Because the operator already allowed direct umbrella/validator patching for `04s`, the practical path is to patch the umbrella contract narrowly here and record the ownership debt for integration.

# Recommended Direction

Rewrite `implementation/plan.md` into an execution-grade brief before running implementation. The plan should make `05s` responsible for four bounded things.

First, lock the upstream input contract from `04s`: `filled-prompt.md`, `business-context.md`, and browser precondition evidence must be present in the campaign runtime root or browser-run lane before angle review begins. The ideation-stop overlay remains a consumed `04s` requirement, not a local master-prompt mutation. Implementation should verify that its handoff shape includes those prompt-intake references and that no change touches `.temp/pr-prompt.md` or `issues/open/pr-blueprint-phasing/source-pr-prompt.md`.

Second, update or confirm the runtime-pack artifact contract for `angle-options.md` and `selected-angle.md`. I would add narrow template sections rather than a separate schema file: `angle-options.md` should carry top-three options with Phase 7 virality score, rationale, crowding risk, expected data/source plan, angle type, difficulty, journalist category, rejected directions, and recommendation; `selected-angle.md` should carry the approved option, exact operator constraint wording, annotation-vs-re-angle resolution, evidence requirements, rejected alternatives, and checkpoint/handoff reference. These fields fit the existing markdown-template convention and do not require a new generic data model.

Third, add focused hook regression tests. The most direct target is extending `.claude/hooks/tests/test-workspace-state-scoping.ts` with a `pr-angle-review -> pr-research-build` handoff fixture that validates representative paths under `.spec/workspaces/seo/data-led-pr-campaign/<client_slug>/<run_id>/angle-options.md` and `selected-angle.md`, plus the browser-run evidence pointer and `.spec/orchestrator/checkpoints.md` or workspace checkpoint log reference where the live hook expects it. The existing prompt-intake tests already provide the local pattern; this leaf should add only the next boundary, not a new test harness.

Fourth, keep browser automation as read-only evidence capture for this phase. `browser-core` gives `eval`, `snapshot`, `html`, and `screenshot` reads plus a daemon-level `stop` op; implementation should record that completion polling uses read-only DOM state and that clicking the ChatGPT stop button remains forbidden (`.claude/browser-core/SKILL.md`). Browser-pack promotion stays out of scope because `.claude/docs/browser-packs.md` places dry-run evidence before project recipes and candidate packs.

# Risks

- **Producer overreach.** The live blueprint still assigns this phase to `manual`; adding a new autonomous PR-domain producer or custom checkpoint runner would exceed the current manifest and conflict with the manual checkpoint gate (`.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`).
- **Artifact contract drift.** If implementation writes richer fields only in prose but leaves templates unchanged, downstream `06s-pr-research-build` has no stable surface to consume. The fix is a narrow template/README migration or an explicit block on `02p-pr-artifact-contracts`.
- **False enforcement claim.** `selected-angle.md` is the record of the decision, but the hook-level `checkpoint_gate` and `PCC-DLPR-003` are the enforcement layers. The implementation must not claim the markdown file alone blocks research (`.claude/workflow/orchestrator/interaction-checkpoints.md`; `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`).
- **Stop-button ambiguity.** Browser-core's `stop` operation stops daemon state, while the ChatGPT UI stop control interrupts generation. The implementation plan must preserve that distinction so tests and runbooks do not accidentally bless the wrong action (`.claude/browser-core/SKILL.md`).
- **Ownership debt.** Directly patching the 02p-owned runtime-pack umbrella from this 05s leaf is pragmatic after the `04s` precedent, but it should be recorded as integration debt instead of described as clean ownership.

# Simpler Alternative

Do not add richer runtime-pack template fields in this leaf. Instead, add only the `pr-angle-review -> pr-research-build` handoff regression test using the existing skeletal `angle-options.md` and `selected-angle.md` paths, then mark implementation blocked until `02p-pr-artifact-contracts` accepts the field additions. This is cleaner on ownership but less useful, because planning already proved the skeletal templates are not enough for the operator's anti-crowding decision.

# Checklist

- [ ] Rewrite `implementation/plan.md` from the synthesized planning decision before execution.
- [ ] Keep state at `I-draft` until both implementation consultant files have independent positions and rebuttal addendums.
- [ ] Confirm `04s` input references: `source-prompt.md`, `business-context.md`, `filled-prompt.md`, and browser precondition evidence.
- [ ] Preserve prompt immutability: no `.temp/pr-prompt.md`, source prompt, or Phase 7 weight edits.
- [ ] Patch or explicitly block on the runtime-pack contract for enriched `angle-options.md` fields.
- [ ] Patch or explicitly block on the runtime-pack contract for enriched `selected-angle.md` fields.
- [ ] Add a focused `PCC-DLPR-003` handoff validation fixture for `pr-angle-review -> pr-research-build`.
- [ ] Verify campaign runtime paths for `angle-options.md` and `selected-angle.md` pass `validate-spec-path.ts`.
- [ ] Verify the handoff fixture passes `validate-handoff-schema.ts`.
- [ ] Confirm the phase uses the framework `checkpoint_gate`, not a bespoke approval mechanism.
- [ ] Record annotation-vs-re-angle handling as checkpoint behavior: annotation can write through on approval; re-angle stays request-changes before approval.
- [ ] Record more-ideas behavior as append-only evidence and updated `angle-options.md`, not a discarded run.
- [ ] Preserve browser completion polling as read-only DOM inspection; never click the ChatGPT UI stop control.
- [ ] Keep browser-pack promotion deferred to browser-recording and pack-promotion leaves.
- [ ] Run focused workspace-state scoping tests after the patch.
- [ ] Run `bun run hooks:typecheck`.
- [ ] Run `bun run contracts:verify`.

## Rebuttal Addendum

Claude is right on the big guardrail: this leaf must not become a new PR-domain skill, a new hook, a custom approval mechanism, or a browser pack. The live blueprint makes `pr-angle-review` a `manual` phase with `checkpoint: true`, and the checkpoint document says that gate is hook-enforced and clears only on explicit operator approval (`.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`; `.claude/workflow/orchestrator/interaction-checkpoints.md`). I also accept Claude's browser-pack correction. A ChatGPT completion poll is looping and conditional, while browser packs are flat `browser-core` op lists with no `loop`, `wait`, `retry`, `if`, or `assert`; the poll therefore belongs in stage-1 dry-run evidence, not in a pack authored by this leaf (`.claude/docs/browser-packs.md`; `.claude/browser-core/SKILL.md`).

I also agree that the first execution step must verify the merged `04s-pr-prompt-intake` surface. The synthesized planning decision makes the ideation-stop overlay a consumed upstream requirement: the submitted prompt must stop at the Phase 7 scored shortlist and avoid final drafting before angle review. Since `04s` is already merged, `05s` cannot silently mutate the master prompt or invent a local overlay channel; it must verify the existing `filled-prompt.md` / overlay contract and raise a cross-leaf gap if the submitted prompt cannot carry the instruction.

Where I push back is on Claude's phrase that the leaf authors "almost no new executable code." That is directionally useful as a complexity warning, but too soft as an implementation contract. The host codebase already has a focused pattern for this exact kind of non-producer leaf: `test-workspace-state-scoping.ts` validates the prompt-intake runtime-pack paths and a `pr-prompt-intake -> pr-angle-review` handoff. The smallest checkable extension is a sibling regression for `pr-angle-review -> pr-research-build` carrying `angle-options.md`, `selected-angle.md`, the browser evidence pointer, and the checkpoint/approval reference through the same validator lane (`.claude/hooks/tests/test-workspace-state-scoping.ts`; `.claude/hooks/validation/validate-spec-path.ts`; `.claude/hooks/validation/validate-handoff-schema.ts`). Without that, `PCC-DLPR-003` remains a manifest row with placeholder source/consumer artifacts and no proof that the selected-angle contract actually survives the handoff boundary (`.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`).

I would therefore revise my independent position, not abandon it. Claude wins the "no new skill/hook/pack and no unilateral blueprint rewrite" fork. Codex keeps the verification fork: implementation should rewrite the brief around a manual runbook plus stage-1 dry-run evidence, and it should add narrow regression coverage for the existing path and handoff validators. If the implementation synthesis decides that enriching `angle-options.md` and `selected-angle.md` templates crosses too far into `02p`, then mark those field additions provisional and block or reconcile them there. But the current skeletal templates still lack the fields planning made controlling: virality score, crowding risk, difficulty, journalist category, exact operator constraint wording, and checkpoint pointer (`.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/angle-options.md`; `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/selected-angle.md`). A runbook that records those fields only in prose would repeat the same contract fuzz this leaf is supposed to remove.

My synthesis recommendation after reading Claude: keep the execution plan conservative but test-backed. The plan should say: verify `04s` first; no new skill, hook, approval artifact, or pack; stage the browser poll as exploratory run evidence; base angle artifacts on the existing runtime-pack templates; record enriched fields as provisional `02p` reconciliation unless explicitly approved; and add the focused `PCC-DLPR-003` handoff/path regression so the manual checkpoint has a concrete, hook-accepted downstream surface.

## Addendum Log

- 2026-05-27: Placeholder file created during series materialization.
- 2026-06-04: Wrote Codex's independent implementation position. Recommended a narrow contract-scaffolding and verification pass around the existing manual checkpoint, campaign runtime-pack artifacts, `PCC-DLPR-003` handoff boundary, and read-only browser evidence lane.
- 2026-06-04: Wrote Codex's implementation rebuttal addendum. Accepted Claude's no-new-skill/no-new-hook/no-new-pack guardrails, the stage-1 dry-run placement for completion polling, and the blocking `04s` overlay verification step; retained the need for a focused `PCC-DLPR-003` path/handoff regression and provisional template-field reconciliation so the manual checkpoint remains checkable.
