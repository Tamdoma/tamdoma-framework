# Brief 3 — finished-site-review U3: finding routing and repair machinery

## 1. Goal

Implement plan D6/D7: route rendered-review findings to their owning producer. Add the `rendered_review` repair kind to the `development-render-verify` gate route, one `targeted/rendered-review.md` repair subroutine per reachable batch parent, its `batch.repairs` registration in the three batch skills, the orchestrator's per-producer repair recipe, and the contract-table/test updates that keep `contracts:verify` and the handoff schema suite green.

## 2. Acceptance criteria

1. `.claude/skills/_shared/scripts/gate-repairs.ts` `ROUTE_KINDS['development-render-verify']` becomes `['failing_checks', 'rendered_review']`. Everything else in the file is unchanged (passthrough keys already flow verbatim; do not add a `producer` schema check — `checkFinding` already accepts extra keys).
2. `.claude/hooks/tests/gate-repairs-adapter.test.ts`: the `development-render-verify` route row gains `rendered_review`; add one test asserting a `rendered_review` finding's `producer`, `judgment` and `evidence` fields pass through into the emitted `repairs.json` entry unchanged. Commit message ends with `Test-Change: .claude/hooks/tests/gate-repairs-adapter.test.ts` — this is an existing hooks test file; trailer is mandatory.
3. Three new repair subroutines, each a `targeted/failing-checks`-shaped "fix only what `repair.items` flags" doc:
   - `.claude/skills/dev-build-astro/subroutines/targeted/rendered-review.md` (assembled pages: rendered surface/section/rhythm/status-page defects; items name judgment + route + evidence; edits only the flagged page output under `output_path`)
   - `.claude/skills/design-create-compositions/subroutines/targeted/rendered-review.md` (composition maps: add/declare the action the review names; items name judgment + route + evidence)
   - `.claude/skills/write-content/subroutines/targeted/rendered-review.md` (writer content: restore flattened structure — table, list, feature row — from the flagged evidence)
   Each declares `inputs:` with `path`, `spec_path`, `output_path` required plus the parent's existing optional inputs copied from its sibling targeted doc (`failing-checks.md` for dev-build-astro, `missing-slots.md` for design-create-compositions, `violations.md` or `missing-sections.md` for write-content).
