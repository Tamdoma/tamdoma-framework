# Worker Report — route-required U1

## Commit

- `ccbac2646df2d23efde93ac38025d73c325b046b` — "feat(routes): require explicit route, remove silent default fallback" (detached HEAD)

## What changed

### Source

| File | Change |
|------|--------|
| `.claude/hooks/infrastructure/subroutine-registry.ts` | `resolveRouteEntries` returns `{route: string|null; entries: string[]}`. Route = `routeOverride ?? phase?.route ?? null`; null → `{route: null, entries: []}`. Silent `'default'` fallback removed (AC1). |
| `.claude/hooks/infrastructure/skill-registry.ts` | `SkillInfo` gains `batch: boolean` from frontmatter `batch:` (AC4). |
| `.claude/hooks/infrastructure/handoff-route.ts` | `resolveHandoffRouteEntries` return type widened to `string | null` route; header documents refusal contract (AC6). |
| `.claude/hooks/validation/validate-handoff-schema.ts` | New `describeSkillRoutes` helper. `phase-route-required` fires when the resolved phase has no `route:` on a routed skill — even when `h.route` is set. `direct-route-required` fires when `!h.blueprint` and no route override, listing every declared route with its subroutines. Route checks run before the blueprint early-return; `phase-route-unknown` only evaluated on resolved non-null routes (AC2). |
| `.claude/hooks/validation/validate-log-route.ts` | `routeEntries = skill.routes?.['whole-skill'] ?? []` — no more default borrow; `whole-skill` log route blocked when its own declared route resolves non-empty (AC5). |
| `.claude/skills/_shared/scripts/inject-context.ts` | `resolveRouteName` rewritten: argv → blueprint phase resolution → `phase.route` → `handoff.route` → direct refusal listing routes + subroutine counts → `'default'` only for batch/unrouted skills. Unknown-route check uses the declared `routes:` map (AC3). |

### Tests converted (AC8)

- Owned: `validate-handoff-schema.test.ts` (fixture context now takes `ParsedPhase`; direct-mode handoffs carry `route: 'default'`; 4 new refusal tests), `inject-context.test.ts` (direct fixtures routed; IA test converted to refusal; new direct-refusal test), `handoff-route.test.ts` (null-route case + new override test), `validate-log-route.test.ts` (whole-skill allowed only when its route resolves empty; new blocking case), `subroutine-registry.test.ts` (new `resolveRouteEntries` describe; registry cache reset added).
- Beyond owned paths, same AC8 conversion (fallback-reliant, all minimal — declare the route the old fallback would have borrowed): `handoff-resolver.test.ts`, `shared-promotion.test.ts`, `integration-write-non-canonical.test.ts`, `parallel-execution-rule.test.ts`, `rule-pipeline-order.test.ts`, `skill-invocation-guard.test.ts`, `audit-routes.test.ts`, `harness/fixtures/pretool-skill-baseline.json`, `.claude/skills/dev-lens-connector/fixtures/handoffs/client-review.json`.
- `validate-handoff-schema.test.ts`: conformance-hook handoffs wrap `fixture.handoff` with `route: 'default'` because the local JSON schemas forbid `route` via `additionalProperties: false`.

## Verification

- `bun run hooks:selftest`: 2063 pass / 0 fail (134 files)
- `bun run hooks:parity`: 17 pass / 0 fail
- `bun run hooks:typecheck`: clean
- `bun run contracts:verify`: ok (pre-existing warnings on test-audit-backlink-portfolio outputs_written)

## AC mapping

- AC1 null-route resolver — `resolveRouteEntries` returns `{route: null, entries: []}`.
- AC2 validator refusals — `phase-route-required`, `direct-route-required` (route list + subroutines), `phase-route-unknown` guarded.
- AC3 injector refusals — unresolved phase refused; routeless phase refused even with `handoff.route`; direct refusal lists routes+subs; exempt skills keep `'default'`.
- AC4 batch exemption — `SkillInfo.batch` parsed; batch skills refuse cleanly without listing routes.
- AC5 whole-skill log route — empty-resolution gate now reads the `whole-skill` route itself.
- AC6 handoff-route contract — null route type + doc.
- AC8 conversions — all fallback-reliant tests now declare routes or assert refusals.
- AC7/AC9 — docs/text (contracts, SKILL.md prose) left to unit 3 per brief boundary.

## Limitations

- `blueprint-output-declarations` skips unrouted D1 phases with an explanatory comment — real blueprint route rows are unit 2.
- Cross-file test env pollution (spec-root/registry caches) is pre-existing on base; suite verified green end-to-end.
- Lens `client-review.json` fixture routes `default` (its inputs match the publish/provision route, not `site-review`).
