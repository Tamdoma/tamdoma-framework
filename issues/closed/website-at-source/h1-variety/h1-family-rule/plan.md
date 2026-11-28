# Plan: h1-family-rule

Slot A, plan.synthesis, 2026-11-24. Worktree `/home/ivan/.akrogon/worktrees/framework/h1-family-rule`, base `8cb0f14ee1dcdb49cd5c51d030a6f61d51e91b2a` (AKROGON_BASE). Logs cited as `implementation/<file>` sit under this leaf folder.

## Read first

- `issues/open/website-at-source/h1-variety/h1-family-rule/design.md` — Taken 1a, the leaf architecture list, the model-choice reading.
- `.claude/skills/test-audit-technical-seo/scripts/check-seo-plan.ts` — `routeFaults` (`:104-155`), `check` (`:160-178`), `MetaRecord`/`parseMetaMapping` already imported at `:30-35`.
- `.claude/skills/_shared/libraries/meta-slice/meta-mapping.js` — `parseMetaMapping` records, `normalizeRouteKey`; a quick-ref H1 wins over the per-page `**H1**` row only when non-blank.
- `.claude/skills/test-audit-technical-seo/SKILL.md` `:443-448` — the Final Verification fault list.
- `.claude/skills/test-audit-technical-seo/libraries/on-page-elements-guide.md` "Meta Mapping Deliverable" / "Mapping Guidelines" (`:113-139`).
- The three "H1 (P4)" sections: `subroutines/planning/meta-tag-generation.md:174-176`, `national-meta-tag-generation.md:177-179`, `ecommerce-meta-tag-generation.md:178-180`.
- `.claude/hooks/tests/ia-spine.test.ts` `:5740-5960` — stage 7 helpers (`seoCopy`, `seoEditRow`, `seoSplit`, `seoLines`, `expectSeoRefusal`, `seoPlanRoutes`) and the `[seo-c*]` cases; `[seo-c7]` added this pass.
- `.claude/hooks/tests/fixtures/ia-spine/README.md` stage 7 — inputs, re-record triggers.
- `learnings/LESSONS.md` 2026-11-12 (changed output breaks sibling tests: run the whole `ia-spine.test.ts`), 2026-11-04 (one break per run, judge the observed failure), 2026-10-24 (`Test-Change:` trailers one line each).

## Decisions

- **D1.** `check()` in `check-seo-plan.ts` groups the page plan's `routes` by `record.h1.trim()` (exact string, case-sensitive) over non-blank H1s and passes each member's peer list into `routeFaults`, which emits one line per member: `SEO_PLAN_H1_DUPLICATE <route> h1 "<h1>" is shared with <peer route, …>`. Two routes planning the same H1 therefore print two lines, each naming both routes. Blank H1s never group (`SEO_PLAN_H1_MISSING` already covers them); mapping rows for routes outside the page plan never group (the gate iterates plan routes only, as it does for every other fault).
- **D2.** `SKILL.md`'s Final Verification parenthetical gains `SEO_PLAN_H1_DUPLICATE` in the one-line fault list, inserted after `SEO_PLAN_H1_MISSING`.
- **D3.** `libraries/on-page-elements-guide.md` "Mapping Guidelines" gains a `**For H1 Recommendations:**` bullet group after the meta description block, holding the locked rule verbatim: the planner writes H1s family by family, a family being pages that share a page-plan role and a service or a place; members do not share one sentence form with only names swapped; each keeps its target keyword words and its place; every qualifier comes from a business record. The group's lead bullet carries the two planning-only sentences the P4 sections currently share ("names the page's main subject in plain words" and "wireframes carry no H1 directive, so this row is the only H1 source for the page"), so they are not deleted but moved to the single home.
- **D4.** Each "H1 (P4)" section points to the guide's Mapping Guidelines and keeps only its route-specific line: local keeps the outcome-page sentence (form confirmation, form error, 404, unsubscribe get an outcome-stating H1); national and ecommerce keep no other line. The shared "names the page's main subject … only H1 source" text leaves all three P4 sections for the guide (D3).
- **D5.** Test: one new `[seo-c7]` case inside the `for (const name of WF_CASES)` loop of stage 7, using `seoCopy` + `seoEditRow`/`seoSplit` only. Positive arm (pairs exist in buffalo and national): plant route `b`'s quick-ref H1 equal to route `a`'s, expect exit 1 and that the `SEO_PLAN_H1_DUPLICATE` lines name both routes (whitespace-bounded match, since `/` is inside every route string). Negative arm (all three cases): clone a quick-ref row under a non-plan route `/not-in-page-plan` sharing the donor's H1, expect exit 0. The case returns early when no non-overlapping pair exists (ecommerce has one plan route); its negative arm still runs.
- **D6.** No change to `meta-plan-summary.js`, `meta-content-coverage.md`, `verify-spec-contracts.ts`, the mapping template, or any record shape (design exclusions). No new record field, no script-grouped family listing — C's `h1_by_family` stays standing dissent, unanswered by the operator, so the plan adds it to nothing.
- **D7.** Serial-solo: two units, one per wave — U2 (P4 pointers) is written against the D3 guide text U1 lands, so they cannot share wave 1, and implement-issue's rule has A implement with no workers.

