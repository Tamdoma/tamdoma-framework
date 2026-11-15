# Plan: directions-repeat-refusal

Synthesized from `brief.md` and the locked design (refuse a repeated `site_id` in the coverage block, naming the site and the one-row remedy). Base: 7f6b9be9a44e5cb0757e94de0d4749c81520c86e.

## Read first

- `.claude/skills/design-satellite-homepage/scripts/check-homepage-directions.ts` — `validateHomepageDirections`, its coverage block (`configIds`/`directionIds`), `main` (prints `<directions path>: <violation>` per line, exit 1). Owned.
- `.claude/skills/design-satellite-homepage/verification-gates.json` — the `homepage-directions-valid` gate `description`. Owned.
- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` — `emitPlanOnly`, the `validateHomepageDirections` call, `planHandoff` (`directions_violations`), `directionBySiteId`. Read-only.
- `.claude/skills/design-satellite-homepage/test/homepage-directions.test.ts` — `run`, `setup`, `entry`, `SITE_KINDS`, `arrangementsFor`. Proof home for the CLI cases (committed).
- `.claude/skills/design-satellite-homepage/test/design-prep.test.ts` — `fixtureNetwork`, `ideaMap`, `arrangementMap`, `writeDirections`, `handoffs`, `spec`, `readHandoff`, `run`, `GATE`. Proof home for the prep case (committed).
- `.claude/workspaces/seo/satellite-network/test/homepage-chain-spine.test.ts` — the case "the widened directions fixture is committed, labelled hand-written, and passes the real check" proves the chain-plan clause of criterion 3; no second chain case.
- `.claude/skills/design-satellite-homepage/subroutines/units/network-plan.md` — rule 1 ("exactly one entry per site") and Repair mode; unchanged, no text added.
- Lessons consulted: `learnings/LESSONS.md` 2026-10-24 (`Test-Change:` trailer one line per touched test file), 2026-09-13 (`bun test ./path` needs the `./` prefix), 2026-11-12 (grep the function across `*.test.ts` and run every hit — the sweep runs both whole touched files).
- Grounding gaps: none found (index → Skills area → skill scripts/tests).

## Decisions

- D1 In the coverage block, `directionIds` is built by walking `entries`: when `entry.site_id` is already in the set, one violation is pushed; the id is added either way (design L1 mechanism). The repeat never returns early and never skips the later violations — collected like every coverage violation.
- D2 Message: `site <site_id> is listed more than once; delete the extra row so one complete row remains`. It names the site and asks for the delete remedy; no test pins the sentence (L3).
- D3 Scope: configured sites only — the push fires only when `configIds.has(entry.site_id)` (design: an unconfigured `site_id` keeps its single "direction for unknown site" line; "keep one row" is wrong advice for a site that should have no row).
- D4 The keep statement lands in the `description` of gate `homepage-directions-valid` in `verification-gates.json` (design L5, A/D map position). The existing client/brand/domain, duplicate-direction and set-exact coverage clauses stay; the coverage clause gains the outcome the repeat refusal prevents (a site's plan picked by row order, a mixed returned row, an unused row bending the spread counts) and the variation it accepts (any row order with one complete row per site). Draft shape: `...fails set-exact site coverage, or lists a configured site more than once (which would let row order pick a site's plan, mix the returned rows, and bend the spread counts with an unused row); any row order with one complete row per site passes.` Implementer may reword the parenthetical but must keep: the prevented outcomes, the accepted variation, and no removed existing clause.
- Brief/design conflicts: none.

## Units and waves

- Wave 1 — U1 tests (done at planning, commit `c2a4ea00b3`). Owns `.claude/skills/design-satellite-homepage/test/homepage-directions.test.ts` and `.claude/skills/design-satellite-homepage/test/design-prep.test.ts`. No shared test resource; no prerequisite.
- Wave 2 — U2 product. Owns `.claude/skills/design-satellite-homepage/scripts/check-homepage-directions.ts` (coverage block only) and `.claude/skills/design-satellite-homepage/verification-gates.json` (`homepage-directions-valid.description` only). Needs U1 (tests land first).
- One unit per wave: **serial-solo**; A implements the plan itself, no workers.
- Doc checklist: no agent doc and no human doc is affected — `network-plan.md` rule 1 already says exactly one entry per site, `SKILL.md` and the kit describe no violation list; `verification-gates.json` is configuration (its `description` is the keep statement, review reads the diff).

## Done-criteria → proof

All cases run the real boundary: the gate CLI `bun check-homepage-directions.ts <directions> <config> <root>` and the prep CLI `bun design-prep.ts <network_id> --root <root>` via `spawnSync` in the two committed test files. Each proof command runs through `akrogon run-check --name <label> -- sh -c 'bun test ./<file> -t "<filter>"'`. Sizes: seconds each. Rerun trigger: any change to `check-homepage-directions.ts`, `design-prep.ts`, or the two test files. No model or outside stage: nothing is recorded or replayed; temporary network directories are built and removed inside the tests.

1. C1 — "two otherwise valid rows for one configured site is refused by the CLI with exit 1 and a line naming the site and the delete-to-one-row remedy." Observation: test `refuses two otherwise valid rows for one configured site, naming the site and the one-row remedy` — a complete 2-site file plus a non-adjacent second site-1 row; asserts exit 1 and one line carrying `site-1`, `/one (complete )?row/` and `/delet|remov/`. Product failure it catches: a repeat silently accepted (base state: exit 0). Command: `bun test ./.claude/skills/design-satellite-homepage/test/homepage-directions.test.ts -t "refuses two otherwise valid rows"`. Red at base (the feature is absent); adjacency-break demonstration below.
2. C2 — "prep on a stored file listing a site twice emits only the plan handoff, carrying the same violation text the CLI prints in `directions_violations` and the plan spec's `violations`; a one-row repair proceeds to site handoffs." Observation: test `a stored file listing a site twice emits only the plan handoff carrying the repeat line, and a one-row repair proceeds` — `fixtureNetwork` with a duplicated site-1 row; asserts `handoffs(root) === ["network-plan.json"]`, reruns the real gate on the stored file, strips `<directionsPath>: ` and asserts that bare line is in `directions_violations` and that `planSpec.violations === directions_violations`; then `writeDirections` (one row per site) reruns prep and asserts `site-1.json`/`site-2.json` are emitted. Product failure it catches: prep proceeding to site units on a repeated file (base emits `site-1.json` + `site-2.json`). Command: `bun test --isolate ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts -t "a stored file listing a site twice"`. Red at base.
3. C3 — "a file with exactly one row per configured site passes in any row order; the committed chain plan stays green." Observation: test `one complete row per configured site passes in any row order` — the same complete 2-site file in both orders, exit 0 each. Product failure it catches: position or order significance. Command: `bun test ./.claude/skills/design-satellite-homepage/test/homepage-directions.test.ts -t "passes in any row order"`. Green at base; order-break demonstration below. Chain-plan clause: the existing spine case over `fixture-network/homepage-chain/design-plan/homepage-directions.json` (command exists at AKROGON_BASE — `bun test --isolate ./.claude/workspaces/seo/satellite-network/test/homepage-chain-spine.test.ts`, also covered by the whole-file sweep) keeps it proven without a second chain case.
4. C4 — "a file holding a repeat and other problems lists all of them in one refusal, including a repeat with a missing site." Observation: test `lists a repeat and a missing site in one refusal` — 3-site config, rows site-1, site-3, site-1 with site-2 absent; asserts exit 1, a line naming `site-1` plus the one-row remedy, and `missing direction for site site-2`. Product failure it catches: row-count refusal that misses the missing site, or an early return that drops it. Command: `bun test ./.claude/skills/design-satellite-homepage/test/homepage-directions.test.ts -t "lists a repeat and a missing site"`. Red at base for the repeat line; early-return demonstration below.

Checked conditions per decision (each value traced to last use; each case shown red at planning by a temporary edit, discarded before the test commit — evidence under Red evidence):

- CC1 D3 configured-only scope → case `a repeated site the config does not list keeps only its unknown-site line` asserts the output is exactly the single unknown-site line (a scope leak emits a second line advising a row that must be deleted be kept). Green at base; the scope-break edit (repeat check without the `configIds` guard) shows red.
- CC2 D1 set-membership over the whole walk → C1's rows are non-adjacent; the adjacency-break edit (compare `entries[i]` to `entries[i-1]` only) shows red at `status 0`.
- CC3 D1 no order significance → C3; the order-break edit (missing-site check by index against `configSites`) shows red on the reordered file.
- CC4 D1 collected, never early return → C4's second assertion; the early-return edit (`return {valid:false}` on the repeat) shows red missing `site-2`.
- CC5 D2 remedy wording → C1's per-line regexes assert site name plus delete-remedy on one line; red at base because no repeat line exists. A site-name-only line fails the same assert; shown by the c1-repeat-cli log's expected/actual.
- CC6 L2 "no successful return holds two rows for one site" → traced: `validateHomepageDirections` returns `{valid:true}` only when `violations` is empty, and D1 pushes a violation on every repeat for a configured site, so no valid return can hold one. No branch between push and return can suppress it (the only early return is `!Array.isArray`). Confirmed by C1/C2 red-then-green behavior; a suppressing change breaks CC4.
- CC7 "same violation text in both prep fields and CLI output" → consumers unchanged (`emitPlanOnly` passes `validation.violations` verbatim into `planHandoff` and `planSpec.violations`; `main` prefixes `<path>: `). The leaf does not touch them, so divergence is not reachable from this diff; C2 still pins the strip-compare.
- CC8 "one line per extra row" (per-row count at three-plus rows) → no test required (design: the leaf does not fix a number of lines). Recorded as an open limitation below.

## Red evidence

All runs at worktree head over base 7f6b9be9a4, each through `akrogon run-check`; logs under `implementation/` in the leaf folder.

- Baseline before test edits: `check baseline: 0 check-baseline-1794585201526-2357223.log` — 25 pass on `homepage-directions.test.ts` (after `bun install`, needed by the fresh worktree).
- C1 `check c1-repeat-cli: 1 check-c1-repeat-cli-1794585386123-2363688.log` — `Expected: 1, Received: 0`; base accepts the repeated file.
- C2 `check c2-repeat-prep: 1 check-c2-repeat-prep-1794585296535-2360527.log` — `handoffs` received `["site-1.json","site-2.json"]`; base prep proceeds on the repeat.
- C3 `check c3-row-order: 0 check-c3-row-order-1794585292101-2360383.log` — pass (regression guard).
- C4 `check c4-repeat-missing: 1 check-c4-repeat-missing-1794585386266-2363758.log` — the repeat line is absent (only the missing-site and unrelated violations print).
- CC1 `check scope-unconfigured: 0 check-scope-unconfigured-1794585291952-2360239.log` — pass; scope-break `check scope-break: 1 check-scope-break-1794585311198-2361847.log` — the unguarded repeat emits `site ghost-1 is listed more than once; delete the extra row…` beside the unknown-site line. Edit discarded.
- CC2 `check c1-adjacency-break: 1 check-c1-adjacency-break-1794585392368-2364047.log` — `Expected: 1, Received: 0` with an adjacent-only scan; the non-adjacent rows pass silently. Edit discarded.
- CC3 `check c3-order-break: 1 check-c3-order-break-1794585401091-2366212.log` — the positional missing-site check fails the reordered file. Edit discarded.
- CC4 `check c4-earlyreturn-break: 1 check-c4-earlyreturn-break-1794585409194-2368264.log` — output holds only the repeat line; `missing direction for site site-2` absent. Edit discarded.
- Post-commit sweep on the unmodified script: `check sweep-directions: 1 check-sweep-directions-1794585416685-2369608.log` (27 pass, only the two intended reds), `check sweep-prep: 1 check-sweep-prep-1794585436172-2369610.log` (62 pass, only the intended red). No existing expectation changed.

## Regression checks

- `bun test --isolate ./.claude/skills/design-satellite-homepage/test/` — the skill's whole test dir: existing `homepage-directions.test.ts` and `design-prep.test.ts` cases guard the unchanged paths, and `repair-regressions.test.ts`/`design-instructions.test.ts` cover `network-plan.md` wording (unchanged).
- `bun test --isolate ./.claude/workspaces/seo/satellite-network/test/homepage-chain-spine.test.ts` — the chain fixture criterion-3 clause.
- Configured `cheap` check runs at merge (`bun run framework:verify:cheap` via the akrogon wrapper); this plan adds no `merge_checks`.

## Verification

- The criterion commands above, rerun after U2 lands: all four must be green.
- `grep -n "validateHomepageDirections\|directionIds\|configIds" .claude/skills/design-satellite-homepage/scripts/check-homepage-directions.ts` — the repeat logic lives only inside the coverage block.
- `git diff $AKROGON_BASE -- .claude/skills/design-satellite-homepage/scripts/design-prep.ts .claude/skills/design-satellite-homepage/subroutines/` — empty: consumer and writer text unchanged.
- Review reads the `verification-gates.json` description diff for the keep statement (no test asserts description words — vanity check; design).

## Implementation notes

2026-11-13 — plan.synthesis pass.

- Tests committed on the leaf branch first: `c2a4ea00b3`, two `Test-Change:` trailers (one per touched test file).
- The repeat line is inserted before the unknown/missing loops because `directionIds` must be built by the walk (D1); violation order inside the list is unpinned — tests never assert position.
- `ideaBySiteKind`/`arrangementBySiteKind` already overwrite per `site_id`, so a repeated row can't manufacture duplicate-idea violations against itself; the second row only ever costs the spread counters it deserves (unchanged behavior).

## Open limitation

- At three or more rows for one configured site the mechanism emits one line per extra row, but no test fixes the count (design: the leaf does not fix a number of lines).
- A plan whose duplicated row is itself the only complete row still gets refused; the fixer picks which row to keep by judgment (L4) — the check intentionally does not choose.
