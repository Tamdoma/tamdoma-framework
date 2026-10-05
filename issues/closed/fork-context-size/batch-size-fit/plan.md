# Plan: batch-size-fit

Debate off (`debate: "no"`); synthesized directly from brief and design. Consumes paged-injection's builder and fit function (`context-build.ts`, `context-pages.ts`), already landed in this worktree; `blocked-by: paged-injection` is satisfied.

## Decisions

- **D1 — One fit engine, shared with emit.** New `.claude/skills/_shared/scripts/batch-size-fit.ts` exports `fitSlot(opts)` and `refusalLine(...)`. `fitSlot` builds the candidate handoff JSON with the exact object `emitHandoffs` serializes (the construction is extracted from `emitHandoffs` into a shared `batchHandoffJson` inside `batch-lane.ts`, or a shared module — implementer's choice, but there is exactly one constructor), writes it to a `mkdtempSync` file, runs `buildSlotRender`, then `checkFit` on the render; `{status:'ok', size, pagesNeeded}` or `{status:'fail', reason, size, pagesNeeded, unit?}`. Reason mapping: a one-item batch failing fit → `unit-over-limit` naming `unit_id`; the shared-overhead probe (candidate handoff with empty `work.items`) failing → `handoff-over-limit` (`batch=shared`); anything else → `context-over-limit`. This is the real builder and real pager — no estimate (brief 1, design standing rule).
- **D2 — `batch-lane.ts fit` subcommand is the prep helper.** `batch-lane.ts fit <manifest> <batch-assignments> <id-prefix> <round> <objective-file> <log-dir> <phase> <skill>` — `create`'s inputs minus `<handoff-dir>`. Loads manifest and assignments, runs `validatePartition`, computes each batch's `work.items` with `create`'s identical item rule (drop `status`, rebase `path`/`output_path`, skip written/review_only — extracted shared function), runs the shared-overhead probe once, then `fitSlot` per batch. Success prints `batch=<id> pages=<n> size=<n>` per batch on stdout, exit 0. First failure: one structured stderr refusal line `reason=<word> skill=<worker> batch=<batch_id> [unit=<id>] size=<n> pages_needed=<n> max_pages=10` under the existing `batch-lane:` prefix, exit 1. Check only: writes no assignments, manifest or handoff.
- **D3 — `emitHandoffs` backstop.** Inside the existing stage-then-publish flow, before `afterStage`/copy: shared-overhead probe, then `fitSlot` per candidate batch on the same handoff object being serialized. First failure → refusal line, exit 1; the stage is discarded, so no handoff of that run is published (brief 3).
- **D4 — Repair chunking by size and count.** `repair`'s per-group chunking becomes largest fitting prefix in stable order: walk the group, greedily take items while the candidate passes `fitSlot` and count stays under `units_per_batch`; emit the batch at the first non-fit item or at the cap, continue from that item. A first-in-batch item that fails fit refuses `unit-over-limit` naming the unit (brief 4, 5). Repair units carry the `repair: {kind, items}` field already computed.
- **D5 — Prep regroup contract.** Every subroutine/script that writes a batch assignments file runs the new check over its candidate batches before writing: batch over limit → regroup that batch's same-type (`unit_type`/`group`) units into more batches, re-check, repeat; `unit-over-limit`/`handoff-over-limit` → surface to operator, write nothing, dispatch nothing. Doc-driven writers invoke `batch-lane.ts fit` (D2); the two script writers call `fitSlot` directly (same repo, no shell hop).
- **D6 — Spine stage.** One new test file `.claude/hooks/tests/batch-size-fit.test.ts` is the leaf's spine stage (batch fit and slot render, runs under `bun run hooks:selftest`): per-worker sized-pool fit and oversize regroup against every batch skill's real frontmatter and realistic fixture units, render page-count equality against `inject-context.ts --render ... --page N` output count, repair chunk cases, and refusal vocabulary. One test states in its name or message that batch briefs are runtime data — the static gate covers fixtures, this leaf covers the rest (checks round, mirrored to paged-injection D10).
- **D7 — Refusal vocabulary.** New words `unit-over-limit` (plus `unit=<id>` field) and `handoff-over-limit` join the existing `context-over-limit`/`line-over-page`/`handoff-over-limit` set from `context-pages.ts`. `batch-size-fit.ts` owns its `refusalLine` so `context-pages.ts` stays untouched (peer-leaf surface, same-field format).

## Interfaces peers consume

- `batch-size-fit.ts`: `fitSlot`, `refusalLine`, `FitSlotResult`. Internal to this leaf today; `parallel.md` documents the CLI.
- `batch-lane.ts` CLI: new `fit` subcommand (usage line updated); `create`/`repair` gain loud refusals, exit shape unchanged.

## Read-first paths

- `.claude/skills/_shared/scripts/batch-lane.ts` — `emitHandoffs`, `validatePartition`, create/repair item rules (all of it).
- `.claude/skills/_shared/scripts/context-build.ts` — `buildSlotRender`, `buildContext`, `resolveHandoffPath` (absolute non-marker paths resolve verbatim: temp files work).
- `.claude/skills/_shared/scripts/context-pages.ts` — `checkFit`, `PAGE_COUNT`, `PAGE_SIZE`, `FitFailure` (do not edit).
- `.claude/skills/_shared/scripts/check-batch-reads.ts` — `deriveUnitMode`; `.claude/skills/_shared/scripts/repairs-envelope.ts` — repair units/groups/`units_per_batch`.
- `.claude/hooks/tests/batch-lane-fixtures.test.ts` — real-CLI fixture harness (manifest/assignments/repairs + validate-handoff).
- `.claude/hooks/tests/slot-render.test.ts` — `WORKERS` list, temp-skill and handoff fixture shapes, `Bun.spawnSync` runner.
- Assignments writers to edit: `dev-build-astro/subroutines/prep/compute-batch-assignments.md`, `dev-build-astro/subroutines/prep/compute-content-batch-assignments.md`, `design-create-components/subroutines/prep/compute-batch-assignments.md`, `design-create-compositions/subroutines/prep/page-planner.md`, `design-create-mockup/subroutines/prep/variant-planner.md`, `arch-create-wireframe/subroutines/prep/compute-template-batches.md`, `test-audit-deliverable/subroutines/prep/compute-check-batches.md`, `test-audit-technical-seo/subroutines/prep/compute-audit-batches.md`, `write-content/subroutines/prep/extract-unit-specs.md` (Step 8), `write-satellite-content/scripts/prepare-briefs.ts`, `test-audit-satellite-network/scripts/prepare-rendered-review.ts`.
- Authoring surfaces teaching the count-only rule: `.claude/skills/_template/subroutines/_example-prep.md`, `.claude/skills/meta-create-skill/kit/contracts-template.md`, `.claude/skills/meta-create-skill/kit/partitioned-skill-template.md` (stale-guidance-regenerates lesson).
- `.claude/workflow/orchestrator/parallel.md` (`batch-lane` contract lines ~92-96) and `.claude/skills/AREA.md` (line ~18) — document `fit` and the refusals.
- `docs/reference-index.md` — area index (no edit). `learnings/LESSONS.md` — checksums-last and dot-slash bun-test lessons.
- `.claude/hooks/scripts/generate-checksums.ts` — surgical `generateChecksum` for changed hook-tree files only, last write (2026-09-26 lesson).

## Units and waves (max 3 per wave)

### Wave 1

- **U1 fit engine + lane wiring.** Owns: `.claude/skills/_shared/scripts/batch-size-fit.ts` (new), `.claude/skills/_shared/scripts/batch-lane.ts`. D1–D4: shared handoff constructor, shared item computation, `fit` subcommand, `emitHandoffs` backstop, repair size+count chunking, refusal words. Criteria 1, 3, 4, 5.
- **U2 writer contract + docs + scripts.** Owns: the 9 prep subroutine docs, `write-satellite-content/scripts/prepare-briefs.ts`, `test-audit-satellite-network/scripts/prepare-rendered-review.ts`, `write-satellite-content/subroutines/phases/prep.md` (one line: script owns sizing), `_template/subroutines/_example-prep.md`, `meta-create-skill/kit/contracts-template.md`, `meta-create-skill/kit/partitioned-skill-template.md`, `.claude/workflow/orchestrator/parallel.md`, `.claude/skills/AREA.md`. D5. Criterion 2. The scripts import `fitSlot` (merged into their tree in U1's commit); doc writers teach the `fit` CLI.

### Wave 2 (needs U1's CLI)

- **U3 spine stage test.** Owns: `.claude/hooks/tests/batch-size-fit.test.ts` (new). D6; criteria 1-6 proofs. New file — no `Test-Change:` trailer needed; any edit to an existing test file in U1/U2 carries `Test-Change: <path> <source and reason>` on its commit (akrogon rule). After all units land, A runs the surgical checksum update for changed `.claude/hooks/` files (checksums-last lesson).

Restart boundaries: each unit is one commit-able unit; U3 is fast (seconds of fixture builds, minutes under selftest).

## Done-criteria -> proof mapping

| # | Proof command | Catches | Size | Rerun trigger |
|---|---|---|---|---|
| 1 | `bun test ./.claude/hooks/tests/batch-size-fit.test.ts` (render-vs-`--page` page-count equality) | estimate drift from real pager | seconds | fit engine or pager change |
| 2 | same file (per-writer sized pools fit; oversize pools regroup; doc enumeration in the doc-diff) | writer missing the check, unbounded batch | minutes | writer docs/scripts change |
| 3 | same file (emit refuses >10 pages, zero files published) | publish-before-check, silent oversize | seconds | emitHandoffs change |
| 4 | same file (largest fitting prefix under count cap; stable order) | count-only chunking, reorder | seconds | repair chunking change |
| 5 | same file (singleton → `unit-over-limit` naming unit; empty-items probe → `handoff-over-limit`; no publish) | wrong reason word, unnamed unit, partial publish | seconds | reason mapping change |
| 6 | `bun run hooks:selftest` | stage absent from spine | minutes | any unit lands |

Whole-run checks the brief names: `bun run hooks:selftest` (criterion 6 spine). No `merge_checks` added beyond the configured `verify`.

## Acceptance and verification

- Each criterion proven by its proof command in the worktree; `bun run hooks:selftest` green at the end.
- No live model run: slot render and paging are exercised by the real builder over real workers and fixture units (standing design, cheapest sufficient test).
- Credential check: `akrogon status batch-size-fit` prints no `Missing:` lines; `readiness.yaml` is empty. No human blocker.

## Doc checklist

Agent docs: the 9 prep subroutine docs listed in read-first paths, `write-satellite-content/subroutines/phases/prep.md` (defer sizing to the script), `_template/subroutines/_example-prep.md`, `meta-create-skill/kit/contracts-template.md`, `meta-create-skill/kit/partitioned-skill-template.md`, `.claude/skills/AREA.md` (`fit` subcommand + refusal words). Human doc: `.claude/workflow/orchestrator/parallel.md` (`fit` usage, refusal contract, size+count chunking). Scripts `prepare-briefs.ts` and `prepare-rendered-review.ts` change code, not prose.

## Conflicts (design wins, noted for review)

None found. Brief and design agree.

## Implementation notes

- Standing design requires "one test per prep subroutine's assignment script using a real-sized pool that must fit and a too-large pool that must regroup": doc-only writers have no executable script, so U3 exercises the shared `fit`/regroup machinery once per batch worker (`write-batch`, `dev-assemble-batch`, `dev-extract-batch`, `design-shape-extraction-batch`, `design-compose-batch`, `design-variant-batch`, `arch-template-build-batch`, `test-check-batch`, `test-meta-tag-batch`, `test-schema-batch`, `test-rendered-satellite-batch`, `write-satellite-batch`) with fixtures shaped to that writer's units, and U2 keeps every writer doc naming the same `fit` step. Flagged here so review sees the interpretation.
- `gate-repairs.ts` writes the repairs envelope only, not assignments — outside criterion 2; `batch-lane.ts repair` owns its chunking.

Decided 2026-10-05 during implement (refines choices plan.md left open; changes no locked decision):

- `fit` signature: `batch-lane.ts fit <manifest> <batch-assignments> <skill> [--objective <file>] [--log-dir <rel>] [--phase <s>] [--id-prefix <s>] [--round <n>]`. Several writers (dev-build-astro compute-batch-assignments, extract-unit-specs/init-manifest split) do not know id-prefix/round/objective at assignment time, so the strict create-minus-handoff-dir shape in D2 would make `fit` unusable for them; optional flags with deterministic defaults (`fit`, `1`, `prep`, `/.spec/orchestrator/logs`, `Produce every unit the handoff carries.`) keep the construction identical when values are known and still exercise the real builder when not.
- Scripts call the `fit` CLI like they already call `batch-lane.ts create` (same spawn boundary), not `fitSlot` in-process: identical arg plumbing as their create call, no import-path semantics to keep in sync. `fitSlot` stays the library entry used inside `batch-lane.ts` (`fit`, `emitHandoffs`, `repair`).
- Wave correction recorded at dispatch: U2 (writer contract, scripts) and U3 (spine test) need U1's `fit` subcommand on disk, so they run in wave 2; the doc-only remainder (parallel.md, AREA.md, templates) runs in wave 1 beside U1 from the fixed spec above.
- write-content splits manifest from assignments across two subroutines: `extract-unit-specs` writes `_batch-assignments.yaml`, `init-manifest` writes `manifest.yaml`. `fit` reads both, so the fit+regroup step lives in `init-manifest.md` (the last assignments-consuming writer before create), and `extract-unit-specs.md` carries a one-line pointer instead of a check it cannot run.
- `--batch-type <t>` flag added to `create` and `fit`: `compute-audit-batches` emits one assignments file whose `batches[]` carry `batch_type` subsets (`meta-tags` → `test-meta-tag-batch`, `schema` → `test-schema-batch`); without scoping, the emit backstop would refuse the file on unmapped foreign unit types and the documented two-worker dispatch has no correct path. The flag filters emitted batches only; `validatePartition` still covers the whole file. A one-line note added to `parallel.md` and the doc's new Step 3.5.
