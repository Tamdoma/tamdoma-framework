# Brief-4: acceptance run and manual observation

## 1. Goal

Run the finished harness for acceptance (plan checklist 10, AC1-AC5, V1-V3, V5) and perform the manual observation (D16). Outcome: a green acceptance report for All American Carpet Cleaning at `22c894bc9` with the observation outcome filled in, plus pasted evidence for every criterion. No code changes except a failing-target repair explicitly allowed below.

Binding facts: worktree `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/update-replay-harness`; plan at `/home/ivan/Work/infra/tamdoma/framework/issues/open/framework-update-snapshot/update-replay-harness/plan.md`; consumer `/home/ivan/Work/personal/Net Reach Consulting/All American Carpet Cleaning`; pre-commit `22c894bc9`; command `bun run replay:factory-update -- "<consumer>" 22c894bc9 [--observe-note <file>]` (note-file positional name per brief-3's landing; use whatever brief-3 implemented).

## 2. Numbered acceptance criteria

1. The acceptance run exits 0 and the report contains every AC1 field: baseline single-skill wall time and spec write count, observed agent interval labeled observed, cold/warm/no-op medians with sample counts, prompt count 0 and model-call count 0 with method, inventory unchanged, owned tree equal to release, commit count 1.
2. Targets shown met: no-op under 2 s, warm replace under 5 s, zero prompts, zero model calls. Each iteration recorded in the report if a rerun was needed.
3. The adoption case shows the five I8 owned paths inside the stop list and inside the `--overwrite` commit body, both quoted verbatim, plus `wrangler.jsonc` correctly excluded and untouched (or the L1 stop-and-record path with the actual list).
4. Source integrity: `GIT_OPTIONAL_LOCKS=0` rev-parse HEAD and status `--porcelain -z` on the consumer byte-identical before and after; grep of the harness shows the consumer path passed only to the clone and the two reads.
5. Manual observation: resume one old workspace from the scratch spec tree through the orchestrator startup protocol once (read `.claude/workflow/orchestrator/startup.md` in the worktree, apply its read steps to one workspace under the scratch `.spec/workspaces/`, read-only), and record the outcome verbatim in the report via the note file plus a rerun, or by filling the section exactly as brief-3 designed. The observation runs after the measured runs and writes nothing under any live spec or `issues/` path.

## 3. Read-first list

- Plan AC1-AC5, V1-V3, V5, D16, L1 (path above).
- `.claude/workflow/orchestrator/startup.md` in the worktree: the protocol for criterion 5.
- The landed `test/replay-consumer.ts` usage line for exact flag spelling.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- Open the grounding index only for a gap in this list.

## 4. Change list and needed interfaces

- No code changes expected. Allowed repair: if a target fails on measurement, one minimal harness-or-updater fix with the iteration recorded in the report (plan AC2 permits updater edits; keep the diff minimal and name it). A second failing iteration returns a mismatch with evidence instead of further repair.
- Artifacts (all under `os.tmpdir()`, never committed): report dir with `report.md`, `cold.json`, `warm.json`, `noop.json`; note file for criterion 5.

## 5. Do-not, reasons and exceptions

- Do not write anything under a live spec tree or `issues/`; reason: plan V5 and updater spec boundary; exception: none.
- Do not run the harness inside the real consumer path or copy any `.env`; reason: source integrity; exception: none.
- Do not weaken criteria or edit the updater beyond one minimal measured-target repair; reason: review owns scope; exception: a revised brief from B.
- Do not paste secret contents or consumer file contents into any report; reason: V5; exception: none (paths and hashes only).
- Do not change plan scope or an interface; return a mismatch with evidence instead; exception: a revised brief from B authorizing that change.
- Restated: nothing under live spec/issues, never inside the consumer, minimal repair only, paths not contents, mismatch over scope change unless B revises the brief.

## 6. Ordered steps

1. Read the section-3 files (all criteria).
2. Record consumer integrity before-values; run the full harness; record after-values and confirm byte-identical (criteria 1-4).
3. Perform the manual observation on a scratch copy and fill the report section per brief-3's design (criterion 5).
4. Grep the harness for consumer-path uses (criterion 4); verify the leaf diff has no spec/`issues/` paths and no consumer data (V5).
5. Run the section-7 command.

Advisory size: 0-1 files, under 8 turns; work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Run in the worktree. Changed-test command only:

```bash
export AKROGON_BASE=205484726769ddfaa2b5fe2aff711e9ec52e502b
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Acceptance invocation: `bun run replay:factory-update -- "/home/ivan/Work/personal/Net Reach Consulting/All American Carpet Cleaning" 22c894bc9`.

## 8. Done-when, evidence and report

Done when criteria 1-5 hold with pasted command results. Report the full report path, the before/after integrity values, the grep output, the diff-path check, and the changed-test result. B copies the report into `implementation/report.md`; give its exact path. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