4. Batch skill registrations: `dev-assemble-batch`, `design-compose-batch`, `write-batch` SKILL.md each gain `rendered_review: targeted/rendered-review` under `batch.repairs`. For `design-compose-batch`, `batch.reads.repair` must already carry `path, spec_path, content_files, component_map_path, tokens_path, wireframe_path` — it does; verify and leave unchanged. `dev-assemble-batch` has no `reads` block — add none. `write-batch` has `reads.repair` — check it (currently `[spec_path]` per its file) and extend with `path` only if absent.
5. `.claude/workflow/orchestrator/parallel.md` repair-lane section gains the recipe: a `repairs.json` carrying per-entry `producer` fields is dispatched per producer — the operator derives one filtered envelope per distinct batch-skill `producer` value (copy the envelope verbatim, keep only that producer's `repairs[]` entries, write `<repairs-dir>/repairs.<producer>.json`) and runs `batch-lane.ts repair <filtered> ... <producer>` once per group; entries whose `producer` is `operator` (or names a non-batch skill) are read as the operator disposition list and never dispatched. Keep it to ~4 sentences inside the existing numbered list.
6. `.claude/workflow/skill-dependencies.yaml` gains `page_mockups_path` (producer `design-create-mockup`, pattern `/.spec/workspaces/[workspace]/deliverables/design/page-mockups/[project]/`) via `bun run generate:deps` — the file is generated; if the generator does not pick the key up automatically, add the manual entry matching existing field style and rerun `bun run contracts:verify` until clean.
7. `.claude/hooks/tests/validate-handoff-schema.test.ts` spec-contract table gains rows: `{ skill: 'test-verify', entry: 'verify/finished-site-review', required: ['phase_handoff_path', 'previous_phase_handoff_path', 'dist_root'], optional: [...] }` matching U2's declared inputs (use `['component_library_path', 'composition_maps_path', 'design_system_path', 'page_mockups_path', 'project_path']`; if U2's file isn't on disk in your worktree, proceed with this list — A reconciles at merge). Same `Test-Change:` trailer rule on the commit touching it.
8. `bun run contracts:verify` and `bun test ./.claude/hooks/tests/gate-repairs-adapter.test.ts` and `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts` pass.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/composition-contract/finished-site-review/plan.md` D5–D7, D11
- `.claude/skills/_shared/scripts/gate-repairs.ts` — ROUTE_KINDS, emit
- `.claude/hooks/tests/gate-repairs-adapter.test.ts` — the route table (~line 96) and unmappable test
- `.claude/skills/dev-build-astro/subroutines/targeted/failing-checks.md`, `.claude/skills/design-create-compositions/subroutines/targeted/missing-slots.md`, `.claude/skills/write-content/subroutines/targeted/{violations,missing-sections}.md` — the shapes to copy
- `.claude/skills/{dev-assemble-batch,design-compose-batch,write-batch}/SKILL.md` — `batch:` maps
- `.claude/workflow/orchestrator/parallel.md` — Repair Lane numbered list (~line 181)
- `.claude/hooks/tests/validate-handoff-schema.test.ts` ~line 4560 — entry table
- `.claude/workflow/skill-dependencies.yaml` header — generated-file rule; `.claude/workflow/scripts/generate-skill-deps.ts` if regeneration needed

## 4. Change list and needed interfaces

Owned paths:

- `.claude/skills/_shared/scripts/gate-repairs.ts`
- `.claude/hooks/tests/gate-repairs-adapter.test.ts`
- `.claude/hooks/tests/validate-handoff-schema.test.ts`
- `.claude/skills/dev-build-astro/subroutines/targeted/rendered-review.md` (new)
- `.claude/skills/design-create-compositions/subroutines/targeted/rendered-review.md` (new)
- `.claude/skills/write-content/subroutines/targeted/rendered-review.md` (new)
- `.claude/skills/{dev-assemble-batch,design-compose-batch,write-batch}/SKILL.md`
- `.claude/workflow/orchestrator/parallel.md`
- `.claude/workflow/skill-dependencies.yaml` (regenerated)

Consumed by: U4 replays `gate-repairs emit` and `batch-lane repair` against the recorded findings — keep both CLIs backward compatible (positional args unchanged). Shared test resource: none. Do not touch `repairs-envelope.ts`, `batch-lane.ts` or `check-batch-reads.ts` — producer routing is docs + filtered derived envelopes, not code (plan D6 revision: smallest diff; `batch-lane` already accepts any repairs file path).

## 5. Do-not, reasons and exceptions

- Do not change `repairs-envelope.ts` schema, `batch-lane.ts`, `check-batch-reads.ts`, `advance-phase.ts`, or any verdict semantics — the envelope passthrough already carries `producer`; per-producer dispatch lives in the orchestrator recipe, not in code.
- Do not add kinds other than `rendered_review` — one kind covers all review judgments; `judgment` rides on the entry, not the kind.
- Do not write a `targeted/` doc for `dev-extract-batch` or `design-variant-batch` — producers named by the review are limited to the three batch skills plus `operator`.
- Do not emit or consume `.env`; none is involved.
- Mismatch rule: if a read-key set, kind name or table shape conflicts with live code, return a mismatch with evidence; exception is a revised brief from A.

Reasons restated: smallest-diff routing (docs + filtered envelopes beats a batch-lane signature change); findings must stay non-halting and producer-routed per the brief.

## 6. Ordered steps

1. Read read-first files; edit `gate-repairs.ts` ROUTE_KINDS.
2. Update `gate-repairs-adapter.test.ts` (route row + passthrough test); run it.
3. Write the three `targeted/rendered-review.md` docs and register `rendered_review` in the three batch SKILL.md `batch.repairs` maps (check `write-batch` `reads.repair`).
4. Edit `parallel.md` (per-producer recipe).
5. Add `page_mockups_path` to `skill-dependencies.yaml` via `generate:deps` (manual entry only if the generator misses it); add the spec-contract row to `validate-handoff-schema.test.ts`.
6. Run `bun run contracts:verify`, `bun test ./.claude/hooks/tests/gate-repairs-adapter.test.ts`, `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts`; paste results.

Advisory size: ~10 files, mostly small docs; ~20 turns.

## 7. Commands

`AKROGON_BASE=286235e6e7d27ff78da601d7eb83c551466aa106; : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`

Plus: `bun test ./.claude/hooks/tests/gate-repairs-adapter.test.ts` and `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts`. Run `bun install` first if needed.

## 8. Done-when, evidence and report

Criteria green with pasted outputs; commit only owned paths on your detached worktree (`U3: rendered_review finding routing`); commits touching `gate-repairs-adapter.test.ts` and `validate-handoff-schema.test.ts` end with `Test-Change: <path> <added rendered_review route coverage and passthrough case; no existing expectation changed>` (one trailer line per file; if one commit touches both, list both).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
