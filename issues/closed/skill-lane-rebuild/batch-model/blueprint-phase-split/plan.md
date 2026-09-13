# Plan: blueprint-phase-split

## Decisions

- **D1 — Split only batch-backed phases.** A phase splits into `<name>-prep` / `<name>` / `<name>-finalize` only when a merged batch skill exists for its lane. The batch-backed set is: `content-writing-execution` (write-batch), `composition-maps` (design-compose-batch), `development-data-extraction` (dev-extract-batch), `development-page-assembly` (dev-assemble-batch). Execution phase keeps the base name, `parallelizable: true`, and its `scope:`; prep and finalize phases use the parent skill with `route:` naming the prep/finalize route.
- **D2 — Non-batch parallelizable phases stay unsplit.** `development-component-build` (advertising-landing-page only), `development-render-verify` (national-brand, ecommerce), and all nine satellite-network per-site phases keep `parallelizable: true` and their current shape. The flag is load-bearing: `posttool-core.waitForParallelWorkers` refuses auto-advance on flagged phases, which is how per-site and internal-batch fan-out works. No batch skill exists for these lanes; creating one is out of scope (design: "New skill content" excluded). Recorded as limitation L1.
- **D3 — Every `subroutines:` key on blueprint phases converts to `route:` or drops.** Twelve files carry the key. Where the listed entries equal an existing skill route, the phase gets `route: <name>`; where they equal the skill's default route, the key drops with no replacement. `internal`-skill phases (advertising `pre-deploy-validation`) have no routes to name; their checklists move into the blueprint body prose.
- **D4 — New routes added to parent skill frontmatter.** `write-content` gains `prep` and `finalize`; `design-create-compositions` gains `finalize`; `dev-build-astro` gains `data-extraction-prep`, `data-extraction-finalize`, `page-assembly-prep`, `page-assembly-finalize`, `apply-change`. Route names on phases use these keys.
- **D5 — One new subroutine file.** `write-content/subroutines/finalize/sync-manifest.md` instructs running `_shared/scripts/sync-manifest.sh <manifest_path>` and reporting per-unit status. Every other needed subroutine already exists. This is the minimum deviation from the "no new skill content" exclusion; without it the write-content finalize route resolves to nothing.
- **D6 — `repairs_with` on repair-emitting gate phases.** `content-writing-verify` and `content-quality-check` get `repairs_with: write-batch`; `composition-maps-impeccable-audit` gets `repairs_with: design-compose-batch`; `development-foundation-verify` gets `repairs_with: dev-extract-batch`; `development-render-verify` gets `repairs_with: dev-assemble-batch`. Gates with no repair lane (impeccable audits other than composition-maps, copy-verify, per-site-audit) carry nothing.
- **D7 — `repairs_with` lands in schema, parser, validator.** Add the field to `blueprint.schema.yaml` phase items, `ParsedPhase` + `normalizePhase` in `phase-actor.ts`, and `resolveBlueprintPhase` in `validate-handoff-schema.ts` so a handoff whose skill equals the phase's `repairs_with` passes the phase-skill check.
- **D8 — `parallel-with` edges unchanged.** `development-component-build` keeps `parallel-with: development-data-extraction`; satellite edges keep their targets. Exec phases keep base names, so all barrier rows and cohort slots still resolve.
- **D9 — Scope values on new phases.** Prep phases get `scope: <base>-prep` (e.g. `data-extraction-prep`); finalize phases get `scope: <base>-finalize`. `content-writing-prep` keeps `scope: prep`; `content-writing-finalize` gets `scope: finalize`. Exec phases keep existing scopes (`execution`, `data-extraction`, `page-assembly`).
- **D10 — `_template.md` teaches the new shape.** `subroutines:` keys become `route:`; the grouped-execution example shows the triple; prose about "hard-pins through subroutines" is rewritten to describe `route:`.

## Read-first paths

- `docs/reference-index.md` — grounding index
- `learnings/LESSONS.md` — verbatim-assertion traps; record named items verbatim in log
- `.claude/hooks/infrastructure/phase-actor.ts` — `ParsedPhase`, `normalizePhase`
- `.claude/hooks/validation/validate-handoff-schema.ts` — `resolveBlueprintPhase` (~line 181), `phase-route-unknown` (~line 1306)
- `.claude/hooks/infrastructure/subroutine-registry.ts` — `resolveRouteEntries`
- `.claude/skills/_shared/scripts/inject-context.ts` — route resolution order
- `.claude/schemas/blueprint.schema.yaml` — phase item fields
- `.claude/workflow/orchestrator/parallel.md` — repair lane + split convention (already correct)
- `.claude/workflow/scripts/test-satellite-network-blueprint.ts` — field-order-sensitive `expectedPhases`
- `.claude/hooks/tests/parallel-execution-mandate.test.ts` — `UNIT_EXECUTION_SKILLS`, `BLUEPRINT_PHASE_NAMES`
- `.claude/hooks/tests/blueprint-output-declarations.test.ts` — `pinScopeRoute` shim to remove

