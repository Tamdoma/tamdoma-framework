# Review A: rewrite-copy-review

Base 8f7d680b12 (AKROGON_BASE), reviewed head a6069248b0. Initial review, blind to B.

## Verdict: nits

No Fix. Every done-criterion has a passing proof on the reviewed tree, the configured check is green, and the docs match the design.

## Verification

- Product diff (`batch-size-fit.ts`, `batch-lane.ts`): `batchItems` exported, the sibling builder and refusal deleted, `rewriteItemsFor` calls `batchItems` after `selectUnits`. Matches design leaf architecture. Criterion 1 proof: batch-lane-rewrite tests 4 and 5.
- Criterion tests on the reviewed tree: 235 pass, 0 fail (implementation/check-final-affected-1794706225287-3151478.log, tree identical to a6069248b0, which only adds two trailer-only commits).
- `akrogon verify`: green, receipt 2faf6833 for tree 4668a499a1.
- Condition reds: six temporary fixture edits each turned their test red (check-u6-condition-reds-1794706183852-3149612.log).
- parallel.md review step against the live resolver, in a scratch consumer built from the recording (check-review-resolver-unit-ids-2-1794706384172-3172025.log): `handoff-resolver.ts draft write-review-copy --mode blueprint --phase content-writing-review --overlay <file>` exits 0, keeps `inputs.unit_ids` and `outputs.deliverable_dir`, fills `outputs.log_path`, and adds no `manifest_path`. `phase_handoff_path` comes back missing, as the doc says. `writer_brief_path` also came back missing there, because blueprint context loads only from workspace runtime state (`handoff-resolver.ts:1225`), which the scratch consumer lacks. All three website blueprints list `writer_brief_path` under `content-writing-review`, so the doc's claim holds on a real walk.
- Docs: lanes/website.md steps 1, 2, 4 and 5 carry the selection, comparison set, rewrite-not-delete, correction-2 sentence and kept-page row rule. parallel.md step 2 carries the skip, the overlay fields, the resolver command and the sync-status sentence. ecommerce principle 14 points to parallel.md. write-batch paragraph gone. No AREA.md in the diff.
- `apply-change.md:31` ("Selected-page rewrite procedure, steps 3-5") still matches, because the review sits inside step 2.
- Recordings: only `website/rewrite` and `review/website` changed under fixtures. Other cases untouched (stop_line).
- Grant count: 4 run-check capture logs (capture-rewrite, -2, -3, capture-review-website). Each has check_start and check_end in `issues/timings.jsonl`. Bounds 3 rewrite and 1 review, as widened by operator O1 and O3 in readiness.yaml. No overrun, no unexplained paid activity.

## Nits

- N1: brief.md criterion 4 still reads strict. Operator O3 loosened it (a kept line shared by two or more untouched pages passes), and that change lives only in readiness.yaml, plan.md implementation notes and website-rewrite r4/r5. Deferred because brief.md is the operator's, and the committed recording meets the strict wording (the reviewer removed the plant). It becomes a Fix if a re-record keeps a shared line and a reader judges it against brief.md alone.
- N2: the frontmatter description of `unit_ids` does not reach the reviewer (0 hits in both review child transcripts). The lane text and the handoff value carry the behavior, so nothing fails today. It becomes a Fix if a reviewer misreads `unit_ids` scope in a recording.
- N3: a capture's kept failure evidence is deleted by run-check's temp cleanup (run 2's evidence root was gone at once). This is tooling outside the leaf. The leaf worked around it with `env TMPDIR=` for runs 3 and 4. Recorded as a lesson below.

## Lessons recorded (akrogon learnings, left for the operator to commit)

- `/home/ivan/Work/infra/akrogon/learnings/LESSONS.md`: "run-check drops kept evidence (2026-11-15)", history `history/2026-11-15-run-check-tmpdir-drops-kept-evidence.md`.
- Same file: "paid driver step on model text (2026-11-15)", history `history/2026-11-15-paid-driver-step-on-model-text.md`.
- Both are judgment lessons, so no seed report.

No documented behavior outside the changed docs changed.
