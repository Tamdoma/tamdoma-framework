# Position

Codex's implementation position: proceed with the pure-deletion implementation described by the synthesized planning plan, but do not treat the current `implementation/plan.md` as execution-ready until synthesis rewrites its scaffold sections. The inherited planning plan is specific enough to implement from, while the implementation brief still says "Pending planning synthesis" and still names `I-ready-remove-legacy-handoff-constraints` as its execution trigger even though the issue root is currently `I-draft`.

The code change itself should stay narrow. Delete `constraints?: unknown` from both `HandoffObject` and `UserOverlay`, remove `'constraints'` from `OVERLAY_KEYS`, and remove the two resolver copy lanes. That matches the active contract: operator invariants are declared as workspace-scoped `INV-N.md` files and propagated through resolver-owned `operator_invariant_refs[]`, not authored through `user_overlay` (`.claude/docs/concepts.md`; `.claude/workflow/orchestrator/handoff-schema.md`; `.claude/workflow/orchestrator/handoff-drafting.md`; `.claude/workflow/orchestrator/input-resolution.md`).

The implementation should leave `.claude/hooks/validation/validate-handoff-schema.ts` untouched. The live validator has no `constraints` branch today, and the planning decision explicitly rejects adding a new bespoke rejection path for a field the operator confirmed no real consumer authored. Once `constraints` leaves `OVERLAY_KEYS`, the existing unknown-overlay-key check is the only overlay rejection surface needed.

# Recommended Direction

Use one small deletion pass across the exact surfaces named in the planning plan:

- `.claude/hooks/types/contracts.ts`: remove the deprecated `constraints?: unknown` field and its JSDoc from `HandoffObject` and `UserOverlay`. Preserve the `HandoffObject` open `[key: string]: unknown` index signature because the issue does not narrow forward-compatible handoff shape.
- `.claude/hooks/infrastructure/handoff-resolver.ts`: remove `'constraints'` from `OVERLAY_KEYS`; remove the overlay pass-through line; remove the existing-handoff pass-through line. Leave ordering and behavior of all remaining keys unchanged.
- `.claude/workflow/orchestrator/handoff-schema.md`: delete the deprecated compatibility paragraph so the schema no longer teaches `constraints` as a real field.
- `.claude/workflow/orchestrator/handoff-drafting.md`: delete `constraints` from the allowed user-overlay key list.
- `.claude/workflow/orchestrator/input-resolution.md`: delete `constraints` from the inline `user_overlay` allowed-key prose.

After the edit, run the PowerShell-safe grep pair from the planning synthesis and classify remaining hits by meaning, not filename. Delete only references that make `constraints` a legal handoff or `user_overlay` surface; leave ordinary English uses, input-manifest `one_of` constraints, browser-pack scope constraints, writing-quality constraints, and issue-series `constraints_and_exclusions` fixture prose alone.

# Risks

Highest risk: implementing from the inherited planning plan without first repairing `implementation/plan.md` could make the execution contract look contradictory to the next agent. The current implementation brief still contains placeholders, so implementation synthesis should replace them with the planning decision before `implement-issue` executes.

Second risk: a search for the literal word `constraints` will surface many unrelated English and fixture references. Treating the grep as a delete-all list would overreach. The implementation should apply the durable classification rule from planning rather than editing every hit.

Third risk: removing the `UserOverlay` field but forgetting to remove the resolver copy lane would create compile fallout because `overlay.constraints` would no longer be typed. The type deletion and resolver deletion should be made in the same patch.

Fourth risk: adding a new validator branch would violate the requested complexity posture. The validator already owns operator invariant enforcement through `operator_invariant_refs[]`; this issue removes a dead resolver passthrough, not a validator feature (`.claude/docs/framework-overview.md`; `.claude/workflow/orchestrator/handoff-schema.md`).

# Simpler Alternative

The simplest safe alternative is documentation-only deletion while leaving the TypeScript and resolver passthrough in place. I do not recommend it. It would keep the phantom contract alive in code, preserve `constraints` as an allowed overlay key, and fail the user's request to remove the field as if it had never existed.

# Checklist

- [ ] Before implementation synthesis, rewrite `implementation/plan.md` out of scaffold state using the synthesized planning plan as inherited authority.
- [ ] Delete `constraints?: unknown` and its deprecated JSDoc from `HandoffObject`.
- [ ] Delete `constraints?: unknown` and its deprecated JSDoc from `UserOverlay`.
- [ ] Remove `'constraints'` from `OVERLAY_KEYS`.
- [ ] Delete the overlay-to-draft `constraints` copy line.
- [ ] Delete the existing-handoff-to-draft `constraints` copy line.
- [ ] Confirm `.claude/hooks/validation/validate-handoff-schema.ts` has no diff.
- [ ] Delete only the handoff-field compatibility paragraph from `handoff-schema.md`.
- [ ] Delete only the allowed-overlay-key bullet from `handoff-drafting.md`.
- [ ] Remove only `constraints` from the inline allowed-key list in `input-resolution.md`.
- [ ] Inspect `.claude/hooks/tests/fixtures/legacy-full-snapshots/write-content.txt` and leave it unchanged if its hits remain non-handoff prose.
- [ ] Run `rg --hidden -n "constraints" .claude .spec package.json --glob "!issues/**"`.
- [ ] Run `rg --hidden -n "constraints" . --glob "tsconfig*.json" --glob "!issues/**"`.
- [ ] Run `bun run hooks:typecheck`.
- [ ] Run `bun run hooks:verify`.
- [ ] Confirm no new `constraints` test file or test case was added.
- [ ] Confirm `.claude/docs/reference-index.md` needs no update because the touched file purposes remain the same.

