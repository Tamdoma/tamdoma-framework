# Sub-brief 2: cover-image-sizes — template `localWidths` + `sizes` pointer

Worktree: `/home/ivan/.akrogon/worktrees/framework/cover-image-sizes-u2` (detached at `dd5080d`)

## 1. Goal

Implement plan decisions D3 and D2-template-half for leaf cover-image-sizes: the kit's OptimizedImage template always offers the source's own width as a local srcset candidate, and its `sizes` usage note points to the checklist rule instead of carrying its own.

## 2. Numbered acceptance criteria

1. In `.claude/skills/dev-build-astro/kit/pattern-optimized-image-template.astro`, `localWidths` (currently `[400, 800, 1200, imageWidth, imageWidth * 2]` filtered to `<= src.width`, deduped, sorted) also includes the source's own width `(src as ImageMetadata).width` before the existing filter/dedupe/sort. One-line change: add it to the array literal.
2. `imageWidth`/`imageHeight`, emitted `width`/`height`, `src`, and the whole remote (`isRemote`) path are unchanged.
3. Usage note 6 (`Use sizes prop for responsive images`) is rewritten to point by name to `libraries/performance-checklist.md` section "OptimizedImage Component (Recommended)" and states no rule of its own (drop the two example bullets).
4. Committed planned test (already on HEAD, do not touch `test/`): `bun run test:remote-image` — the `CoverLocal` fixture usage (`width={640}` vs a 1600px source) asserts a `1600w` candidate, red until your change, green after.

## 3. Read-first list

- `.claude/skills/dev-build-astro/kit/pattern-optimized-image-template.astro` — `localWidths` at ~line 117; usage notes in the trailing comment block.
- `.claude/skills/dev-build-astro/test/remote-image/run.js` — the `CoverLocal` assertion block; fixture page `test/remote-image/site/src/pages/index.astro`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns: `.claude/skills/dev-build-astro/kit/pattern-optimized-image-template.astro` only.
- `localWidths` array literal gains `(src as ImageMetadata).width`. Keep the existing comment accurate (it says "capped at source width" — adjust wording only if it becomes wrong; no new comment needed).
- Usage note 6 becomes a pointer, e.g. `6. sizes: follow the painted-width rules in libraries/performance-checklist.md, "OptimizedImage Component (Recommended)" (object-fit: cover uses painted width, not box width).` — no standalone rule.

No interfaces. Wave 1, no prerequisites, no shared resource.

## 5. Do-not, reasons and exceptions

- Do not edit `libraries/performance-checklist.md` — another unit owns it.
- Do not edit anything under `test/` or the fixture site — tests are committed and locked; a red `CoverLocal` before your edit is expected and correct.
- Do not alter `imageWidth`/`imageHeight` or remote handling — `width`/`height` props also drive emitted dimensions (design-foreclosed alternative).
- Do not keep a copy of the `sizes` rule in the template — a second definition is design-foreclosed.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A.

## 6. Ordered steps

1. Read the template. (criteria 1–3)
2. Add the source width to `localWidths`. (criterion 1)
3. Rewrite usage note 6. (criterion 3)
4. Install deps in your worktree if needed (`bun install --frozen-lockfile --backend=copyfile`), then run `bun run test:remote-image`; expect all assertions green including `CoverLocal: srcset offers a candidate at the source width`. Keep output via `akrogon run-check --name cover-srcset -- bun run test:remote-image` and cite the printed `check cover-srcset: <exit> <path>` line. (criterion 4)
5. Commit on the detached HEAD, e.g. `fix(dev-build-astro): always offer source width in local srcset`.

Advisory size: 1 file, under 12 turns (build takes a few minutes).

## 7. Commands

Targeted test: `bun run test:remote-image` from the repo root of your worktree (wrap kept output in `akrogon run-check --name cover-srcset --`).

## 8. Done-when, evidence and report

All 4 criteria met, commit exists, report filled:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
