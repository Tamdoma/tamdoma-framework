# Brief 3: batch-lane-trace live script plus trial run

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/batch-lane-trace`
Plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/batch-and-bash-lane/batch-lane-trace/plan.md` (D2-D6, C1-C4, C8)
Depends on: brief-1 `lib/session-trace.ts`, brief-2 checker plus `BatchLaneTraceExtension`

## 1. Goal

Create `.claude/workflow/scripts/run-batch-lane-trace.ts` implementing the D2-D6 lane run (plan C1-C4), and prove it with at least one green trial run whose receipt passes the checker (plan C8 shape; B re-runs at the final HEAD for recorded evidence).

## 2. Numbered acceptance criteria

1. Dirty tree refused (exit 2); clean run records `source_revision` equal to the run-time HEAD.
2. Consumer built fresh at `<out-dir>/<run-id>/consumer/` (`<run-id>` = `<head7>-<timestamp>`), git-inited, holding `.claude/`, `integrations/`, seeded `.spec/` with injector `!` lines rewritten to the consumer, and a script-generated 40-unit write-content workspace (8 services x 5 locations).
3. Real prep session yields exactly 5 batches; `batch-lane.ts create` emits 5 handoffs, one 5-dispatch execution session runs them, finalize session syncs the manifest, clean gate accepts all 40 files.
4. Mutation appends the documented line to one unit with before/after sha256 recorded; mutated gate rejects naming only that unit; `batch-lane.ts repair` emits one handoff holding only it; one repair dispatch runs; rerun gate accepts.
5. Every session goes through `launchSkillSession` with host tier sonnet/high; receipt is `TraceReceipt<BatchLaneTraceExtension>` at `<out-dir>/<run-id>/trace-receipt.json` and passes `check-batch-lane-trace.ts --receipt` with exit 0.
6. Exported pure helpers (seed generation, overlap computation, hashing) are verifiable with `bun -e` without sessions; `hooks:typecheck` plus section-7 commands pass.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/workflow/scripts/lib/session-trace.ts` and `.claude/workflow/scripts/check-batch-lane-trace.ts` (contracts this script satisfies)
- `.claude/workflow/scripts/run-effort-guard-live.ts` (copy: consumer build, `!`-line rewrite, `Bun.spawn` env scrub of `CLAUDE_PROJECT_DIR`/`TAMDOMA_TEST_SPEC_ROOT`/`CLAUDE_CODE_EFFORT_LEVEL`, stdout session fallback)
- `.claude/skills/_shared/scripts/batch-lane.ts` (CLI arg orders below; REPO anchors at consumer via git-init)
- `.claude/skills/test-content-quality/scripts/content-quality-core.ts` (named exports for the in-consumer gate runs)
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`, `prep/init-manifest.md`, `finalize/sync-manifest.md` (prep/finalize handoff inputs)
- `.claude/workflow/orchestrator/parallel.md` (round dispatch protocol: one message, five Skill calls, lowest free slots)
- Copy this pattern: one launcher prompt per phase invoking `Skill` with a handoff path, then stop.

## 4. Change list and needed interfaces

Files: new `.claude/workflow/scripts/run-batch-lane-trace.ts` only.

Phase order: dirty refusal; HEAD record; consumer build; seed generation; prep session (prompt invokes `Skill` `write-content` with the prep handoff, assert 1 dispatch); assert 5 batches in assignments; `create`; execution session (prompt invokes all five `meta-batch-slot-N` Skill calls in a single message, assert 5 dispatches); finalize session (assert 1 dispatch); clean gate; mutation; mutated gate (assert reject plus single-unit scope); `repair`; repair session on slot 1 (assert 1 dispatch); rerun gate (assert accept); receipt write; print receipt path plus summary.

Copied contracts:

- `batch-lane.ts create <manifest> <batch-assignments> <handoff-dir> <id-prefix> <round> <objective-file> <log-dir> <phase> <skill>`; `repair <repairs> <handoff-dir> <id-prefix> <round> <objective-file> <log-dir> <phase> <skill> <gate-handoff>`; `sync <manifest>`. Run with `cwd: consumer`.
- Prep handoff inputs union: `ia_path`, `business_data_path`, `spec_output_path`, `output_path`, `meta_mapping_path`, `wireframes_path`, `project`; route `prep`. Finalize handoff inputs: `manifest_path`; route `finalize`.
- Gate handoff: `{$schema:'handoff-v1', id, inputs:{content_root, unit_specs_path, manifest_path}, outputs:{log_path}}` with `content_root` under `.spec/workspaces/<ws>/deliverables/writing/pages/<project>` so the report dir derives.
- Gate runs import the consumer's `content-quality-core.ts` (`runContentQuality`) via `bun --cwd` spawn or dynamic import with consumer-relative resolution; repairs envelopes come from the core, never hand-written.
- `!`-line rewrite needle: `$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts`, replaced by `<consumer>/.../inject-context.ts` in every consumer `SKILL.md` containing it.
- Mutation line: `Our SERP results speak for themselves.` appended as a body paragraph to unit `trace-svc01-loc1` (first unit of batch 1; fall back to the first manifest unit if prep renames ids, and record the actual id).
- All trace-authored handoff `log_path` values carry a `YYYY-MM-DD-` filename prefix.
- `pinned_tier` parsed at trace time from the consumer's `meta-batch-slot-1/SKILL.md` frontmatter (`model:`, `effort:`); `source` is that file's absolute path.
- `artifact_sha256` covers every file the checker reads (manifest, assignments, all handoffs, all repairs envelopes, all child transcripts) plus worker logs, gate logs and all `report.json`/`report.md` files.

## 5. Do-not, reasons and exceptions

- Do not add CLI flags beyond `--scratch-root`/`--out-dir`, and no `--allow-dirty`: the dirty refusal is a done-criterion; trial runs use `wip:` commits on the leaf branch instead.
- Do not hand-write repairs envelopes or gate verdicts: the real gate computes them; a clean-baseline failure aborts the run with evidence instead of being patched over.
- Do not modify the checker, the lib, skills, hooks or docs: cross-brief contracts; exception is a mismatch with evidence.
- Do not run live sessions in the foreground: tool timeouts sit below trace runtime, so background plus log polling only.
- Do not commit unrelated files with `wip:` commits: keep trial commits to this script plus any brief-owned fix the run forces.
- Return a mismatch with evidence to B instead of changing scope or an interface; the exception is a revised brief from B authorizing that change. Restated: exclusions above hold because the run must be a faithful same-HEAD lane proof; only a revised brief from B lifts them.

## 6. Ordered steps

1. Read the section-3 files; write seed/overlap/hash helpers first with `bun -e` checks (criterion 6).
2. Write the phase driver plus receipt assembly (criteria 1-5).
3. `wip:`-commit, then trial-run in background with log polling; fix failures within this brief and repeat until the checker exits 0 on a trial receipt (criteria 3-5).
4. Run the section-7 commands; paste results plus the trial receipt path and checker output in the report.

Advisory size: about 1 file and under 16 turns plus trial-run polling (each run costs one commit and one background launch). Work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Run in the worktree, in this order:

```bash
bun run hooks:typecheck
export AKROGON_BASE=d45be551ada54b2d95f87196f4ef8e0b94f25254
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

B runs the full suite separately; do not substitute it here. The trial live run is this brief's own verification, not this section's regression net.

## 8. Done-when, evidence and report

Done when criteria 1-6 hold with pasted command results, the trial receipt path, and the trial checker output. B re-runs at the final HEAD for the recorded evidence, so trial receipts are validation, not the deliverable.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