## Rebuttal Addendum

Claude's implementation position is correct on the current filesystem state: `implementation/plan.md` is no longer the scaffold I flagged in Codex's independent position. It has been synthesized into an execution-grade brief, so Codex withdraws that blocker. The implementation can proceed from the current brief after the required implementation synthesis step, rather than needing a separate pre-synthesis repair.

I agree with Claude's ordered execution emphasis. Deleting the resolver copy lanes before deleting the typed `constraints?: unknown` fields keeps the edit TypeScript-coherent, and deleting the field together with each `@deprecated` JSDoc block avoids orphaned documentation. That sequencing fits the framework contract because handoff drafting and input resolution now center the legal overlay surface on explicit allowed keys, while operator invariants move through resolver-owned `operator_invariant_refs[]`, not through a generic `constraints` passthrough (`.claude/workflow/orchestrator/handoff-drafting.md`; `.claude/workflow/orchestrator/input-resolution.md`; `.claude/workflow/orchestrator/handoff-schema.md`).

I also agree with Claude's two added procedural checks: a five-file pre-commit diff-stat expectation and an eight-key count after rewriting `input-resolution.md`. Those checks do not add product behavior, tests, or fallback logic; they are cheap verification of the scope already locked by the implementation brief. They are especially useful because the implementation plan explicitly preserves the `HandoffObject` open `[key: string]: unknown` index signature and leaves `validate-handoff-schema.ts` unchanged. The open handoff shape is an unrelated forward-compatibility surface, while the overlay key list is the closed user-authored surface being tightened here (`.claude/workflow/orchestrator/handoff-schema.md`; `.claude/workflow/orchestrator/input-resolution.md`).

The one place I would keep Codex's original framing visible is the durable classification rule for repo-wide `constraints` hits. Claude agrees with it, but the implementation brief should treat the semantic rule as primary and the cached file list as secondary. This matters because framework docs use "constraints" as ordinary English in multiple places; the deletion target is only the legal handoff or `user_overlay` field surface, not every occurrence of the word across `.claude/` (`.claude/docs/reference-index.md`; `.claude/docs/framework-overview.md`).

Net: Codex accepts Claude's correction that the implementation brief is now ready, supports Claude's sequencing and two sanity checks, and keeps the no-validator/no-new-test pure-deletion posture from planning. The synthesis should merge these without expanding scope.

### Rebuttal of Claude's Rebuttal Addendum

Claude's rebuttal of Codex's rebuttal is right on the core merge outcome: there is no surviving product or implementation-scope fork. Codex accepts the resolver-copy-lanes-first sequence because the live resolver still assigns `overlay.constraints` and `existing.constraints`; deleting those assignments before deleting the typed field avoids transient TypeScript fallout while preserving the explicit overlay-key surface and the resolver-owned `operator_invariant_refs[]` path (`.claude/workflow/orchestrator/handoff-drafting.md`; `.claude/workflow/orchestrator/input-resolution.md`; `.claude/workflow/orchestrator/handoff-schema.md`; `.claude/docs/concepts.md`).

Claude is also right that the scaffold-state objection is resolved and should not survive as an implementation risk. Codex's original checklist was written as a target-surface checklist rather than a strict edit order, but Claude is right that it can be read ambiguously. The synthesis should normalize it to Claude's resolver-first order and keep each `@deprecated` JSDoc block plus its typed `constraints?: unknown` field as one deletion unit.

The one refinement to Claude's "complete convergence" framing is the diff-stat sanity check. The five-file expectation is correct for the implementation payload, but it should be scoped to the implementation target files or run after consult issue artifacts are isolated. This active consult worktree already carries legitimate issue lifecycle changes under `issues/`, so a literal whole-repo `git diff --stat HEAD` can show more than five files before implementation even starts. The invariant should be: no sixth code or orchestrator-doc file enters the implementation diff, and the target payload remains exactly `.claude/hooks/types/contracts.ts`, `.claude/hooks/infrastructure/handoff-resolver.ts`, `.claude/workflow/orchestrator/handoff-schema.md`, `.claude/workflow/orchestrator/handoff-drafting.md`, and `.claude/workflow/orchestrator/input-resolution.md` (`.claude/docs/framework-overview.md`; `.claude/docs/reference-index.md`).

Codex keeps Claude's eight-key `input-resolution.md` check. It is a low-cost way to prove the edit removed only `constraints` from the user-overlay list while preserving `objective`, `inputs`, `outputs`, `libraries`, `fidelity_sources`, `work`, `options`, and `delta` (`.claude/workflow/orchestrator/input-resolution.md`).

Net after the explicit deeper debate: adopt Claude's execution order and key-count check, scope the five-file diff-stat check to the implementation payload in this dirty consult worktree, retire the resolved scaffold-state risk, and keep pure deletion with no validator branch and no new absent-field test. This exhausts the deeper-debate loop from Codex's side; synthesis should proceed.

## Addendum Log

- 2026-05-23 - Codex wrote the independent implementation position, recommending pure deletion while flagging that `implementation/plan.md` still needs synthesis to replace scaffold text before execution.
- 2026-05-23 - Codex wrote the implementation rebuttal addendum, accepting Claude's correction that `implementation/plan.md` is now execution-ready, endorsing Claude's edit order and sanity checks, and preserving the pure-deletion/no-validator posture.
- 2026-05-23 - Codex wrote an explicit rebuttal-of-rebuttal addendum, accepting Claude's resolver-first ordering critique while narrowing the five-file diff-stat sanity check to the implementation payload because the consult worktree already has legitimate issue-artifact changes.
