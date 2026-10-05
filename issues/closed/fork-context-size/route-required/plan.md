# Plan: route-required

Slot A synthesis, `debate: no` — built directly from brief.md and design.md. Both blocking leaves (substrate-verify-route, extension-routes) are merged in this worktree: `route: substrate-coverage` sits on `r0-substrate-verify` and every extension phase already carries `route:`.

## Decisions

- **D1 — Required-route scope.** A phase or handoff needs a route iff the assigned skill (a) resolves to a SKILL.md under `.claude/skills/`, (b) is non-batch (no `batch:` frontmatter key), and (c) declares a non-empty `routes:` map. `manual`, `internal`, external (`blepsis`) and batch phases are exempt — same exemption class as 20a ("non-batch skill with a routes: map"). Literal criterion-1 wording ("any phase") is scoped by the design's 20a/5a rule; noted for review.
- **D2 — Commit check.** `contracts-verify.ts` gains a route-coverage pass inside `runBlueprintCoverageChecks`: every phase in `discoverBlueprints` output (raw blueprints + `_template.md`, already included) plus every phase in `.claude/extensions/*/extension.yaml`. Composed phases are covered at source: composition inserts extension manifest phases verbatim, so checking every manifest phase covers every composed walk. Findings: `phase-route-missing` (D1 skill, no `route:`) and `phase-route-unknown` (skill has a routes map and `route:` names no key). Route on a map-less skill stays tolerated (matches existing `phase-route-unknown` scoping in the validator).
- **D3 — Kill the fallback.** `subroutine-registry.ts:160` `resolveRouteEntries` returns `{ route: string | null; entries: string[] }` — `routeOverride ?? phase?.route ?? null`. Callers using only `.entries` (shared-promotion, context-embed, integration-write-non-canonical, parallel-execution, validate-parallel-execution) get `[]` on null — same behavior as an unresolvable handoff today. `handoff-route.ts` header comment updated.
- **D4 — Validator refusals** in `validateRouteContracts` (validate-handoff-schema.ts:1362-1378):
  - `phase-route-required`: blueprint mode, phase resolved, `phase.route` absent, D1 skill — fires even when `handoff.route` is set (override cannot bypass).
  - `direct-route-required`: no `h.blueprint` (not `mode`-keyed), D1 skill, `h.route` absent/blank — lists each route with its subroutine names from `routes:`.
  - Unknown route (any source naming a key absent from an existing routes map) errors as today via `phase-route-unknown`.
- **D5 — Injector refusals** in `inject-context.ts` `resolveRouteName`: argv → `handoff.route` → blueprint+phase(+scope) resolution. Blueprint phase without `route:` fails with the phase name (even when `handoff.route` set); no-blueprint + D1 skill + no route fails listing each route with subroutine names. Unknown route check tightened from `hasSubroutinesDir && !route` to `fm.routes && !(routeName in fm.routes)`.
- **D6 — validate-log-route.ts:176**: drop `?? skill.routes?.['default']`; `whole-skill` resolves against `routes['whole-skill']` only.
- **D7 — SkillInfo gains `batch: boolean`** (`fm.batch !== undefined`) so the validator can apply the batch exemption; `batchReads` alone cannot detect a reads-less batch skill.
- **D8 — Row assignments** (from design "After rebuttals" + N7):

  | Phase | File pattern | Route |
  |---|---|---|
  | `seo-spider-crawl` | seo/blueprints/technical-seo-audit.md | `crawl` |
  | `design-components` | website local-business + ecommerce + national-brand | `default` (advertising already has `prep`) |
  | `design-system-impeccable-audit`, `design-components-impeccable-audit` | 4 blueprints | `default` |
  | `mockups-impeccable-audit` | 4 blueprints | `rendered-variants` |
  | `composition-maps-impeccable-audit` | 4 blueprints | new `composition-slots` → `phases/composition-slot-audit` |
  | `report-verify` | strategy/journey-strategy-audit.md | `report-coverage` |
  | journey phases r0-intake-brief…promote (unrouted ones) | strategy/journey-strategy-audit.md | existing same-scope routes (`intake`, `harvest`, `recon`, `sweep`, `keywords`, `substrate`, `diffusion-curve`, `reach`, `relevance`, `relatability`, `manifesto`, `identity`, `nurture`, `crm`, `reliance`, `reality-pr`, `reality-audit`, `report`, `promote`) |
  | `journey-strategy-distill` | extensions/journey-strategy-buildout/extension.yaml | `distill` |
  | `wireframing`, `information-architecture` (local), `design-system`, `lens-client-review`, `network-research`, `network-build`, `network-deploy`, `per-site-domain-purchase`, pitch `deploy` | respective blueprints | wireframing→`default`, local IA→`default`, design-system→`default`, lens-client-review→`site-review`, research→`default`, build→`default`, deploy (satellite)→`default`, domain-purchase→`per-site`, pitch deploy→`per-pitch` |
  | `development-component-build` (4 blueprints) | website + landing blueprints | `route: default` (component-build-split pending, per design exclusion) |

  W6 log fixes: `test-audit-design-impeccable/subroutines/phases/composition-slot-audit.md:126` `Route: default (composition-maps-impeccable-audit: composition-slot-audit)` → `Route: composition-slots`; `SKILL.md:87` drops the branch sentence (route named directly); `whole-skill-default.md` "Phase Branch" block removed (superseded by the route).
