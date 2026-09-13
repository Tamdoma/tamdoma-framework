# Implementation report: plural-residue-guard

## Changed files and reasons

- `.claude/hooks/scripts/scan-skill-shape.ts` — added `plural_residue` to `FindingKind`/`FINDING_CLASSIFICATION` as blocking (D1); `scanRepo` walks `findMarkdownFiles(.claude/skills)` once and groups residue findings by first path segment, merging skill-owned findings pre-`classifyFindings` and classifying non-skill owners with an undefined tracker row (D2); `checkPluralResidue` carries the prose detector (`\bhandoff\.subroutines\b`, all lines, no fence tracking, D3) and the frontmatter `inputs` detector (array or object-of-arrays, `key === 'subroutines'`, one finding at `line: null`, D4); `renderHumanReport` prints non-skill findings as `FAIL`/`INFO` (D5); `checkSingularResidue` refactored to per-file `(file, skillName, root)` and `makeFinding` takes `skillName: string`; dead `Skill.markdownFiles` field removed.
- `.claude/hooks/tests/scan-skill-shape.test.ts` — T44 prose blocking, T45 `inputs.optional` key, T46 `_template` positive plus `context_loading.targets.subroutines`/`routes:` negative, T47 `FAIL plural_residue` human-report line; T-LIVE asserts zero `plural_residue` violations (D6).
- `.claude/hooks/checksums.json` — regenerated via `bun .claude/hooks/scripts/generate-checksums.ts` as the final hook-tree write (D7).

## Tests run

- `bun test ./.claude/hooks/tests/scan-skill-shape.test.ts` — red first (T44-T47 fail, `plural_residue` unknown), then 56 pass, 0 fail (criteria 1-3, 6)
- `bun run skills:scan` — exit 0, `Summary: compliant=79 exempt=0 failures=0 shape_findings=0 regressions=0 orphans=0` (criterion 4)
- `bun run hooks:typecheck` — exit 0 (criterion 5)
- `bun run hooks:selftest` — 1350 pass, 0 fail
- `test_changed` (`AKROGON_BASE=8cc26fbafc4a593f122cc38fa28172125f7bed87`, `bun run hooks:parity && bun run contracts:verify`) — parity 13 pass/0 fail; `contracts: ok` (pre-existing `outputs_written` warnings in `test-audit-backlink-portfolio`, unrelated)

## Known limitations

- `variants[].required`/`variants[].optional` input lists are not scanned — the design scopes the frontmatter detector to `inputs`; a dead `key: subroutines` declared only under `variants` escapes the guard.
- `skill-shape-contract.md`'s scanner-surface enumeration does not name `plural_residue`; the design owns only the two scanner files.
- Singular residue now also covers non-skill directories as report-only findings; none exist on the live tree.

## Unverified criteria

None.
