# Plan: plural-residue-guard

Add a blocking `plural_residue` finding kind to `scan-skill-shape.ts` with two detectors — `handoff.subroutines` in prose or fenced text, and `- key: subroutines` entries under frontmatter `inputs` — over a residue file walk covering every `.md` under `.claude/skills/`, including `_template`, `_shared`, `_principles`, `_fixtures`, and root files.

## Decisions

- D1: `plural_residue` joins `FindingKind` and `FINDING_CLASSIFICATION` as `blocking` (`scan-skill-shape.ts:24-32,116-125`). `ShapeChecks` and `shapeChecksFromFindings` stay unchanged: that table is the legacy report-only shape surface, and `skill-shape-contract.md:189` defaults new finding kinds to blocking. A `plural_residue` finding lands in `violations` and exits 1.
- D2: One shared residue file list replaces the per-skill markdown walk for both residue detectors. `findMarkdownFiles(skillsRoot)` already recursively enumerates every `.md` under a directory; call it once on `.claude/skills/` in `scanRepo`. Each file's owning skill name is the first path segment relative to the skills root (`_template`, `_shared`, `_principles`, `_fixtures`, `AREA.md` for root files). Findings for real skills merge into that skill's findings before `classifyFindings`; non-skill findings classify with an undefined tracker row and append to `violations`/`shape_findings`. Singular residue gains `_template`/`_shared`/`_principles`/`_fixtures` coverage as report-only findings — deliberate, per the brief's residue-surface sentence.
- D3: Prose detector: `\bhandoff\.subroutines\b` on every line of each residue file, fenced or not. No fence tracking and no `subroutines:` YAML-key detector — `context_loading.targets.subroutines` (`arch-create-wireframe/SKILL.md:43`), `routes:` entry lists, and `subroutines/` paths all lack the `handoff.` prefix and stay clean. Build the literal as `'handoff.' + 'subroutines'` matching the singular rule's self-protection style.
- D4: Frontmatter detector: `extractFrontmatter` on each residue file; skip `null` and `isFrontmatterError`. Read `inputs` only: if an array, scan entries; if an object, scan every array-valued member (`required`, `optional`, any other). An entry is a record whose `key === 'subroutines'` produces one `plural_residue` finding per file at `line: null`. This covers the shipped defect shape (`inputs.optional`, formerly `test-audit-technical-seo/SKILL.md:65`) without line regex.
- D5: `renderHumanReport` gains a non-skill findings section after the skills loop: findings whose `skill` is not in `report.skills` print as `FAIL` (violations) or `INFO` (shape_findings). Without this, a `_template` residue finding exits 1 while the human report shows only `failures=1` with no line.
- D6: Tests in `scan-skill-shape.test.ts`: prose positive, frontmatter `inputs.optional` positive, `_template/SKILL.md` positive, and negatives for `context_loading.targets.subroutines` plus a `routes:` map. Extend T-LIVE to assert zero `plural_residue` violations. Fixture content uses the `'handoff.' + 'subroutines'` concatenation like T12.
- D7: Regenerate `.claude/hooks/checksums.json` via `bun .claude/hooks/scripts/generate-checksums.ts` as the last write to the hook tree — `tests/scan-skill-shape.test.ts` is checksummed (`checksums.json:158`) and the 2026-09-13 lesson requires regeneration after the final hook-tree edit.
- D8: Write leaf artifacts to the registered checkout's `issues/` tree, not the worktree's — the 2026-09-13 lesson: worktree `issues/` writes are force-committed then rejected at implement→check.review.

## Read-first

