# Plan: directions-revalidation

One validator owns the homepage-directions contract. `check-homepage-directions.ts` exports it; the gate CLI and `design-prep.ts` both call it on the same inputs. An existing file that fails is treated like a missing file: prep emits only the network-plan unit, carrying the violation list plus the old file path, and no site units run with empty steering.

Sibling note (design "Open for the plan"): `design-attempt-identity` is unmerged, so `planHandoff()` keeps today's `homepage-design-<net>-plan-1` id. Every done-criterion holds under that id.

## Decisions

- **D1. One validator, pure and collected.** `check-homepage-directions.ts` exports `validateHomepageDirections(directions: unknown, config: ConfigLike, sitemapKindsBySite: Map<string, Set<string>>): { valid: true; directions: DirectionEntry[] } | { valid: false; violations: string[] }`. Violation strings drop the `<path>: ` prefix (bare `"site X missing an idea for sitemap page kind Y"`); the CLI prints `directionsPath + ': ' + violation` per line, exit 1 — identical messages to today. All violations are collected so the planner repairs in one dispatch; the CLI prints them all.
- **D2. Errors stay errors.** Callers own I/O: each reads the directions file and each config site's `03-ia/sitemap.json` before invoking the validator. Read/parse failures throw (prep) or refuse (CLI exit 1 naming the path) exactly as today; they never become violations. Directions for sites the config does not list record a violation and are skipped for kind checks, so an unknown site cannot mask its own violation behind a sitemap I/O error.
- **D3. Invalid == missing.** The directions-absent branch becomes `emitPlanOnly(violations?: string[])`; the invalid branch calls it with the validator's list. `planHandoff(violations?)` adds `inputs.directions_violations` and the `network-plan` spec gains `violations: string[]`. `directions_path` (already an input and `verified_inputs` member) is the old file the planner reads for salvageable steering. `verified_inputs` unchanged.
- **D4. Validation before the site loop.** After `loadNetwork`, when `directionsPath` exists: parse (throw on error), build `sitemapKindsBySite` over `config.sites` (the same set the gate validates against, not the `affectedSites` subset), call the validator; on `valid: false` emit plan-only and exit 0. Site specs become `direction: direction!.direction, kinds: direction!.kinds`; both `??` fallbacks are deleted — post-validation every `siteId` has guaranteed strings. `directionBySiteId` keeps the parsed entries' own type; the validated result feeds it.
- **D5. Doc updates.** `subroutines/units/network-plan.md` gains `inputs.optional` (`directions_violations`, `type: array`, `items_type: string`) and a repair-mode paragraph: when present, read the file at `directions_path`, keep every direction and idea not named in the violations, rewrite only the violating entries, re-run the gate. `SKILL.md` phase-lane line keeps its meaning (the "(directions absent)" use-when text becomes "absent or invalid"). `design-prep.ts` header comment's N1 sentence gains "or invalid". No human docs affected.
- **D6. Fixture repair, not suppression.** `design-prep.test.ts`'s `fixtureNetwork` writes directions kinds `{home, about}` against a one-kind sitemap — invalid under the real contract, so every existing case would flip to plan-only. The fixture sitemap gains the `about` page (two lines), keeping the existing file valid and every existing expectation untouched.

## Read-first

