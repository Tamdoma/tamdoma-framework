# Implementation report: route-and-parity

## Changed files and reasons

- `.claude/hooks/validation/validate-spec-path.ts` — exported `SpecPatternFamily` and added `specPathFamily(normalized, workspace)` returning the first matching pattern's family (D3). No lane or `decideSpecPath` change.
- `.claude/hooks/validation/validate-handoff-schema.ts` — `validateSubroutineOutputParity` drops candidates whose normalized path classifies as `context` family before computing `uncovered` (D4).
- `.claude/skills/arch-create-wireframe/SKILL.md` — default route: `prep/compute-template-batches` inserted before finalizers; `section-traceability` before `wireframe-merge` (D1).
- `subroutines/prep/compute-template-batches.md` — `outputs_written: [manifest_path]` (D2).
- `subroutines/extraction/ia-deliverable.md` — `outputs_written: [ia_sections_path]` (D2).
- `subroutines/research/page-section-intelligence.md` — `outputs_written: [section_research_path]` (D2).
- `.claude/hooks/tests/validate-handoff-schema.test.ts` — new `wireframe-default-route-parity` describe: positive default-route handoff, outside-family parity mismatch, missing `ia_path`, reversed-order provenance, `preWriteValidation` on both unit-specs paths (criteria 1, 2, 5).
- `.claude/hooks/checksums.json` — regenerated last (D7).
- `declared-output-window.ts` unchanged — criterion-5 write check passed without it (D5).

## Commands run

- `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts -t "wireframe-default-route-parity"` — red: 3 pass, 2 fail (missing provenance, no parity coverage); green: 5 pass, 0 fail.
- `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts` — 285 pass, 0 fail.
- `grep -n "compute-template-batches\|section-traceability\|wireframe-merge" .claude/skills/arch-create-wireframe/SKILL.md` — route lines 145-147: prep, traceability, merge (criterion 4).
- `bun .claude/hooks/scripts/generate-checksums.ts` — wrote 210 checksums.
- `AKROGON_BASE=d6e72a03015913ca91dd87ffcc5e7f7af1b064ac bun run hooks:parity` — 13 pass, 0 fail.
- `bun run contracts:verify` — `contracts: ok` (warnings on `test-audit-backlink-portfolio` `outputs_written` shapes are pre-existing, unrelated).
- `bun run hooks:selftest` — 1434 pass, 0 fail across 98 files.

Worker report: `/tmp/route-and-parity-worker-1-report.md`; brief: `implementation/brief-1.md`.

## Base and head

- Base: `d6e72a03015913ca91dd87ffcc5e7f7af1b064ac`
- Head: `5f5346dc9` on `route-and-parity`

## Known limitations

`_batch-assignments.yaml` stays undeclared — no default-route consumer requires it; batch handoffs consume it in a later phase. Parity trusts the declared path's family classification; write authority is separately enforced by the pretool lane and pinned by the criterion-5 test.

## Unverified criteria

None — all six done-criteria verified.
