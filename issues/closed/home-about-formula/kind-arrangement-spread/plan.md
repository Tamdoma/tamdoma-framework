# Plan: kind-arrangement-spread

Slot A plan.synthesis for design 3a. A sibling `arrangements` map keyed like `kinds` on every `homepage-directions.json` entry, values from `{one-column, two-column, grid, stepped, split}`, spread-checked per page kind over the sites using it, carried into site specs by design-prep, and read by site-design as that kind's declared container arrangement. No package check (locked 3a accepted limit).

## Read-first

- `/.claude/skills/design-satellite-homepage/scripts/check-homepage-directions.ts` — the validator; `DirectionEntry`, `ValidatedDirection`, `validateHomepageDirections`, `DIRECTION_SPREAD_RULE`, `LOCKUP_VALUES`, `PINNING_VALUES` (spread precedent).
- `/.claude/skills/design-satellite-homepage/scripts/check-design-instructions.ts` — `SITE_KEYS`, `checkSubroutines` (imports `DIRECTION_SPREAD_RULE` verbatim check).
- `/.claude/skills/design-satellite-homepage/scripts/design-prep.ts` — site spec writer (`kinds`, `lockup`, `pinning` emission ~line 540).
- `/.claude/skills/design-satellite-homepage/subroutines/units/network-plan.md` — output shape, rules list (rule 6 = spread), repair mode.
- `/.claude/skills/design-satellite-homepage/subroutines/units/site-design.md`, `subroutines/repairs/site-design-repair.md` — spec field list and container-binding prose.
- `/.claude/skills/design-satellite-homepage/test/{homepage-directions,design-prep,design-instructions}.test.ts` — `setup`/`entry`/`spreadSetup`, `writeDirections`, `VALID_SPEC` fixture helpers.
- `/.claude/workspaces/seo/satellite-network/test/homepage-chain-spine.test.ts` + `test/fixture-network/homepage-chain/{design-plan,seed/00-network/homepage-design-specs}` — committed fixture and the real-check stage.
- `docs/reference-index.md` → `.claude/skills/AREA.md` (read; no line changes needed).
- `learnings/LESSONS.md` — read; no lesson applies (recorded-fixture lessons concern paid captures; 4a names no paid run).

## Decisions

- **D1 shape.** `arrangements?: Record<string, string>` on `DirectionEntry`; `arrangements: Record<kind, 'one-column'|'two-column'|'grid'|'stepped'|'split'>` on `ValidatedDirection`; exported `ARRANGEMENT_VALUES` const and `ARRANGEMENT_SPREAD_RULE` string beside the existing exports. `kinds` idea strings and all idea-text checks are untouched (locked 3a shape).
- **D2 key coverage.** `arrangements` keys must be exactly the site's sitemap kinds: a missing map, a missing key, or an extra key is refused naming site and kind (same refusal family as `kinds` membership).
- **D3 per-kind spread.** For each kind used by 3 or more config sites (`sitemapKindsBySite`), the valid arrangement values across those sites take ≥2 distinct values and no value covers more than `floor(2n/3)` where n = the kind's participant count. Refusals name the kind and its participating site ids. Counts include any string value a site declared (same counting rule as lockup/pinning); invalid values are already refused under D2.
- **D4 rule text.** `ARRANGEMENT_SPREAD_RULE` holds the exported sentence; `checkSubroutines` adds a `networkPlan.includes(ARRANGEMENT_SPREAD_RULE)` refusal beside the `DIRECTION_SPREAD_RULE` one. `SITE_KEYS` gains `arrangements`; `NETWORK_PLAN_KEYS` unchanged.
- **D5 prep.** The site spec emits `arrangements: direction!.arrangements` beside `lockup`/`pinning`; no `layout:` token anywhere.
- **D6 instructions.** `network-plan.md`: JSON shape gains `"arrangements": {"<kind>": "<one-column|two-column|grid|stepped|split>"}` and a rule 7 holding the exported spread text verbatim; the repair paragraph gains the clause that a violation naming only an `arrangements` value adds or replaces that value keeping every direction and idea. `site-design.md` Inputs lists `arrangements` (per-kind container arrangement from `ARRANGEMENT_VALUES`) and the output contract binds each kind's template container to it. `site-design-repair.md` carries the same binding sentence. `SKILL.md` units table gains "arrangement" in the network-plan row. No `layout:` steering token (keeps `FORBIDDEN_TOKENS`).
- **D7 migration.** Every directions-bearing fixture gains `arrangements`; seed spec YAMLs gain it. Existing client networks reach the field through the existing plan-repair route when prep revalidates (validator refusal → network-plan handoff with violations) — no new machinery.
- **D8 no package check.** `check-site-design.ts`/`site-design.ts` unchanged; `arrangements` in a spec is inert there, as the design locks (same accepted limit as nav treatment and lockup).

