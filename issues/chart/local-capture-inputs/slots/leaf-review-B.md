# Leaf review B: local-capture-inputs-stamped

Slot B, 2026-11-20. Disagreements only. All runs were free and offline against the capture-inputs-stamped worktree at `f729db0d8a`, read-only, with scratch files discarded. Short paths: `F` = `.claude/hooks/tests/fixtures/client-voice-spine`, `CL` = `F/scripts/capture-local.ts`.

## Disagreements

### D1. The test needs an edit to `capture-local.ts`, which is not an owned surface

- Evidence: `localPrepHandoff` (`CL:287`) and `localRewritePrepHandoff` (`CL:313`) are not exported. The file's only exports are `failureDir`, the fixture constants and `writeRecording`. design.md Leaf architecture says "export the two builders" under Open for the plan, but its Owned line lists only the wireframes, the README and the test, and its Excluded line names "`capture-local.ts` behavior".
- Consequence: criterion 1 ("as `capture-local.ts` builds them") cannot pass within the owned surfaces.
- Change in design.md Owned line: add "`.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-local.ts`, exports of the two prep handoff builders only".

### D2. Criterion 1: the red run cannot be observed as written

- Evidence: same as D1. With only the test in place and no export, the test fails at import, not in `readWireframes`.
- Change in brief.md criterion 1: "With the exports and the test in place and `local/inputs/wireframes` still as on the base commit, the same run exits 1 in `carry-wireframe-briefs.ts`."

### D3. Nothing checks the two local deltas before the paid capture

- Evidence 1: the rewrite set already holds `areas-served` on the location page with a non-empty brief, "Name the nearby towns patients come from." (`F/website/inputs/rewrite/wireframes/wireframes/briefs/location.yaml`, section `areas-served`). A plain copy of the rewrite set passes the location half of criterion 2 with no local delta.
- Evidence 2: Step 5b item 1 makes a unit area-using only when prep's model reads a section brief as asking for local area content. design.md Current interpretation says the test never checks brief wording, which is right. That leaves the wording unread by anyone until S4.
- Consequence: a brief that does not read as area content gives a service page no `area_facts`. The next grant is one capture of at most 7 sessions, and it would be spent again.
- Change: add to brief.md criterion 2, as a model-choice reading and not a test: "The reviewing seat reads the `local-context` brief of each service page and the `areas-served` brief of the location page and records whether each asks for local area content from the page's assigned area facts."

### D4. Criterion 3 names the wrong proof

- Evidence: "the rewrite case's committed inputs and recordings are unchanged by this leaf" is a fact about the diff. A test file cannot show it.
- Change in brief.md criterion 3: "Proof: the leaf's diff touches no path under `F/website/` or `F/local/recording/`, and capture-inputs-stamped's prep-step test passes at head."

### D5. readiness.yaml: the new set's buildability rests only on a proof's `limits`

- Evidence: proof 1 `limits` says it "does not show which deltas the new local set needs". Criteria 1 and 2 rest on the reader accepting a `local-context` section added to the rewrite set shape.
- I ran that today. Prototype: a copy of `F/website/inputs/rewrite/wireframes` with `local-context` added after `what-to-expect` in `wireframes/service.md`, `wireframes/briefs/service.yaml`, the three page briefs under `wireframes/briefs/service/services/` and `_section-source-map/service.yaml` (source kind `client_fact`, ref `facts/local.md`).
  - `read-wireframes.ts --route <r>` exits 0 for all six routes. The three service routes list `hero, service-intro, what-to-expect, local-context, faq, cta`.
  - `carry-wireframe-briefs.ts` over a copy of the recorded S4 specs (`F/local/recording/snapshots/s4/unit-specs`), with the rewrite page plan and meta mapping, exits 0 in create mode and with `sports-injury` selected. Each service spec then holds a `local-context` brief.
  - `carry-page-reviews.ts` (Step 5d) exits 0 with no `google-reviews-by-page.md` record.
- One trap found in the same run: with `local-context` left out of one page brief (`pelvic-floor.yaml`), `read-wireframes.ts` and `carry-wireframe-briefs.ts` still exit 0. Only criterion 2's per-page check catches a missed page brief, so it must stay per page.
- Change: add this run as a second proof entry in readiness.yaml (identity slot B, framework `f729db0d8a`, bun 1.4.5), and drop the quoted clause from proof 1 `limits`.

## Checked, no disagreement

- `blocked-by: capture-inputs-stamped` is right. The leaf reads that leaf's rewrite wireframe set, its `prepHandoff` rooting and its test file.
- Page plan, IA and meta mapping need no local copy. `map-unit-types.ts` on the rewrite plan exits 0 and prints unit ids `homepage, sports-injury, pelvic-floor, post-surgical-rehab, summit, contact`, the same names as the recorded S4 specs. S7's spec-name filter (`CL:553` `prepRewrite`) finds one `sports-injury` spec.
- S5 reads `website/inputs/writer-objective.md`, which is present on the producer head. S6's `AREA_SECTION` (`CL:130`) needs the ids `areas-served` and `local-context`, which the leaf keeps.
- SAB off route is right. The grant's stop_line forbids `--case sab`.