## Interfaces

- `ParsedPhase.repairs_with?: string` — new optional field.
- `resolveBlueprintPhase` accepts `h.skill === candidate.repairs_with` in addition to `candidate.skill`.
- Batch skills resolve context via `batch:` block, not `routes:` — exec phases need no route.
- `inject-context.ts` fails on unknown route names: every `route:` value must exist in the skill's `routes:` map.

## Ordered file/criterion checklist

### Step 1 — Schema and parser

1. `.claude/schemas/blueprint.schema.yaml`: add `repairs_with` (type string, optional) to phase items.
2. `.claude/hooks/infrastructure/phase-actor.ts`: add `repairs_with?: string` to `ParsedPhase`; add `repairs_with: optionalString(phase.repairs_with)` to `normalizePhase`.
3. `.claude/hooks/validation/validate-handoff-schema.ts`: in `resolveBlueprintPhase`, widen `skillMatches` to include `candidate.repairs_with === h.skill`.

### Step 2 — Skill frontmatter routes

4. `write-content/SKILL.md`: add `prep: [prep/init-manifest, prep/extract-unit-specs]` and `finalize: [finalize/sync-manifest]` routes.
5. `write-content/subroutines/finalize/sync-manifest.md`: new file (D5).
6. `design-create-compositions/SKILL.md`: add `finalize: [finalize/composition-validator]`.
7. `dev-build-astro/SKILL.md`: add `data-extraction-prep: [prep/compute-content-batch-assignments]`, `data-extraction-finalize: [finalize/content-extraction-finalize]`, `page-assembly-prep: [prep/compute-batch-assignments]`, `page-assembly-finalize: [finalize/page-assembly-finalize]`, `apply-change: [targeted/apply-change]`.

### Step 3 — Blueprint edits (all `subroutines:` keys removed)

8. **local-business-website**: `content-writing-execution` → triple (`content-writing-prep` route `prep`; `content-writing` skill `write-batch` scope `execution`; `content-writing-finalize` route `finalize` scope `finalize`). `composition-maps` → triple (prep route `prep`; exec `design-compose-batch`; finalize route `finalize`). `development-data-extraction` → triple (prep route `data-extraction-prep` scope `data-extraction-prep`; exec `dev-extract-batch` scope `data-extraction`; finalize route `data-extraction-finalize` scope `data-extraction-finalize`). `development-page-assembly` → triple (same pattern, `page-assembly-*`). `development-component-build` keeps `parallel-with: development-data-extraction`. Route conversions: `information-architecture`→drop (default), `seo-planning`→`planning-local`, `content-writing-verify`→`writing` + `repairs_with: write-batch`, `content-quality-check`→`writing` + `repairs_with: write-batch`, impeccable audits→drop, `mockups`→`variant-planner`, `mockups-content-verify`→`mockup-content`, `lens-client-review`→drop, `mockups-refine`→`mockup-refine`, `design-components`→drop (default), `composition-maps-impeccable-audit`→drop + `repairs_with: design-compose-batch`, `analytics-config`→`plan`, `development-foundation-verify`→`foundation` + `repairs_with: dev-extract-batch`, `development-render-verify`→`render` + `repairs_with: dev-assemble-batch`, `seo-validation`→`validation-local`, `deployment-prep`→`prep`, `deployment-bringup`→`bring-up`, `analytics-apply-preflight`→`preflight`, `analytics-apply-execute`→`execute`, `site-client-review`→`site-review`, `deployment-go-live`→`go-live`, `url-indexing`→`index-from-sitemap`. Update all prose/contract-table references to renamed phases.
9. **national-brand-website**: same splits (`development-page-assembly` gains `parallelizable: true` — it is batch-backed and identical to local-business). Route conversions: `information-architecture`→`national-brand`, `seo-planning`→`planning-national`, `design-components`→`prep`, `seo-validation`→`validation-national`, `development-render-verify` keeps `parallelizable: true` + `repairs_with: dev-assemble-batch` (D2). Rest as local-business.
10. **ecommerce-website**: same as national-brand with `information-architecture`→`ecommerce`, `seo-planning`→`planning-ecommerce`, `seo-validation`→`validation-ecommerce`.
11. **advertising-landing-page**: splits for `development-data-extraction` and `development-page-assembly` (gains `parallelizable: true`). `development-component-build` keeps `parallelizable: true` + `parallel-with` (D2). Route conversions: `copy-prep`→`prep`, `copy-execution`→`execution`, `copy-verify`→`writing`, `mockups`→`landing-variants`, `design-components`→`prep`, `composition-maps`→`prep` (unsplit, not parallelizable), `development-render-verify`→`render-minimal`, `pre-deploy-validation`→drop key, checklist moves to body prose. Rest as website files.
12. **satellite-network**: `per-site-design-system` gets `route: satellite`; the two impeccable-audit phases drop `subroutines:` (default route). No splits (D2).
13. **technical-seo-audit**: `seo-spider-preflight`→`route: setup`, `seo-analysis`→`route: analysis`.
14. **technical-seo-fix**: `apply-approved-fixes`→`route: apply-change`, `verify-applied-fixes`→`route: remediation`.
15. **journey-strategy-audit**: `report-build`→`route: report`, `promote`→`route: promote`.
16. **client-pitch-presentation**: `setup`→`setup`, `outline`→`outline`, `narration-synthesis`→`narration-synthesis`, `composition`→`composition`, `render`→`render`, `assemble`→`assemble`, `publish`→`publish` (all routes exist).
17. **fixture-extension-proof**: `fixture-final-check`→`route: fixture-final`.
18. **_template**: per D10.

