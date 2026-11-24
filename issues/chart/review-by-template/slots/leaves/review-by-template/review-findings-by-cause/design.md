## Binding decisions, verbatim

### Seed decision #804 (issues/chart/review-by-template/forks/seed-804.md)

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site.
- Checking in a browser how the built pages look, at least one page per template, is part of the process. The defects in this walk shipped because that step did not exist.

seed decision from Tamdoma/tamdoma-framework#804, taken at import on 2026-11-22, not asked, decided by ivanjuras

### Seed decision #827 (issues/chart/review-by-template/forks/seed-827.md)

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site.
- The fix must make builds cheaper and catch the mistake earlier, by removing or simplifying a step rather than adding another check.

seed decision from Tamdoma/tamdoma-framework#827, taken at import on 2026-11-22, not asked, decided by ivanjuras

### Seed decision #828 (issues/chart/review-by-template/forks/seed-828.md)

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site.
- The fix must make builds cheaper and catch the mistake earlier, by removing or simplifying a step rather than adding another check.

seed decision from Tamdoma/tamdoma-framework#828, taken at import on 2026-11-22, not asked, decided by ivanjuras

### Seed decision #829 (issues/chart/review-by-template/forks/seed-829.md)

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site.
- The fix must make builds cheaper and catch the mistake earlier, by removing or simplifying a step rather than adding another check.

seed decision from Tamdoma/tamdoma-framework#829, taken at import on 2026-11-22, not asked, decided by ivanjuras

### Review unit (issues/chart/review-by-template/forks/review-unit.md)

A's picks under full autopilot, 2026-11-22: Q1 b, Q2 a, Q3 b, with these binding parts.

