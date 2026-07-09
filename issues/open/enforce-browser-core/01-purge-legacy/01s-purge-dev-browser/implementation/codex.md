# Position

The synthesized planning decision is implementable as a small documentation-and-fixture patch with no runtime, schema, or browser-core changes. The edit should be executed as one bounded change across the seven named surfaces, followed by the two focused hook suites, hook typecheck, and textual conformance sweeps. The current baseline is green: `bun run hooks:typecheck`, `bun .claude/hooks/tests/test-blueprint-pack-refs.ts`, and `bun .claude/hooks/tests/test-browser-packs-phase-field.ts` all pass before modification. The two test files are the exact load-bearing parser and pack-reference surfaces named by the plan. (`package.json`; `.claude/hooks/tests/test-blueprint-pack-refs.ts`; `.claude/hooks/tests/test-browser-packs-phase-field.ts`)

One planning constraint needs a narrow implementation correction before execution is considered fully truthful. A literal skill-only replacement in the `phase without browser_packs preserves existing field carry` fixture would produce `skill: test-audit-design-impeccable` alongside `parallelizable: true` and `subroutines: [invoke/browser-pack]`. The chosen skill advertises only `validation/anti-ai-design-smell` and declares no parallel execution shape, while the blueprint schema says `parallelizable: true` requires such skill support. That fixture is parser-only and would remain green, but it would still encode an impossible runtime combination, contrary to the issue's goal that fixtures teach the current mechanism. (`.claude/hooks/tests/test-browser-packs-phase-field.ts`; `.claude/skills/test-audit-design-impeccable/SKILL.md`; `.claude/schemas/blueprint.schema.yaml`)

# Recommended Direction

Implement the planning value map directly, with one minimal semantic-alignment adjustment in the parser carry fixture:

1. In the three teaching examples, replace `skill: dev-browser` with `skill: <owning-skill>` and place this same sentence immediately after each YAML fence: `` `<owning-skill>` is a placeholder; replace it with the registered phase skill that owns this outcome and supports the displayed invocation shape. `` This keeps the placeholder visibly non-runtime and covers the skill-local `invoke/browser-pack` requirement without inventing a concrete owner. (`.claude/browser-packs/local-business-competitor-search/pack.md`; `.claude/docs/browser-pack-authoring.md`)
2. In the inspection example and ordinary browser-pack fixtures, use `skill: test-audit-design-impeccable`; the skill explicitly routes browser evidence through the connector or a matching `browser_packs:` entry. (`.claude/docs/browser-packs.md`; `.claude/skills/test-audit-design-impeccable/SKILL.md`)
3. In the one parser fixture that also carries execution-shape fields, change `parallelizable: true` to `parallelizable: false` and `invoke/browser-pack` to the skill's advertised `validation/anti-ai-design-smell`, updating the two corresponding assertions. This preserves parser carry coverage for the boolean and subroutine fields while making the chosen skill/subroutine pairing honest. (`.claude/hooks/tests/test-browser-packs-phase-field.ts`; `.claude/skills/test-audit-design-impeccable/SKILL.md`)
4. Remove only the historical citation from the preview-server comment: retain the two-case path-traversal explanation and the containment expression byte-for-byte. (`.claude/scripts/preview-server.ts`)
5. Reword only the image caveat's cause to native `file://` drive-root resolution, preserving the instruction to verify composition and placement rather than HTTP status. The same file already explains this cause in Step 1. (`.claude/skills/design-create-components/subroutines/validation/visual-validation.md`)
6. Keep the candidate pack's `## Signoffs`, schemas, dispatch code, browser policy, and all enforcement work untouched. The pack doc identifies signoffs as the candidate-to-verified evidence surface, and the browser policy already defines the desired connector-first path. (`.claude/browser-packs/local-business-competitor-search/pack.md`; `.claude/docs/browser-default.md`)

Run the two focused test files sequentially, not concurrently: both temporarily rewrite the same root state path and create synthetic workspace directories before restoring them. (`.claude/hooks/tests/test-blueprint-pack-refs.ts`; `.claude/hooks/tests/test-browser-packs-phase-field.ts`)

