# Brief-7: button contrast + two-col stacking + renderer release (#13, #15)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/live-replay`. Brief path: `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-network-simplify/satellite-route/live-replay/implementation/brief-7.md`.

## 1. Goal

Fix blockers #13 and #15 in-branch per operator decisions and ship
both in ONE new frozen renderer release: style form buttons with a
proven token pair (AA in light and dark), add the 48rem stacking rule
for `.layout-two-col`, bump `RENDERER_VERSION`, run
`freeze-renderer.ts`, never hand-edit frozen dirs.

## 2. Numbered acceptance criteria

- AC1: a rendered page with a submit `<button>` measures ≥4.5
  foreground/background contrast in BOTH light and dark schemes
  (button uses a token pair the design-tokens proof covers; name the
  pair in the report). Proven by a renderer test rendering a form
  page and asserting the button rule + a recomputed ratio, or by the
  closest existing test shape extended.
- AC2: `.layout-two-col` stacks to one column under the 48rem
  breakpoint (new stacking rule in `templates/styles.ts`, asserted
  in a styles test).
- AC3: `RENDERER_VERSION` bumped once, `freeze-renderer.ts` run
  cleanly, new frozen dir byte-complete (its own self-checks pass);
  no file under any `renderers/<version>/` hand-edited (prove with
  `git status` showing only source + the new freeze dir, or the
  freeze tool's own verification).
- AC4: existing renderer + audit test suites green (no regressions).
- AC5: section-7 command passes.

## 3. Read-first list

- `ponytail.md` in this skill folder (`/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`).
- `.claude/skills/dev-render-satellite/templates/styles.ts` (~line 66
  `.layout-two-col` unconditional grid; ~line 112 the 48rem block
  that stacks only `.hero-split-grid`) — #15 lives here.
- `.claude/skills/dev-render-satellite/scripts/render-page.ts`
  (emits `<button class="text-role-body">` with no button class —
  #13 lives here plus styles).
- `.claude/skills/design-create-design-system/` token proof
  (`verify-token-contrast`, pair table) — source of the proven pair
  for AC1; use an already-proven pair, invent no colors.
- `.claude/skills/dev-render-satellite/scripts/freeze-renderer.ts`
  (header usage: bump version, run tool, it re-records expectations;
  refuses to overwrite a complete freeze) + current
  `RENDERER_VERSION` in `render-sites.ts` (1.5.0 at brief time —
  verify live).
- Existing renderer tests (`test/render-page.test.ts`,
  `test/run-render-sites.test.ts`, expectations runner) for AC4
  and the AC1/AC2 insertion points.
- Open the reference index only for a gap in this list.

## 4. Change list and needed interfaces

1. `templates/styles.ts`: stacking rule + button rule (token vars
   only, both schemes AA).
2. `render-page.ts`: button class emission ONLY if the style needs a
   hook the current markup lacks (prefer pure-CSS `button` /
   `form button` selectors; keep the diff minimal).
3. `RENDERER_VERSION` bump + `freeze-renderer.ts` run (new version
   dir).
4. Renderer tests for AC1/AC2 (+ re-recorded expectations the freeze
   tool writes itself).
5. No other files.

## 5. Do-not, reasons and exceptions

- Do not hand-edit anything under `renderers/<version>/` (frozen
  means frozen; the tool owns those bytes). No exception.
- Do not invent colors or pairs (use proven token pairs only).
  No exception.
- Do not change P1/P2 review calibration, audit thresholds, or any
  other module's CSS (two defects, one release, nothing adjacent).
  No exception.
- Do not run the live replay or any `claude -p` session. No exception.
- Restated: styles + minimal markup hook + bump + freeze + tests.
  Only a revised brief from B authorizes a change.

## 6. Ordered steps

1. Read styles/render/tests/token proof; pick the proven pair and
   record why it passes both schemes. Write AC1/AC2 tests red.
2. Implement styles (+ markup hook if unavoidable); tests green.
3. Bump version, run freeze tool, verify freeze self-checks; confirm
   no hand edits in frozen dirs.
4. Full renderer + audit suites green; section-7 command; paste all.

Advisory size: about 5 files, under 22 turns. Work clearly beyond it
returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Run from the worktree:

```bash
AKROGON_BASE=9656ff4f29f7a5e6b7986932bbb75f18adf1c9a2
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Plus the targeted renderer/audit test commands for red/green
evidence (derive from `package.json` `test:render-satellite`,
`test:audit-satellite-network`, etc.). B runs the full suite
separately.

## 8. Done-when, evidence and report

Done when AC1-AC5 hold with pasted red then green output, the named
token pair with both-scheme ratios, freeze verification, and a
passing section-7 run. No end-to-end artifact is owed by this brief.
Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
