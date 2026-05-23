# Position

Codex agrees with the post-grill planning direction: this should be a pure deletion of the legacy `constraints` handoff surface, not a defensive migration, compatibility shim, feature flag, or new validator branch. The framework's current forward-binding contract is operator invariants declared as workspace-scoped `INV-N.md` files and resolver-populated into `operator_invariant_refs[]`, with hook validation blocking silent drops (`.claude/docs/concepts.md`, `.claude/docs/framework-overview.md`, `.claude/workflow/orchestrator/handoff-schema.md`). Keeping `constraints` in the legal TypeScript and overlay surfaces keeps advertising a second contract shape that the framework no longer means to support.

The live code supports the deletion approach. `constraints` appears only as deprecated type fields in `HandoffObject` and `UserOverlay`, as an allowed `user_overlay` key, and as two resolver pass-through assignments. `validate-handoff-schema.ts` has no `constraints` branch, so adding one would create new behavior around a field the issue intent says should read as if it never existed. The resolver-owned invariant path remains separate: active workspace declarations are loaded and filtered, then written to `draft_handoff.operator_invariant_refs` by the resolver (`.claude/workflow/orchestrator/handoff-drafting.md`, `.claude/workflow/orchestrator/input-resolution.md`).

One planning correction should be made during synthesis: `## Done Means` still says "the new regression cases," which conflicts with the user intent, detailed checklist, and acceptance criteria that explicitly prohibit new `constraints` tests. That phrase should become existing regression coverage or existing verification, with no new test case for the absent field.

# Recommended Direction

Proceed with the narrow deletion plan:

- Remove `constraints?: unknown` and the deprecated JSDoc from `HandoffObject`.
- Remove `constraints?: unknown` and the deprecated JSDoc from `UserOverlay`.
- Remove `'constraints'` from `OVERLAY_KEYS`.
- Remove the overlay-to-draft and existing-handoff-to-draft `constraints` copy lines.
- Remove only the three doc mentions that make `constraints` a legal or supported handoff/user-overlay surface.
- Leave `validate-handoff-schema.ts` unchanged.
- Do not add a new `constraints` fixture or test case.
- Run the existing resolver and invariant validation coverage, then the requested typecheck and hook verification.

The implementation should use an explicit hidden-file grep, such as `rg --hidden -n "constraints" .claude .spec package.json tsconfig*.json --glob "!issues/**"`, because `.claude/` is hidden and a default repo-root `rg` can miss the framework engine folder. Remaining hits that use the ordinary English word "constraints" in unrelated docs or browser-pack guidance should be classified as non-handoff references rather than deleted blindly.

# Risks

- **Plan contradiction:** `Done Means` currently mentions "new regression cases." If left in place, implementation could add exactly the test scaffolding the operator ruled out.
- **Search false negative:** A repo-root grep without `--hidden` can miss `.claude/`, which is the main surface for this issue.
- **Over-deletion:** The word `constraints` appears in unrelated prose, including input-manifest, browser-pack, and writing-quality material. The implementation must delete only references to the deprecated handoff field.
- **Misread rejection semantics:** Removing `'constraints'` from `OVERLAY_KEYS` will make user overlays with that key fail through the existing unknown-key path. Raw handoff objects still have the open `[key: string]: unknown` shape, and the plan intentionally does not add top-level handoff rejection.
- **Doc drift:** `handoff-schema.md`, `handoff-drafting.md`, and `input-resolution.md` must keep saying that `operator_invariant_refs[]` is resolver-owned and not user-overlay-authored, because that is the replacement framework contract (`.claude/workflow/orchestrator/handoff-schema.md`, `.claude/workflow/orchestrator/handoff-drafting.md`, `.claude/workflow/orchestrator/input-resolution.md`).

# Simpler Alternative

The only simpler alternative would be to delete the TypeScript fields and resolver pass-through while leaving docs untouched. That is too weak: the docs are part of the framework's invoke contract, and handoff authoring guidance would still advertise `constraints` as allowed (`.claude/workflow/orchestrator/handoff-schema.md`, `.claude/workflow/orchestrator/handoff-drafting.md`, `.claude/workflow/orchestrator/input-resolution.md`).

# Checklist