Open-for-the-plan answers: the design lists none for this leaf (its "Open for the plan" items were resolved in the correction block already: rule home is Mapping Guidelines, taken).

## Interfaces

- New fault line: `SEO_PLAN_H1_DUPLICATE <route> h1 "<h1>" is shared with <route[, route…]>` — stdout, exit 1, one line per member of each duplicate group, plan order.
- `routeFaults` signature gains `dupH1: Map<string, string[]>` (normalized route key → peer route strings) between `sources` and `wireframes`.

## Waves

| Wave | Unit | Owns | Shared test resource | Needs first |
|---|---|---|---|---|
| 1 | U1 gate + guide home | `.claude/skills/test-audit-technical-seo/scripts/check-seo-plan.ts`, `.claude/skills/test-audit-technical-seo/SKILL.md`, `.claude/skills/test-audit-technical-seo/libraries/on-page-elements-guide.md` | none — tests run recorded fixtures, temp copies only | — |
| 2 | U2 P4 pointers | `.claude/skills/test-audit-technical-seo/subroutines/planning/meta-tag-generation.md`, `national-meta-tag-generation.md`, `ecommerce-meta-tag-generation.md` | none | U1 (the pointer text references the rule text it lands) |

Docs: `SKILL.md` fault list (agent doc, D2) is the only doc touched beyond the four files criterion 2 names. No human doc is affected.

## Criteria, observations and tests

Tests committed at planning on the leaf branch before product code: `8b90eea67b` (`Test-Change` trailer on `ia-spine.test.ts`). Red outputs below come from `akrogon run-check`. All commands are seconds; no paid or live call; no credential is named by the design and `akrogon status` prints no `Missing:` line.

### C1 (criterion 1). `SEO_PLAN_H1_DUPLICATE` exits 1 naming both routes on a planted duplicate; committed planning sets pass (mechanical)

- Boundary: the `check-seo-plan.ts` CLI over each replayed stage-7 set (`replayOf(name).set`: recorded page plan, replayed wireframes, business folder) with a temp copy of its recorded `meta-mapping.md` edited by `seoEditRow`.
- Before: `SEO_PLAN_OK`, exit 0 on the planted duplicate. After: exit 1, `SEO_PLAN_H1_DUPLICATE` lines name both routes; a non-plan row sharing an H1 exits 0.
- Product failure caught: two planned pages reaching content prep and the build with the same H1 — exactly the #843 defect class, caught at the planning exit gate before the browser review.
- Proof: `bun test ./.claude/hooks/tests/ia-spine.test.ts` — the whole stage-7 loop (`[seo-c1]` green on every committed set is the "passes the committed planning sets" half; `[seo-c7]` is the planted refusal). Rerun trigger: any change to `check-seo-plan.ts`, `meta-mapping.js`, the stage-7 fixtures, or the ia-spine stage 6/7 helpers.
- Red, missing behavior (base tree): `[seo-c7] buffalo` and `[seo-c7] national` fail — `SEO_PLAN_OK pages=42` / `pages=2`, expected exit 1 (`implementation/check-red-seo-c7-missing-1795498451137-1932015.log`). ecommerce passes its negative arm on base (no pair), which is intended: the planted duplicate is its only missing-behavior half there and it does not run without a pair.
- Green on the temporary build (discarded): all 11 stage-7 tests pass (`implementation/check-green-seo-c7-temp-1795498465523-1958099.log`).

Conditions the criterion states, each decision checked against them, cases shown red by one temporary break of the temporary build:

