# Brief 1: Batch isolation core (fixture + inject + batch skill)

## 1. Goal

Land plan D1, D2, D3. After this, the fixture generates 3 one-item handoffs, `inject-context.ts` injects each unit's own brief, and `design-variant-batch` carries the isolated-worker contract.

## 2. Numbered acceptance criteria

1. Exact command writes 3 handoffs with one `work.items` entry each (plan A4).
2. `inject-context.ts --render meta-batch-slot-<n>` on each handoff contains that unit's own marker and neither sibling marker, contains `build/variant-builder` subroutine + functional contract, contains zero text from the 4 deleted docs (plan A2/A3).
3. `design-variant-batch/SKILL.md` has `batch.libraries: []`, `batch.inject: {create: [spec_path]}`, `batch.reads.create: [tokens_path, content_files, ia_path]`; Work allows on-demand `asset_paths`, `reference_path`, motion-reference; bans sibling `spec_path`/`path` and re-reading own brief; model/effort lines unchanged (plan A1).
4. Negative: `check-batch-reads.ts design-variant-batch <items>` exits 1 when a unit misses `tokens_path` or names a dangling `ia_path` (plan A5).

## 3. Read-first list

- `.claude/skills/design-variant-batch/SKILL.md`
- `.claude/skills/_shared/scripts/inject-context.ts`
- `.claude/skills/_shared/scripts/check-batch-reads.ts`
- `.claude/skills/_shared/scripts/make-batch-handoffs.sh`
- `.claude/skills/design-compose-batch/SKILL.md` (copy its Work two-turn wording pattern)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Open the reference index only on a gap.

## 4. Change list and needed interfaces

Files:
- NEW `.claude/skills/design-create-mockup/test/batch-fixtures/`: `manifest.yaml`, `_batch-assignments.yaml`, `variant-01-brief.md`, `variant-02-brief.md`, `variant-03-brief.md`, `objective.txt`, plus real `tokens.yaml`, `content/homepage.md`, `ia.yaml`, one staged font file, one `asset_paths` file, one `reference_path` file.
- EDIT `.claude/skills/_shared/scripts/inject-context.ts`: `Frontmatter.batch` gains `inject?: {create?: string[]}`; batch branch appends one `## Unit brief: <unit_id>` section per create item after libraries, before subroutines; repair/review never injected; missing/dangling exits non-zero naming `unit <id> key <key> path <path>`.
- EDIT `.claude/skills/design-variant-batch/SKILL.md`: batch block + Work only.

Literals:
- Manifest envelope: `blueprint` (repo-relative), `output_dir` (repo-absolute, leading `/`), `units[]` with `unit_id, unit_type: variant, path: variant-NN-[slug].html, spec_path, tokens_path, content_files, ia_path, asset_paths, reference_path`. Only `path` rebased.
- Generator: `bash .claude/skills/_shared/scripts/make-batch-handoffs.sh <fixture>/manifest.yaml <fixture>/_batch-assignments.yaml .temp/homepage-variant-process/isolated-variant-workers/handoffs fixture__mockups 1 <fixture>/objective.txt .spec/testing/logs/homepage-variant-process mockups design-variant-batch`
- Markers: unique per brief, e.g. `ISOLATED-MARKER-ALPHA-01/02/03`. One brief lists the staged local font as available.
- Heading: `## Unit brief: <unit_id>`.

## 5. Do-not, reasons and exceptions

- Do not touch `batch.repairs`, `reads.repair`, model/effort lines: sibling-owned / pinned; exception is a revised brief from B.
- Do not edit `check-batch-reads.ts` or `make-batch-handoffs.sh`: already generic; exception is red evidence proving a gap, returned as mismatch.
- Do not touch routes, blueprints, hooks, kit, builder docs: later briefs own them; exception is a revised brief.
- Do not change manifest/generator/heading literals: shared with sibling leaves; return a mismatch with evidence instead.
- Restated: exclusions protect sibling ownership and shared literals; the only exception is a revised brief from B authorizing the change.

## 6. Ordered steps

1. Fixture files (criterion 1): write manifest (3 units, `output_dir` leading `/`), assignments (3 batches, `units_per_batch: 1`), 3 briefs with unique markers + staged-font case, objective, fact files. Run the exact generator command; expect 3 handoffs before proceeding.
2. `inject-context.ts` (criterion 2): derive the render check first (run `--render` on one handoff, confirm marker absent = red), then add type + branch + render + error. Re-run on all 3 handoffs; confirm own-marker-only + subroutine + contract, no deleted-doc strings.
3. `design-variant-batch/SKILL.md` (criterion 3): edit batch block + Work. Verify frontmatter grep + Work bans/allow-list text.
4. Negative reads (criterion 4): craft 2 items JSON files (missing `tokens_path`, dangling `ia_path`), run `check-batch-reads.ts`, confirm exit 1 with unit/key/path named.
5. Run section 7 command.

Advisory size: about 3 files + fixture dir, under 28 turns.

## 7. Commands

`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=15e2c8d1606893a8acaddf89889e115f0f70b4e2`. Run from the worktree root. No full suite.

## 8. Done-when, evidence and report

Done when criteria 1-4 pass with pasted command results and handoff/render artifact paths. E2E artifact for this brief: `.temp/homepage-variant-process/isolated-variant-workers/handoffs/` + rendered contexts if written.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
