# Review B: plural-residue-guard

Base: `8cc26fbafc4a593f122cc38fa28172125f7bed87`
Reviewed head: `760ba6e1b` (`plural-residue-guard: blocking plural_residue scanner rule over full skills markdown walk`)

## Findings

None.

## Verification evidence

- `bun test ./.claude/hooks/tests/scan-skill-shape.test.ts` — 56 pass, 0 fail (worker red-then-green recorded in report).
- `bun run skills:scan` — exit 0, `compliant=79 exempt=0 failures=0 shape_findings=0 regressions=0 orphans=0`.
- `bun run hooks:typecheck` — exit 0.
- `bun run hooks:selftest` — 1350 pass, 0 fail.
- `test_changed` (`AKROGON_BASE=8cc26fbaf`, `bun run hooks:parity && bun run contracts:verify`) — parity 13 pass/0 fail; `contracts: ok` (pre-existing `outputs_written` warnings in `test-audit-backlink-portfolio`, unrelated).
- Independent scenario: fixture root with `_template/SKILL.md` containing `handoff.subroutines` → `_template: FAIL plural_residue` printed, exit 1.

## Judgment against plan and brief

- D1 blocking classification: `plural_residue` in `FindingKind`/`FINDING_CLASSIFICATION` as `blocking`; `ShapeChecks` untouched, matching the contract's new-kinds-default-blocking rule.
- D2 shared residue walk: `findMarkdownFiles(.claude/skills)` once, owner = first relative path segment, skill-owned findings merged pre-`classifyFindings`, non-skill owners classified with undefined tracker row. Singular residue coverage widened to non-skill dirs as report-only — deliberate per the brief's residue-surface sentence.
- D3 prose detector: `\bhandoff\.subroutines\b` on all lines; `context_loading.targets.subroutines`, `routes:` lists, `subroutines/` paths stay clean (T46 negative).
- D4 frontmatter detector: parsed `inputs` object, array or object-of-arrays, `key === 'subroutines'`, one finding at `line: null` (T45).
- D5 human report: non-skill findings print `FAIL`/`INFO` (T47, independently reproduced).
- D7 checksums: regenerated last; diff shows reordering plus the test-file hash and a previously-missed `posttool-skill.test.ts` entry — consistent with a fresh generation, not a hand edit.
- Exclusions held: no `subroutines:` YAML-key detector, no `variants[]` scan, no contract-doc edit, no tracker rows, no out-of-scope files.
- Tests assert behavior (finding kind, exit code, printed line), not wording; no mocks of the unit under test.

## Verdict

ready
