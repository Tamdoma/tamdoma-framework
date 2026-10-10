# Sub-brief U8: cover optional/overlay-only chosen_variant_path in the selection-conflict guard (leaf lens-review-hub-publish, review Fix 1 continuation)

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/lens-review-hub-publish-u5

## 1. Goal

`c118f3226` (already on the lane HEAD) added `refuseConflictingChosenVariant` inside `resolveImmediateEntry`, which only runs for entries in `activeRequiredEntries`. The real `design-create-mockup` SKILL.md declares `chosen_variant_path` under `optional:` (no `variants:` block), so on a `mockups-refine` draft the guard never runs and `applyRemainingOverlayInputs` adopts a conflicting overlay value silently. Extend coverage so the guard fires for `chosen_variant_path` regardless of whether the manifest entry is required, optional, or absent — while keeping `blueprintBindings` as a supplied source ONLY when the key is actually required (bindings never apply to optional keys through `resolveImmediateEntry`, so refusing on them would be a false positive).

## 2. Numbered acceptance criteria

1. `refuseConflictingChosenVariant` fires whenever a supplied `chosen_variant_path` (existing handoff inputs, user overlay inputs, or blueprint-phase inputs already merged into `draftHandoff.inputs`) differs from the recorded selection — regardless of manifest membership.
2. Placement: single call site in the draft pipeline, after `applyPageAssemblyFidelityDerivation` (which owns the page-assembly surface and marks `handledInputKeys`) and before `resolveRequiredEntries`. When it fires it MUST `context.handledInputKeys.add(CHOSEN_VARIANT_KEY)` so both `resolveImmediateEntry` and `applyRemainingOverlayInputs` skip the key afterward.
3. `blueprintBindings` counts as a supplied source ONLY when `chosen_variant_path` is in the required set (pass the required-entries set or the key's required-ness into the helper). For optional keys, `blueprintBindings[key]` never reaches the draft, so it must not trigger refusal.
4. Remove the now-redundant call inside `resolveImmediateEntry` (the early call covers required keys); keep the helper itself.
5. Existing behavior preserved: equal supplied path resolves; `final.html` basename exempt; no recorded selection → unchanged; page-assembly scope untouched (`handledInputKeys` prevents double-handling).
6. New test pinning the REAL manifest shape: a manifest where `chosen_variant_path` is under `optional:` (or the `design-create-mockup` manifest's actual shape), blueprint-mode `mockups-refine` draft, recorded selection `variant-02-bold.html`, overlay supplies `variant-01-clean.html` → AMBIGUOUS, `chosen_variant_path_conflicts_with_selection`, draft does not adopt the value. Red-first: this test fails on the current lane head because the required-only call site never sees optional entries.
7. Keep the four c118f3226 tests passing (they used a `required` manifest — they must still pass after the move).
8. An overlay conflict where the key is absent from the manifest entirely (manifest `required: []`, `optional: []`) still refuses.

## 3. Read-first

- `.claude/hooks/infrastructure/handoff-resolver.ts` — `refuseConflictingChosenVariant`, `suppliedChosenVariant`, `resolveImmediateEntry` (~856-905), the draft pipeline order (~1040-1060: `applyPageAssemblyFidelityDerivation` → `resolveRequiredEntries` → `applyRemainingOverlayInputs`), `activeRequiredEntries` (~145), `handledInputKeys` semantics (~433, 968-980).
- `.claude/skills/design-create-mockup/SKILL.md` inputs block (~line 30-65): `chosen_variant_path` is `optional`.
- `.claude/hooks/tests/handoff-resolver.test.ts` — the four `mockups-refine` tests added by c118f3226; reuse `refinePhase`/`refineManifest` fixtures but add an optional-manifest variant.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `handoff-resolver.ts`: move the guard invocation to the pipeline (one call before `resolveRequiredEntries`; delete the `entry.key === CHOSEN_VARIANT_KEY` call inside `resolveImmediateEntry`). Pass required-key knowledge into `suppliedChosenVariant` (e.g. `requiredKeys: ReadonlySet<string>` param, or compute inside via `context`) so `blueprintBindings` is consulted only for required keys.
- `handoff-resolver.test.ts`: one new optional-manifest conflict test (criterion 6), one manifest-absent test (criterion 8); the four existing tests stay green.

Owned paths: `.claude/hooks/infrastructure/handoff-resolver.ts`, `.claude/hooks/tests/handoff-resolver.test.ts`.

## 5. Do-not

- Do NOT change the conflict semantics (equality, `final.html` exemption, field shape, ask_user message) — only coverage widens.
- Do NOT touch `applyPageAssemblyFidelityDerivation` internals or other files.
- Return a mismatch with evidence instead of widening scope.

## 6. Ordered steps

1. Write the optional-manifest test (criterion 6) and run it — red on the current head (proves the hole: required-only call site misses optional entries). Paste the red output.
2. Move the guard call; rerun green; add criterion-8 test.
3. Full file green: `bun test ./.claude/hooks/tests/handoff-resolver.test.ts` — all prior tests must pass.
4. Run the checks commands below.

## 7. Commands

```bash
export AKROGON_BASE=e077b26b850e1f83bc53cf3be1a7e827193283c1
cd /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/lens-review-hub-publish-u5
bun install
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
bun test ./.claude/hooks/tests/handoff-resolver.test.ts
```

## 8. Done-when, evidence and report

Criteria 1–8 hold with pasted output (red-before on the optional-manifest test, green after, full file green). Commit on the worktree HEAD with a conventional message; the commit changes an existing test file so it carries a `Test-Change:` trailer.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
