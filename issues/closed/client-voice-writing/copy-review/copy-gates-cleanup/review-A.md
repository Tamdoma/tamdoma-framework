# Review A: copy-gates-cleanup

- Base: `e8b66d89ce39562fb855543292d026f2d3cce298`
- Reviewed head: `decf72b5593994aa3ed1cdd4ed8691d5f6258fae` (15 commits, 152 files)
- Verdict: **nits**

## Evidence

The head commit `decf72b55` is a trailer-only empty commit on `a7a637359`. The implement run on `a7a637359` is reused for the checks, because the code is the same (see report.md):

- parity, contracts, test and test_changed: exit 0.
- selftest: 3377 pass, 1 todo (stage 3, still blocked on local-area-facts), 0 fail.
- Spine file: 103 pass.

Fresh in this review, on head:
- C1 grep (plan.md:247): every hit is a recorded transcript (`*.jsonl` or a `recordings/` dir). The other hits are 2 journey-audit files that use "audience language" as plain words: `build-relatability.md:37` and `relatability.md:20`. No live reference remains.
- Retired items:
  - Depth floors: no hits in write-content, test-verify or test-audit-deliverable.
  - Methodology-word check: no hits in those three skills. The two remaining "methodology" lines are unrelated.
  - `rules: []`: hits only in the vendored `dev-render-satellite` renderer code.
- `test-audit-deliverable/libraries/rules/writing.md` has no page-copy mechanics. Unit Completeness (:43) and Manifest Required (:87) are kept (C5).
- Stage 6 (`client-voice-spine.test.ts:1246`) has no `test.todo`. Tests (a) and (b) run the real CLI in a temp root. (c) replays the recording, checks the tier, and checks the Bash call to `check-writing-pages.ts` with `"findings":[]`. (d) checks the pin. `meta.json` records `source_revision` dc9ac57, and only the recording and the test changed after it, so no prompt changed.
- One script runs in both places: `content-writing-coverage.md:50` runs `check-writing-pages.ts`, and the spine runs the same file.
- Doc pages:
  - `content-writing-coverage.md` matches the script: exit 0/1/2 and the check names `authoring-label-leak`, `structure`, `section-missing` and `proper-noun-source`.
  - The three blueprints run finalize, then review, then verify. PCC rows -007/-031/-008 chain in that order.
  - `parallel.md:193` no longer names the retired phase.
- No `AREA.md` is in the diff.
- Design exclusions are respected. The diff does not touch `extract-unit-specs.md:200-226`, `units/service-page.md:184-198`, `units/legal-page.md`, the writer briefs, the title sentence or the review phase.

## Fixes

None.

## Nits

- N1: test-verify still enforces a 160-character cap on meta descriptions (`meta-content-coverage.md:76`, `test-meta-content-coverage-cases.ts:156`). That check runs on the default and render routes against the rendered site, not on the `writing` route.
  - Deferred because plan D4 scopes the 160 failure to test-content-quality, and criterion 2 names only content-writing-verify.
  - Would become a Fix: evidence that the brief's deleted list meant every 160 cap, or a real render run that halts on a description the writing gate now passes.
- N2: The repairs paragraph in `content-writing-coverage.md` says to read `inputs.manifest_path` when it is declared and otherwise derive it from `output_path`. The script does not derive it. It exits 2 when `manifest_path` is missing (report L7).
  - Deferred because LBW, NBW and ECOM always write through write-batch, and write-batch handoffs verify `manifest_path` (`parallel.md:165-169`). The recorded gate points `phase_handoff_path` at the batch handoff.
  - Would become a Fix: a real content-writing-verify gate whose write handoff has no `manifest_path`.
- N3: Spine (c) checks the parent reply with `/^PASS\b/m`, which matches PASS on any line. The real recording opens with a sentence and puts PASS in a code block, so this change has a real source. The `## Final Verdict\s+PASS` match on `verify-log.md` stays the strict check.
  - Would become a Fix: a recorded reply that says FAIL but has a line starting with PASS.
- N4: The three `KNOWN_RUNNER_KEY_DEFECTS` rows for `check-writing-pages.ts` add entries to a list of known false flags instead of fixing the detector.
  - `manifest_path` and `output_path` are read from the write handoff, not from the gate handoff.
  - `proper_noun_evidence_path` is already declared required by `proper-noun-consistency.md` on the same `writing` route.
  - Deferred because the list is an established mechanism and the stale-entry check keeps it honest.
  - Would become a Fix: a gate handoff that passes schema validation and then exits 2 in the script.
- N5: The recorded run's parent flagged a homepage self-pay price that contradicts the business records (report L6). Checking claims against records is the review step's job (copy-review-step). By design this verify gate does not test prices, so this leaf does not own it.
  - Would become a Fix: a decision that content-writing-verify must check prices against records.
- The report's own Nits stand: the `skill-dependencies.yaml:158` Wiebe prose and the ECOM 4c gap.

## Done-criteria

| Criterion | Status | Proof |
|---|---|---|
| 1 retired names | met | C1 grep rerun on head |
| 2 verify checks | met | check-writing-pages tests 28 pass, proper-noun 8/8 (report) |
| 3 writing lanes | met | no humanizer or paragraph family, no `rules: []`, rule-consistency PASS (report) |
| 4 phase lists and receipts | met | 66 pass, contracts ok (report) |
| 5 audit-deliverable | met | grep empty, missing page still fails (report, writing.md read) |
| 6 stage 6 | met | spine stage 6 (a)-(d) green, stand-in gone |
