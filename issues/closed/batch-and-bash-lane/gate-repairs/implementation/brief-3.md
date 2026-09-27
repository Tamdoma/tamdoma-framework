# Brief 3: content-quality repairs output

## 1. Goal

Make `content-quality-check` write `repairs.json` for route `content-quality-check` (plan D1-D6, D10): per-file violations map to unit ids through the write-content manifest, kind `violations`.

## 2. Numbered acceptance criteria

1. `runContentQuality` writes `<report_dir>/repairs.json` on `pass` (`repairs: []`) and on `fail` (exactly the violating files as `violations` entries with `unit_id`, `path` relative to the manifest `output_dir`, `spec_path`, and `items` carrying rule plus line plus excerpt).
2. Each violating file resolves to its unit through required `inputs.manifest_path` (matched on manifest `units[].path`); a violating file with no manifest entry blocks: no repairs file and a named `UNMAPPABLE_FINDING:content-quality-check:<file>:<unit-unknown>` failure.
3. HALT paths (`ValidatorHalt`, including quarantine) write no repairs file.
4. Advisories never appear in `repairs[]` and never change the verdict file.
5. Existing `bun run test:content-quality` still passes.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/test-content-quality/scripts/content-quality-core.ts` (full: handoff interface, `runContentQuality`, halt paths)
- `.claude/skills/_shared/scripts/gate-repairs.ts` (brief-1 output; import `mapFindings`, do not shell out)
- `.claude/skills/test-content-quality/SKILL.md` and `subroutines/validation/run-content-quality.md` (contracts to update)
- Pattern to copy: `content-quality-core.ts` existing `ValidatorHalt` error style and report writing.

## 4. Change list and needed interfaces

- `.claude/skills/test-content-quality/scripts/content-quality-core.ts`: add `manifest_path: string` to `ContentQualityHandoff['inputs']` (required; resolve with the file's existing resolver, halt `MISSING_INPUT` when absent); build a file-to-unit index from the manifest YAML (`js-yaml` is already a dependency via `frontmatter-utils.ts` precedent — reuse that loader); after writing `report.json`/`report.md`/log, call `mapFindings('content-quality-check', ...)` with `gate_handoff_id` from the handoff `id` field (extend the handoff interface with optional `id` when absent; halt `INVALID_HANDOFF` when the gate handoff has no id) and write `<report_dir>/repairs.json`. Envelope `output_dir` is the manifest's `output_dir` as a repo-absolute `/-rooted` path; entry `path` is relative to it; `units_per_batch` 8. Violations for one file group into one entry; `items` entries are `rule:line:excerpt` strings.
- `.claude/skills/test-content-quality/SKILL.md` (Step 0 inputs, outputs) and `subroutines/validation/run-content-quality.md` (Inputs table, Procedure, add repairs output): declare `manifest_path` required and `<report_dir>/repairs.json` as the gate output.
- Keep the SKILL "Must Not" intact: no new imports from `.claude/hooks/infrastructure/paths`; `_shared/scripts` imports are allowed.

## 5. Do-not, reasons and exceptions

- Do not change what the gate judges (rules, thresholds, advisories); reason: locked exclusion. Exception: none.
- Do not edit `gate-repairs.ts`, `batch-lane.ts`, tests, or other skills; reason: other briefs own them. Exception: mismatch with evidence.
- Granted exception (2026-09-26, worker question): `test/run-fixtures.ts` may be edited ONLY to supply `manifest_path` (generate manifest.yaml fixtures alongside `writeGeneratedUnitSpecs`, wire into handoff inputs). No assertion or expectation changes; any needed expectation change is a mismatch.
- Granted exception 2 (2026-09-26, worker question): one line in `.claude/hooks/tests/validate-handoff-schema.test.ts` `KNOWN_RUNNER_KEY_DEFECTS` cataloguing the new `content-quality-core.ts:manifest_path` read, per that file's established convention for this runner.
- Do not invent a manifest schema; reason: the write-content manifest shape is live — read it (`write-content` prep `init-manifest` plus a real manifest fixture in the repo) and match it. Exception: mismatch when no live shape is found.
- Restated: judging logic frozen, other units' files off limits, manifest shape comes from the live surface; conflicts return as mismatches.

## 6. Ordered steps

1. Read the §3 files plus the live manifest shape; write a scratch fixture (content root with one violating file, manifest, unit specs) under `.temp/cq-probe/` and run the current runner to show red (no repairs file).
2. Implement the core change to green: fail fixture writes the exact envelope; pass fixture writes `repairs: []`.
3. Probe the unmappable case (violating file absent from manifest) and one HALT case (e.g. missing `unit_specs_path`) for criteria 2-3.
4. Update the two contract docs; run `bun run test:content-quality` for criterion 5.
5. Delete `.temp/cq-probe/` and run the §7 command.

Advisory size: 3 files, about 12 turns.

## 7. Commands

From `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/gate-repairs` only:

```bash
export AKROGON_BASE=c537b316dc603a61bf259a506c3009df3b5bb916
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Targeted checks for §6: the runner probes above plus `bun run test:content-quality`.

## 8. Done-when, evidence and report

Done when criteria 1-5 hold with pasted probe outputs and the suite result.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