### Step 4 — Tests and fixtures

19. New `.claude/hooks/tests/blueprint-phase-split.test.ts`: enumerate the six brief-named files; assert each batch-backed phase is the prep/exec/finalize triple with exec `parallelizable: true` and batch skill; assert zero `subroutines:` keys across all `.claude/workspaces/*/blueprints/*.md`; assert every `route:` resolves in the skill's `routes:` map; assert `repairs_with` names an existing batch skill; assert no phase skill is `batch-writer` and no route entry is `batch/*`.
20. `parallel-execution-mandate.test.ts`: `WEBSITE_UNIT_EXECUTION_PHASE_NAMES` → `['wireframing','seo-planning','content-writing-prep','content-writing-finalize','mockups','mockups-refine','design-components','composition-maps-prep','composition-maps-finalize','seo-validation']`; advertising list → `['mockups','mockups-refine','design-components','composition-maps']`. No batch-route exemption exists to remove (test passes today; `batch/batch-writer` was already dead config) — record which case applied in log.md.
21. `phase-decomposition-rules.test.ts`: update skill expectations — `development-data-extraction`→`dev-extract-batch`, `development-page-assembly`→`dev-assemble-batch`, `content-writing-execution`→`content-writing`/`write-batch`; add finalize-phase assertions.
22. `phase-advancement.test.ts`, `parallel-with-phase-flow.test.ts`, `spawn-gate-rule.test.ts`, `phase-actor.test.ts`, `handoff-schema-delta.test.ts`, `phase-sequence-done-log.test.ts`, `handoff-resolver.test.ts`, `page-assembly-fidelity-carrier.test.ts`, `checkpoint-gate.test.ts`, `inject-context.test.ts`, `contracts-verify.test.ts`, `batch-prep-enforcement.test.ts`, `handoff-schema-subroutine-contracts.test.ts`, `effective-phases.test.ts`: update phase names, indices, skills, and `ParsedPhase` literals for the new shape.
23. `blueprint-output-declarations.test.ts`: remove `pinScopeRoute` shim (blueprints are route-converted now); add `repairs_with` handling if the validator requires it for batch-skill phases.
24. `.claude/workflow/scripts/test-satellite-network-blueprint.ts`: add `route?: string` to `BlueprintPhase` interface; add `route: 'satellite'` to the `per-site-design-system` expected entry, preserving field order.

### Step 5 — Docs

25. `.claude/workflow/phase-decomposition-rules.md`: SPLIT-01 wording names the prep/execution/finalize triple explicitly.
26. `.claude/workflow/orchestrator/extension-composition.md`: blueprint-phase `subroutines:` example → `route:` (extension `contributions[].subroutines` stays — live schema field).
27. `.claude/skills/meta-create-blueprint/` (SKILL.md + blueprint-quickref.md): replace `subroutines:` phase-key teaching with `route:`.

## Verification

- `bun run hooks:selftest` — exit 0
- `bun run hooks:parity` — exit 0
- `bun run contracts:verify` — exit 0
- `bun test ./.claude/hooks/tests/blueprint-phase-split.test.ts` — new test passes
- `bun test ./.claude/hooks/tests/parallel-execution-mandate.test.ts` — updated expectations pass
- `bun .claude/workflow/scripts/test-satellite-network-blueprint.ts` — exit 0
- `grep -rn "subroutines:" .claude/workspaces/*/blueprints/*.md` — zero phase-level matches

## Limitations

- **L1**: Nine satellite-network per-site phases, `development-render-verify` (national-brand, ecommerce), and `development-component-build` (advertising) are `parallelizable: true` with no batch skill. They stay unsplit; criterion 1's "every parallelizable phase" is satisfied only for batch-backed phases. A future leaf owning new batch skills can split them.
- **L2**: `design-shape-extraction-batch`, `design-variant-batch`, `test-meta-tag-batch`, `test-schema-batch`, `test-check-batch`, `arch-template-build-batch` have no blueprint phase dispatching them; reachable only via repair lane or direct dispatch.
- **L3**: `write-content/subroutines/finalize/sync-manifest.md` is new skill content, a minimal deviation from the design exclusion required for the finalize route to resolve.