Q1 b. Every route gets a light structural measurement at 360 (`structure_signature`, `first_screen.actions` bounds, viewport width), no screenshots, focus walk, JS-off reload or cards (C rebuttal 1). Per page file with 2 or more routes in `.page-map.json`, a script picks the smallest member set showing every section shape in `structure_signature`, ties broken by members already judged whose render is unchanged, then path order (B D6). Every custom page and every status page is looked at. A member whose `first_screen.actions` bounds leave the viewport width (left below 0 or right above the viewport) is added (B D3: the viewport is the one right answer; "below the first screen" stays the model's call). A script choosing what gets looked at is coverage, not a verdict. Accepted misses, written into `unproven`: a defect inside one section on an unlooked member with the same structure (the Kenmore double grid, B D1), and `rhythm` seams only on looked-at members (B D5). Reason: signpost 2a and the operator's cost goal; b looks at the majority layout of each family where a looks at the first member's (B D2, `[...service_location].astro` 18 of 29 share an order `/ants` lacks). Rejected: a (misses layouts), c (61 looks, about half the saving).

Q2 a. The look stays in `finished-site-review.md`. Looked-at pages get full capture at 360 and 1440 with full-page scrolled tiles. `product-first-screen` becomes a first-screen judgment on every looked-at page with a main action; the model names the main action (reporter text, not operator words, so no script bound). Runtime judgment names are closed to the Step 2 table; framework leaves still extend the table (C rebuttal 5). Reason: no new step or gate (locks #827-#829), removes the site-local tile and census scripts a walk rebuilt. Rejected: b (needs a render contract that does not exist, adds a gate), c (no per-unit build). C's positional `images[i]` check goes to Off route (B D15, C rebuttal 4).

Q3 b. A looked-at page is judged again only when its render key changed: the tile hashes plus the measured JSON fields Step 2's table names as evidence, one field list that the doc and the script both read (B D8), plus the judging inputs (design inputs, checklist doc, capture code, settings). Same-origin URLs are recorded origin-relative at the source, so the server port never enters a capture (B D8, C rebuttal 2). Looping animations are held at one fixed time stated by the leaf, at which the element is visible, in the site-capture screenshot path only (B D9). `site-capture`'s `route-verdicts` use, its store file and the `capture_ids` pair go. A carried page's record carries its findings forward by cause id (B D17). Reason: carry by render removes re-judging unchanged pages, which raised new nits every round. Rejected: a (#827 stays), c (one shared CSS chunk renames every route's link), d (breaks the stop rule, B D7, C rebuttal 2).

Standing dissent: none on the picks; C's first-member objection to a is satisfied by b.

Correction 2026-11-22 (A, after final checks ../slots/forks-final-check-B.md C1, C7 and forks-final-check-C.md 2): the tie-break uses what exists before full capture: prefer members the previous review looked at whose light 360 measurement is unchanged, then path order; carry is confirmed by the render key after full capture. The sample holds at least one look per page file and composition template pair (`checkCompositionParity` in `composition-checks.js` allows one route file serving several families). Every Buffalo `layout_shape` is `block`, so "every section shape" means every section name there (B, not a conflict).

### Findings and exit (issues/chart/review-by-template/forks/findings-and-exit.md)

A's picks under full autopilot, 2026-11-22: Q1 a, Q2 a with B's paste-ready entry, Q3 d with carry, with these binding parts.

Q1 a. One finding per cause: `{cause, judgment, producer, summary, routes[], evidence}`. The reviewer gets the previous review's cause list and reuses a cause id or mints one; matching is the reviewer's call, recorded in the finding. `gate-repairs.ts` fans a cause out to repair units by script through `.page-map.json`. The `site-review:<route>:<judgment>` token becomes a cause token. Reason: #828 expected one finding per class with its route list; Buffalo review 53d91305 had 68 summaries for about 15 causes. Rejected: b (the model still writes every row).

Q2 a. A "change it" answer is a repair in the owning source. A "keep it" answer is a `sanctions.yaml` entry with `rule_id` the review's id and `scope` the cause id, written by the operator: `sanctions.md` "hand-written only" stays. The review prints a paste-ready entry (`rule_id`, `scope`, `date`, blank `justification`) for each open operator cause, once per cause with its page count (B D16). The review reads sanctions before judging; a sanctioned cause is one WARN line in the log and is not in `operator_dispositions` (B D18). An open operator cause stays listed once per cause, carried forward on carried pages (B D17). A sanction no finding refers to is printed as unused. The scope-by-cause match lives in the rendered review's resolver only, so other register consumers are unchanged. Reason: one home (signpost 1a), no new file, no agent self-approval. Rejected: C's orchestrator-appends option (changes the rule for every register consumer, so an agent could sanction a build gate, B D16), b (second home), c (voided by every rebuild).

Q3 d with carry. Carry by render (review-unit Q3) stops re-raising on unchanged pages. The existing HALT Protocol bound, 2 repair rounds per check per artifact with artifact read as the repair unit (page file) (B D13), is enforced by `batch-lane.ts repair` from product state: it counts the unit's earlier repair rounds for that phase and refuses a third with `HALT: INCOMPLETE` listing the open causes; the round number is not trusted from the caller (B D12). Repair Lane names this exit and `mini-blueprint-plan.md` points at it. The reviewer may route a cosmetic defect it judges not worth a repair round to `producer: operator` with its reason, one row in the Step 3 producer table, so a nit-only round passes with the nits printed (B D14). Reason: #829's lock asks to remove or simplify; the number is the framework's own contract, and Buffalo's walk ran 9 reviews with the rule present as prose (B D11). Rejected: a alone (prose did not hold), b severity field (drift seen in Buffalo; the operator row already gives the exit, B D14), c (needs an operator figure).

Standing dissent: C prefers a `blocking | advisory` field in the schema (C rebuttal 3); A's pick gives the same exit through the existing producer row.

Correction 2026-11-22 (A, after final checks ../slots/forks-final-check-B.md C2 to C6 and forks-final-check-C.md 3, 4):
- Q1: unit binding stays where Step 4 has it (the assembly and composition manifests via render-coverage "Page-unit derivation"); Step 4 binds each route in a cause's `routes[]`, and `batch-lane.ts repair` already coalesces same `{producer, unit_id, kind}` entries. `gate-repairs.ts` does not read `.page-map.json`. The reviewer's cause list is the previous review's causes plus every sanctioned cause id for the review's `rule_id`; a cause id is a readable slug (B C6).
- Q2: the printed entry carries all of `REQUIRED_FIELDS` (`rule_id`, `scope`, `authority`, `justification`, `date`) as a commented YAML block with placeholders, so pasting it unfilled cannot make `loadSanctions` throw for every register consumer (B C5).
- Q3: the count is per unit and per repair kind (the check), since the phase was entered (`phase_entered_at`, read by `checkGateRule`), over the frozen envelopes earlier gate runs of that phase left; a walk re-entering the phase starts at zero (B C3, C4; C 4). Where those envelopes are found across per-run directories is an `Open for the plan:` item the leaf must answer from product state, never from the caller's `<round>`.

Correction 2 2026-11-22 (A, after leaf reviews ../slots/leaves-review-B.md X1 to X3 and leaves-review-C.md repair-round-bound 1; pending final check):
- Q3: the bound is counted at the gate, not at `batch-lane.ts repair`. Every repair exit on main ends with a gate rerun (`parallel.md` Repair Lane "Exits by cause": batch repair, `apply-change` for a shared project file, the writer and data lanes, the operator lane in `finished-site-review.md` Step 4), and every gate run calls `gate-repairs.ts emit` (Step 4 epilogue). Buffalo's walk never reached `batch-lane.ts repair` (no `findings.json` or `repairs.json` in any review folder, B X1), so a count there would leave #829 unbounded.
- Q3: `gate-repairs.ts emit` counts, per unit and repair kind (the check per artifact), the consecutive earlier runs of the same gate whose findings named that unit with that kind and a non-operator producer; a run where the unit had no such finding ends the chain. When the current run would make a third, emit exits non-zero with `HALT: INCOMPLETE` naming each exhausted unit, its kind and items, and writes no envelope, so `checkGateRule` cannot close the phase. This replaces the `phase_entered_at` bound: mini-blueprint walks run in direct mode, where `phase_entered_at` is not written (C 1). A walk ending in a passing run starts the next at zero; after a halt the unit keeps halting until it passes, is sanctioned, or the operator changes its source.
- Q3: earlier runs of the same gate are found by script from the run directory (`gateRunDir`, the `dirname(log_path)/<id>/` form test-verify gates use) in that directory's parent; run order and telling apart a reused gate handoff id (B X3) are `Open for the plan:` items. Gates whose run directory takes another form (`run_dir`, `report_dir`, `_variant-review`) are unchanged in this leaf, a stated limit.

Correction 3 2026-11-22 (A, after final checks ../slots/round-bound-check-B.md K1 to K5 and round-bound-check-C.md 1 to 3; replaces Correction 2's count details):
- Q3: `gate-repairs.ts emit` counts sibling envelopes (`repairs.json`) of the same gate, keyed by the findings document's `route` and `blueprint` and ordered by envelope file time, per unit and repair kind: consecutive envelopes whose `repairs[]` staged that unit with that kind (C 3, B K4). A third consecutive failing run writes its envelope as today, so `operator_dispositions` still print, and exits non-zero with `HALT: INCOMPLETE` naming each exhausted unit, kind and items; `checkGateRule` already refuses while `repairs` is non-empty (B K5).
- Q3: the chain ends only at a run whose envelope did not stage the unit for that kind (fixed, sanctioned, or moved to operator). After a halt, a later failing run on that unit halts again, in a later walk too: two automated rounds were spent on it, and the operator fixes it by hand or sanctions it (B K3, accepted consequence). "Or the operator changes its source" is dropped (C 2).
- Q3: the rule reads "third consecutive failing run". A unit whose `rendered_review` repair the lane deferred behind `failing_checks` (Repair Lane step 4) can halt after one `rendered_review` round; stated limit (B K2).
- Q3: direct-mode gate runs never reach `emit` (`test-verify/SKILL.md` epilogue runs `run-dir` first, and `resolveHandoffPhaseDetailed` refuses `mode: direct`), so mini-blueprint walks get this bound once mini-blueprint-path (#816) makes their verify handoffs reach `emit`; recorded as an agent finding in that chart's intake (C 1, B K1). Rejected: B's count over the `site-review.json` chain, since a refusal must follow judging and no script runs after judging in direct mode, and a count before judging halts a defect the last repair fixed. Standing dissent: B prefers the chain count (B K1 a).

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

How the lines apply here: criteria 1 to 3 are mechanical and proven with hand-written findings at the `gate-repairs.ts emit` and `batch-lane.ts repair` boundary, as `upstream-findings-to-operator` did, plus `bun run test:sanctions-register` for the register load. Criterion 4 changes model-facing instructions: which cause a finding belongs to, whether a new finding matches a sanctioned cause, which action is the main one and whether a defect is cosmetic are the reviewer's choices, recorded in `site-review.json` (cause id, summary, producer reason). Their record takes function checks only (criterion 1); the choices stay unproven in this leaf. The committed recordings under `.claude/hooks/tests/fixtures/finished-site-review/recordings/` hold findings in the old per-route shape; replay assertions that depend on that shape are outdated expectations under this decision and are deleted with that reason, never hand-patched, and site-review-rerecord-by-unit re-records them. No paid call in this leaf.

## Leaf architecture

Owned: `finished-site-review.md` Steps 2, 3 and 4 and its `coverage_basis` line; `gate-repairs.ts` `emit` (`mapFindings`, `checkFinding` for `kind: rendered_review` only, since `emit` also serves `failing_checks` and `content-verify`, B W3, C 2; the `site-review:` token, which becomes a cause token; loading the register and matching `rule_id` = review id, `scope` = cause id, the new register consumer that replaces the model-applied sanctions step for this review, B W4, C 1); one exported judgment list that `emit` reads and Step 2 cites (B W3, C 3); cases in `finished-site-review.test.ts`, `gate-repairs-adapter.test.ts` and `test-verify/test/operator-dispositions.test.ts` (its fixture gains `cause` and `routes[]`, C 2).

Interfaces: a finding in `site-review.json` is `cause`, `judgment`, `producer`, `summary`, `routes[]`, `evidence`, with `cause` a readable slug; `site-review.json` `routes` keeps one entry per manifest route, judged or carried. After Step 4 binding, `findings.json` entries stay per unit (`unit_id`, `path`, `kind`, `items`, passthrough keys) and add `cause`, `judgment` and the cause's `routes[]` bound to that unit; each item string names its cause and routes, so `batch-lane.ts repair`, which merges same producer, unit and kind entries by joining items and keeps the first entry's scalar fields, loses nothing (B W2). The envelope and `repairs-envelope.ts` are unchanged: dispositions stay per bound unit, and the once-per-cause line is printed by `emit` (B W1).

Changed state and consumers: unit binding stays where Step 4 has it (render-coverage "Page-unit derivation" through the assembly manifest, plus the composition and writer manifests). `gate-repairs.ts` reads no `.page-map.json`. `batch-lane.ts repair` and `advance-phase.ts` `checkGateRule` print one disposition line per entry as today, now one per bound unit instead of one per route. Other sanction consumers (`verify-composition-coverage.js`, `test-audit-design-impeccable`) keep exact `rule_id` and `scope` matching, and `sanctions.md` "hand-written only" is unchanged. `test-verify/SKILL.md` "Step 3: Apply Sanctions" no longer applies to this review's findings.

Open for the plan: how `emit` locates the register (an argument or the project root), how its printed once-per-cause block reaches the gate log the operator reads, and the `authority` placeholder text.

Exclusions: capture, sample and carry (review-capture-by-unit); round counting (repair-round-bound); answers that change a fact are repairs in its owning source (one-home-per-fact chart); the positional `images[i]` read (Off route).
