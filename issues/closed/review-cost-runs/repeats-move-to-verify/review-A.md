# Review A: repeats-move-to-verify (check.review, 2026-11-20)

- Base: `c3a9d037044af255f02cc7c906550208203c0798`.
- Reviewed head: `b491a0e976`. The tree is the same as the verified `506cd3eb7`.
- Verdict: **fix**.

## Evidence read

- Diff of `content-writing-coverage.md`, `lanes/website.md`, `capture-website.ts` `plantRepeat`, `website-rewrite.test.ts` and the `client-voice-spine.test.ts` stage 6 (c2).
- The three recordings, read below.
- Proofs in `implementation/report.md`:
  - `check final-spine-rewrite-2: 0`, 208 pass on `506cd3eb7`, run after the last test change (`19d2fd7d3`).
  - `akrogon verify` green on `506cd3eb7`.

### Criterion 1 (verify/website)

- `verify/website/01-verify/transcript-child.jsonl` runs `find-repeated-passages.ts .spec/.../manifest.yaml`.
- `verify-log.md` `## Cross-page repeats` records `{"candidates":[]}`, exit 0, "No candidates to judge".
- The case passes. No candidate means no choice to read (plan L1).

### Criterion 2 (review/website)

- `review/website/01-review` reads the six target pages in two `cat` calls and calls no repeat CLI. A full run has no outside page.
- Each page's Edit calls sit in one assistant message. One message carries summit, services, new-patients and contact, and no page's edits are split across messages.
- In `log.md`, every repeat row (16-34) names a keep section on the same page. No cross-page repeat was removed.

### Criterion 3 (website/rewrite)

- `06-review` runs `find-repeated-passages.ts $D/manifest.yaml --units sports-injury,summit`.
- The review log row cuts the private-room sentence: "find-repeated-passages flagged it, and it stays on service-pages/pelvic-floor.md".
- r4 and r5 pass.

### Tests

- The c2 correction (`19d2fd7d3`) cites the real store and before.json hashes.
- It matches the documented supersede rule in `.claude/workflow/orchestrator/parallel.md:114`: "a page whose recorded hash did not match its pre-review hash ... still reads `pending`".
- It is a mechanical check, not a model-choice proxy.

### Count audit

- Six `check-capture-*` logs and six count lines. `issues/timings.jsonl` holds a start and end row for each of the six names.
- grants[0]: review 1 of 2, verify 1 of 2, rewrite 2 of 2. grants[1]: rewrite 2 of 2. No overrun.

### Docs

- `parallel.md:114` already describes the supersede behavior c2 now expects.
- No other documented behavior changed, apart from N1.

## Findings

### F1 (Fix): the verify step points the model at a manifest path the evidence script cannot read

- **Realistic source:** the recorded verify session `review/website/02-verify/transcript-child.jsonl`.
  - Following `content-writing-coverage.md` ("with the manifest resolved as below", which says `inputs.manifest_path` or `<inputs.output_path>/manifest.yaml`), the model ran `find-repeated-passages.ts /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/manifest.yaml`.
  - The script returned `cannot read /.spec/...: ENOENT` and `exit=2`.
  - The model retried with the repo-relative path. Its `verify-log.md` says: "The script does not resolve the leading-`/` repo path form, so the repo-relative path was passed".
- **Cause:** handoff paths use the leading-`/` repo form. `find-repeated-passages.ts` `readText` opens the argument as given.
- **Consequence today:** the same doc maps exit 2 to a `HALT:` outcome. A verify that follows the text halts content-writing-verify on a correct site, or spends a retry as this recording did. One of the two recorded verify sessions hit it.
- **Criterion hit:** criterion 1 (verify runs the evidence script on the writer manifest).
- **Repair:** in `content-writing-coverage.md`, pass the resolved manifest path repo-relative, without the leading `/`. One line. The website lane's `--units` call already uses a relative `$D`, and neither review session hit the error.
- **Proof on repair:** the stage 6 replay stays green. The rerun trigger for verify/website is the subroutine text, but the recording replays with no prompt hash, so no re-record is required for this one-line path clarification. The repair seat decides under the recorded-output rule.

## Nits

- **N1.** `write-review-copy/SKILL.md:121,124` (Step 4) still says batches carry passages forward "so repeats across batches are still caught" and that a repeat "on a sibling page is a concrete defect".
  - `lanes/website.md` step 4 says it takes precedence over Step 4's repeat rule, and the recorded website reviews followed the lane.
  - Deferred because no recorded session shows harm.
  - It becomes a Fix if a recorded website session removes a cross-page repeat on a full run.
- **N2.** In pass 1, the capture-verify count line was written after its launch. The report records it, and the count still matches.
- **N3.** Verify's `violations` repair for a true cross-page repeat is not exercised by any recording. The brief states this as unproven.

## Operator actions

None.
