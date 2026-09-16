# Review A: route-and-parity

- Base: `d6e72a03015913ca91dd87ffcc5e7f7af1b064ac`
- Reviewed head: `5f5346dc9` on `route-and-parity`
- Debate: off (`debate: "no"`); no positions/rebuttal artifacts, expected.

## Scope reviewed

Full diff base→head: `validate-spec-path.ts` (exported `SpecPatternFamily`, added `specPathFamily`), `validate-handoff-schema.ts` (context-family filter in `validateSubroutineOutputParity`), `arch-create-wireframe/SKILL.md` route list, three subroutine `outputs_written` frontmatters, new `wireframe-default-route-parity` describe in `validate-handoff-schema.test.ts`, regenerated `checksums.json`. `declared-output-window.ts` untouched, matching D5's condition (write check passed without it).

## Verification evidence

- `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts` — 285 pass, 0 fail (rerun by reviewer).
- `bun .claude/hooks/scripts/generate-checksums.ts` — rerun; only `_generated` timestamp differs, so committed checksums are fresh (D7 satisfied).
- `AKROGON_BASE=d6e72a0… bun run hooks:parity` — 13 pass, 0 fail.
- `bun run contracts:verify` — `contracts: ok`; `test-audit-backlink-portfolio` warnings are pre-existing and unrelated.
- `grep` on SKILL.md — default route order is `prep/compute-template-batches` → `finalize/section-traceability` → `finalize/wireframe-merge`, matching `kit/process-wireframing.md:178` and the subroutine table (criterion 4).
- AREA.md path check: `.claude/hooks/AREA.md` and `.claude/skills/AREA.md` govern the touched trees; every named path exists from repo root (33/33 verified).

## Findings against criteria

1. Positive handoff test exercises the real default route via `resolveRouteEntries`/`resolvedEffectivePhases`, asserts non-pre-existing `manifest_path`/`ia_sections_path`/`section_research_path`, zero `output-parity-mismatch`, zero non-existent-file errors, `valid: true`. Producer order verified: `ia-deliverable` → `ia_sections_path`, `page-section-intelligence` → `section_research_path`, `compute-template-batches` → `manifest_path`; all precede their consumers. Criterion 1 met.
2. Three negative tests present: outside-family parity mismatch, missing `ia_path`, reversed-order provenance via `resolveInPhaseInputKeys`. Criterion 2 met.
3. `_section-research.yaml` declared under `[section_research_path]` = wireframe output dir; not moved. Criterion 3 met.
4. Route order correct (above). Criterion 4 met.
5. `preWriteValidation` test allows both unit-specs paths under seeded `website` workspace. Criterion 5 met; `declared-output-window.ts` correctly unchanged.
6. Both blocking checks exit 0. Criterion 6 met.

`specPathFamily` implementation matches D3 exactly (first matching pattern's family over `buildValidSpecPatterns`). Parity filter keeps `null`-normalized candidates, so non-.spec declared paths still mismatch — confirmed by the negative test. Provenance block (:337-365) untouched. No regex duplication.

## Nits

- N1: `if (parityCandidates.length === 0) return;` at validate-handoff-schema.ts:303-305 is dead code — the following `uncovered` filter already yields the same early return. Harmless, not worth a repair round.

## Verdict

`ready` — all six done-criteria verified with rerun evidence; no Fix findings.

## Merge record (slot A)

- Rebase target: `origin/main` = `ab16f44787f4441764855442b3c0cb199dc7378f`
- Prior reviewed head: `5f5346dc9`
- Resolved head: `03e0f51954946a29cb3a80be54931d4bc572b6dd`
- Conflict: `checksums.json` only (generated file); resolved by regenerating (212 checksums). `git range-diff d6e72a0..5f5346dc9 origin/main..03e0f5195` shows checksum `_generated`/hash lines only — no content change.
- Post-rebase checks (AKROGON_BASE=ab16f4478): `hooks:parity` 13 pass/0 fail; `contracts:verify` ok (pre-existing test-audit warnings); `hooks:selftest` 1439 pass/0 fail across 99 files.
