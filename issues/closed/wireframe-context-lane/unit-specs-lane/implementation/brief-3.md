# Brief 3: reader inventory and move proof

## 1. Goal

Produce the evidence for acceptance criterion 3: a reader inventory per moved file and a `make-batch-handoffs.sh` pre/post run proving generated deliverable paths are identical after the manifest moves to `unit-specs/` with `output_dir` pinned.

## 2. Acceptance criteria

1. Report contains the reader inventory: for each of `manifest.yaml`, `_batch-assignments.yaml`, `ia-sections.yaml`, every reader/writer found in the repo with file:line, and confirmation each is path-agnostic or updated.
2. Report contains the `make-batch-handoffs.sh` output for a representative manifest+assignments pair at the new `unit-specs/` location, with `inputs.output_path`/`outputs.deliverable_dir` identical to the pre-move run.
3. No fixture or scratch file remains in the worktree after the run (`.temp/` is gitignored but still cleaned).

## 3. Read-first

- `.claude/skills/_shared/scripts/make-batch-handoffs.sh` — full file; `output_dir` logic `:50-56`, emitted handoff shape `:90-110`
- `.claude/skills/_shared/scripts/sync-manifest.sh` `:15-26`
- `.claude/hooks/tests/batch-scripts.test.ts` `:50-80` — representative manifest/assignments fixture shape
- `.claude/skills/arch-create-wireframe/subroutines/finalize/wireframe-merge.md`, `section-traceability.md` — `manifest_path`/`ia_sections_path` consumers
- `.claude/hooks/infrastructure/enforcement/rules/manifest-enforcement.ts` `:113-150` — reads `manifest_path` from handoff inputs
- `ponytail.md` in the implement-issue skill folder

## 4. Reader inventory (verify, then report)

Expected inventory — confirm each by reading, add any missed reader:

- `manifest.yaml`: `make-batch-handoffs.sh` (parses `units`, derives output root), `sync-manifest.sh` (same), `wireframe-merge.md` + `section-traceability.md` (read `manifest_path` input — path-agnostic), `manifest-enforcement.ts` (reads handoff `inputs.manifest_path` — path-agnostic), `arch-template-build-batch/SKILL.md:44` (forbids reading — not a reader).
- `_batch-assignments.yaml`: `make-batch-handoffs.sh` only (parses `batches[].unit_ids`); batch skills forbidden from reading it.
- `ia-sections.yaml`: `verify-section-traceability.ts` via `--ia` flag (path-agnostic); writer is the updated `ia-deliverable.md` prose.

## 5. Do-not

- Do not edit any repo file — this brief produces evidence only.
- Do not leave fixture files behind; clean `.temp/unit-specs-lane/` when done.
- Do not write under the worktree `issues/` tree.
- Mismatch: return evidence to B instead of changing scope; exception is a revised brief from B.

## 6. Ordered steps

1. Verify the reader inventory by reading each listed file; grep for any missed reader of the three filenames under `.claude/`.
2. Build fixtures under `.temp/unit-specs-lane/`:
   - `pre/manifest.yaml`: `blueprint: demo`, `units:` two rows (`u1` path `wireframes/service.md` status pending; `u2` path `wireframes/location.md` status pending) — no `output_dir` (pre-move contract: manifest lives in the output dir).
   - `pre/assignments.yaml`: `batches: [{batch_id: 1, unit_ids: [u1, u2]}]`.
   - `post/unit-specs/manifest.yaml`: identical plus `output_dir: /.temp/unit-specs-lane/pre` (repo-rooted, pointing at the pre-move output root).
   - `post/unit-specs/_batch-assignments.yaml`: same assignments.
   - `objective.txt`: one line.
3. Run pre: `bash .claude/skills/_shared/scripts/make-batch-handoffs.sh .temp/unit-specs-lane/pre/manifest.yaml .temp/unit-specs-lane/pre/assignments.yaml .temp/unit-specs-lane/pre/handoffs pfx 1 .temp/unit-specs-lane/objective.txt .temp/unit-specs-lane/logs wireframing arch-template-build-batch`
4. Run post: same args with `post/unit-specs/manifest.yaml` and `post/unit-specs/_batch-assignments.yaml`, handoff dir `.temp/unit-specs-lane/post/handoffs`.
5. Diff the emitted handoff JSONs: assert `inputs.output_path`, `outputs.deliverable_dir`, and `work.items[].output_path` are identical; `inputs.manifest_path`/`batch_assignments_path` differ (expected — that is the move).
6. Paste both script outputs and the diff result into the report; clean `.temp/unit-specs-lane/`.
7. Run the changed-test command (section 7).

Advisory size: 0 repo files, ~15 turns.

## 7. Commands

```
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```
with `AKROGON_BASE=1b033431059ad5a9fb4ff483c9bf68164ba5acec`.

## 8. Done-when, evidence and report

Reader inventory written per file; pre/post script output pasted; identical-path assertion shown; worktree clean of fixtures.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
