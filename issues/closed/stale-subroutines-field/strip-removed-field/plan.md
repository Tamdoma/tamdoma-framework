# Plan: strip-removed-field

Remove every `handoff.subroutines` reference and every `inputs.subroutines` declaration from `.claude/skills/` markdown, re-keying dispatch prose on the resolved route, and make the handoff validator reject `inputs.subroutines` with a named error.

## Decisions

- D1: Rewrite dispatch prose to resolved-route wording per `skill-shape-contract.md` mode-independent dispatch (`:84-92`) and `common-boilerplate.md#dispatch-contract` (`:78-91`). Mapping: "when `handoff.subroutines` is non-empty" → "when the resolved route carries entries"; "when `handoff.subroutines` is omitted or empty" → "when the resolved route carries no entries". Both branches survive in every rewrite: exact ordered execution on entries, delegated local planning on empty. `handoff.mode` never decides dispatch.
- D2: Delete `- key: subroutines` manifest entries (29 files) outright. The route resolver never reads them; the validator will reject the key. No replacement input is added.
- D3: Add the `inputs-subroutines-removed` error inside `validateHandoffEnvelope` in `validate-handoff-schema.ts`, in the same removed-field block as `handoff-subroutines-removed` (`:1228`), guarded by `isRecord(h.inputs)` like the `outputs.*` checks beside it. Verbatim message: `inputs-subroutines-removed: inputs.subroutines is not a dispatch field; subroutine selection comes from the blueprint phase route or handoff.route`.
- D4: Add one test in `validate-handoff-schema.test.ts` posting a `test-verify` direct-mode handoff with `route: 'css-output'` (a declared route, `SKILL.md:80-81`) and `inputs.subroutines: ['verify/css-output-coverage']`, asserting `inputs-subroutines-removed`. Model on the `outputs.ownership` block (`:614-663`) which already builds a valid `test-verify` handoff with `phase_handoff_path`.
- D5: `test-verify/SKILL.md` is the single owner of its stale branch at `:120` ("If `handoff.subroutines` is omitted or empty, local-plan…"). Re-key it on the resolved route like every other rewrite.
- D6: Executable consumers stay untouched: `_shared/libraries/mockup-paragraph-coverage/scripts/lib/pairing.ts:6-7` and `design-bootstrap-image-slots/scripts/run-bootstrap.mjs:34,41` still read `handoff.subroutines`. Recorded as chart follow-up; this leaf edits markdown only under `.claude/skills/` plus the two validator files.
- D7: No scanner change. The `plural_residue` rule belongs to sibling leaf `plural-residue-guard`. This leaf must leave zero `handoff.subroutines` prose and zero `- key: subroutines` entries so the sibling's guard lands on a clean tree.

## Read-first

- `.claude/workflow/skill-shape-contract.md` — mode-independent dispatch (`:84-92`), local planning bounds (`:113-127`).
- `.claude/skills/_shared/common-boilerplate.md` — canonical dispatch-contract wording (`:78-91`) to mirror in rewrites.
- `.claude/hooks/validation/validate-handoff-schema.ts` — `validateHandoffEnvelope` removed-field block (`:1222-1240`).
- `.claude/hooks/tests/validate-handoff-schema.test.ts` — `makeHandoff`/`outputs.ownership` pattern (`:614-663`), `makeSkillManifestHandoff` (`:3376`).
- `.claude/skills/_template/SKILL.md` — template dispatch blocks (`:171,175`).
- `.claude/skills/test-verify/SKILL.md` — input entry (`:29`), dispatch paragraph (`:102`), stale branch (`:120`), execution contract (`:203,205`).

## Interfaces

- `validateHandoffEnvelope(handoff: unknown): HandoffValidationResult` — add the `inputs.subroutines` check; no signature change.
- `resolveRouteEntries(skillName, phase, routeOverride)` in `infrastructure/subroutine-registry.ts:131` — unchanged; the resolved route is the dispatch discriminator the prose now names.

## Ordered checklist

1. Validator: add the `inputs-subroutines-removed` check in `validateHandoffEnvelope` beside `handoff-subroutines-removed` (`validate-handoff-schema.ts:~1228`). Criterion: a handoff with `inputs.subroutines` fails with the named error.
2. Test: add the `test-verify` + `route: 'css-output'` + `inputs.subroutines` case in `validate-handoff-schema.test.ts` near the `outputs.ownership` block. Criterion: `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts` passes (note the `./` prefix — bare path is a name filter that runs zero tests green).
3. Manifest strip: delete `- key: subroutines` entries from the 29 files listed by `grep -rln 'key: subroutines' .claude/skills --include='*.md'` (includes `_template/SKILL.md` and `meta-create-skill/kit/partitioned-skill-template.md`). Criterion: `grep -rn -B1 'key: subroutines' .claude/skills --include='*.md'` prints nothing.
4. Prose rewrite: rewrite all `handoff.subroutines` references in the 47 files listed by `grep -rln 'handoff\.subroutines' .claude/skills --include='*.md'` to resolved-route wording, preserving both dispatch branches. Includes `_shared/subroutines/loading/kit-quickref.md:56` (keep `targets.full`/`targets.subroutines` keys — those are `context_loading` keys, not the removed field), `_template/SKILL.md:171,175`, `test-verify/SKILL.md:102,120,203,205`, `meta-create-skill/kit/*`, `meta-update-skill-subroutines/SKILL.md`, and `admin-bootstrap-operator-ds/SKILL.md:67,73` (drop the `subroutines` bullet and the `handoff.subroutines` extraction). Criterion: `grep -rln 'handoff\.subroutines' .claude/skills --include='*.md'` prints nothing.
5. Representative-skill evidence: quote rewritten local-planning blocks for `test-verify` (non-empty `default`), `test-audit-journey-strategy` (`default: []`, `:127`), and `test-audit-technical-seo` (named routes `setup`/`crawl`/`analysis`/`planning-ecommerce`, `:285-293`) in the leaf report, each showing both branches keyed on the resolved route.
6. Verify: `bun run skills:scan`, `bun run hooks:selftest`, `bun run hooks:typecheck` all exit 0.

## Verification

- `grep -rln 'handoff\.subroutines' .claude/skills --include='*.md'` → empty (done-criterion 1).
- `grep -rn -B1 'key: subroutines' .claude/skills --include='*.md'` → empty (done-criterion 2).
- `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts` → new `inputs-subroutines-removed` test passes (done-criterion 5).
- `bun run skills:scan` → exit 0, zero regressions (done-criterion 4; baseline is clean).
- `bun run hooks:selftest` && `bun run hooks:typecheck` → exit 0 (done-criterion 6).

## Open limitations

- `pairing.ts` and `run-bootstrap.mjs` still read `handoff.subroutines` at runtime; they are dead-code consumers recorded as a chart follow-up, not fixed here.
- Until `plural-residue-guard` lands, nothing blocks reintroducing the field in skill markdown; the validator only refuses it on posted handoffs.
