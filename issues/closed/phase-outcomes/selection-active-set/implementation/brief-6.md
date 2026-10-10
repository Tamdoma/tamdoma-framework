# Sub-brief 6: publication + refine-input resolution on the active set

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/selection-active-set-u6

## 1. Goal

Switch the Lens publish lane (gallery + staging) and `chosen_variant_path` resolution onto the active set / selection record. Plan decision D9 (publication, refine input).

## 2. Acceptance criteria

1. `generate-gallery.ts` round 1: with a selection recorded, the gallery links only the selected artifact; without one it links every `variant-*` file (existing behavior). Add optional `--state <path>` flag, default `specPath('orchestrator','state.md')` (same default as review-variants.mjs on this HEAD — check its import pattern and copy it).
2. `stage-publish-set.ts` `intendedHtmlFiles` round 1: with a selection, returns `[<selected basename>]` — the operator-artifact or imported filename needn't match `variant-*`. Without a selection, unchanged. New optional `--state` flag with the same default. A selected artifact that is missing on disk fails with the existing missing-file error.
3. `check-review-evidence.ts` call sites in `dev-lens-connector/subroutines/connectors/publish.md` and `SKILL.md` unchanged in invocation shape (the `--state` flag is optional with a workspace default) — but the publish doc gets one line that the round-1 staged set equals the active set (selected artifact only when a selection exists).
4. `handoff-resolver.ts` `resolveChosenVariant`: when workspace state carries `selected_artifact_path` naming an existing file, the resolution short-circuits to it as the single confirmed candidate (before the dependency glob candidates and before ambiguity). The recorded selection beats a stale `variant-*-*.html` glob; overlay/handoff `chosen_variant_path` still wins when explicitly supplied (confirmed path already takes precedence — keep that order: explicit overlay/handoff value > selection record > glob candidates).
5. `handoff-resolver.test.ts` gains: selection-record path resolves `chosen_variant_path` even when multiple `variant-*` files exist; explicit overlay still beats selection; no selection falls back to today's candidate behavior.
6. `skill-dependencies.yaml` `chosen_variant_path` note gains one line: the selection record is consulted before glob candidates (description text only; do not change `output_path_pattern` — glob patterns bound fallback candidates only).
7. `bun test ./.claude/hooks/tests/handoff-resolver.test.ts` green; connector fixture suite green plus new selection gallery/staging cases in `verify-connector-fixtures.ts` (shared file with U5 — use a distinct describe block).

## 3. Read-first

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/phase-outcomes/selection-active-set/plan.md` (D9)
- `.claude/skills/dev-lens-connector/scripts/{generate-gallery.ts,stage-publish-set.ts}` (whole files; `intendedHtmlFiles` ~lines 18-23, `listVariantFiles` ~14-17)
- `.claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs` (landed `--state` flag + `specPath` import pattern — copy it)
- `.claude/skills/_shared/scripts/active-set.ts` (landed `readActiveSet`)
- `.claude/hooks/infrastructure/handoff-resolver.ts` — `resolveChosenVariant`/`confirmedChosenVariantPath` (~lines 385-466) and `candidatePaths`
- `.claude/hooks/tests/handoff-resolver.test.ts` — existing `chosen_variant_path` cases (~lines 840-1020) to extend
- `.claude/workflow/skill-dependencies.yaml` `chosen_variant_path` entry (~lines 57-64)
- `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md` — publish step wording
- `ponytail.md` in `/home/ivan/.pi/agent/skills/implement-issue/`

## 4. Change list and needed interfaces

- `generate-gallery.ts`: accept `--state`; when `readActiveSet` reports a selection, use `[basename(selected path)]` as the variant list for the gallery.
- `stage-publish-set.ts`: accept `--state`; `intendedHtmlFiles` round 1 returns `[basename(selected path)]` when selected. Signature change is internal — update its exported signature carefully (it's imported by `check-review-evidence.ts`? check before editing; if exported for tests, keep backward-compat optional param).
- `handoff-resolver.ts`: inside `resolveChosenVariant`, after `confirmedChosenVariantPath`, read workspace state `selected_artifact_path` via the repo's frontmatter helper + `specPath('orchestrator','state.md')` (check what the resolver already imports — it reads state.md elsewhere? follow existing imports); when present and the file exists, set `candidates = [selectionPath]`, `confirmed` stays false unless explicit path existed — no: the result should report it as resolved single candidate. Look at `existingCandidates` consumers: `applyPageAssemblyFidelityDerivation` sets the input when `existingCandidates.length === 1` — so returning the selection as the sole existing candidate achieves the short-circuit with zero caller changes.
- `skill-dependencies.yaml`, `publish.md`, `SKILL.md` (one line each).
- Tests per criteria 5, 7.

Chunks that must land first: wave 1 (`active-set.ts`) — on your HEAD. Shared test resource: `verify-connector-fixtures.ts` shared with U5 (distinct describe block). Owned paths: `generate-gallery.ts`, `stage-publish-set.ts`, `handoff-resolver.ts`, `handoff-resolver.test.ts`, `skill-dependencies.yaml`, `publish.md`, `SKILL.md`, your `verify-connector-fixtures.ts` describe block. Do not touch `check-review-evidence.ts` (U5) or `select-mockup.ts` (U4).

## 5. Do-not, reasons and exceptions

- Do not change the `chosen_variant_path` `output_path_pattern` glob — it bounds fallback candidates; the selection record is the authoritative override upstream of the glob.
- Do not apply selection-first resolution outside `resolveChosenVariant` — other dependency keys are unaffected.
- Do not stage assets the selected artifact doesn't reference — the existing `localAssetRefs` logic already governs; don't widen.
- Do not remove multi-variant publish behavior — no-selection publishing stays exactly as today.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.

## 6. Ordered steps

Advisory size: ~7 files, under 45 turns.

1. Read all listed files; find the connector fixture suite command in package.json (`test:lens-connector` or similar) and run it for a green baseline.
2. Write the failing cases first (selection gallery shows one card; staged set contains only the selected artifact; resolver prefers the selection record).
3. Implement the three source changes; watch cases pass.
4. Doc/dependency-yaml lines.
5. Run `test_changed` (section 7); fix fallout within owned paths only.
6. One commit; `Test-Change:` trailer for `handoff-resolver.test.ts` and `verify-connector-fixtures.ts` (modified existing test files — trailer names added cases and states no existing expectation changed).

## 7. Commands

```bash
export AKROGON_BASE=09f8b8047c826a5cc98d1d02b925427b3afcc062
bun run hooks:parity && bun run contracts:verify
```

Plus targeted: `bun test ./.claude/hooks/tests/handoff-resolver.test.ts` and the connector fixture suite.

## 8. Done-when, evidence and report

All acceptance criteria pass, `test_changed` green, one commit. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
