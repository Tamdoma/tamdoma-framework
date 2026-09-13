# Brief 4: tests, fixtures, docs

## 1. Goal

Update every test/fixture that hardcodes old phase names, indices, or skills; add the new structural test; update the three docs (plan steps 19–27).

## 2. Acceptance criteria

1. New `.claude/hooks/tests/blueprint-phase-split.test.ts` (bun:test, follow `parallel-execution-mandate.test.ts` import style): enumerate `website/local-business-website`, `website/national-brand-website`, `website/ecommerce-website`, `landing-pages/advertising-landing-page`, `seo/satellite-network`, `global/_template`; assert (a) each batch-backed phase is the prep/exec/finalize triple with exec `parallelizable: true` and the correct batch skill; (b) zero `subroutines:` keys in any `.claude/workspaces/*/blueprints/*.md` phase; (c) every phase `route:` resolves via `resolveRouteEntries`/skill `routes:` map; (d) every `repairs_with` names an existing `.claude/skills/<name>/SKILL.md` with a `batch:` block; (e) no phase skill is `batch-writer` and no route entry starts with `batch/`.
2. `parallel-execution-mandate.test.ts`: `WEBSITE_UNIT_EXECUTION_PHASE_NAMES` → `['wireframing','seo-planning','content-writing-prep','content-writing-finalize','mockups','mockups-refine','design-components','composition-maps-prep','composition-maps-finalize','seo-validation']`; advertising list → `['mockups','mockups-refine','design-components','composition-maps']`. (Exec phases now use batch skills not in `UNIT_EXECUTION_SKILLS`; prep/finalize phases use parent skills.)
3. `phase-decomposition-rules.test.ts`: `development-data-extraction` skill → `dev-extract-batch`, `development-page-assembly` → `dev-assemble-batch`, `content-writing-execution` → `content-writing`/`write-batch`; add assertions the prep/finalize phases exist with parent skills.
4. `phase-advancement.test.ts`, `parallel-with-phase-flow.test.ts`, `spawn-gate-rule.test.ts`, `phase-actor.test.ts`, `handoff-schema-delta.test.ts`, `phase-sequence-done-log.test.ts`, `handoff-resolver.test.ts`, `page-assembly-fidelity-carrier.test.ts`, `checkpoint-gate.test.ts`, `inject-context.test.ts`, `contracts-verify.test.ts`, `batch-prep-enforcement.test.ts`, `handoff-schema-subroutine-contracts.test.ts`, `effective-phases.test.ts`, `log-route.test.ts`, `test-log-route.ts`, `test-phase-sequence-done-log.ts`: update hardcoded phase names (`content-writing-execution`→`content-writing`), phase indices (local-business gains 6 phases: indices shift +1 after content-writing, +2 after composition-maps, +3 after data-extraction, +4 after page-assembly), skills (`dev-build-astro`→`dev-extract-batch`/`dev-assemble-batch` where the exec phase is meant), and `ParsedPhase` literals (add `repairs_with` only where the fixture needs it — the field is optional).
5. `blueprint-output-declarations.test.ts`: remove the `pinScopeRoute` shim and its call sites (blueprints carry real `route:` keys now); keep the `route: 'analysis'` literal at line ~333 (that fixture pins a route deliberately).
6. `.claude/workflow/scripts/test-satellite-network-blueprint.ts`: add `route?: string` to the `BlueprintPhase` interface; add `route: 'satellite'` to the `per-site-design-system` expected entry in the same key position the YAML uses (JSON.stringify field-order comparison).
7. `.claude/workflow/phase-decomposition-rules.md`: SPLIT-01 wording names the prep/execution/finalize triple explicitly.
8. `.claude/workflow/orchestrator/extension-composition.md`: the blueprint-phase `subroutines:` example (~line 98) becomes `route:`; the extension `contributions[].subroutines` example (~line 120) stays.
9. `.claude/skills/meta-create-blueprint/SKILL.md` and `libraries/blueprint-quickref.md`: replace phase-level `subroutines:` teaching with `route:` (lines ~18, 60, 64–65, 78, 288–290, 330 and quickref equivalents).
10. `bun run hooks:selftest` exits 0.

## 3. Read-first list

- `../plan.md` — D1–D10, step 19–27 detail
- `.claude/hooks/tests/parallel-execution-mandate.test.ts` — import/fixture style to copy for the new test
- `.claude/hooks/tests/parallel-with-phase-flow.test.ts` lines ~100–160 — index-sensitive state fixtures
- `.claude/hooks/tests/phase-advancement.test.ts` lines ~170–215 — `content-writing-execution` fixtures
- `.claude/hooks/tests/spawn-gate-rule.test.ts` line ~339 — `byScope` expects `content-writing-execution`
- `.claude/workflow/scripts/test-satellite-network-blueprint.ts` lines ~30–70 — `expectedPhases` field order
- `.claude/hooks/tests/blueprint-output-declarations.test.ts` lines ~198–215, 266, 333 — `pinScopeRoute`

## 4. Change list

All files in criteria 1–9. Discover additional stale references with:
`grep -rn "content-writing-execution\|development-data-extraction\|development-page-assembly\|composition-maps" .claude/hooks/tests/ .claude/workflow/scripts/`

## 5. Do-not

- Do not weaken assertions to force green; update fixtures to the new correct shape.
- Do not touch blueprint files — briefs 2/3 own them.
- Do not remove the `batch/batch-writer` BLOCKED test in `batch-prep-enforcement.test.ts` — it asserts a validator behavior that still holds.
- Do not edit `issues/` paths on the leaf branch.
- `handoff-schema-delta.test.ts` `CONTENT_PHASE` fixture: keep name `content-writing-execution`→rename to `content-writing` only if the fixture asserts against the real blueprint; it uses a stub skill so a rename may be unnecessary — judge by what the test asserts.
- Mismatch rule: a test whose intent is unclear returns a mismatch naming the test and the ambiguity.

Reasons: tests must assert the new truth, not be muted; exception is a revised brief from B.

## 6. Ordered steps

1. Write `blueprint-phase-split.test.ts` first (criterion 1) — run it, expect green against the converted blueprints.
2. `parallel-execution-mandate.test.ts` lists (criterion 2) — run it.
3. `phase-decomposition-rules.test.ts` (criterion 3) — run it.
4. Remaining test files (criterion 4) — run each edited file with `bun test ./<path>`.
5. `blueprint-output-declarations.test.ts` shim removal (criterion 5) — run it.
6. `test-satellite-network-blueprint.ts` (criterion 6) — run `bun .claude/workflow/scripts/test-satellite-network-blueprint.ts`.
7. Docs (criteria 7–9).
8. `bun run hooks:selftest` (criterion 10) — repair any stale reference it surfaces.
9. Run section 7 commands.

Advisory size: ~18 files, under 80 turns.

## 7. Commands

`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=8e08c59d1c047aedc339a54f18e282d54d8af3cf`

Plus `bun test` on each edited test file and `bun run hooks:selftest` for criterion 10.

## 8. Done-when, evidence and report

Criteria 1–10 hold; selftest and both commands exit 0.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