## Acceptance criteria (from the brief)

1. Refuse directions missing an arrangement for a sitemap kind or holding a value outside the set, naming site and kind; idea-text checks unchanged.
2. For a kind used by ≥3 sites, refuse when one value covers >2/3 of participating sites or only one value is used, naming kind and participating sites; kinds used by 1–2 sites are unconstrained; lockup/pinning/nav rules unchanged.
3. `network-plan.md` holds the exported arrangement spread rule verbatim beside the existing rule and `checkSubroutines` refuses it when missing; plan repair of an arrangements-only violation adds/replaces those values keeping every direction and idea text.
4. design-prep puts each kind's declared arrangement into the site spec, `--spec` accepts it, and site-design instructions tell the designer to arrange that kind's container accordingly, without a `layout:` token.
5. Recorded fixture replays and the homepage-chain spine pass, with the hand-written directions fixture and derived chain seed design specs carrying arrangements that pass the real checks.

## Waves

Config `implement: subagents`; every wave below holds exactly one unit → **serial-solo**: A implements, no workers.

### Wave 1 — U1 test-and-fixture commit

Paths owned:
- `.claude/skills/design-satellite-homepage/test/homepage-directions.test.ts`
- `.claude/skills/design-satellite-homepage/test/design-prep.test.ts`
- `.claude/skills/design-satellite-homepage/test/design-instructions.test.ts`
- `.claude/skills/design-satellite-homepage/test/repair-regressions.test.ts`
- `.claude/skills/_shared/scripts/check-site-design-network.test.ts`
- `.claude/hooks/tests/unit-path-authority.test.ts`
- `.claude/hooks/tests/record-design-step-timing.test.ts`
- `.claude/skills/dev-render-satellite/test/photo-gate.test.ts`
- `.claude/skills/write-satellite-content/test/chrome-gate.test.ts`
- `.claude/workspaces/seo/satellite-network/test/homepage-chain-spine.test.ts`
- `homepage-chain/design-plan/homepage-directions.json`, `design-plan/HAND-WRITTEN.md`, `seed/00-network/homepage-design-specs/site-{1,2}.yaml`

Must land first (tests precede product code). `Test-Change:` trailer naming each changed test path (all sit under `test/`/`tests/`/`fixtures` segments). Content already written and red-shown this pass; implement re-runs each file and commits.

### Wave 2 — U2 validator + prep