- `.claude/hooks/scripts/scan-skill-shape.ts` — `FindingKind`/`FINDING_CLASSIFICATION` (`:24-32,:116-125`), `findSkillDirs` exclusion filter (`:180`), `findMarkdownFiles` (`:195-202`), `checkSingularResidue` (`:461-487`), `scanRepo` per-skill loop (`:560-600`), `renderHumanReport` (`:660-700`).
- `.claude/hooks/infrastructure/frontmatter-utils.ts` — `extractFrontmatter`/`isFrontmatterError` (`:62-77`).
- `.claude/hooks/types/index.ts` — `Frontmatter` is `Record<string, unknown>` (`:244-247`).
- `.claude/hooks/tests/scan-skill-shape.test.ts` — `setupFixture`/`run` helpers, T12 singular pattern, T-LIVE live assertion.
- `.claude/workflow/skill-shape-contract.md` — scanner surface and new-kinds-default-blocking rule (`:189`).
- `.claude/skills/arch-create-wireframe/SKILL.md:43` — the legitimate `context_loading.targets.subroutines` shape to keep clean.
- `learnings/LESSONS.md` — checksum regeneration ordering, leaf-artifact checkout, `bun test ./` prefix.

## Interfaces

- `findMarkdownFiles(currentDir: string): MarkdownFile[]` — reused for the residue walk; unchanged.
- `extractFrontmatter(content: string): Frontmatter | null` — reused for the frontmatter detector; unchanged.
- `checkSingularResidue` — refactored to take `(file: MarkdownFile, skillName: string, root: string)` so both detectors share the per-file shape; call sites move to the residue walk.
- `scanRepo` — builds the residue file list once, merges per-skill residue findings into the existing findings array, appends non-skill residue findings post-classification.

## Ordered checklist

1. Types: add `'plural_residue'` to `FindingKind` and `FINDING_CLASSIFICATION` as `'blocking'`. Criterion: `bun run hooks:typecheck` clean.
2. Residue walk: in `scanRepo`, enumerate `findMarkdownFiles(path.join(root, '.claude', 'skills'))`, derive each file's owner name from its first relative path segment, and group files by owner. Criterion: `_template`/`_shared` files appear in the list.
3. Detectors: refactor `checkSingularResidue` to per-file; add `checkPluralResidue(file, skillName, root)` running the D3 prose scan and the D4 frontmatter scan. Criterion: fixture file with `handoff.subroutines` yields one finding; `context_loading.targets.subroutines` yields none.
4. Wiring: merge residue findings into each skill's findings before `classifyFindings`; classify non-skill residue findings with an undefined tracker row and append to `violations`/`shape_findings`. Criterion: a `_template` fixture finding exits 1.
5. Human report: print non-skill findings after the skills loop per D5. Criterion: `_template` fixture run prints a `FAIL plural_residue` line.
6. Tests: add the D6 fixture tests and the T-LIVE `plural_residue` assertion. Criterion: `bun test ./.claude/hooks/tests/scan-skill-shape.test.ts` passes (note the `./` prefix — bare path is a name filter that runs zero tests green).
7. Checksums: `bun .claude/hooks/scripts/generate-checksums.ts` as the final hook-tree write. Criterion: `git status` shows `checksums.json` updated with the new test hash.
8. Verify: `bun run skills:scan` exits 0 on the live tree; `bun run hooks:typecheck` exits 0.

## Verification

- `bun test ./.claude/hooks/tests/scan-skill-shape.test.ts` → all fixtures pass, including the four new residue tests and the T-LIVE `plural_residue` assertion (done-criteria 1-4).
- `bun run skills:scan` → exit 0, zero `plural_residue` violations on the shipped skill set (done-criterion 4).
- `bun run hooks:typecheck` → exit 0 (done-criterion 5).

## Open limitations

- `variants[].required`/`variants[].optional` input lists are not scanned — the design scopes the frontmatter detector to `inputs`. A dead `key: subroutines` declared only under `variants` escapes the guard.
- `skill-shape-contract.md`'s scanner-surface enumeration does not name `plural_residue`; the design owns only the two scanner files, so the contract text stays as-is.
- Singular residue findings in non-skill directories are now possible (report-only); none exist on the live tree today.
