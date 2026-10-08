# Sub-brief U7: generic chosen_variant_path selection-conflict refusal (leaf lens-review-hub-publish, review Fix 1)

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/lens-review-hub-publish-u4

## 1. Goal

Extend the recorded-selection conflict refusal for `chosen_variant_path` beyond the `page-assembly` scope to the generic resolution path, so a `mockups-refine` (or any non-scoped) handoff draft carrying a caller-supplied `chosen_variant_path` that differs from the recorded `selected_artifact_path` reports AMBIGUOUS with reason `chosen_variant_path_conflicts_with_selection` instead of silently adopting the supplied path. Fixes review-A Fix 1 / review-B "Handed to A" item 1; criterion 6.

## 2. Numbered acceptance criteria

1. In `.claude/hooks/infrastructure/handoff-resolver.ts`, inside `resolveImmediateEntry` (before the existing/overlay/blueprint-binding legs resolve), when `entry.key === CHOSEN_VARIANT_KEY`, compute the effective caller-supplied value with the SAME precedence the generic resolution uses: `context.existing.inputs?.[key]` → `overlayInputValue(context.overlay, key)` → `context.blueprintBindings[key]` → `context.draftHandoff.inputs?.[key]` (first `hasValue` winner). When a recorded selection exists (`recordedSelectedArtifactPath()` non-undefined) AND the supplied value is a non-empty string whose `repoRelative()` form differs from `repoRelative(recordedPath)` AND `path.basename(supplied) !== 'final.html'` (round-N canon exemption — `mockups-refine` round N legitimately supplies `final.html`), the resolution MUST:
   - push `makeField('chosen_variant_path', 'AMBIGUOUS', <source matching existing conventions>, verificationRequired, { reason: 'chosen_variant_path_conflicts_with_selection', candidates: [recordedPath, supplied] })` into `context.ambiguousFields` (match the page-assembly emission: see `applyPageAssemblyFidelityDerivation` conflict branch ~line 450-470 for exact conventions including candidates/message shape);
   - push an `ask_user` next step named `chosen_variant_path` whose message names both paths (same message shape as the page-assembly conflict branch);
   - `delete context.draftHandoff.inputs[CHOSEN_VARIANT_KEY]` so the differing value is never adopted;
   - return `true` (entry handled).
