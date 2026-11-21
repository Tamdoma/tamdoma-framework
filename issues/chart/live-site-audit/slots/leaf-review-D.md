# Leaf review, slot D

2026-11-21. Disagreements only, read as the implementer of audit-plan (L1), audit-evidence (L2) and audit-blueprint (L3). No draft or repository file edited, no paid call. Local checks ran with `bun -e`, `jq` and `grep` from the repo root and wrote nothing. Paths are relative to the framework repo root.

Tiers: T1 committed file or draft read or run today. T5 my reasoning.

Nine points. V1 stops the first real pull. V2 to V4 make a done-criterion unmeetable as written. V5 to V7 are promises with no owner. V8 and V9 are small.

## V1. L1 criterion 5, L3 pull: a cap of count times unit price skips the last task

- T1: `runTask` in `integrations/dataforseo/shared.ts` skips a task when `charged() + highest > maxCost`, then throws `DataforseoMaxCostError`.
- T1, computed today: the Buffalo plan has 39 `serp` tasks. 38 additions of 0.002 plus 0.002 give 0.07800000000000006. The cap 39 × 0.002 is 0.078. The comparison is true, so task 39 is skipped. The same happens at 13 and 26 tasks.
- T1: contracts Taken 1 says "one `--max-cost` per paid command from the skill's `data/settings.yaml`". The drafts turn that into a computed product (`layout.md`, L1 criterion 5).

Consequence: every real pull stops on its last `serp` task after the operator approved it. L3 criterion 2 cannot pass on the Buffalo plan, because the first pull throws before the second pass.

What removes it: follow Taken 1 as written. `data/settings.yaml` holds one fixed cap per command with its source line, as `arch-research-keywords` does with `max_cost_usd_per_call`. The plan prints the expected spend (count times unit price) beside the cap.

## V2. L1 criterion 1: the committed keyword run is not in the real run-folder layout

- T1: the fixture keeps `phrases.yaml` and `plan.yaml` in `.claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/run/` and the manifests in `.claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/answers/`.
- T1: a real run keeps both in one folder. `arch-research-keywords/subroutines/output/write-phrases.md` passes `--answers <run>/answers --out <run>`.
- T1: L1's design reads `language_code` from "the keyword run's `answers/manifest-*.json`" and takes one `--keyword-run <dir>`.

Consequence: no single path satisfies criterion 1 on the fixture. `buffalo/` has no `phrases.yaml` and `buffalo/run/` has no `answers/`. An implementer who makes the script accept the fixture's shape builds a reader that fails on real runs.

What removes it: the design states the real layout, and the criterion says the proof assembles a run folder from the fixture's `run/` files and `answers/` folder.

## V3. L1 criterion 1 and design: "accepted by the input checks without any dispatch" has no reachable entry

- T1: `shared.ts` exports no validate-only function. The field allowlists are private constants in `commands/serp.ts` and `commands/business-info.ts`. The checks run only inside `runPaidBatch`, which then dispatches.
- T1: the L1 design says "`setDataforseoRuntimeForTests` is not needed here because no command is dispatched (input checks only)".

Consequence: the implementer copies the allowlists into a test, which drifts from the commands, or edits `integrations/dataforseo/`, which the leaf does not own.

What removes it: the proof runs the two commands in process through `setDataforseoRuntimeForTests` with a stub transport, as `integrations/tests/dataforseo.test.ts` does through `runIntegrationCli`. The design drops the "not needed" sentence.

## V4. L1 to L2 interface: no rule ties an answer to its office or pack task

- T1: L2 criterion 1 replays the recordings "under their own task inputs". The three office recordings were sent with a name keyword and `location_name`, not `place_id:<id>`.
- T1, checked with jq: each recording's first item carries the same `place_id` as the fixture `gbp-profiles.yaml` office.
- T1: `layout.md` lists `plan.json` offices and pack tasks and says L2 reads answers through manifests. It names no join.

Consequence: an implementer who ties a `business-info` answer to its office by the task keyword `place_id:<id>`, or by the fingerprint of `tasks/business-info.json`, passes synthetic tests and cannot meet criterion 1.

