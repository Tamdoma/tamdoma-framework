# Plan: remove-operator-bootstrap

Direct synthesis (`debate: no`). Brief and design agree; design wins where they differ. No credentials named, so no env check applies.

## Decisions

- D1: Delete the whole `.claude/skills/admin-bootstrap-operator-ds/` tree. No file inside is referenced from outside (verified by grep over subroutine names, data paths, and exported symbols).
- D2: Remove the `'admin-bootstrap-operator-ds'` entry from `V2_ABSENT_TOKENS` (`test-satellite-network-blueprint.ts:110`). The list stays valid, just shorter. Forced by criterion 2: any remaining mention fails the name grep.
- D3: Remove the row-8 probe branch (`:469`), fixture row 8, and change `rows.length >= 9` to `>= 8` as one atomic edit. Row numbers are stable ids, so row 9 keeps its number (no renumber churn; the gap is intentional).
- D4: Remove the runbook prerequisite bullet (`runbook.md:14`) and the Status Refresh pre-invoke paragraph (`:60`). Keep the section head and the deterministic-report sentence.
- D5: Remove the seven `LEAF_DECLARED_INPUTS` rows (`validate-handoff-schema.test.ts:4330-4336`). Nothing else in that file names the skill.
- D6: Regenerate `context-loading-coverage.md` with `bun run hooks:verify-libraries` (it is generator output from `scan-context-loading.ts`, sorted; never hand-edit).
- D7: Regenerate `.claude/hooks/checksums.json` with `bun .claude/hooks/scripts/generate-checksums.ts` as the last hook-tree write. Ignore walk-order noise on untouched entries; verify only the touched-file hash.
- D8: Update `docs/reference-index.md:5` from 88 to 87 skills. The count is exact today (88 non-underscore dirs), so deletion makes it stale.
- D9: Keep untouched: `verification-gates.test.ts:372` phase string, `pipeline-contract.test.js` bootstrap wording, and other generic `idempotent no-op` uses. They belong to unrelated surfaces.
- D10: No change to `skill-dependencies.yaml` (generated file, zero bootstrap entries, skill produces no input keys), and no static skill index lists the skill. The live skill registry reads directories dynamically, so deletion propagates on its own.

## Read-first

- `brief.md`, `design.md` (this leaf)
- `docs/reference-index.md`, `.claude/skills/AREA.md`, `.claude/hooks/AREA.md`, `.claude/workflow/AREA.md`
- Touched files: `.claude/workspaces/seo/satellite-network/runbook.md`, `.claude/workflow/scripts/test-satellite-network-blueprint.ts`, `.claude/workspaces/seo/satellite-network/test/fixtures/blueprint-integration-fixture/coordination-ask-registry.md`, `.claude/hooks/tests/validate-handoff-schema.test.ts`
- Lessons: `learnings/history/2026-09-13-checksums-after-post-generation-edits.md`, `learnings/history/2026-09-14-checksums-generator-walk-order.md`, `learnings/history/2026-09-26-doc-gate-misses-second-changed-claim.md`, `learnings/history/2026-09-13-bun-test-path-needs-dot-slash.md`, `learnings/history/2026-09-13-leaf-artifacts-authoritative-checkout.md`

## Needed interfaces

None. Pure deletion; no new code, no new contracts.

## Acceptance criteria (from brief, fixed before tests)

1. `.claude/skills/admin-bootstrap-operator-ds/` is deleted.
2. References removed: two runbook sentences, two blueprint pins (list entry plus row-8 check), seven handoff-test rows, coverage row, reference-index count. A repo grep for the name outside `issues/` and `learnings/` returns nothing, recorded in the report.
3. Configured checks pass: `bun run hooks:parity && bun run contracts:verify`.

Negative case: the checks fail if any reference remains (in particular, leaving the row-8 probe while deleting the runbook text fails `coordination-registry-probes`, which is why D3 is atomic).

## Checklist (in order)

1. `rm -rf .claude/skills/admin-bootstrap-operator-ds/` (D1; criterion 1).
2. `.claude/workflow/scripts/test-satellite-network-blueprint.ts`: delete `:110` entry (D2); delete `:469` row-8 branch and set `:474` count to `>= 8` (D3).
3. `coordination-ask-registry.md`: delete fixture row 8 (D3).
4. `runbook.md`: delete `:14` bullet and `:60` paragraph (D4).
5. `validate-handoff-schema.test.ts`: delete `:4330-4336` rows (D5).
6. Run `bun run hooks:verify-libraries`, confirm PASS output and the bootstrap row is gone (D6).
7. `docs/reference-index.md:5`: 88 → 87 (D8).
8. Run `bun .claude/hooks/scripts/generate-checksums.ts` last; confirm the handoff-test hash matches, ignore order noise (D7).
9. Name grep returns nothing outside `issues/`/`learnings/`; paste the empty output into the report (criterion 2).
10. `bun run hooks:parity && bun run contracts:verify` green (criterion 3), plus `bun run test:satellite-network-blueprint` green (touched surface, not in configured checks).

## Docs affected

- `.claude/workspaces/seo/satellite-network/runbook.md` (operator runbook): remove the two bootstrap sentences.
- `coordination-ask-registry.md` (blueprint fixture): remove row 8.
- `.claude/hooks/tests/context-loading-coverage.md` (generated): regenerate.
- `docs/reference-index.md` (human index): skill count 88 to 87.
- Agent docs: none affected beyond the deleted skill itself; `skill-dependencies.yaml`, `.claude/docs/commands.md`, and `.claude/workflow/orchestrator.md` never named the skill.

## Open limitation

The reference-index skill count is maintained by hand and no check enforces it, so a future skill add or remove can drift it again. Out of scope to automate here.

## Dependencies

None. `remove-legacy-route` (which kept the runbook pin) is merged.

## Implementation notes (2026-09-28)

- IN1: `.claude/hooks/tests/skill-effort-pins.test.ts:102-106` hardcodes live-scan counts (`pins.length` 87, `{ high: 6, low: 10, medium: 71 }`). The deleted skill pins `effort: medium`, so update to 86 and `medium: 70`. Refines D1 for criterion 3 (`selftest` blocks). No other hardcoded live-tree count is affected: `parallel-execution-mandate.test.ts` covers 7 named skills excluding this one, and fixture/binding tests assert zero violations dynamically.