Paths owned:
- `.claude/skills/design-satellite-homepage/scripts/check-homepage-directions.ts`
- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts`

Implements D1–D3, D5. Prerequisite: U1.

### Wave 3 — U3 instruction surface

Paths owned:
- `.claude/skills/design-satellite-homepage/scripts/check-design-instructions.ts`
- `.claude/skills/design-satellite-homepage/subroutines/units/network-plan.md`
- `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md`
- `.claude/skills/design-satellite-homepage/subroutines/repairs/site-design-repair.md`
- `.claude/skills/design-satellite-homepage/SKILL.md`

Implements D4, D6. Prerequisite: U2 (imports `ARRANGEMENT_SPREAD_RULE`).

## Docs affected

- `network-plan.md` — rule 7 + repair clause (U3).
- `site-design.md` — `arrangements` spec field + container binding (U3).
- `site-design-repair.md` — container binding sentence (U3).
- `SKILL.md` (design-satellite-homepage) — units-table network-plan line (U3).
- `check-homepage-directions.ts` docblock — mentions `arrangements` validation (U2).
- `HAND-WRITTEN.md` (design-plan fixture) — notes the `arrangements` map (U1).
- `.claude/skills/AREA.md` — no change (its `pinning` line describes the package check; arrangements have none, D8).
- Fixture-network `README.md` — no change (names the directions stage, not its fields).

## Verification — criterion → observation, proof command, red status

| # | Proof (file:case) | Command | Size | Rerun trigger | Red at planning |
|---|---|---|---|---|---|
| 1 | `homepage-directions.test.ts` › "declared kind arrangements": missing map, missing key, out-of-set value, extra key — CLI exit 1 naming site and kind. Catches a validator that skips or mis-keys the map. | `bun test ./.claude/skills/design-satellite-homepage/test/homepage-directions.test.ts` | seconds | validator or test file change | Red: `Cannot`/status 0 vs 1 — check-homepage-directions log exit 1 (5 fails) |
| 1b | Same file, existing cases — idea-text checks unchanged. | same command | seconds | same | Green (18 pass) |
| 2 | `kindSpreadSetup` cases: 3-site `blog_post` subset at one value → exit 1 naming kind and site-2/3/4; all-`grid` subset → refuse; 2-site kinds at same value → pass; valid spread → pass. `capSetup` cases: 4-of-6 `blog_post` participants at a 3/1 split → refuse on the cap alone (catches a disabled cap or a config-site denominator); 2/2 at exactly floor(2n/3) → pass. | same command | seconds | validator or test change | Red: 2 fails in same log (spread tests exit 0 vs 1); cap case added under review-B F1 in check.fix |
| 3a | `design-instructions.test.ts` › "arrangement spread rule text verbatim": `ARRANGEMENT_SPREAD_RULE` export is a string, committed `network-plan.md` contains it, staged drop fails `checkSubroutines`, committed passes. | `bun test ./.claude/skills/design-satellite-homepage/test/design-instructions.test.ts` | seconds | `check-design-instructions.ts`, `network-plan.md`, or validator export | Red: `typeof rule` undefined |
| 3b | Same file › "repair clause scopes arrangements-only violations" — the `When \`directions_violations\` is present` paragraph names arrangements, direction and idea. | same command | seconds | `network-plan.md` | Red: paragraph lacks "arrangements" |
| 3c | `design-prep.test.ts` › "directions without the fields send prep into plan repair" — violations list carries `arrangements`. | `bun test ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts` | seconds | validator or prep | Red: violations lack `arrangements` |
| 4a | `design-prep.test.ts` › "valid directions file still emits site specs" — `emitted.arrangements` equals the file's map and `emitted.layout` is undefined. | same command | seconds | prep or validator | Red: `emitted.arrangements` undefined |
| 4b | `design-instructions.test.ts` › "spec carrying arrangements passes…" — `--spec` exit 0 with and without the key; › "create and repair instructions bind each kind's container arrangement" — both docs contain `arrangements` and `container arrangement`. | `bun test ./.claude/skills/design-satellite-homepage/test/design-instructions.test.ts` | seconds | `check-design-instructions.ts`, site-design docs | Red: `--spec` refuses `arrangements`; docs lack binding |
| 5a | `homepage-chain-spine.test.ts` › directions fixture entry `arrangements` keys = `kinds` keys, values in `ARRANGEMENT_VALUES`, real gate exit 0; › seed spec YAMLs `--spec` exit 0 and arrangements keys = sitemap kinds. | `bun test ./.claude/workspaces/seo/satellite-network/test/homepage-chain-spine.test.ts` | seconds | fixture JSON/YAML, validator, spec keys | Red: `ARRANGEMENT_VALUES` undefined (directions) and `--spec` "undeclared spec key arrangements" (seed specs) |
| 5b | Recorded fixture replays: full fixture-network runner covers chain design-plan + site-design + check + render + review legs. | `bun run test:satellite-fixture-network` | minutes (75 s cap) | directions/spec/check changes; model-facing inputs are replayed byte copies — no re-capture (standing design) | Not run at planning (implementation gate) |

