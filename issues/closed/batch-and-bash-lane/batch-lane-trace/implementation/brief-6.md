# Brief 6: repair round 1 — bind logs and reports, fold nits, re-run live

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/batch-lane-trace`
Repairs: review-B F1 (C4 binding gap); folds review-B N2 and review-A N2/N3 (same files, comment/trivial only)
Leaves: review-A N1/N4/N5 and review-B N1/N3/N4 unchanged (contract discussion, latent checker idea, lesson authorship)

## 1. Goal

Close the C4 binding gap (plan D7, brief-2/3 contracts): the trace receipt's `artifact_sha256` must cover worker logs, gate logs, all gate reports and the clean/rerun gate handoffs, with loud failures on missing artifacts and byte-identical hashing to the checker. Then re-run the live trace at the repaired HEAD to green.

## 2. Numbered acceptance criteria

1. `artifactPaths` in `run-batch-lane-trace.ts` additionally includes: each initial/repair batch handoff's `outputs.log_path` (resolved against the consumer), prep and finalize logs, all three gate logs, all three `report.json`/`report.md` pairs, and the clean plus rerun gate handoff JSONs.
2. A bound artifact missing at assembly fails loudly naming the file; the silent `.filter(existsSync)` is gone.
3. Trace `sha256File` reads raw bytes (no utf8-text decode), matching the checker's digest on all inputs.
4. `main()` deletes `CLAUDE_PROJECT_DIR`, `TAMDOMA_TEST_SPEC_ROOT` and `CLAUDE_CODE_EFFORT_LEVEL` from its own `process.env` at startup so launcher sessions inherit a scrubbed env (no shared-helper change).
5. Comment fixes only: finalize/repair session labels say Session 7/8 (receipt order: prep, 5 execution, finalize, repair); test-file header says 12 negative fixtures.
6. Surgical checksum refresh for the touched test file only (via exported `generateChecksum`, trailing newline preserved); no other checksum churn.
7. A live re-run at the repaired HEAD passes the unchanged checker with exit 0; receipt path plus checker output pasted in the report.
8. Section-7 commands pass; no checker, lib, hook, skill or doc changes.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/workflow/scripts/run-batch-lane-trace.ts` (artifact assembly plus `main()` head; the only code file)
- `.claude/workflow/scripts/check-batch-lane-trace.ts` (`sha256File` buffer-read pattern to match; do not edit)
- `.claude/hooks/tests/check-batch-lane-trace.test.ts` lines 1-12 (header comment only)
- `.claude/hooks/scripts/generate-checksums.ts` (exports `generateChecksum`)
- Copy this pattern: resolve consumer-relative handoff `log_path` values the way the script already resolves `manifestRel`-style paths (`path.join(consumer, rel.slice(1))`).

## 4. Change list and needed interfaces

Files: edit `.claude/workflow/scripts/run-batch-lane-trace.ts`; edit one header line in `.claude/hooks/tests/check-batch-lane-trace.test.ts`; edit `.claude/hooks/checksums.json` (one refreshed entry). No other files.

Log paths: batch handoffs carry `outputs.log_path` (consumer-absolute `/...` form); read each handoff JSON already parsed in the driver and resolve. Prep log is `logDirWriting + '/write-content/' + today + '-trace-prep.md'` (variable already in scope; same for finalize). Gate logs/reports: `runGate` already computes `report_json_path`/`report_md_path`; capture each gate's log path alongside (same `today + '-' + id + '.md'` construction) and return it for assembly. Clean/rerun gate handoff JSONs sit beside the mutated one in the handoffs dir.

## 5. Do-not, reasons and exceptions

- Do not change the checker, lib, hooks, skills or the receipt shape: the checker already verifies every map entry, so assembly-only changes close the gap; exception is a mismatch with evidence.
- Do not add new checks or fixtures: N1 stays deferred by B decision; exception is a revised brief from B.
- Do not regen checksums or touch other entries: surgical single-entry refresh only.
- Do not run the live re-run in the foreground: background plus log polling only; `wip:`-commit before running (dirty refusal).
- Return a mismatch with evidence to B instead of changing scope or an interface; the exception is a revised brief from B authorizing that change. Restated: exclusions above hold because this repair is assembly-plus-comments only with the live run as proof; only a revised brief from B lifts them.

## 6. Ordered steps

1. Read the section-3 files; extend artifact assembly with loud-missing failures plus the hashing alignment (criteria 1-3).
2. Apply the startup env scrub and the two comment fixes (criteria 4-5).
3. Refresh the one checksum entry and verify all five leaf entries against `generateChecksum` (criterion 6).
4. `wip:`-commit, then live re-run in background with log polling until the unchanged checker exits 0 (criterion 7).
5. Run the section-7 commands; paste results plus receipt path and checker output in the report.

Advisory size: about 2 files and under 10 turns plus live-run polling. Work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Run in the worktree, in this order:

```bash
bun run hooks:typecheck
bun test ./.claude/hooks/tests/check-batch-lane-trace.test.ts
export AKROGON_BASE=d45be551ada54b2d95f87196f4ef8e0b94f25254
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

B runs the full suite separately; do not substitute it here. The live re-run is this brief's own verification, not this section's regression net.

## 8. Done-when, evidence and report

Done when criteria 1-8 hold with pasted command results, the re-run receipt path, and the re-run checker output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
