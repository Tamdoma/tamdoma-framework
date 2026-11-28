# Worker brief fix-6: the site_annotations repair dispatch carries its inputs (check.fix round 2, review item B F5)

## 1. Goal

Repair the dispatch/worker boundary of the built-site annotations fix loop. The `site-client-review` repair dispatches `dev-assemble-batch` work items, but neither the batch emission nor the blueprint inputs carry the subroutine's producer inputs, so a worker following its contract cannot edit writer sources or rebuild with the producer's bindings — the loop the leaf design Q4 requires never executes. Plan corrections 8 and 9 in `plan.md` `## Implementation notes — check.fix corrections round 2, 2026-11-25` are the binding record; correction 9 is the precise shape. The red-first reproduction is committed on your worktree HEAD and must turn green.

## 2. Numbered acceptance criteria

1. `bun test --isolate ./.claude/hooks/tests/page-data-annotations-dispatch.test.ts` — both tests pass. Read the file first; it is the contract:
   - `the site_annotations repair unit carries the inputs and executes the derived-file round end to end (B F5)` — real `batch-lane.ts repair` emission, then the worker flow executing the round (bounded writer edit, one build-entry run, applied-annotations round, deploy list, closure-proof verification).
   - `local-business-website binds the producer inputs on site-client-review (B F5)` — the blueprint inputs block.
2. `bun test --isolate ./.claude/hooks/tests/repair-skill-admission.test.ts` passes unchanged — the satellite/website repair lanes must not regress.
3. `bun test --isolate ./.claude/hooks/tests/batch-lane-fixtures.test.ts` passes unchanged.
4. `bun test --isolate ./.claude/hooks/tests/batch-size-fit.test.ts` passes unchanged.
5. `bun run hooks:typecheck` passes.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/hooks/tests/page-data-annotations-dispatch.test.ts` — the committed contract. Read it fully before any edit; never edit it. It pins: envelope shape, copied input keys, envelope-authored pass-through keys, output_dir at the workspace deliverables root, the write-window coverage relation, and the exact worker flow.
- `.claude/skills/_shared/scripts/batch-lane.ts` — the `repair` function (starts ~line 430): entries map into units at `rawUnits` (~line 488-498), extras pass through, `gateHandoff` is parsed at the top.
- `.claude/skills/dev-assemble-batch/SKILL.md` — the `batch.repairs` frontmatter map and the Write-stage paragraph.
- `.claude/skills/dev-build-astro/subroutines/targeted/apply-site-annotations.md` — the subroutine contract the worker reads.
- `.claude/workspaces/website/blueprints/local-business-website.md` — the `site-client-review` frontmatter phase entry (~line 250-265) and the fix-loop prose (~line 1345).
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/page-data-by-script/page-data-build-entry/review-B.md` — B F5 under `## 2026-11-25 check.repair round 2` → `### Handed to A`.
- `plan.md` corrections 8 and 9 in the leaf folder — binding.

## 4. Change list and needed interfaces

You own exactly these files:

a. `.claude/skills/_shared/scripts/batch-lane.ts` — in `repair`, when a unit's `repair.kind` is `site_annotations`, copy these keys from the gate handoff's `inputs` onto the unit: `writer_content_path`, `composition_maps_path`, `component_library_path`, `bundle_path`, `site_media_map_path`, `design_system_path`. Copy only when the key is present in the gate inputs AND absent on the entry (envelope-authored keys win). Kind-scoped only: no other repair kind copies anything. Copy values verbatim (they are strings in practice; do not type-filter beyond presence — if you judge a type guard necessary, the smallest correct one). One comment line naming the contract. The natural place is the `rawUnits` map or immediately after it; read the merge coalescing above it and place the copy so merged units carry it too (the merge keys off entries — a copy applied at entry mapping time survives the merge unchanged since same-unit same-kind entries merge items only; verify this reasoning against the code before choosing the placement).

b. `.claude/workspaces/website/blueprints/local-business-website.md`:
   - The `site-client-review` phase `inputs:` block gains `component_library_path`, `design_system_path`, and `bundle_path`, copied verbatim in spelling and path shape from the same blueprint's `development-build-verify` inputs block (~line 236-242).
   - The fix-loop paragraph (~line 1345) gains the envelope authoring contract, compressed into the existing sentence flow: the repairs envelope's `output_dir` is `/.spec/workspaces/[workspace]/deliverables` (the round writes under both the writer pages directory and the project, and the batch write window must cover both); `path` is the output_dir-relative `<project>/site-review/_applied-annotations.json` artifact the round produces; `project_path` and `annotations_path` ride the envelope as output_dir-relative pass-through keys; `items` carries the annotation ids applied this round. Match the document's voice; no new section.

