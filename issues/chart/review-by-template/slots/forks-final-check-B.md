# Final-shape check B: forks review-unit, findings-and-exit, inline-html

Slot B, 2026-11-22, main at 154753429c. Six conflicts (C1 to C6) and one low-confidence item (C7). inline-html: none (B ran `node-html-parser` on the three named cases and each passes).

- C1. review-unit Q1 b against itself. The sample tie-break needs "members already judged whose render is unchanged". The render key is tile hashes plus measured fields (Q3 b), and tiles exist only for looked-at pages. Q1 b gives every other route a 360 measurement with no screenshots. So the script must know the render key before it has picked who gets a full capture. Fix: fully capture the previously judged members first, then pick. Or break ties on the unchanged light measurement and confirm the key after capture.

- C2. findings-and-exit Q1 a against code on main. "`gate-repairs.ts` fans a cause out to repair units by script through `.page-map.json`" cannot be built from the page map alone.
  - `emitRepairs(findingsArg, repairsArg)` receives two file paths, no handoff and no project root. `mapFindings` requires `unit_id` already on each finding.
  - The unit comes from the assembly manifest, not the page map: `render-coverage.md` "Page-unit derivation" resolves the phase handoff's manifest, matches the page-map entry's `src/pages/` source to the manifest unit's `path`, and says the page map's `unit_id` is not matched. `spec_path` and `producer_output_dir` also come from manifests (`finished-site-review.md` Step 4).
  - Fix: name the manifest inputs the fan-out script reads, or keep unit binding where Step 4 has it and fan out only `routes[]`.

- C3. findings-and-exit Q3 d against the bound it enforces and against Repair Lane on main.
  - The bound is "2 repair rounds per check per artifact" (`S/_shared/common-boilerplate.md`, halt protocol). The pick counts "the unit's earlier repair rounds for that phase", which drops "per check".
  - `parallel.md` Repair Lane step 4 already sends two `repair` calls for one unit inside one round: a unit carrying both `failing_checks` and `rendered_review` is dispatched for the first, rebuilt, rerun, then dispatched for the second. A per-unit count of 2 is used up by that one round.
  - The render gate runs six subroutines against the same unit, so a unit repaired once for render coverage and once for contrast is refused its first `rendered_review` repair.
  - Fix: count per repair kind (or per check) per unit.

- C4. Same pick, "for that phase" against code. `batch-lane.ts repair` names each frozen envelope `<gate id>.<basename>` in the receipt directory (`frozenAbs`, `gateReceiptDirs`). Nothing in the name or in `batch-lane.ts` knows when the phase was entered. The receipt directory is the gate's log directory, and it keeps earlier walks' files: Buffalo `T/` still holds older run folders and a `repairs.json` beside this walk's. Counted as written, a later walk that re-enters the phase is refused on its first round. That is Buffalo's own case, a client-review walk after the original build. Fix: bound the count by `phase_entered_at`, which `checkGateRule` in `advance-phase.ts` already reads.

- C5. findings-and-exit Q2 a against code on main. The paste-ready entry is listed as `rule_id`, `scope`, `date`, blank `justification`.
  - `REQUIRED_FIELDS` in `sanctions-register/index.js` is `rule_id`, `scope`, `authority`, `justification`, `date`, each a non-empty string. `authority` is missing from the printed entry.
  - A pasted blank `justification` makes `loadSanctions` throw `SANCTIONS_REGISTER_INVALID`. That halts every consumer of the register, the build gate `verify-composition-coverage.js` included, until the operator fills it.
  - Fix: print `authority`, and print the entry as a comment block or with a placeholder the operator must replace before it is valid YAML data.

- C6. findings-and-exit Q1 a against Q2 a. Cause ids stay stable only through "the previous review's cause list". A sanction is scoped to a cause id and outlives that list. When the previous `site-review.json` is not found (a new walk, a changed log directory), the reviewer mints a new id. The answered decision is then raised again and the sanction prints as unused. That breaks the chart outcome "never re-raises an answered decision". A sanction entry has no summary field (`sanctions.md`), so the reviewer cannot recognise the cause from the register alone. Fix: the reviewer's cause list is the previous review's causes plus the sanctioned cause ids, and the cause id is a readable slug.

- C7 (low). Lock #804 "at least one page per template" against Q1 b's unit. The unit is the page file. `checkCompositionParity` in `composition-checks.js` has a branch for one route file serving several template families. If one family's sections are a subset of another's, the smallest set can skip that family entirely. Fix: at least one look per page file and composition template pair. No Buffalo page file has this shape.

Not conflicts, for the leaf designs: every `layout_shape` in the latest Buffalo capture is `block` at both widths, so "every section shape" means every section name there and still gives 24 looks at 360 only. `node-html-parser` drops the rest of a string after a `<` directly followed by a letter with no closing `>` ("a<b then text" becomes "a").