What removes it, written once in the shared layout block:

- A `business-info` answer belongs to the office whose `place_id` equals the answer item's `place_id`.
- A `serp` answer belongs to the pack task whose term and `location_code` equal the manifest row's `task.keyword` and `task.location_code`.

## V5. Contracts Taken 9, point (a): the `MISSING_BUSINESS_DATA` halt has no home

- T1: Taken 9 keeps Q9, and Q9 (a) says a missing `facts/gbp-profiles.yaml` halts via `MISSING_BUSINESS_DATA`.
- T1: `.claude/workflow/orchestrator/halt.md` section "Missing Business Records" has a recovery line for `MISSING_BUSINESS_DATA: facts/gbp-profiles.yaml`.
- T1: no draft brief, design or readiness file names that code outside the copied binding block. L1 criterion 4 says only "halts naming the cause".

Consequence: a project without the record gets a script error. The orchestrator never offers the existing create-only record route.

What removes it: L1's halt names the missing record path, and L3 gains one criterion that the setup route returns `MISSING_BUSINESS_DATA: facts/gbp-profiles.yaml` for it.

## V6. Contracts Taken 4: "JS-shell pages are status rows" has no owner

- T1: L1 criterion 3 covers a 403 and a redirect. L2 criterion 4 gives "a page with HTML" its title, heading and phrase rows. Neither names a JS shell.
- T5: a JS shell answers 200 with HTML and an empty root element.

Consequence: L2 writes "H1 absent" and "phrase not found word for word" for a page whose content only renders in a browser. The model turns those rows into false fixes.

What removes it: "is this a shell" has no single right answer, so the script states a literal fact. L2 criterion 4 adds the visible body text length to each page row, and L3's analysis subroutine tells the model to read it before citing a missing phrase.

## V7. Test registration: a script entry alone never runs, and L3 does not own `package.json`

- T1: `package.json` defines `test:audit-design-impeccable` as a script and also lists it in `framework:verify:rest-d`. A test runs in verification only through a stage list.
- T1: L1 owns "a `package.json` script entry". L2 adds files to it. Neither names a stage. L3 owns tests for criteria 1 to 4 and no `package.json` line.

Consequence: all three leaves' tests exist and `framework:verify` never runs them.

What removes it: L1's owned surfaces name the stage list it adds the entry to. L3's owned surfaces include the same entry.

## V8. L2 design open item points at the wrong place for record shapes

Low confidence on the pointer. I did not find the cited section's record list.

- T1: in the Buffalo business fixture, address and phone per office sit in `locations/<office>/info.md` as bullets ending in "(source: ...)". Phone and categories sit in `facts/gbp-profiles.yaml`. No record holds hours, website or payment.

Consequence: L2 criterion 5 lists six fields. On the only committed business fixture three of them can only print "no record", and two need a bullet reader the design does not mention.

What removes it: the design names `locations/<office>/info.md` and `facts/gbp-profiles.yaml` as the sources, and the criterion's proof uses a synthetic record for the fields the fixture lacks.

## V9. L2 design: "strip review content from any recording copied" conflicts with a hard limit

- T1: the hard limits say "recordings are re-recorded, never hand-patched".
- T1, checked with jq: the five recordings L2 uses hold no review, author or profile-name field.

Consequence: an implementer who follows the sentence edits a recording.

What removes it: delete the sentence. The proof reads the committed recordings in place.

## Checked and found sound

- `device` and `depth` are in the `serp` allowlist. `keyword`, `location_code` and `language_code` are in both.
- `Bordentown,New Jersey,United States` has two City codes in the committed list.
- The recorded pack has `rank_group` 1, 2 and 3 for Buffalo, Sanborn and Fox, with `is_paid` false.
- `scan-skill-shape.ts`, the section-shape scan, `skill-shape-contract.md` and `resolveGateTransition` exist as cited.
- The framework requires a flat `sitemap.xml` on built sites (`dev-build-astro/scripts/verify-sitemap.js`), so `<site>/sitemap.xml` is the right first read.
- The binding block and the run-folder layout are byte-identical in the three designs.