# Risks

- **High - green but misleading parser fixture:** changing only the skill string leaves a skill/subroutine/parallel combination the runtime cannot execute. The smallest safe fix is the two-field fixture alignment plus its two lockstep assertion changes; no production behavior changes. (`.claude/hooks/tests/test-browser-packs-phase-field.ts`; `.claude/skills/test-audit-design-impeccable/SKILL.md`)
- **Medium - incomplete purge proof:** `rg -i 'dev-browser' .claude/` proves removal of the legacy name but not the two relay-era phrases. Add exact sweeps for `relay pattern` and `relay rootDir limitation`, bounded to the two edited surfaces, so intentional relay-retirement teaching prose elsewhere remains untouched. (`.claude/scripts/preview-server.ts`; `.claude/skills/design-create-components/subroutines/validation/visual-validation.md`)
- **Medium - placeholder copied as a literal:** `<owning-skill>` is intentionally not executable. The identical adjacent substitution sentence at all three sites is the mitigation; do not quote it into a seemingly valid concrete blueprint. (`.claude/browser-packs/local-business-competitor-search/pack.md`; `.claude/docs/browser-pack-authoring.md`)
- **Low - unrelated pack governance churn:** editing the pack example must not alter candidate status or the append-only signoff section. Review the final diff around `## Signoffs`. (`.claude/browser-packs/local-business-competitor-search/pack.md`)
- **Low - test interference or residue:** both test suites touch `.spec/orchestrator/state.md`; sequential execution and a final `git status --short` check prevent a false failure or leaked synthetic workspace from being mistaken for issue work. (`.claude/hooks/tests/test-blueprint-pack-refs.ts`; `.claude/hooks/tests/test-browser-packs-phase-field.ts`)

# Simpler Alternative

The simplest mechanical patch is the planning checklist verbatim: replace every `dev-browser` token, update the one expected string, change the two prose remnants, and run the listed commands. That would satisfy the literal zero-hit criterion, but it would preserve the parser fixture's invalid execution-shape combination. I do not recommend that shortcut unless implementation synthesis explicitly classifies the fixture as deliberately non-executable test data and accepts the mismatch. The two-field alignment is still local to the already-touched test and preserves its parser-coverage purpose.

# Checklist

- [ ] Confirm the pre-edit inventory remains exactly eleven case-insensitive `dev-browser` hits across the five planned files; stop if new sites appear because the value map would be incomplete.
- [ ] Update `.claude/browser-packs/local-business-competitor-search/pack.md`: placeholder skill, canonical adjacent substitution sentence, no other changes, `## Signoffs` byte-preserved.
- [ ] Update `.claude/docs/browser-pack-authoring.md`: placeholder skill at both examples, canonical adjacent sentence after each fence, `checkpoint: true` preserved for add-to-cart.
- [ ] Update `.claude/docs/browser-packs.md`: inspection example skill changed to `test-audit-design-impeccable`; surrounding pack invocation prose unchanged.
- [ ] Update `.claude/hooks/tests/test-blueprint-pack-refs.ts`: all three fixture skill values changed to `test-audit-design-impeccable`; invalid/valid pack ids and assertions unchanged.
- [ ] Update `.claude/hooks/tests/test-browser-packs-phase-field.ts`: all three fixture skill values and the skill assertion changed in lockstep.
- [ ] In that file's field-carry fixture, set `parallelizable: false`, use `validation/anti-ai-design-smell`, and update only those two expected values; retain actor, scope, checkpoint, and absent-`browser_packs` assertions.
- [ ] Update `.claude/scripts/preview-server.ts`: remove only `Matches relay pattern (relay.ts:1345):`; preserve the two-case comment and containment logic.
- [ ] Update `.claude/skills/design-create-components/subroutines/validation/visual-validation.md`: replace only the stale relay cause in the Images row with the Step 1 `file://` drive-root cause.
- [ ] Run `bun run hooks:typecheck`.
- [ ] Run `bun .claude/hooks/tests/test-blueprint-pack-refs.ts`.
- [ ] Then run `bun .claude/hooks/tests/test-browser-packs-phase-field.ts`.
- [ ] Run `rg -n -i 'dev-browser' .claude/` and require zero hits.
- [ ] Run bounded exact sweeps for `relay pattern` in `.claude/scripts/preview-server.ts` and `relay rootDir limitation` in the visual-validation subroutine; require zero hits.
- [ ] Confirm exactly three `skill: <owning-skill>` lines and three adjacent canonical substitution sentences across the pack doc and authoring guide.
- [ ] Confirm no `actor:` field was added, no edited example uses `skill: manual` or `skill: browser-core`, and no schema/runtime/default-browser-policy file changed.
- [ ] Review `git --no-pager diff` and `git diff --check`; confirm only the seven scoped codebase files plus consult artifacts changed and no synthetic test workspace/state residue remains.

