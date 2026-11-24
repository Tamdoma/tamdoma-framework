# Leaf review B: review-by-template drafts

Slot B, 2026-11-22, main at 154753429c. `S` = `.claude/skills`, `T` = Buffalo `.spec/workspaces/website/logs/testing/test-verify`. B ran the Buffalo checks. Code facts come from readers with path and line, and B spot-checked the lines cited here.

## render-coverage-inline-html

none

## review-capture-by-unit

- V1. Criterion 1 cannot pass on its majority-order clause. "Smallest member set showing every section name" does not pick a majority-order member. In `T/site-review-e340a1b9/capture`, the only capture where 18 of 29 share an order, the smallest set for `[...service_location].astro` is one member. Nine members qualify, none has the majority order, and path order picks `/ants`, the same page option a picks. In the latest capture the pick is `/ants` plus `/fleas`, neither in the majority (12 of 29). Fix: add "plus one member with the page file's most common section order" to the binding rule (the fork's reason for b depends on it), or drop the clause.
- V2. Criterion 1's pair clause is not provable on the Buffalo fixture. `.page-map.json` `template` is `src/layouts/BaseLayout.astro` on all 134 entries, so the composition template is not in the fixture's two inputs. No Buffalo page file serves several templates. Fix: add the composition maps to the fixture inputs and prove the pair rule on a kit case.
- V3. Criterion 1 must name its capture. Only `site-review-e340a1b9` holds both the 18 of 29 order and the schools break. `site-review-3758b46d` has the break with a 12 of 29 majority. The seven later captures have no action outside the viewport.
- V4. Criterion 3 is outside the stated ownership. `EXPR_STRUCTURE` is a private const in `S/_shared/libraries/page-measure.mjs`, evaluated only inside the unexported `measureOnce`. That function always runs the focus walk, reduced motion and the JS-off reload. Only a null `pngPath` skips anything. `first_screen` comes only from `routeScrollEvidence` through the `afterScreenshot` hook of the same call. The brief limits the `page-measure.mjs` change to "the site-capture screenshot path". Fix: own a light entry point exported from `page-measure.mjs`.
- V5. Criteria 2 and 5 lose their only source when criterion 6 lands. `priorPass` in `site-capture.ts` finds the previous capture through the store record (`StoredCapture.dir`, then `site-review.json` beside it). Each gate run writes to its own `--out` (`run-site-capture.ts`, `gateRunDir`). "Open for the plan" does not list where the previous manifest and review are found. Add it, from product state.
- V6. Wrong facts in the design. `S/_shared/libraries/route-verdicts/route-verdicts.test.ts` has no site-capture assertion to delete. `run-site-capture.ts` has no `dependsOn` symbol. It passes `designInputs`, and the capture-code list is in `site-capture.ts` at the `openRouteVerdicts` call.
- V7. Landing order. This leaf has no `blocked-by` and lands first. Step 2 of `finished-site-review.md`, owned by the next leaf, still tells the model to judge every manifest route, and unselected routes will have no capture. Fix: land the two leaves together, or let this leaf change the one Step 2 sentence.

## review-findings-by-cause

- W1. Criterion 3 "one disposition with its page count" contradicts the design line "entries stay per unit after Step 4 binding" and the code.
  - `mapFindings` in `S/_shared/scripts/gate-repairs.ts` pushes one `operator_dispositions` entry per finding, and `checkFinding` needs `unit_id`, `kind`, `path` and `items` on each.
  - `repairs-envelope.ts` keeps only `{unit_id, judgment}`, so a page count does not survive the parser.
  - `batch-lane.ts repair` and `checkGateRule` `accept()` in `advance-phase.ts` print one line per entry. Neither `repairs-envelope.ts` nor `advance-phase.ts` is owned.
  - Fix: one disposition per bound unit in the envelope, and the once-per-cause line with its page count printed by the review. Or own the envelope parser and state the new shape.
- W2. Criterion 2 holds for one cause only. `batch-lane.ts repair` merges same producer, unit and kind entries by joining `repair.items`, and "the merged unit keeps the first occurrence's scalar fields". Two causes on one unit lose the second cause's `cause` and `routes`. Fix: carry cause and routes inside `items`, or own the merge.
- W3. Criterion 1 needs scope and a source. `emit` is shared: `ROUTE_KINDS` also serves `failing_checks` and `content-verify` (`write-satellite-content/scripts/verify-network.ts`). The `cause`, `routes[]` and judgment checks must apply to `kind: rendered_review` only. `gate-repairs.ts` has no judgment handling today and no script reads the Step 2 table. The leaf must name the one list both the doc and `emit` read, and say whether `routes[]` replaces the `items` strings.
- W4. Wrong fact: "the review's sanction resolution" is not code. `matchSanction` is called only by the register's own CLI and by `verify-composition-coverage.js`. The review applies sanctions through model prose (`finished-site-review.md` Step 4, `test-verify/SKILL.md` "Step 3: Apply Sanctions"). Criterion 3 is proven at the `emit` boundary, so the leaf adds a new register consumer. Name that script as owned. The open item covers only the two print lines.
- W5. No owner for two binding parts. "Accepted misses, written into `unproven`" sits in Step 3, which this leaf owns, and criterion 4 does not list it. "One field list that the doc and the script both read" needs Step 2 to cite the list review-capture-by-unit exports. Add both to criterion 4.
- W6. Missing order with repair-round-bound. Both leaves change `repair` in `batch-lane.ts` and neither is `blocked-by` the other.

## repair-round-bound

- X1. Criteria 1 to 4 can pass while the loop #829 reported stays unbounded.
  - Buffalo's nine reviews never reached `batch-lane.ts repair`. No `T/site-review-*` folder holds a `findings.json` or `repairs.json`. Reviews 1 and 2 had 284 and 279 of 347 findings on `producer: dev-build-astro`, which is not a batch producer.
  - On main, `parallel.md` Repair Lane "Exits by cause" sends a shared project file to `dev-build-astro` `apply-change`, then rebuild and rerun. A data cause goes to the writer or extraction path. Neither calls `repair`.
  - Fix: count failed gate runs per unit and kind where every exit passes, from the gate records `checkGateRule` already reads. Or add a criterion for the `apply-change` exit, and state as a limit that a walk whose review emits no envelope is not counted.
- X2. Criterion 3 depends on state outside the ownership. `phase_entered_at` lives in the workspace `orchestrator/state.md` frontmatter (`.claude/hooks/infrastructure/phase-actor.ts`). No script under `S/_shared/scripts/` reads it. The envelope has a `gate_handoff_id` and no time field (low). The leaf must name the time source for each earlier envelope.
- X3. A round can be lost. `frozenAbs` is `<gate id>.<basename>` written with `copyFileSync`. Gate ids are written by the parent and nothing checks them unique (`validate-handoff-schema.ts` checks shape only). A rerun under the same id overwrites the earlier frozen file. Add a criterion or a refusal.

## site-review-rerecord-by-unit

- Y1. "Driver unchanged" contradicts the brief. `.claude/hooks/tests/fixtures/finished-site-review/scripts/capture.ts` runs one session per call (`SITE_REVIEW_CASE`), deletes the lane and recording folders, uses the constant handoff id `fsr-test-verify`, and never mentions `reused` or `prior_review`. The carry round needs a driver change.
- Y2. The fixture has no family. The driver writes six page files with one route each (`SLUGS`, `STATUS_PAGES`) and page-map rows with `sources: []`. Under review-capture-by-unit every page is custom, so criterion 2 proves nothing about sampling. Fix: own a kit page file with two or more routes and real `sources`.
- Y3. `grants: []` gives the operator nothing to approve. The replaced draft (`issues/chart/browser-gate-cost/slots/leaf-drafts/site-review-rerecord/site-review-rerecord/readiness.yaml`) carries a pending grant with principal, operations, bounds (5 sessions, 10 launches) and a stop line. This draft adds a third session and states no bounds.
- Y4. No owner withdraws the replaced browser-gate-cost draft and its N1 row (low).
