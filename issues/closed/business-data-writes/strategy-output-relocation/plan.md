# Plan: strategy-output-relocation

Debate off. Built directly from brief plus locked design. No positions or rebuttals exist.

Brief and design agree. No conflict to note for review.

## Concrete scenario

Website workspace runs `local-business-website` with `selected_extension_ids: [journey-strategy-buildout]` and `client_slug: acme`.

Before: distill writes nine files to `.spec/shared/business/strategy/`. Five downstream phases get `strategy_path: .spec/shared/business/strategy/`. Discovery reads `<business_data_path>/strategy/*.md`.

After: distill writes to `.spec/workspaces/website/deliverables/audit/journey-strategy/acme/distilled/`. All five `strategy_path` inputs resolve to that same concrete path. Discovery reads nine files from `<strategy_path>/` and checks `<strategy_path>/SOURCE.md` date against raw folders. Raw rows still use `<business_data_path>/`.

Second case: workspace `acme`, client `globex-corp` resolves to `.spec/workspaces/acme/deliverables/audit/journey-strategy/globex-corp/distilled/`. Same rule, different values.

## Fuzzy terms fixed

- `<ws>` means the selected workspace at dispatch (for example `website`), not hardcoded `strategy`. The audit run stays under `strategy`; the distilled copy lives under the caller workspace.
- `client_slug` means the run handoff value in kebab form (for example `acme`, `globex-corp`). Underscore slugs fail the existing spec-path lane (`[a-z0-9-]+`), same as today for `run_path`. Tests use kebab only.
- Bound before dispatch means `draft()` returns concrete paths with no brackets or angles. A literal reaching a handoff is a failure.
- Strategy discovery means the rows plus precedence paragraph in `business-data-discovery.md`, not a code search.
- Nine consumables means eight purpose files plus `SOURCE.md`: `positioning.md`, `audience-substrate.md`, `voice-and-narrative.md`, `content-pillars.md`, `journey-prescriptions.md`, `keywords-and-reach.md`, `conversion-and-nurture.md`, `proof-and-trust.md`, `SOURCE.md`.

## Decisions

- D1: All six extension paths use one template: `.spec/workspaces/[workspace]/deliverables/audit/journey-strategy/[client_slug]/distilled/`. One producer (`strategy_output_path`) plus five contributions (`strategy_path`). Same spelling keeps agreement by construction.
- D2: Authoring uses `[workspace]` and `[client_slug]` brackets. Fail-closed rejects any leftover bracket token `[...]` or angle token `<...>` in `strategy_output_path` and `strategy_path`. This covers `<client_slug>` and `[client_slug]` from the brief plus `[workspace]`.
- D3: `handoff-resolver.ts` owns binding. Extend `interpolatePattern` with `[client_slug]`, add optional `clientSlug` to `ResolverInput`, and interpolate string phase inputs before they are marked resolved. Client value comes from `input.clientSlug`, else `overlay.inputs.client_slug`, else `existing.inputs.client_slug`, else `blueprintBindings.client_slug`, else `phaseInputs.client_slug`. Missing value with a `[client_slug]` template fails closed. Unresolved check runs only on the two strategy keys, so the existing `redirect-continuity` `[workspace]/[project]` templates keep current behavior.
- D4: `extension.yaml` sets the D1 template on phase `journey-strategy-distill` input `strategy_output_path` and on all five `strategy_path` contributions. Description drops the old business path and stays under 200 chars per `extension.schema.yaml`.
- D5: `extension.md` replaces the three old-path mentions (top paragraph, consumption bullet, phase contract) with the distilled-path rule and the binding requirement: concrete workspace plus client before dispatch, no literal placeholder.
- D6: Skill resolves the same concrete path. `SKILL.md` and `distill-business-strategy.md` change the `strategy_output_path` default from `.spec/shared/business/strategy/` to the D1 rule built from active workspace plus `client_slug`, and halt `MISSING_INPUT` when `client_slug` is missing. Subroutine `outputs_written` becomes `[strategy_output_path]/` so parity substitutes the concrete handoff value instead of hardcoding a workspace. `kit/quickref.md` updates its one default line.
- D7: Discovery splits lanes. Strategy lane triggers on `strategy_path` and lists nine rows as `<strategy_path>/<file>` with Read. Precedence keeps four dims (positioning, messaging, audience, tone) for strategy files, hard facts stay raw, `journey-prescriptions.md` and `proof-and-trust.md` keep no-counterpart note, and `SOURCE.md` staleness compares strategy provenance date against raw folders and surfaces to operator. All non-strategy rows keep `<business_data_path>/`.
- D8: The three named consumers need no edits. `arch-create-ia/SKILL.md`, `write-content/SKILL.md`, and `design-create-design-system/SKILL.md` already call the shared discovery guide. The guide change covers them.
- D9: One new test file covers criteria 1 to 3: `.claude/hooks/tests/strategy-output-relocation.test.ts`. Criterion 1 uses the real registry (`readExtensionRegistry`) for workspaces `website` and `acme` crossed with clients `acme` and `globex-corp`, asserts all six resolved paths equal one concrete path per cell, and asserts unresolved `[client_slug]`, `<client_slug>`, and `[workspace]` are rejected. Criterion 2 asserts the discovery doc lists all nine `<strategy_path>/` rows, keeps precedence plus `SOURCE.md` staleness, and holds no `<business_data_path>/strategy/` row. Criterion 3 scans `.claude/` outside test fixtures for the two old literals and fails on any hit.
- D10: Scan test avoids self-match by building the two literals from joined parts (per 2026-09-27 lesson) and by excluding `.claude/hooks/tests/fixtures/` plus its own file path from the hit set.
- D11: No other changes. No hook write-rule change. No migration of files already under `.spec/shared/business/strategy/`; rerun distill after update. No `skill-dependencies.yaml` change (skill has no `produces` for strategy; regeneration must stay clean). No human docs outside `.claude/`.
- D12: Open limitation kept. Downstream phases get the concrete `strategy_path` only when the orchestrator supplies the same `client_slug` used for distill (via overlay or existing handoff) or copies the resolved distill value at contribution merge. The code cannot invent the client.