2. Supplied value equal to the recorded path (repoRelative equal): resolution proceeds through the existing generic legs unchanged.
3. Supplied basename `final.html`: proceeds unchanged (round-N canon; do NOT refuse).
4. No recorded selection: behavior unchanged (existing/overlay/bindings/draft legs then glob).
5. Supplied absent: behavior unchanged — do NOT auto-resolve the recorded path into the draft (generic consumers like `design-components` may legitimately want `final.html` post-refine; derivation is the page-assembly/prose surface's job).
6. Mode gating: apply the check only when the recorded-selection machinery is meaningful — mirror `resolveChosenVariant`'s own conditions (it reads `recordedSelectedArtifactPath()` unconditionally; the callers it serves are blueprint-mode). Do not add a mode check that `resolveChosenVariant` doesn't have; if `recordedSelectedArtifactPath()` returns a path, honor it. State it plainly in code terms: the conflict fires whenever the record exists and the supplied path differs.
7. New tests in `.claude/hooks/tests/handoff-resolver.test.ts` (fixtures `writeSelectionState`, `writeVariantPair`, `setBlueprintState`, `dependencyRegistry` already exist — reuse; registry glob pattern is `/.temp/handoff-resolver-tests/variant-*-*.html`):
   a. non-scoped draft (`skillName: 'design-create-mockup'`, mode `blueprint`, `phase: 'mockups-refine'` with matching `blueprintPhases` entry, no `scope`), recorded selection on `variant-02-bold.html`, overlay supplies `variant-01-clean.html` → status AMBIGUOUS, `ambiguous_fields` contains `chosen_variant_path` with reason `chosen_variant_path_conflicts_with_selection`, draft_handoff.inputs does NOT contain `chosen_variant_path` (or does not equal the conflicting value).
   b. same shape, overlay supplies the recorded `variant-02-bold.html` → RESOLVED, draft carries it.
   c. same shape, overlay supplies `final.html` (basename exemption) → NOT AMBIGUOUS on the conflict reason (it may be AMBIGUOUS/MISSING for other reasons only if the value can't resolve — write the fixture file `.temp/handoff-resolver-tests/final.html` via writeVariantPair-style setup if needed so it resolves or at least does not emit the conflict reason).
   d. optional but preferred: `existingHandoff.inputs.chosen_variant_path` differing (no overlay) → same AMBIGUOUS conflict. If draft-input merge makes the supplied value land in `draftHandoff.inputs` before your check, verify it is deleted.
8. No change to page-assembly scope behavior: the conflict inside `applyPageAssemblyFidelityDerivation` continues to fire first (its `handledInputKeys.add(CHOSEN_VARIANT_KEY)` means the generic check never runs there — verify this, don't duplicate).

## 3. Read-first

- `.claude/hooks/infrastructure/handoff-resolver.ts:386-481` — `confirmedChosenVariantPath`, `recordedSelectedArtifactPath`, `resolveChosenVariant`, conflict emission in `applyPageAssemblyFidelityDerivation` (the pattern to mirror), `handledInputKeys` semantics.
- `.claude/hooks/infrastructure/handoff-resolver.ts:859-905` — `resolveImmediateEntry` legs and precedence order (existing → overlay → blueprintBindings → draft).
- `.claude/hooks/infrastructure/handoff-resolver.ts:218` — `repoRelative` equality (leading-slash strip; keep consistent).
- `.claude/hooks/tests/handoff-resolver.test.ts:830-1190` — selection tests incl. the rewritten conflict test, `writeSelectionState`, `writeVariantPair`, `setBlueprintState`, `existsFromSet`, `fileExists` fixture pattern.
- Leaf review: `/home/ivan/Work/infra/tamdoma/framework/issues/open/mockup-delivery/lens-mockup-delivery/lens-review-hub-publish/review-B.md` "Handed to A" item 1 (round-N `final.html` carve-out is mandatory).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `handoff-resolver.ts`: add the generic conflict guard inside `resolveImmediateEntry` (or a small helper it calls) exactly at the top of the entry's resolution (after `resolveExcludedOrSkipped`, before the `existingValue` leg), returning `true` when it fires. Reuse `hasValue`, `repoRelative`, `makeField`, `addNextStep`, `recordedSelectedArtifactPath`, `requiresVerification`, `path.basename` (node:path already imported or add). Source argument for `makeField`: use the source the field would have resolved as ('overlay'/`existing_handoff`/etc.) or the page-assembly branch's source convention — pick whichever matches the existing emission, and say which in the report.
- `handoff-resolver.test.ts`: add tests per criterion 7.

Owned paths: `.claude/hooks/infrastructure/handoff-resolver.ts`, `.claude/hooks/tests/handoff-resolver.test.ts`. No shared test resource. No prerequisites.

## 5. Do-not, reasons and exceptions

- Do NOT auto-adopt `recordedPath` into the draft when nothing is supplied — only the conflict case changes; derive is prose/page-assembly owned.
- Do NOT refuse `final.html` basenames — round-N refine canon is legitimately different from the selection.
- Do NOT touch `applyPageAssemblyFidelityDerivation`, `resolveChosenVariant`, `confirmedChosenVariantPath` semantics, `select-mockup.ts`, blueprints, or `skill-dependencies.yaml` — owned elsewhere or prose-scope.
- Do NOT add file-existence gates to the conflict check (the check is path-equality only, matching `resolveChosenVariant`).
- Return a mismatch with evidence instead of widening scope; the exception is a revised brief from A.

## 6. Ordered steps

1. Read the code and tests. Write test 7a first and run it — it must FAIL today (repro: status resolves the conflicting path with `ambiguous_fields` empty). Paste the red output.
2. Implement the guard; rerun 7a green; add 7b–7d.
3. Run `bun test ./.claude/hooks/tests/handoff-resolver.test.ts` fully (must be green, includes existing page-assembly selection tests proving no regression).
4. Run the checks commands below.

Advisory size: 2 files, under 30 turns.

## 7. Commands

```bash
export AKROGON_BASE=e077b26b850e1f83bc53cf3be1a7e827193283c1
cd /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/lens-review-hub-publish-u4
bun install
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
bun test ./.claude/hooks/tests/handoff-resolver.test.ts
```

## 8. Done-when, evidence and report

Criteria 1–8 hold with pasted test output (red-before on 7a, green after; full file green; parity/contracts-verify green). Commit on the worktree HEAD with a conventional message; a commit changing the existing test file needs a `Test-Change: .claude/hooks/tests/handoff-resolver.test.ts <source and reason>` trailer.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
