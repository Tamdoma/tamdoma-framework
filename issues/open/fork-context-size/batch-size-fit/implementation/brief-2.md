# Brief U2a: prep subroutine docs — fit + regroup step

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/batch-size-fit-u2a` (detached at the leaf HEAD + U1's landed commit; run `bun install` if `node_modules` is absent).

## 1. Goal

Teach every doc-driven writer of a batch assignments file the size-fit contract (leaf `batch-size-fit`, plan D5, brief criterion 2). The `fit` subcommand already exists on this branch — read `batch-lane.ts` first and document it as built, not as specified here if they differ (mismatch rule applies).

The contract each doc gains, in the subroutine's own voice and placement (usually right where it writes `_batch-assignments.yaml`, before `manifest.yaml`/return):

> After writing the candidate `_batch-assignments.yaml` and `manifest.yaml`, run `bun .claude/skills/_shared/scripts/batch-lane.ts fit <manifest> <assignments> <batch-worker-skill>` (pass `--objective <file> --log-dir <rel> --phase <phase> --id-prefix <p> --round <n>` when the subroutine already knows the create-time values; otherwise omit the flags). Exit 0 with `batch=<id> pages=<n> size=<n>` per batch → done. `reason=context-over-limit batch=<id>` → split that batch's same-type units (same `unit_type`/`group`) into more batches, rewrite the file, re-run `fit`. `reason=unit-over-limit unit=<id>` or `reason=handoff-over-limit` → cannot be fixed by regrouping: write nothing final, report to the operator. The assignments file is final only when `fit` exits 0.

Docs that say the assignments file is "IMMUTABLE after creation" keep that rule for after `fit` passes (adjust the sentence so the check precedes finality, not contradicts it).

## 2. Numbered acceptance criteria

Each of these files carries the fit+regroup step where its own flow writes assignments, naming its real batch worker:

1. `.claude/skills/dev-build-astro/subroutines/prep/compute-batch-assignments.md` — worker `dev-assemble-batch`. Fit belongs between Step 4/4.5 writes and Step 5 return.
2. `.claude/skills/dev-build-astro/subroutines/prep/compute-content-batch-assignments.md` — worker `dev-extract-batch`. Note offer_slug mode: same check, unchanged inputs.
3. `.claude/skills/design-create-components/subroutines/prep/compute-batch-assignments.md` — worker `design-shape-extraction-batch`.
4. `.claude/skills/design-create-compositions/subroutines/prep/page-planner.md` — worker `design-compose-batch`.
5. `.claude/skills/design-create-mockup/subroutines/prep/variant-planner.md` — worker `design-variant-batch`. One-unit batches still run `fit` (unit-over-limit is the point).
6. `.claude/skills/arch-create-wireframe/subroutines/prep/compute-template-batches.md` — worker `arch-template-build-batch`.
7. `.claude/skills/test-audit-deliverable/subroutines/prep/compute-check-batches.md` — worker `test-check-batch`.
8. `.claude/skills/test-audit-technical-seo/subroutines/prep/compute-audit-batches.md` — writes TWO assignment sets (meta-tags → `test-meta-tag-batch`, schema → `test-schema-batch`); inspect the file to see whether it emits one or two manifest/assignments pairs and run `fit` once per emitted pair with its real worker. If the file's batch_type mixing makes a single pair ambiguous, return a mismatch with evidence.
9. `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` — writes `_batch-assignments.yaml` but NOT `manifest.yaml` (init-manifest owns it). Add a one-line pointer: "The size fit check runs at `prep/init-manifest` after the manifest is written; `_batch-assignments.yaml` is final only when that check passes." Do not add a `fit` call here — `fit` requires the manifest.
10. `.claude/skills/write-content/subroutines/prep/init-manifest.md` — add the fit+regroup step after manifest write, worker `write-batch`; on `context-over-limit` it rewrites `_batch-assignments.yaml` (which it reads) and re-runs.
11. `.claude/skills/write-satellite-content/subroutines/phases/prep.md` — one line noting `scripts/prepare-briefs.ts` owns batch sizing (fit+regroup before `batch-lane create`); no step detail here.
12. `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-prep.md` — same treatment for `scripts/prepare-rendered-review.ts` (it owns sizing before its `batch-lane create` call).

Each doc's Validation section gains one checkbox line where it has one (e.g. `[ ] _batch-assignments.yaml passes batch-lane.ts fit`).

## 3. Read-first list

- `.claude/skills/_shared/scripts/batch-lane.ts` — the built `fit` subcommand, its flags, its output/refusal text (authoritative over this brief).
- Each file in section 2 — read the relevant region only.
- `.claude/workflow/orchestrator/parallel.md` — already documents `fit`; match its wording.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns only the 12 files listed. Must land first: U1 (`fit` subcommand) — already on your base. Shared resource: none.

## 5. Do-not, reasons and exceptions

- Do not edit `batch-lane.ts`, any script, any test, `parallel.md`, `AREA.md`, `_template`, or `meta-create-skill` kit files — other units own them; exception: a revised brief from A.
- Do not change each doc's partitioning algorithm text (counts, ordering) — the size bound is an added step, not a rewrite.
- Do not invent flags or reason words — use only what `batch-lane.ts` implements.
- Do not commit anything under `issues/`.
- Restated: a doc whose flow genuinely cannot run `fit` (e.g. manifests written in a different subroutine than planned) is a mismatch with evidence, not a rewrite.

## 6. Ordered steps

1. Read `batch-lane.ts` `fit` and `parallel.md`'s `fit` bullet; fix the wording you reuse.
2. Edit the 7 single-worker prep docs (1-7).
3. Inspect then edit compute-audit-batches.md (8).
4. Edit the write-content pair (9, 10) and the two pointer lines (11, 12).
5. Re-grep each edited file for "immutable"/"IMMUTABLE" and reconcile with the check-first rule.

Advisory size: 12 files, small edits each, under ~50 turns.

## 7. Commands

Changed-tests command (run inside your worktree):

`AKROGON_BASE=0514c5619831d630aac50d1fbf29fa9ee5f07fe4 bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

Done when: all 12 files carry the contract, validation lines added where the file has a checklist, the changed-tests command passes, and the report quotes one diff line per file. Commit (`docs(batch-size-fit): <what>`), return the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