## Read-first

- `docs/reference-index.md`
- `.claude/skills/AREA.md`
- `.claude/hooks/AREA.md`
- `.claude/workflow/AREA.md`
- `.claude/extensions/journey-strategy-buildout/extension.yaml`
- `.claude/extensions/journey-strategy-buildout/extension.md`
- `.claude/skills/test-audit-journey-strategy/SKILL.md`
- `.claude/skills/test-audit-journey-strategy/subroutines/finalize/distill-business-strategy.md`
- `.claude/skills/test-audit-journey-strategy/kit/quickref.md`
- `.claude/skills/_shared/business-data-discovery.md`
- `.claude/hooks/infrastructure/handoff-resolver.ts`
- `.claude/hooks/infrastructure/extension-registry.ts`
- `.claude/hooks/infrastructure/subroutine-registry.ts`
- `.claude/workflow/orchestrator/extension-composition.md`
- `learnings/LESSONS.md`

## Needed interfaces

- `readExtensionRegistry(root)` in `.claude/hooks/infrastructure/extension-registry.ts`: loads the real `journey-strategy-buildout` manifest for tests.
- `draft(input: ResolverInput)` in `.claude/hooks/infrastructure/handoff-resolver.ts`: extended to interpolate strategy phase inputs and fail closed.
- `interpolatePattern(pattern, input)` in same file: add `[client_slug]` using `input.clientSlug` plus handoff-derived value.
- `substituteTemplateSegments(path, inputs)` in `.claude/hooks/infrastructure/subroutine-registry.ts`: resolves `[strategy_output_path]/` from handoff inputs for parity.
- `validatePathSecurity` plus existing spec-path lane: new distilled path matches `deliverables/audit/journey-strategy/<client>/distilled/` as a workspace deliverable.

## Acceptance criteria

- AC1: For two workspaces and two clients, producer plus all five contributed paths resolve to one concrete distilled path per cell, with no placeholder left.
- AC2: Unresolved `[client_slug]`, `<client_slug>`, or `[workspace]` in a strategy path is rejected before dispatch.
- AC3: Discovery reads all nine files from the distilled path, keeps precedence and `SOURCE.md` staleness, and never reads `<business_data_path>/strategy/`.
- AC4: No reference to `.spec/shared/business/strategy` or `<business_data_path>/strategy/` remains in `.claude/` outside test fixtures.
- AC5: `bun run contracts:verify` passes.

## Ordered checklist

1. `.claude/hooks/infrastructure/handoff-resolver.ts`: add `clientSlug`, extend interpolation, interpolate strategy phase inputs, fail closed. Serves AC1, AC2.
2. `.claude/extensions/journey-strategy-buildout/extension.yaml`: six paths to D1 template, description without old path. Serves AC1, AC4.
3. `.claude/extensions/journey-strategy-buildout/extension.md`: three mentions to distilled rule plus binding note. Serves AC1, AC4.
4. `.claude/skills/test-audit-journey-strategy/SKILL.md`: `strategy_output_path` default and Step 1 resolution to D1 rule. Serves AC1, AC4.
5. `.claude/skills/test-audit-journey-strategy/subroutines/finalize/distill-business-strategy.md`: input default, `outputs_written` to `[strategy_output_path]/`, procedure step, verification. Serves AC1, AC4.
6. `.claude/skills/test-audit-journey-strategy/kit/quickref.md`: one default line to distilled rule. Serves AC4.
7. `.claude/skills/_shared/business-data-discovery.md`: strategy lane to `<strategy_path>/` nine rows, precedence plus staleness, raw rows unchanged. Serves AC3, AC4.
8. `.claude/hooks/tests/strategy-output-relocation.test.ts`: new, covers AC1 to AC4 per D9 and D10.
9. Run verification per table below. Serves AC5.