- **D9 — M6 callers.** `inject-context.test.ts:87-108` direct handoffs set `route` (the tests asserting old fallback success are converted to assert refusal / set explicit routes). `run-effort-guard-live.ts:109-124` handoff sets `route: live-smoke` — tolerated no-op scalar on the batch fixture worker; satisfies criterion-6's "the M6 callers set route" verbatim. Noted: the batch worker never relied on the fallback (batch path skips route resolution); the design line inherits a stale M6 premise.
- **D10 — Docs one-rule set.** In addition to the design's M4 list, `blueprint.schema.yaml:65` and `extension.schema.yaml` route descriptions ("Absent means 'default'") must change — leaving them breaks the "one rule" criterion. Mini-blueprint route requirement is a runbook rule only (no hook exists); runtime enforcement comes free since mini-blueprint handoffs carry no `blueprint` and hit the D4 direct refusal.

## Read-first list

- `.claude/skills/_shared/scripts/inject-context.ts` (resolveRouteName ~:97-110)
- `.claude/hooks/infrastructure/subroutine-registry.ts:155-165` (resolveRouteEntries)
- `.claude/hooks/infrastructure/handoff-route.ts` (header comment :5-9, resolveHandoffRouteEntries :105-112)
- `.claude/hooks/validation/validate-handoff-schema.ts:1355-1380` (validateRouteContracts)
- `.claude/hooks/validation/validate-log-route.ts:170-180` (whole-skill branch)
- `.claude/hooks/infrastructure/skill-registry.ts` (SkillInfo, parseRoutes ~:180-190, skillInfoFromFrontmatter ~:240-270)
- `.claude/hooks/infrastructure/phase-actor.ts:56,287` (ParsedPhase.route)
- `.claude/hooks/infrastructure/extension-registry.ts:30-45,295-315` (ExtensionPhase.route)
- `.claude/workflow/scripts/contracts-verify.ts` (discoverBlueprints :585+, runBlueprintCoverageChecks :740+, runCli :930+)
- `.claude/hooks/tests/contracts-verify.test.ts` (fixture-tree harness :1-80)
- `.claude/hooks/tests/{inject-context,validate-handoff-schema,validate-log-route,subroutine-registry,handoff-route}.test.ts`
- `.claude/workflow/orchestrator/{handoff-schema,invoke-contract,delegation,mini-blueprint-plan}.md`, `.claude/workflow/skill-shape-contract.md:80-115`
- `.claude/schemas/{blueprint,extension}.schema.yaml` route field descriptions
- `.claude/workspaces/global/blueprints/_template.md` (:10-20 phases, :151,158 dispatch prose)

## Needed interfaces

- `resolveRouteEntries(skillName, phase, routeOverride?) => { route: string | null; entries: string[] }` — signature change (route nullable).
- `SkillInfo.batch: boolean` — new field; build in `skillInfoFromFrontmatter` and the two literal SkillInfo constructions in skill-registry.ts.
- `CoverageFindingKind` gains `phase-route-missing`, `phase-route-unknown` — check the kind union in `phase-contracts-coverage.ts` (or wherever CoverageFindingKind is declared) and extend.
- Extension/blueprint phase walker for contracts-verify: reuse `extractFrontmatter` for blueprint frontmatter phases; `js-yaml` load for extension.yaml (or reuse `coerceManifest` from extension-registry if importable without repo-global root — else inline minimal parse).

## Waves

Max 3 units per wave; disjoint owned paths per wave.

### Wave 1