### Condition traces (per criterion, per the planning check)

- C1 "value outside the set is refused": trace value direction JSON → `DirectionEntry.arrangements` → D2 loop → violation → exit 1. Case: out-of-set `magazine` + extra `article` key (red-shown). An arrangement never read by the validator cannot refuse — the missing-map and missing-key cases cover that path.
- C2 "at least two values", "no value >2/3", "only 1–2 sites unconstrained": trace `sitemapKindsBySite` → per-kind participant list → counts → cap/diversity. Cases: one-value subset (diversity), 3/1 split over 4-of-6 participants (cap only, red under a disabled cap and under a config-site denominator — review-B F1), 2-site same value (gate-off), valid spread and a 2/2 boundary (no false refusal).
- C3 "verbatim rule text", "missing → refuse": verbatim includes-check + staged-mutation refusal (same mechanism as `DIRECTION_SPREAD_RULE`, which already proves the include pattern can fail). "Repair keeps direction/idea text": instruction-text assertion only — the repair unit is model-run; no package check exists by locked 3a (recorded open limitation, same as lockup/pinning repair scope).
- C4 "spec carries arrangements", "spec check accepts", "unit tells the designer", "no layout: token": prep emission assert; `--spec` both-ways; doc assertions; `FORBIDDEN_TOKENS` unchanged so `layout:` stays refused by `checkSubroutines`.
- C5 "replays and spine pass", "fixtures carry arrangements passing real checks": committed JSON/YAML gated by the real validator and `--spec` inside the spine test; full replay run at implementation.

## Test red output at planning (run-check logs)

- `check homepage-directions: 1` — 5 fails at planning: missing-map/key/value/extra-key/spread/single-value cases. `check cap-break-disabled: 1` and `check cap-break-denominator: 1` — the F1 cap case alone fails under each deliberate break (check.fix).

## Implementation notes

- 2026-11-04 (check.fix, review-B F1): criterion 2's planned negative cases all gave a kind one value, so the diversity refusal masked a missing or wrongly-based cap. Added `capSetup` (6 sites, 4 `blog_post` participants): a 3/1 split refuses on the cap alone — red under `if (false && count > cap)` and under a `configSites.length` denominator — and a 2/2 boundary passes. Fixes the plan row 2 and C2 trace wording, which claimed a nonexistent "3-of-4 participants at one value" cap case.
- `check design-prep: 1` — `emitted.arrangements` undefined; violations lack `arrangements`.
- `check design-instructions: 1` — `ARRANGEMENT_SPREAD_RULE` undefined; `--spec` refuses `arrangements`; repair paragraph and site-design docs lack the binding.
- `check chain-spine: 1` — `ARRANGEMENT_VALUES` undefined on fixture; `--spec` "undeclared spec key arrangements" on seed specs.
- Green migrations logged: repair-regressions, check-site-design-network, unit-path-authority, record-design-step-timing, photo-gate F4, chrome-gate (all exit 0).
- `check directions-gate-fixture: 0` — updated committed directions pass the current gate.

## Known limitations

- The arrangement is a declared value; a package may ignore it — locked 3a accepted cost, no package check by design.
- C3's repair scope is instruction-level (model-run unit); the validator is what bounds it, same accepted limit as the existing direction/idea repair.
- Recorded replay captures do not exercise the new text — they replay byte copies (standing design); the spine + runner prove the contract on framework fixtures.
