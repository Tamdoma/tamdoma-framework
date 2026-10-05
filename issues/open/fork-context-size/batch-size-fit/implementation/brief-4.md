# Brief U2c: orchestrator/area docs and authoring templates

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/batch-size-fit-u2c` (detached at the leaf HEAD; run `bun install` there first if `node_modules` is absent).

## 1. Goal

Document the new batch size-fit contract everywhere the lane's rules are taught (leaf `batch-size-fit`, plan D5/D7, brief criterion 2's doc half). The CLI you document is being built in parallel; its contract below is final — record it verbatim.

Contract to document (verbatim facts):
- New subcommand: `bun .claude/skills/_shared/scripts/batch-lane.ts fit <manifest> <batch-assignments> <skill> [--objective <file>] [--log-dir <rel>] [--phase <s>] [--id-prefix <s>] [--round <n>]` — check only, writes nothing. Prints `batch=<id> pages=<n> size=<n>` per batch; refuses oversize batches with one stderr line and exit 1.
- Refusal line: `reason=<word> skill=<worker> batch=<batch_id>|shared [unit=<unit_id>] size=<n> pages_needed=<n> max_pages=10` under the `batch-lane:` prefix. Words: `context-over-limit` (multi-unit batch render needs >10 pages), `line-over-page` (one source line >27,871 chars), `unit-over-limit` (a single unit can never fit — goes to the operator), `handoff-over-limit` (shared handoff/context overhead alone over 280,000 — `batch=shared`).
- `create`/`repair` now refuse oversize batches before publishing any handoff of that run (backstop), and `repair` chunks each group by largest fitting prefix bounded by both size and `units_per_batch`.
- Prep contract: every writer of a batch assignments file runs `fit` on its candidate batches before writing; on `context-over-limit` it regroups that batch's same-type units into more batches and re-checks; on `unit-over-limit`/`handoff-over-limit` it reports to the operator and writes nothing.

## 2. Numbered acceptance criteria

1. `.claude/workflow/orchestrator/parallel.md` documents `fit` (one bullet beside the existing create/repair/sync list ~line 94-96), the refusal words, and adjusts the step text at ~line 300 ("partitions into contiguous batches of `units_per_agent_per_round`") so partitioning is bounded by both count and slot-fit. No other paragraph changes.
2. `.claude/skills/AREA.md` line ~18 mentions `fit` and the refusals in the existing `batch-lane.ts` sentence. Keep the file ≤40 lines with exactly its current second-level sections.
3. `.claude/skills/_template/subroutines/_example-prep.md` teaches the fit+regroup step inside its batch-assignment step (the written example may stay static YAML; the step text gains the check).
4. `.claude/skills/meta-create-skill/kit/contracts-template.md` and `partitioned-skill-template.md` gain one line each where they describe batch assignments prep, naming the size fit/regroup contract (not inventing a new file or section).
5. No file claims or implies that a batch of N units always fits, and no new wording says assignment files are written before the check.

## 3. Read-first list

- `.claude/workflow/orchestrator/parallel.md` — lines ~81-100, ~139-160, ~183, ~300 (the batch-lane contract and prep narrative).
- `.claude/skills/AREA.md` — the `batch-lane.ts` line.
- `.claude/skills/_template/subroutines/_example-prep.md` — Step 4/5 area.
- `.claude/skills/meta-create-skill/kit/contracts-template.md` (~line 92-114) and `partitioned-skill-template.md` (~line 34-46, ~100-123).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — minimum edit wins.

## 4. Change list and needed interfaces

Owns only the five files in section 3 (parallel.md, AREA.md, _example-prep.md, contracts-template.md, partitioned-skill-template.md). Touch nothing else. Must land first: none. Shared resource: none.

## 5. Do-not, reasons and exceptions

- Do not edit any subroutine doc under a real skill (e.g. dev-build-astro, write-content), any script, or any test — another unit owns them; exception: a revised brief from A.
- Do not rewrite surrounding prose or restructure sections — minimal surgical sentences only.
- Do not invent flags, reason words or behaviors beyond the contract above — the build is pinned to it.
- Restated: if a file contradicts the contract in a way a surgical edit cannot fix, return a mismatch with evidence instead of rewriting.

## 6. Ordered steps

1. parallel.md: fit bullet + refusal line + the partition sentence (criterion 1).
2. AREA.md line (criterion 2).
3. _example-prep.md fit+regroup step (criterion 3).
4. contracts-template.md and partitioned-skill-template.md one line each (criterion 4).
5. Self-check criterion 5 by re-reading each edit.

Advisory size: 5 files, under ~25 turns.

## 7. Commands

Changed-tests command (run inside your worktree):

`AKROGON_BASE=f9fab127436ccd6c9fbec2f7ddbb5a8d225332d1 bun run hooks:parity && bun run contracts:verify`

(Doc-only edits; if either command fails, paste the failure verbatim.)

## 8. Done-when, evidence and report

Done when: the five files carry the contract, the changed-tests command passes, and each criterion shows a quoted diff line as evidence. Commit your chunk (`docs(batch-size-fit): <what>`) and return the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