c. `.claude/skills/dev-assemble-batch/SKILL.md` — the Write-stage paragraph currently says a repair unit writes "the result to `output_path`". Add one sentence, same voice: a repair unit's write set is its injected subroutine's contract — `output_path` names the artifact the unit outcome hashes, not a bound on what the round writes. Do not restructure the paragraph.

d. `.claude/skills/dev-build-astro/subroutines/targeted/apply-site-annotations.md` — the contract must become dispatch-truthful. The frontmatter `output_path` input description says "Existing Astro project root", which is false under batch dispatch (the lane overwrites `output_path` with the round artifact path). Amend minimally:
   - The `output_path` description gains the batch resolution: under batch dispatch `output_path` is the output_dir-relative round artifact (`site-review/_applied-annotations.json`) and the project root comes from the unit's `project_path` key; both resolve against the handoff's `inputs.output_path` directory.
   - The `annotations_path` description gains the same resolution note (output_dir-relative under batch dispatch, per the envelope contract).
   - Optional inputs: no change needed — verify the copied names in (a) match the declared input keys exactly; if any differ, that is a mismatch to return, not an edit.
   - Step 2's derivation invocation already documents the input composition; check whether it needs the project-root resolution sentence and add only the minimum.

Nothing else. No test edits. In particular you do NOT create, modify, or delete anything under `.claude/hooks/tests/`.

Worktree: `/home/ivan/.akrogon/worktrees/framework/page-data-build-entry-u6`, created detached at commit `572bf84ec5500ccaa3c89eeae8a19acf9b33a413` (the lane HEAD with both committed repro tests). First run `bun install --frozen-lockfile --backend=copyfile` in the worktree. No shared test resource: sibling worker fix-5 owns `page-data-build-entry.test.ts` and the two build scripts; every file you touch is yours alone this wave. Note: the dispatch test runs a real astro build in its EXECUTE phase — expect 1-4 minutes per run.

## 5. Do-not, reasons and exceptions

- Do NOT edit any test file: a red repro means the product is wrong — fix the product. A planned test that is wrong or stays red once your code is correct is a mismatch returned to A, never a test fix in your worktree.
- Do NOT generalize the input copy beyond the six keys or beyond `site_annotations`: other repair lanes are frozen — the satellite lane's envelopes and handoffs are production-shaped and regression-covered, and a generic copy would change their emitted bytes and refit every batch.
- Do NOT bind `site_media_map_path` in the blueprint: the default-destination project lane carries no such binding anywhere, and correction 9 scopes the binding to lanes with a non-default destination — which no current blueprint has. The copy mechanism covers it whenever such a binding appears.
- Do NOT touch national-brand-website.md or ecommerce-website.md: they carry no built-site client-review phase (their `lens-client-review` is the mockup loop).
- Do NOT restructure `batch-lane.ts` — the copy is a small localized addition; the merge, schema_facts join, and partition logic are frozen.
- Never run any `git stash` subcommand: every worktree of a repo shares one stash and a pop can lift a sibling's edit. To set work aside: commit it as a WIP commit and, before returning, `git reset --soft 572bf84ec5500ccaa3c89eeae8a19acf9b33a413` and make the unit's returned commit once, so A's cherry-pick carries all the work in one commit.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.

Restated: the kind scoping, the key list, and the blueprint scope are pinned because the reproduction contract encodes exactly them and the frozen lanes' regression tests pin everything else. The only sanctioned deviation is a mismatch return.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. Read the dispatch test fully, then the batch-lane `repair` function, then the subroutine and blueprint. Run the dispatch test red and capture which assertion fails first (should be `item.writer_content_path` undefined).
3. Edit `batch-lane.ts` (criterion 1 machine half). Run the dispatch test — the input assertions should pass and execution should proceed; observe how far it gets.
4. Edit the blueprint inputs block and fix-loop paragraph (criterion 1 blueprint half).
5. Edit `dev-assemble-batch/SKILL.md` and `targeted/apply-site-annotations.md` (contract truthfulness).
6. Run the full dispatch test to green, then the three regression files, then typecheck. Iterate.

Advisory size: 4 files, under 60 turns. The dispatch test's EXECUTE phase runs the real build entry including a real astro build; total run 1-4 minutes — run in the foreground with a timeout of 300+ seconds.

## 7. Commands

```
bun test --isolate ./.claude/hooks/tests/page-data-annotations-dispatch.test.ts
bun test --isolate ./.claude/hooks/tests/repair-skill-admission.test.ts
bun test --isolate ./.claude/hooks/tests/batch-lane-fixtures.test.ts
bun test --isolate ./.claude/hooks/tests/batch-size-fit.test.ts
bun run hooks:typecheck
```

Keep command output through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line in your report. Never run `akrogon verify`.

## 8. Done-when, evidence and report

All five criteria green, one commit on top of `572bf84ec5`, and the report below filled. Link each done-criterion to its evidence.

Changed files and reasons: <paths and why>
Tests run: <commands and results, citing check lines>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
