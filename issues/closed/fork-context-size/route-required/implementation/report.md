# Implementation report: route-required

Base: `11b0b9270bc47c82587ebdf49b9751a5c4e276e7` (AKROGON_BASE)
Head: `f122dd973`

Mode: delegated, three workers across two waves; worker reports folded from `implementation/worker-report-u{1,2,3}.md`.

## Changed files and reasons

Commits on `route-required` over base:

- `62539664b` U1 runtime: `inject-context.ts` (argv → `handoff.route` → phase `route:`; refusal on routeless routed phase even with `handoff.route`; direct refusal listing routes+subroutines; unknown-route check on routes map), `subroutine-registry.ts` (`resolveRouteEntries` route nullable, no `default`), `skill-registry.ts` (`SkillInfo.batch`), `handoff-route.ts` (type + comment), `validate-handoff-schema.ts` (`phase-route-required`, `direct-route-required`), `validate-log-route.ts` (`whole-skill` reads own route only), plus 14 test-file conversions/additions with Test-Change trailers.
- `a7505e394` U2 content: `composition-slots` route + SKILL.md/subroutine log fixes on `test-audit-design-impeccable`; explicit `route:` on every routed phase across 9 blueprints + `journey-strategy-buildout/extension.yaml` + `_template.md` teaching.
- `a98acd7ff` U2 docs: invoke-contract, handoff-schema, skill-shape-contract, delegation, mini-blueprint-plan, blueprint/extension schemas; `run-effort-guard-live.ts` sets `route: 'live-smoke'` (M6 caller).
- `bd21eb3b4` A in-lane: stale claims U2 flagged outside its scope — `extension-composition.md:49`, `skill.schema.yaml:197`, `creating-components.md` dispatcher paragraph; `test-satellite-network-blueprint.ts` fixture mirrored to the routed blueprint.
- `cc34555d3` U4: `CoverageFindingKind` + `phase-route-missing`/`phase-route-unknown` pass over blueprint and extension.yaml phases in `contracts-verify.ts`; `contracts:verify` added to `hooks:verify:core`; fixture tests T54–T60.
- `17be33e64` A repair: injector routeless-phase refusal scoped to non-batch skills with a non-empty `routes:` map — U1's code refused `pitch-copy` on `write-draft-pitch-copy`, a legally routeless map-less skill; stale test replaced by exemption + override-precedence cases.
- `f122dd973` trailer-only empty commit citing `client-review.json` (fixtures/ is test-matched; U1's commit missed the Test-Change trailer).

## Commands run (with results)

- `bun run hooks:parity` — 17 pass / 0 fail (post-pick and final).
- `bun run contracts:verify` — `contracts: ok` (pre-existing outputs_written warnings only), green on the routed repo.
- `bun run hooks:selftest` — 2071 pass / 0 fail.
- `bun run hooks:typecheck` — clean (inside verify:core and standalone during worker runs).
- `bun run hooks:verify:core` — exit 0, chain includes `contracts:verify` (criterion 1).
- `bun run test:satellite-network-blueprint` — all PASS after fixture sync.
- `bun test ./.claude/hooks/tests/contracts-verify.test.ts` — 61/0; `./inject-context.test.ts` — 29/0 incl. two new cases.
- Criterion greps: no `?? 'default'` left in the three named files (C4); `route: crawl` on seo-spider-crawl, `route: composition-slots` + `rendered-variants` across the four W6 blueprints, `substrate-coverage`/`report-coverage` on journey verify phases, `route: default` on all four `development-component-build` phases (C5); validator tests `phase-route-required` fires with `handoff.route` set and `direct-route-required` lists routes with subroutine names (C2, C3); doc sweep clean post-bd21eb3b4 (C6).

Wall time: `hooks:selftest` ~95s; `hooks:verify:core` ~4 min (minutes-class, recorded).

## Done-criteria mapping

1. Commit check + `hooks:verify:core` wiring — `cc34555d3`, contracts-verify.test.ts T54-T60, exit-0 run.
2. Blueprint-phase refusal with `handoff.route` set — validator `phase-route-required` (62539664b), injector equivalent, test at validate-handoff-schema.test.ts:4071.
3. Direct refusal at validator + injector listing routes with subroutine names; explicit `route: default` accepted; unknown route errors; mini-blueprint doc rule — 62539664b + a98acd7ff, tests :4080, :4091, :4098.
4. Fallback gone — grep proof + `resolveRouteEntries` nullable signature; `whole-skill` reads its own route.
5. Rows W3, W5, W6, N2, N5, N7 resolved — a7505e394, verified by green `contracts:verify` and row greps; composition audit on `composition-slots` with both log fixes.
6. One-rule docs + M6 callers set `route` — a98acd7ff, bd21eb3b4; `run-effort-guard-live.ts:115`.

## Known limitations

- `development-component-build` intentionally keeps `route: default` (207K) until component-build-split lands — design exclusion, preserved.
- `contracts:verify` findings carry `line: null` with file+phase in the message (consistent with existing phase findings).
- Blank `route: ''` reports as `phase-route-missing` — matches validator absent/blank rule.
- Mini-blueprint route requirement is runbook-level; runtime enforcement rides the no-blueprint refusal.

## Unverified criteria

None.