- **U1 — Runtime semantics + refusals.**
  Owns: `.claude/skills/_shared/scripts/inject-context.ts`, `.claude/hooks/infrastructure/subroutine-registry.ts`, `.claude/hooks/infrastructure/handoff-route.ts`, `.claude/hooks/infrastructure/skill-registry.ts`, `.claude/hooks/validation/validate-handoff-schema.ts`, `.claude/hooks/validation/validate-log-route.ts`, `.claude/hooks/tests/inject-context.test.ts`, `.claude/hooks/tests/validate-handoff-schema.test.ts`, `.claude/hooks/tests/validate-log-route.test.ts`, `.claude/hooks/tests/subroutine-registry.test.ts`, `.claude/hooks/tests/handoff-route.test.ts`.
  Does D3–D7. Tests: blueprint phase without route refused with `handoff.route` set; direct handoff without route refused listing routes+subroutines; explicit `route: default` accepted; unknown route errors; whole-skill no longer borrows `default`; fallback-reliant inject-context tests at :87-108 converted per D9.
  Verify: `bun test ./.claude/hooks/tests/inject-context.test.ts ./.claude/hooks/tests/validate-handoff-schema.test.ts ./.claude/hooks/tests/validate-log-route.test.ts ./.claude/hooks/tests/subroutine-registry.test.ts ./.claude/hooks/tests/handoff-route.test.ts && bun run hooks:typecheck`.
- **U2 — Route content fixes.** Owns: all `.claude/workspaces/*/blueprints/*.md` (incl `_template.md` phases + :151/:158 prose), `.claude/extensions/journey-strategy-buildout/extension.yaml`, `.claude/skills/test-audit-design-impeccable/{SKILL.md,subroutines/phases/whole-skill-default.md,subroutines/phases/composition-slot-audit.md}` (new `composition-slots` route, log fixes per D8).
  Does D8 + template teaching (add `route:` to every non-manual example phase).
  Verify: `grep -rn "route:"` per D8 table rows + `bun .claude/skills/_shared/scripts/inject-context.ts test-audit-design-impeccable <fixture-handoff>` resolving `composition-slots` (or subroutine-registry unit call).
- **U3 — Docs + non-test callers.** Owns: `.claude/workflow/orchestrator/{invoke-contract.md,handoff-schema.md,delegation.md,mini-blueprint-plan.md}`, `.claude/workflow/skill-shape-contract.md`, `.claude/schemas/blueprint.schema.yaml`, `.claude/schemas/extension.schema.yaml`, `.claude/workflow/scripts/run-effort-guard-live.ts`. Audit pass: `grep -rn "default.*route\|route.*default" .claude/docs/ .claude/workflow/` for other stale claims (e.g., `docs/extensions.md`, `docs/concepts.md`).
  Does D9 (live script only) + D10.
  Verify: `grep -n "resolves the \`default\` route\|falling back to \`default\`\|Absent means 'default'\|fallback to default" <files>` returns nothing outside explicit-`route: default` acceptance text; `grep -n "route" run-effort-guard-live.ts` shows the field set.

### Wave 2 (requires U2 landed — check must pass on the real repo)

- **U4 — Commit check.** Owns: `.claude/workflow/scripts/contracts-verify.ts`, `.claude/hooks/tests/contracts-verify.test.ts`, `package.json` (`hooks:verify:core` gains `contracts:verify`).
  Does D1–D2. Fixture cases: raw blueprint phase missing route → `phase-route-missing` naming file+phase; `_template.md`-style blueprint; extension.yaml phase missing route; phase with `route:` naming an unknown key → `phase-route-unknown`; exempt cases (manual skill, batch skill, map-less skill) produce no finding; repo pass at green.
  Verify: `bun test ./.claude/hooks/tests/contracts-verify.test.ts && bun run contracts:verify && bun run hooks:verify:core`.

## Criterion → proof map

