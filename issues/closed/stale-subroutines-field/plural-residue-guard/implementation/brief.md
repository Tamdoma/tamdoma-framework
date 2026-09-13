# Implementation brief: plural-residue-guard

## 1. Goal

Add a blocking `plural_residue` finding kind to `.claude/hooks/scripts/scan-skill-shape.ts` with two detectors over a residue walk covering every `.md` under `.claude/skills/` (including `_template`, `_shared`, `_principles`, `_fixtures`, root files): `handoff.subroutines` in prose or fenced text, and `- key: subroutines` entries under frontmatter `inputs`. Plan decisions D1-D8.

## 2. Acceptance criteria

1. A fixture skill containing `handoff.subroutines` in prose produces one `plural_residue` finding and a non-zero scanner exit.
2. A fixture skill declaring `- key: subroutines` under frontmatter `inputs.optional` produces one `plural_residue` finding.
3. A fixture `_template/SKILL.md` containing the field produces a finding; a fixture with `context_loading.targets.subroutines` and a `routes:` map produces none.
4. The shipped skill set produces zero `plural_residue` findings; `bun run skills:scan` exits 0.
5. `bun run hooks:typecheck` exits 0.
6. A `_template` fixture finding prints a `FAIL plural_residue` line in the human report (not only a summary count).
7. `.claude/hooks/checksums.json` is regenerated after the test-file edit (the test file is checksummed at `checksums.json:158`).

## 3. Read-first list

- `.claude/hooks/scripts/scan-skill-shape.ts` — `FindingKind`/`FINDING_CLASSIFICATION` (`:24-32,:116-125`), `findSkillDirs` exclusion filter (`:180`), `findMarkdownFiles` (`:195-202`), `checkSingularResidue` (`:461-487`), `scanRepo` per-skill loop (`:560-600`), `renderHumanReport` (`:660-700`).
- `.claude/hooks/infrastructure/frontmatter-utils.ts` — `extractFrontmatter`/`isFrontmatterError` (`:62-77`).
- `.claude/hooks/types/index.ts` — `Frontmatter` is `Record<string, unknown>` (`:244-247`).
- `.claude/hooks/tests/scan-skill-shape.test.ts` — `setupFixture`/`run` helpers, T12 singular pattern, T-LIVE live assertion.
- `.claude/skills/arch-create-wireframe/SKILL.md:43` — legitimate `context_loading.targets.subroutines` shape to keep clean.
- This skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

- `scan-skill-shape.ts`:
  - Add `'plural_residue'` to `FindingKind` and `FINDING_CLASSIFICATION` as `'blocking'`. Leave `ShapeChecks`/`shapeChecksFromFindings` unchanged.
  - In `scanRepo`, enumerate `findMarkdownFiles(path.join(root, '.claude', 'skills'))` once; each file's owner name is the first path segment relative to the skills root (`_template`, `_shared`, `AREA.md` for root files).
  - Refactor `checkSingularResidue` to per-file shape `(file: MarkdownFile, skillName: string, root: string)`; add `checkPluralResidue(file, skillName, root)` with the two detectors below.
  - Prose detector: `/\bhandoff\.subroutines\b/` on every line, fenced or not; no fence tracking, no `subroutines:` YAML-key detector. Build the literal as `'handoff.' + 'subroutines'` matching the singular rule's style.
  - Frontmatter detector: `extractFrontmatter` on each residue file; skip `null`/`isFrontmatterError`. Read `inputs` only: if an array, scan entries; if an object, scan every array-valued member. One `plural_residue` finding per file at `line: null` when an entry record has `key === 'subroutines'`.
  - Wiring: merge residue findings into each skill's findings before `classifyFindings`; classify non-skill residue findings with an undefined tracker row and append to `violations`/`shape_findings`.
  - `renderHumanReport`: after the skills loop, print findings whose `skill` is not in `report.skills` as `FAIL` (violations) or `INFO` (shape_findings).
- `scan-skill-shape.test.ts`: new tests for criteria 1-3 and 6; extend T-LIVE to assert zero `plural_residue` violations. Fixture content uses `'handoff.' + 'subroutines'` concatenation like T12.
- `.claude/hooks/checksums.json`: regenerate via `bun .claude/hooks/scripts/generate-checksums.ts` as the last write to the hook tree.

## 5. Do-not, reasons and exceptions

- Do not add `plural_residue` to `ShapeChecks`/`shapeChecksFromFindings` — that table is the legacy report-only surface; new kinds default to blocking per `skill-shape-contract.md:189`.
- Do not add a `subroutines:` YAML-key detector — `context_loading.targets.subroutines`, `routes:` lists and `subroutines/` paths are legitimate and would false-positive.
- Do not scan `variants[].required`/`variants[].optional` — the design scopes the frontmatter detector to `inputs`; the gap is a recorded open limitation.
- Do not edit `skill-shape-contract.md` or any file outside the two scanner files plus regenerated `checksums.json` — the design owns only those surfaces.
- Do not commit — B commits after the full suite.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.

Restated: no shape-check entry, no YAML-key detector, no variants scan, no out-of-scope edits, no commit; scope/interface changes come back as a mismatch, not a workaround.

## 6. Ordered steps

1. Write the new tests first in `scan-skill-shape.test.ts` (criteria 1-3, 6; T-LIVE assertion). Run `bun test ./.claude/hooks/tests/scan-skill-shape.test.ts` and capture the red evidence (new tests fail, `plural_residue` unknown). Note the `./` prefix — a bare path is a name filter that runs zero tests green.
2. Implement the scanner changes per section 4 in `scan-skill-shape.ts`. Rerun the same test command; capture green.
3. Run `bun run skills:scan` on the live tree; capture exit 0 and zero `plural_residue` (criterion 4).
4. Run `bun run hooks:typecheck`; capture exit 0 (criterion 5).
5. Regenerate checksums: `bun .claude/hooks/scripts/generate-checksums.ts` as the final hook-tree write (criterion 7).

Advisory size: 2 files plus regenerated checksums, under 25 turns.

## 7. Commands

Changed-test command (run as work lands):

```bash
AKROGON_BASE=8cc26fbafc4a593f122cc38fa28172125f7bed87 bun run hooks:parity && bun run contracts:verify
```

Targeted test for this brief's criteria:

```bash
bun test ./.claude/hooks/tests/scan-skill-shape.test.ts
```

## 8. Done-when, evidence and report

All seven criteria verified with pasted command output. `bun run skills:scan` exit 0 on the live tree is the end-to-end invocation; no browser flow exists here.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