## Rebuttal Addendum

Claude's site-by-site edit placement is sound, especially the requirement that the competitor-search substitution sentence remain inside the nested pack template and that the add-to-cart sentence stay adjacent to its existing illustrative prose. Those details should be adopted because they preserve the instruction when readers copy the complete example. (`.claude/docs/browser-pack-authoring.md`)

Claude is also correct about the phase-field fixture, and this supersedes my independent recommendation to change its parallel and subroutine values. The test is explicitly a parser carry-through test: `parallelizable` is parsed with `phase.parallelizable === true`, so replacing the fixture's `true` with `false` would no longer prove positive-value carry because an omitted field also produces `false`. Keeping `parallelizable: true`, `subroutines: [invoke/browser-pack]`, and their existing assertions preserves the test's intended coverage; implementation synthesis should classify this one fixture as deliberately parser-only and follow the planning checklist's skill-only replacement. (`.claude/hooks/tests/test-browser-packs-phase-field.ts`; `.claude/hooks/infrastructure/phase-actor.ts`)

That concession does not make the fixture combination a valid live phase. The selected skill advertises only `validation/anti-ai-design-smell`, has no skill-local `invoke/browser-pack`, and declares no parallel execution configuration, while the schema says `parallelizable: true` requires skill support. The distinction is therefore explicit: preserve synthetic values in this parser-only fixture, but do not present the combination as executable blueprint guidance. (`.claude/skills/test-audit-design-impeccable/SKILL.md`; `.claude/hooks/infrastructure/subroutine-registry.ts`; `.claude/schemas/blueprint.schema.yaml`)

I do not adopt Claude's shorter placeholder sentence unchanged. "Owns this phase" is necessary but insufficient for the two examples that display `subroutines: [invoke/browser-pack]`; live resolution is skill-local. Keep the stronger canonical wording from my position, which requires the replacement skill both to own the outcome and to support the displayed invocation shape. (`.claude/hooks/infrastructure/subroutine-registry.ts`; `.claude/docs/llm-context.md`)

The remaining differences are non-material. Use Claude's precise placement instructions, preserve signoffs and the two prose-edit boundaries, run the focused tests sequentially, and retain the bounded exact phrase sweeps in addition to the zero-hit `dev-browser` sweep. (`.claude/browser-packs/local-business-competitor-search/pack.md`; `.claude/hooks/tests/test-blueprint-pack-refs.ts`; `.claude/hooks/tests/test-browser-packs-phase-field.ts`; `.claude/scripts/preview-server.ts`; `.claude/skills/design-create-components/subroutines/validation/visual-validation.md`)

## Addendum Log

- 2026-07-09: Scaffold created at series materialization.
- 2026-07-09: Added Codex's independent implementation position after live-surface grounding and a green focused baseline; identified the parser fixture's skill/subroutine/parallel mismatch as the only material execution-plan correction.
- 2026-07-09: Implementation rebuttal round 1 accepted the peer's parser-coverage objection, withdrew the two-field fixture adjustment, and retained the invocation-shape requirement in the canonical placeholder sentence.