| # | Proof command | Failure it catches | Size | Rerun trigger |
|---|---|---|---|---|
| 1 | `bun test ./.claude/hooks/tests/contracts-verify.test.ts` (per-kind fixture cases); `bun run contracts:verify` (repo green); `grep '"hooks:verify:core"' package.json` shows `contracts:verify` in the chain | silent routeless phase on commit; check not wired into core | seconds / minutes | any blueprint, extension, or contracts-verify edit |
| 2 | new case in `validate-handoff-schema.test.ts`: blueprint phase without `route:` + `handoff.route` set → refusal | override bypass before fork | seconds | validator or phase parsing edits |
| 3 | `validate-handoff-schema.test.ts` (no-blueprint refusal listing routes+subroutines, explicit `default` accepted); `inject-context.test.ts` (same at injector); `mini-blueprint-plan.md` route row reads required-for-routed-skills | silent default on direct dispatch | seconds | injector or validator edits |
| 4 | `grep -rn "?? 'default'" .claude/hooks .claude/skills/_shared` → no route fallback hits; tests assert errors instead of `default` | fallback resurrection | seconds | any of the three files edited |
| 5 | `bun run contracts:verify` green proves rows resolve; `grep -n "route: crawl\|route: composition-slots\|route: report-coverage"` on the named rows; `grep -n "composition-slots" .claude/skills/test-audit-design-impeccable/SKILL.md`; `sed -n '126p'` audit md + `sed -n '87p'` SKILL.md show `Route: composition-slots` phrasing | wrong/absent route on a row | seconds | row file edits |
| 6 | `grep -rn "resolves the .default. route\|fallback" .claude/workflow/orchestrator/{invoke-contract,handoff-schema,mini-blueprint-plan}.md .claude/workflow/skill-shape-contract.md .claude/schemas/*.yaml` → no fallback claims; `grep -n "route" .claude/workflow/scripts/run-effort-guard-live.ts` + inject-context.test.ts callers set it | stale doc teaching the removed fallback | seconds | doc or caller edits |

Leaf-level: `bun run hooks:parity`, `bun run hooks:selftest`, `bun run hooks:typecheck`, `bun run contracts:verify` (configured `checks.test`). No `merge_checks` beyond what the leaf's own `checks` name — `framework:verify` stays a merge-stage concern, not added here. No slow runs; no restart boundaries needed.

## Acceptance criteria (before tests derive)

- `contracts:verify` exits non-zero with `file:line`-style findings naming blueprint/extension file and phase when a D1 phase lacks `route:` or names an unknown route; exits 0 on the fixed repo.
- A blueprint handoff for a routeless phase is refused at pretool validation even with `route` set on the handoff.
- A no-`blueprint` handoff to a non-batch routes-mapped skill without `route` is refused at validation and in `inject-context.ts`, both listing every route with subroutine names.
- `route: default` written explicitly passes everywhere it names a real key.
- No code path resolves `'default'` implicitly (D3–D6 sites).
- D8 table rows all carry the named routes; `composition-slots` exists and logs `Route: composition-slots`.
- All listed docs state one rule; the two M6 callers set `route`.

## Open limitations / notes

- `development-component-build` stays on `route: default` (207K whole-skill load) until component-build-split lands; the parallel whole-build defect remains open — preserved limitation, not resolved here.
- Mini-blueprint route requirement is doc-level; runtime enforcement rides the existing direct-handoff refusal (mini-blueprint handoffs carry no `blueprint`).
- `blepsis` and any external skill have no local `routes:` map, so their phases are exempt by D1; if `blepsis` later gains a routes map, its blueprint phases must gain routes (the commit check will catch it then).
- Conflict noted for review: brief criterion 1 says "any phase" — D1 scopes to D1-skills; batch/manual/map-less phases have no route choice to make. Also D9's note on `run-effort-guard-live` (M6 premise partially stale).

## Doc checklist

One line each: `invoke-contract.md` (route-selection + resolution-chain claims), `handoff-schema.md` (:72 override wording, :100 resolution chain, :162 fallback paragraph), `skill-shape-contract.md` (:88-115 dispatch table + Direct Mode Preservation), `delegation.md` (:31,40 add route guidance), `mini-blueprint-plan.md` (:21 field card, :100 Route Resolution section), `blueprint.schema.yaml` + `extension.schema.yaml` (route descriptions), `_template.md` blueprint (:151,:158 + phase examples), `test-audit-design-impeccable` SKILL.md + two subroutine docs (composition-slots route, log wording). No other agent/human doc affected.

## Implementation notes (2026-10-05)

- Wave-1 merged U2+U3 into one worker (brief-2): both units are content/docs on disjoint paths from U1's runtime/test files, and wave size ≤3 permits it.
- `SkillInfo.batch` construction sites in skill-registry.ts: `skillInfoFromFrontmatter` plus the YAML-error literal (~:282) — both must set the field.
- `CoverageFindingKind` union lives in `.claude/hooks/infrastructure/phase-contracts-coverage.ts:46-66`; the U4 worker extends it with `phase-route-missing` / `phase-route-unknown` (noting `phase-route-unknown` name already used for validator errors — the finding kind string is independent).
- `resolveRouteEntries` null-route callers verified `.entries`-only: shared-promotion.ts:99, context-embed.ts:82, integration-write-non-canonical.ts:224, parallel-execution.ts:98, validate-parallel-execution.ts:328.