Checked and left unchanged: `arch-create-ia/SKILL.md`, `write-content/SKILL.md`, `design-create-design-system/SKILL.md`, `.claude/workflow/skill-dependencies.yaml`, hook write rules.

## Agent and human docs

- Agent doc `.claude/extensions/journey-strategy-buildout/extension.md`: update three old-path refs to distilled rule.
- Agent doc `.claude/skills/test-audit-journey-strategy/SKILL.md`: update default plus resolution.
- Agent doc `.claude/skills/test-audit-journey-strategy/subroutines/finalize/distill-business-strategy.md`: update default, outputs, procedure.
- Agent doc `.claude/skills/test-audit-journey-strategy/kit/quickref.md`: update one default line.
- Agent doc `.claude/skills/_shared/business-data-discovery.md`: move strategy rows to `<strategy_path>/`, keep raw rows.
- Human docs: none affected outside `.claude/`.

## Verification map

- AC1 proof: `bun test --isolate ./.claude/hooks/tests/strategy-output-relocation.test.ts`. Catches producer and consumers resolving different paths. Size: seconds. Rerun when extension manifest, resolver, or skill defaults change.
- AC1 full: `bun run hooks:selftest`. Catches regressions in neighboring resolver and registry tests. Size: minutes. Rerun before merge.
- AC2 proof: same new test file, unresolved cases. Catches literal placeholder reaching a handoff. Size: seconds. Rerun when interpolation or validation changes.
- AC3 proof: same new test file, discovery section. Catches stale discovery still pointing at business root or missing `SOURCE.md` rule. Size: seconds. Rerun when discovery doc changes.
- AC4 proof: same new test file, scan section. Catches reintroduced old path. Size: seconds. Rerun when any `.claude/` doc changes.
- AC5 proof: `bun run contracts:verify`. Catches stale `skill-dependencies.yaml`, frontmatter, or coverage drift. Size: seconds. Rerun after any skill or subroutine frontmatter edit.

Not a slow-run leaf. No restart boundaries.

## Dependencies

None. Blocked-by is empty. The dependent `info-gathering-business-writes` waits on this leaf, not the reverse.

## Credentials

Design names no env credentials. No `.env` check ran.

## Live surfaces checked

Extension manifest plus doc, skill frontmatter and Step 1, distill subroutine, quickref, discovery guide, `handoff-resolver.ts` interpolation plus phase-input copy, `subroutine-registry.ts` substitution, `extension-registry.ts` loader, `extension-composition.md` merge order, `redirect-continuity` placeholder precedent, spec-path deliverable lane, and base `contracts:verify` green.

## Implementation notes

Dated 2026-10-01. No locked decision changed.

- Hook TS edits need surgical `checksums.json` updates for touched files only via the exported `generateChecksum`, not full regen (avoids walk-order drift). Refines D3 and D9.
- Blocking checks are `bun run hooks:parity`, `bun run contracts:verify`, and `bun run hooks:selftest` per config. Workers run only `test_changed` with `AKROGON_BASE=e9b0104bd61490c3cbe5abf4145e93412c3bdc58`. A runs the full selftest once at the end. Refines the verification map.
- Keep `bun run hooks:typecheck` green for touched hook files. Refines D3.

## Repair notes (check.fix round 1)

Dated 2026-10-01. No locked decision changed. Review B found two precedence defects in the D3 binding; the repair aligns the code to the live `handoff-drafting.md` contract without weakening any criterion.

- F1: bind the strategy path from the effective `client_slug` already selected by handoff resolution (existing handoff first), not from a separate overlay-first lookup. When the explicit `clientSlug` param and the handoff-derived client both exist and differ, throw instead of returning a dispatchable handoff with mismatched clients. Refines D3 and D12.
- F2: run strategy binding once, after overlay application, against the effective strategy value. A concrete overlay must not be blocked by an unused phase template; unresolved rejection still applies to the selected value. Refines D3.
- Add one committed regression per fix (existing-plus-overlay client agreement; concrete overlay without `client_slug`). Refines D9.