| Condition | Decision | Case | Break and red |
|---|---|---|---|
| Exits 1 on a duplicate | D1 | `[seo-c7]` positive arm | missing behavior on base: exit 0 `SEO_PLAN_OK` (log above) |
| Names both routes | D1 | `[seo-c7]` `namesRoute` per member, whitespace-bounded | emit the fault for only the first group member: `namesRoute` for the peer fails, buffalo and national red (`implementation/check-red-seo-c7-one-route-1795498504186-2022879.log`) |
| A duplicate only counts between plan routes | D1 | `[seo-c7]` negative arm | group every meta row instead of plan routes: all three cases red on the `/not-in-page-plan` row (`implementation/check-red-seo-c7-scope-break-1795498474013-1973648.log`) |
| "Duplicate" means the same H1, not the same form | D1 | `[seo-c1]` buffalo on the committed set | group by first three words of the H1: 16 town pages plus home share "Pest Control in …", `seo-c1` buffalo red with 16 `SEO_PLAN_H1_DUPLICATE` lines (`implementation/check-red-seo-c1-form-break-1795498509006-2029560.log`) |

Traced, no case: the grouping is computed inside one `check()` call from the same parse the other faults read, so no state can stale between calls; a group of three or more is covered by construction (each member's line names every other member — the pair logic is `members.filter`), and a three-way plant adds no behavior the two-way plant lacks. A deliberate break that dropped the peers from the detail text was also tried and correctly stayed green — each member's own line already names it, so the criterion's "naming both" holds by union; the plan's chosen detail still lists peers for repair value.

### C2 (criterion 2). The family rule lives once in the guide's Mapping Guidelines; the three P4 sections point to it with no copy (model-choice)

Record read by the reviewing seat, no test: this criterion judges prose the planner reads, so the record is the four files themselves.

- The rule text (locked, verbatim): "the planner writes H1s family by family, a family being pages that share a page-plan role and a service or a place; members do not share one sentence form with only names swapped; each keeps its target keyword words and its place; every qualifier comes from a business record".
- Reads: `on-page-elements-guide.md` "Mapping Guidelines" holds it once under `**For H1 Recommendations:**`; `meta-tag-generation.md`, `national-meta-tag-generation.md`, `ecommerce-meta-tag-generation.md` "H1 (P4)" each hold a pointer to it and only their route-specific remainder (local's outcome-page sentence).
- What stays unproven: that a planner at a session writes family-varied H1s — the design's standing-design reading cuts the paid re-record of `ia-spine/seo-planning/buffalo` at handoff (N5 denied), and the committed buffalo recording still shows the defect form (16 town H1s share "Pest Control in <town>, NY").
- Model-choice reading beside the criterion: "exists once … with no copy" is a prose-shaping property the reviewing seat judges in substance; no count of repeated strings is planned as a test (a text-match proxy for "no copy" would also flag legitimate quotes and is the kind of match the design rejects for same-form detection).
- Mechanical adjunct (not the criterion's proof): `grep -n 'family by family' .claude/skills/test-audit-technical-seo/` prints exactly the guide line — run at implement end as a smoke check that the text landed once.

## Verification at implement end

1. `bun test ./.claude/hooks/tests/ia-spine.test.ts` — whole file (lesson 2026-11-12: stage edits can break sibling stages).
2. `checks.cheap`: `bun run framework:verify:cheap`.
3. The C2 smoke grep above.

## Recordings and limits

- Stage 7 becomes formally stale per the fixture README re-record trigger ("the `test-audit-technical-seo` planning subroutines, kit templates or SKILL.md planning text"): D2 touches SKILL.md planning text and D4 the subroutines. No replay test fails (the recorded outputs replay unchanged). A re-record is a paid capture with no grant in `readiness.yaml` and is the operator's call, like the sibling leaf's stage-6 staleness.
- The guide file also loads on audit targets (`context_loading.targets` line `:157`); the new block sits under "Mapping Guidelines" inside "Meta Mapping Deliverable", which audit sessions already see — no new context reach is added.
- Restart boundary: none needed; every command runs in seconds.

## Notes for review

- Brief and design agree; design wins nowhere contested.
- Held disagreement (design): C's `h1_by_family` script-grouped listing stays standing dissent — nothing implements it.
- The two planning-only P4 sentences move into the guide rather than being deleted (D3/D4), since the design's "keep only route-specific lines" would otherwise drop their content entirely; moving keeps it once under the single home.

## Implementation notes

(none yet)
