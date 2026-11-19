---
slug: multi-office-home
phase: plan.synthesis
slot: A
base: 1b553644e
date: 2026-11-19
---

# Plan: multi-office-home

## Read first

- `docs/reference-index.md` (grounding index): IA spine line.
- `.claude/hooks/tests/fixtures/ia-spine/README.md` Stage 4: the recorded IA runs.
- `.claude/skills/arch-create-ia/scripts/ia-plan.ts:347-382` (`isLanding`, `landingOf`, `childRoute`, `pageProblems`/`sharingAllowed`) and `:465-483` (`geoProblems`).
- `.claude/skills/arch-create-ia/scripts/check-page-plan.ts`: CLI wrapper, prints `<CODE> <detail>` per problem.
- `.claude/skills/arch-create-ia/kit/contracts.md:83-90` (Patterns per Scope, Local), `:228-234` (Keyword Cells).
- `.claude/skills/arch-create-ia/subroutines/mapping/local-pages.md:22-33` (Office Landing Pages).
- `.claude/hooks/tests/ia-spine.test.ts:2616-2712` (`[ia-c5]` single-city test, the new `[mo-c1]` test).
- `learnings/LESSONS.md:70` (sibling doc claim scope): checked for D5. No other lesson matches this leaf.

Gaps: the design cites `main-keyword.md` point 4. No such file is in this repo; the Keyword Cells section of `contracts.md` is the live keyword-cell rule. Not a blocker.

## Decisions

- **D1.** `sharingAllowed` takes the plan entry. A new accept branch passes when all hold: `routeKey(entry.route) === '/'`, `isLanding(entry)`, `pages.length === 2`, `pages` includes `home`, and exactly one page matches `/^city\/[^/]+$/`. No office count enters the branch. The `.filter` at `ia-plan.ts:379` passes the entry.
- **D2.** The two existing branches stay as written: one-service pages at one level, and the single-city-key `home` + `city/<c>` merge. Every other pairing stays `MERGE_REFUSED`. `mergeProblems` (pair keep/merge) is untouched.
- **D3.** Answer to the design's open question: no exemption is needed. `geoProblems` maps a `/` landing to `/locations/<office-slug>/<area>` through `childRoute` and needs no `/locations/<office>` entry. The only navigation check (`hubProblems`) reads footer hub links (`/resources`, `/blog`). Observed: with only D1 applied, the three-office hand plan keeps Buffalo's 16 geo routes at `/locations/buffalo-ny/<area>` with parent `/` and passes (`plan-temp-full` log below).
- **D4.** `contracts.md`, two edits.
  - Patterns per Scope, Local, landing bullet: on a site with more than one office city, `/` holds one office's landing page only when that office's live landing URL in the business records is `/` or an operator record says so (for example `goals/homepage-*.md`). Name that office and the source in Handoff Notes **Decisions**, with an example line. The other offices keep their live URL, else `/locations/<city-slug>`.
  - Keyword Cells: when `/` is also an office's landing page, it holds the landing cell, the homepage term plus that office's city.
- **D5.** `subroutines/mapping/local-pages.md` and `kit/architecture-template-service-area-business.md` stay unchanged. Their lines describe the one-office case and "a landing route keeps the live URL the business records list", which stays true. `contracts.md` is the one home of the new rule. No sibling doc states that a multi-office `/` is refused (grep for `single-city`, `one office`, `merged pair` over the skill).
- **D6.** Criterion 1 is one test in `ia-spine.test.ts` stage 4, `[mo-c1]`. It derives every plan from the recorded three-office Buffalo run in a temp dir and adds no fixture file.
- **D7.** Whether `/` should hold an office landing stays the model's planning choice, recorded under Handoff Notes **Decisions** and read at the IA checkpoint. No script gate (design point 2, signposts 3a). Model-choice reading: no case holds an expected value for that choice.
- **D8.** Out of scope, per design: Buffalo's service-route merges (`service/<s>` + `city/buffalo/<s>`) stay `MERGE_REFUSED`, and keyword cell printing.

Brief vs design: no conflict.

## Interfaces

- `sharingAllowed(entry: PlanEntry): boolean`, local to `pageProblems`.
- Accepted shape: `{ route: '/', page_role: 'gbp_landing_page', pages: ['home', 'city/<c>'] }` (any order), any office count.
- Output contract of `check-page-plan.ts` is unchanged: exit 0 with no output, or one `MERGE_REFUSED <route>: ...` line per refused entry.

## Credentials

The design names no credential. `akrogon status multi-office-home` prints no `Missing:` line. No paid or live call. No grant is used, so no count lines.

## Waves

Wave 1 holds two units. Owned paths are disjoint, no shared test resource, no dependency. Not serial-solo.

| Unit | Owns | Test resource | Needs first |
|------|------|---------------|-------------|
| U1: accept rule (D1, D2) | `.claude/skills/arch-create-ia/scripts/ia-plan.ts` | none shared (ia-spine recordings are read-only) | the committed `[mo-c1]` test |
| U2: contract text (D4) | `.claude/skills/arch-create-ia/kit/contracts.md` | none | none |

Checklist:

- [ ] U1: D1 branch and entry argument in `pageProblems`. Criterion 1, 2.
- [ ] U2: D4 two edits. Criterion 3.
- [ ] Docs: `contracts.md` is the only affected agent doc (U2). No human doc is affected. `local-pages.md` and the service-area template need no edit (D5).

## Criteria and proof

### Criterion 1: seed decision #704 on hand plans