- [ ] Before synthesis, update planning `Done Means` so it no longer calls for "new regression cases."
- [ ] Delete the two deprecated `constraints` type fields from `.claude/hooks/types/contracts.ts`.
- [ ] Delete the `constraints` overlay allowlist entry and both resolver copy lanes from `.claude/hooks/infrastructure/handoff-resolver.ts`.
- [ ] Leave `.claude/hooks/validation/validate-handoff-schema.ts` untouched.
- [ ] Remove the `constraints` compatibility paragraph from `.claude/workflow/orchestrator/handoff-schema.md`.
- [ ] Remove `constraints` from the allowed user-overlay key list in `.claude/workflow/orchestrator/handoff-drafting.md`.
- [ ] Remove `constraints` from the allowed `user_overlay` top-level key prose in `.claude/workflow/orchestrator/input-resolution.md`.
- [ ] Inspect `.claude/hooks/tests/test-handoff-resolver.ts` and `.claude/hooks/tests/test-validate-handoff-schema-invariants.ts` only for compile fallout; do not add a new absent-field test.
- [ ] Run `rg --hidden -n "constraints" .claude .spec package.json tsconfig*.json --glob "!issues/**"` and classify remaining hits before finishing.
- [ ] Run `bun run hooks:typecheck` and `bun run hooks:verify`.

## Rebuttal Addendum

Codex agrees with Claude's central recommendation: the plan should remain a pure deletion, with no compatibility shim, no bespoke validator branch, no new `constraints` regression case, and no change to the resolver-owned `operator_invariant_refs[]` path. The live framework contract is that active workspace invariant declarations live as `INV-N.md` files and are resolver-populated into `operator_invariant_refs[]`; operators do not author that field through `user_overlay` (`.claude/docs/concepts.md`, `.claude/docs/framework-overview.md`, `.claude/workflow/orchestrator/handoff-schema.md`, `.claude/workflow/orchestrator/handoff-drafting.md`, `.claude/workflow/orchestrator/input-resolution.md`). Claude is also right that the open `HandoffObject` index signature should be left alone: narrowing unknown top-level handoff keys would be a broader compatibility change than this issue asks for.

The main correction to Claude's position is the phrase "execution-ready as written." The planning brief is directionally right, but synthesis still needs to repair its internal contradictions before it becomes the canonical implementation contract. `## Done Means` still calls for "the new regression cases," while the user intent, non-goals, detailed checklist, and acceptance criteria all explicitly forbid a new `constraints` test. `## Done Means` also says `framework:verify`, while the detailed checklist and acceptance criteria call for `bun run hooks:typecheck` and `bun run hooks:verify`. The synthesized plan should align those sections to existing regression coverage plus the hook-specific verification commands, unless the user deliberately approves a broader verification command in synthesis.

One command-level sharpening should also be carried forward. My earlier checklist proposed `rg --hidden -n "constraints" .claude .spec package.json tsconfig*.json --glob "!issues/**"`, but in this PowerShell workspace the bare `tsconfig*.json` operand produces `os error 123`. The implementation plan should use PowerShell-safe grep steps instead, for example `rg --hidden -n "constraints" .claude .spec package.json --glob "!issues/**"` plus a separate `rg --hidden -n "constraints" . --glob "tsconfig*.json" --glob "!issues/**"`. That keeps the important hidden-file coverage without shipping a verification command that fails before it proves anything.

Codex would slightly simplify Claude's proposed grep triage. Naming known unrelated hits is useful as reviewer context, but the implementation contract should not become a brittle exclusion inventory. The durable rule should be: delete only hits that make `constraints` a legal handoff or `user_overlay` surface; classify ordinary English uses, input-manifest `one_of` constraints, browser-pack scope constraints, writing-quality constraints, and issue-series `constraints_and_exclusions` fixture text as non-handoff references. That preserves the framework's actual handoff contract without editing unrelated docs, skills, fixtures, or principles (`.claude/workflow/orchestrator/handoff-schema.md`, `.claude/workflow/orchestrator/handoff-drafting.md`, `.claude/workflow/orchestrator/input-resolution.md`).

Finally, Claude's implementation-phase checklist item about renaming from `I-ready` to `C-ready` is not planning-phase guidance. It belongs, if anywhere, to the later implementation execution/checking lifecycle. Planning synthesis should stop at a clean implementation contract for deleting the legacy surface and verifying the hook/doc state.

## Addendum Log

- 2026-05-23 - Codex wrote the independent planning position from the sharpened `planning/plan.md`, framework docs, and live hook/resolver/doc surfaces without reading the peer consultant file.
- 2026-05-23 - Codex wrote the planning rebuttal addendum against Claude's independent position, agreeing on pure deletion while flagging synthesis repairs for `Done Means`, verification wording, and PowerShell-safe grep.
