# Review A: producer-defect-stop

Base `43ce708ff3` (AKROGON_BASE, includes merged `finding-producer`); reviewed head `058121ea44`. Diff: `coverage.md` +3 lines, `repair-rule-text.test.ts` +20 (criterion 11).

## Done-criterion 1 (the only criterion)

"Coverage.md states the branch by artifact, the HALT carrying finding lines and producing operation, and the rerun after repair, and names no new HALT code." Read against `halt.md ## Producer-Defect HALT` and `common-boilerplate.md#halt-protocol`:

- Branch by artifact: the paragraph reads the finding line's last field, never the running skill's name; `dev-build-astro` explicitly routes to its own component-build operation (B R6 semantics).
- HALT: `HALT: BLOCKING_ERROR: producer <producer>: <finding lines verbatim>` carries the producing operation and the lines. `BLOCKING_ERROR` is an existing code in the HALT Protocol, so the "no new HALT code" lock holds; Buffalo's `PRODUCER_DEFECT` was deliberately not ported (plan D3, recorded in report.md). The producer-defect section of `halt.md` applies to every HALT, so Step 2's producer re-dispatch is reached without any code registered for it.
- Rerun after repair: "rerun this coverage operation before saving the approved revision"; the save already requires a zero-finding pass, so a skipped rerun cannot reach `approved-page-data.js save`.
- Worker-side repair rule intact: `dev-extract-batch` findings stay under `#halt-protocol` (round bound, `HALT: INCOMPLETE` exhaustion); the new branch only fires when the four repair conditions can't all hold for the finding's artifact.

## Test and proof evidence

- Criterion 11 pins only text that runs literally (branch token, code, producer slot, rerun phrase, `PRODUCER_DEFECT` negative); semantics are the criterion's own reviewing-seat reading. Shown red at `7c3b73d3c` (`Step 4 missing "dev-extract-batch"`, log kept), green at `058121ea44` (19/19, log `check-coverage-producer-routing-1795232531385-2664714.log`).
- `akrogon verify` on `058121ea44`: green, receipt 33492dd6-adaa-48c5-af7b-54dac8c2e5bd.
- `Test-Change:` trailer present on the test commit, correctly citing added case + no expectation change.
- Design exclusions respected: no command-line hunk (checker-command's), no `REPAIR_OWNERS` row, no `fidelity-gate.md`, no new HALT code, no other file touched.

## Doc check

The paragraph self-describes the changed behavior; no index or AREA.md pointers name this paragraph. `halt.md` and `common-boilerplate.md` need no edits (protocol unchanged). No documented behavior elsewhere changed.

## Nits

- **N1 — mixed-run ordering unspecified.** A checker run can print `dev-extract-batch` findings and `design-create-compositions` findings together; the text doesn't say whether the HALT fires immediately (deferring data repairs to the post-repair rerun) or after data repairs. Consequence today: none — either order reaches the same state, bounded by the 2-round rule. Promotes to a Fix if a producer repair ever depends on data defects being repaired first.
- **N2 — `producer <producer>` placeholder form.** Other codes use `HALT: CODE: <detail>`; embedding the label as a mid-detail placeholder is slightly nonstandard but unambiguous and carries no wrong token. Cosmetic.

## Verdict: nits

The criterion's four parts each hold under the reviewing-seat reading; literal pins green; verify green; exclusions kept. Requesting `merge`.