- Test: `.claude/hooks/tests/ia-spine.test.ts` `[mo-c1] three-office Buffalo: ...`, committed before product code with a `Test-Change` trailer.
- Command: `akrogon run-check --name mo-c1 -- bun test ./.claude/hooks/tests/ia-spine.test.ts -t "mo-c1"`. Size: seconds (about 0.2 s).
- Boundary: the `check-page-plan.ts` CLI, spawned on files written to a temp dir. Inputs are the recorded Buffalo phrases, reads, marks and business folder.
- State before: `/` = `home`, `/locations/buffalo-ny` = `city/buffalo`. State after: `/` = `home` + `city/buffalo`, role `gbp_landing_page`, Buffalo's offices, locks and reads; `/locations/buffalo-ny` gone from tree and plan; its children reparented to `/`; `/` keyword cell set to the landing cell; a Decisions line names the office and #704.
- Product failure caught: a multi-office site whose `/` is one office's landing is refused, or the accept leaks to two cities, an off-`/` route, a non-landing role or a home-less pair.
- Rerun trigger: any edit to `ia-plan.ts` `pageProblems`, `entryProblems`, `geoProblems`, or the recorded Buffalo IA run.

Conditions traced from D1. Each value comes from the parsed plan entry and lives only inside one `pageProblems` call. No loop or earlier call carries state, so each case runs in the same CLI process as the decision.

| Condition | Case in `[mo-c1]` | Red by temporary edit (discarded) |
|-----------|-------------------|------------------------------------|
| `home` + one city on `/` passes at three offices | `valid` | Current base code: `MERGE_REFUSED /: home, city/buffalo may not share a route`. Log `check plan-red-mo-c1: 1 .../implementation/check-plan-red-mo-c1-1795055814316-3564503.log` |
| exactly one city | `twoCities` (`/` = home + city/buffalo + city/niagara-falls) | D1 with `>= 1` cities: fails at `ia-spine.test.ts:2694`, only `PAGE_TWICE` printed. Log `check-plan-break-count-1795055794331-3562074.log` |
| route is `/` | `offRoot` (home + city/buffalo on `/locations/buffalo-ny`) | D1 without the route test: fails at `:2699`, only `READS_MISMATCH /`. Log `check-plan-break-route-1795055793964-3561925.log` |
| role is `gbp_landing_page` | `homeRole` (`/` role `home`) | D1 without `isLanding`: fails at `:2703`, only `PARENT_INVALID`. Log `check-plan-break-role-1795055794792-3562226.log` |
| `home` is one of the two | `noHome` (`/` = city/buffalo + service/ants) | D1 without the `home` test: fails at `:2707`, only `PAGE_UNCOVERED home`. Log `check-plan-break-home-1795055814023-3564317.log` |

With full D1 applied temporarily, `[mo-c1]` passes: `check plan-temp-full: 0 .../implementation/check-plan-temp-full-1795055813526-3563993.log`. All logs sit under the leaf's `implementation/`. The product file was restored after each run (`git status` showed only the test file changed).

Criterion line "one deliberate break turns a case red": shown above at planning. After U1 lands, A repeats one break on the real code (drop the route test) and records the red `mo-c1` log in `implementation/report.md`.

### Criterion 2: recorded ia-spine plans pass unchanged

- Tests: existing `[ipd-c1]` (all three recorded runs through `check-page-plan.ts`), `[ia-c1]` and `[ia-c5]` Buffalo, `[ia-c5]` single-city, plus the rest of the file.
- Command: `akrogon run-check --name ia-spine -- bun test ./.claude/hooks/tests/ia-spine.test.ts`. Size: seconds (18.8 s). Base result with the new test: 131 pass, 1 fail (`[mo-c1]` only). Log `check plan-ia-spine-base: 1 .../implementation/check-plan-ia-spine-base-1795055837665-3565006.log`.
- Unchanged recordings: `akrogon run-check --name ia-recordings-unchanged -- git diff --exit-code "$AKROGON_BASE" -- .claude/hooks/tests/fixtures/ia-spine`. Size: seconds.
- Product failure caught: the new branch, or the entry argument, refuses or alters a recorded plan.
- Rerun trigger: any edit to `ia-plan.ts` or the ia-spine fixtures.

### Criterion 3: `contracts.md` states the rule

- Read by the reviewing seat in `.claude/skills/arch-create-ia/kit/contracts.md`: (a) `/` holds one office's landing only when that office's live landing URL is `/` or an operator record says so; (b) the IA names the office and source under Handoff Notes **Decisions**; (c) the `/` keyword cell is homepage term + city.
- No test. The doc is model-facing text with no one-right-answer wording.
- Unproven: that a later IA run writes the Decisions line. That shows at the Buffalo IA rerun, the operator's call.

## Other checks

- Configured `cheap` check at implement end (`akrogon verify`). `ia-spine.test.ts` is not part of `framework:verify:cheap`, so criteria 1 and 2 run on their own commands above.
- Planning runs on the new test file: `bunx biome lint` exit 0 (`check-plan-lint-test-1795055855696-3578745.log`), `bun run hooks:typecheck` exit 0 (`check-plan-hooks-typecheck-1795055850162-3577821.log`).

## Limitations

- The `home` + `city/<c>` branch for a single city key (D2) still accepts that pair on any route. The brief locks "every other merge rule unchanged", so it stays.
- No script checks the business records or an operator record before `/` holds an office landing (D7, held dissent C).

## Restart boundaries

None needed. Every command runs in seconds with no paid or live stage.

## Implementation notes

- 2026-11-19 (check.repair B): Criterion 3 and design binding Multi-office home point 2 require the operator-record route choice to work in the default IA. Superseding D5 for `mapping/local-pages.md`, point that step to the Local contract, make the exception take precedence over the kept-URL default, and cite Buffalo’s actual operator record.
