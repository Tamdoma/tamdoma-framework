# Sub-brief 1: cover-image-sizes — checklist `sizes` rule

Worktree: `/home/ivan/.akrogon/worktrees/framework/cover-image-sizes-u1` (detached at `dd5080d`)

## 1. Goal

Implement plan decisions D1 and D2-checklist-half for leaf cover-image-sizes: the dev-build-astro performance checklist teaches the painted-width `sizes` rule for `object-fit: cover` images exactly once, in section "OptimizedImage Component (Recommended)".

## 2. Numbered acceptance criteria

1. `.claude/skills/dev-build-astro/libraries/performance-checklist.md`, section "OptimizedImage Component (Recommended)", states: for an `object-fit: cover` image, `sizes` is the painted CSS width at each breakpoint, `max(box width, box height x image width / image height)`, from the real layout constraint (not a copied `min-height`) and the active source's aspect ratio; `sizes` is never multiplied by device pixel ratio; contained (non-cover) images keep box-width `sizes`; `sizes` above 1920 is ineffective because photo intake resizes every source to max 1920px, and the rule says so.
2. The same section carries one worked tall-cell example reusing the cell's own height expression: a 3:2 photo in a cell `335px` wide and `clamp(680px, 52vw, 900px)` tall → `sizes="(max-width: 768px) 100vw, max(335px, calc(clamp(680px, 52vw, 900px) * 1.5))"`.
3. "Quick Wins Checklist / Images" `sizes` item points to section "OptimizedImage Component (Recommended)" by name and states no rule of its own.
4. The literal text `For remote images` elsewhere in the file is unchanged (a test greps for it); that text and its section are not moved or renamed.

## 3. Read-first list

- `.claude/skills/dev-build-astro/libraries/performance-checklist.md` — your file; the target section is under "## LCP Optimization" → "### OptimizedImage Component (Recommended)"; Quick Wins is "## Quick Wins Checklist" → "### Images".
- `.claude/skills/_shared/scripts/photo-intake-optimizer.ts` — the `resize({ width: 1920, withoutEnlargement: true })` cap the rule cites.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns: `.claude/skills/dev-build-astro/libraries/performance-checklist.md` only.
- Add a `sizes` guidance block inside "OptimizedImage Component (Recommended)" (prose + the worked example; match the file's existing `astro`/`css` fenced style).
- Change the Quick Wins `sizes` bullet (line ~668, currently `- [ ] Provide \`sizes\` attribute for responsive images`) to name the section.

No interfaces. Wave 1, no prerequisites, no shared resource.

## 5. Do-not, reasons and exceptions

- Do not edit `kit/pattern-optimized-image-template.astro` — another unit owns it.
- Do not edit anything under `test/` — tests are committed and locked.
- Do not add rules to other sections or restate the rule twice — one definition is the whole point.
- Do not touch the "For remote images" text — `test/remote-image/run.js` greps that literal.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A.

## 6. Ordered steps

1. Read the checklist file; locate both target sections. (criteria 1–3)
2. Add the rule block + worked example under "OptimizedImage Component (Recommended)". (criteria 1, 2)
3. Rewrite the Quick Wins `sizes` bullet as a pointer. (criterion 3)
4. Verify `For remote images` is untouched: `git diff` shows no change near it. (criterion 4)
5. Commit on the detached HEAD with a conventional message, e.g. `docs(dev-build-astro): teach painted-width sizes for object-cover images`.

Advisory size: 1 file, under 10 turns.

## 7. Commands

No targeted test command is named for this unit (guidance prose; the repo has no text-pinning test for this file). Run `git diff` to self-review.

## 8. Done-when, evidence and report

All 4 criteria met, commit exists, report filled:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