- `.claude/skills/design-satellite-homepage/scripts/check-homepage-directions.ts` — validator source; all checks become the exported function.
- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` — `loadNetwork` (:88), `planHandoff` (:214), absent-directions branch (:353), `directionBySiteId` read (:380), spec `kinds` (:524).
- `.claude/skills/design-satellite-homepage/subroutines/units/network-plan.md` — worker contract gaining the repair inputs.
- `.claude/skills/design-satellite-homepage/test/design-prep.test.ts` — fixture and spawn helpers all new cases reuse.
- `.claude/skills/design-satellite-homepage/test/homepage-directions.test.ts` — gate CLI coverage that must stay green through the refactor.
- `.claude/hooks/posttool/skill-completion.ts` `loadDeclaredArgTypes` — extra handoff inputs are unconstrained; only `${...}` gate args need declared types (none added).

## Waves

Wave 1 (parallel, disjoint paths):
- **U1** `.claude/skills/design-satellite-homepage/scripts/check-homepage-directions.ts` — extract `validateHomepageDirections`; CLI keeps argv/exit/refuse behavior under `import.meta.main` (repo precedent: `lifecycle-posttool.ts`).
- **U3** `.claude/skills/design-satellite-homepage/subroutines/units/network-plan.md`, `.claude/skills/design-satellite-homepage/SKILL.md`, `design-prep.ts` header comment — doc contract D5; the names it teaches (`directions_violations`, spec `violations`) are fixed by this plan, not by U2's code.

Wave 2 (needs U1's export):
- **U2** `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` — D2–D4 wiring.

Tests land in `design-prep.test.ts` with the commit below, before product code.

## Criteria → observation

| # | Criterion | Observation proving it | Command | Size | Rerun trigger |
|---|-----------|------------------------|---------|------|---------------|
| 1 | Invalid existing file → network-plan handoff carries violations + old file path, no site handoffs | Fixture: valid-shape file with a missing `about` idea plus a planted stale `site-1.json`. Handoffs dir = `["network-plan.json"]`; `inputs.directions_violations` non-empty strings naming the missing kind; `work.items[0].path` = `homepage-directions.json`; specs dir = `["network-plan.yaml"]` carrying `violations`. | `bun test --isolate ./.claude/skills/design-satellite-homepage/test/` | seconds | code under `.claude/skills/design-satellite-homepage/` |
| 2 | Valid file → site specs whose `kinds` equal the file's ideas, unchanged | Fixture default (two sites, `{home, about}` ideas against a matching two-kind sitemap): both site specs' `kinds` and `direction` deep-equal the written file, non-empty. | same | seconds | same |
| 3 | Gate CLI and design-prep report the same violations for the same file | Fixture directions carrying two violations (missing `about` idea for site-2; duplicate direction across sites). Run prep, read `inputs.directions_violations`; spawn the real CLI on the same three paths, strip its `<path>: ` prefix per stderr line; lists equal (both carry the two violations → collection is pinned). | same | seconds | same |
| 4 | No site spec written with empty `kinds` when the sitemap has page kinds | C1's fixture proves the invalid path writes zero site specs; C2's proves the valid path writes non-empty `kinds` covering every sitemap kind. Together the only write paths are covered. | same | seconds | same |

No env vars; `env_names: []`. No model or outside stage; `design-prep` and the CLI are one direct product invocation each — no proof machinery beyond the existing runner.

## Decision → condition → case

- D3's "no site-design handoffs" (C1): break = the plan-only branch does not `process.exit(0)` and the site loop still runs → T1 red (emitted `site-1.json` observed). At base T1 is red already: prep emits `site-1.json` and no `network-plan.json` for an invalid file.
- D4's "`kinds`/`direction` come only from the validated file" (C2, C4): break = spec `kinds: {}` / `direction: null` written unconditionally → T2 red.
- D1/D3's "the prep-carried list is the validator's full list" (C3): break = prep emits a truncated list (`violations.slice(1)`), or the validator stops at the first refusal → T3 red (two-violation fixture catches either).

## Red evidence

All runs `bun test --isolate ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts [-t <case>]`; logs under `implementation/`.

- T1 (C1, C4): red at base. `check c1-invalid-goes-plan: 1 implementation/check-c1-invalid-goes-plan-1793130941297-641000.log` — base prep emitted `site-1.json`/`site-2.json` for the invalid file; expected `["network-plan.json"]`.
- T3 (C3): red at base. `check c3-same-violations: 1 implementation/check-c3-same-violations-1793130944008-641380.log` — ENOENT on `network-plan.json` (base prep emits none for an existing file).
- T2 (C2, C4): green at base, red under the deliberate break `spec.kinds = {}`: `check c2c4-break-empty-kinds: 1 implementation/check-c2c4-break-empty-kinds-1793130953257-641809.log` — spec kinds came back `{}` instead of `{home, about}` ideas. Base green run: `check c2c4-valid-unchanged: 0 implementation/check-c2c4-valid-unchanged-1793130944264-641470.log`.
- Condition-case coverage: D3's no-site-handoffs break is T1's base red; D4's `kinds`/`direction`-only-from-file break is the empty-kinds red; D1/D3's full-list condition is pinned inside T3 by the two-violation fixture — a fail-fast refactor or a truncated `directions_violations` fails the `carried.length === 2` or equality assertion (no extra break run needed: the base failure already lands on that assertion path once the file emits).

## Test commit

`.claude/skills/design-satellite-homepage/test/design-prep.test.ts`: new `describe("design-prep directions revalidation")` with T1, T2, T3; `fixtureNetwork` sitemap gains the `about` page (D6) and `opts` gains `directions` + `plant` overrides; `readHandoff` helper added. Commit carries `Test-Change:` trailer naming the added cases, the fixture repair and that no existing expectation changed.
