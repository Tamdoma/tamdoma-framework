# W2-U5 — Renderer version bump 1.13.5 → 1.14.0 + freeze

Worktree: `/home/ivan/.akrogon/worktrees/framework/grouped-site-nav-u5`
Lane: leaf `grouped-site-nav` of repo `framework`; wave 2, starts after W1-U1 and W1-U3 have landed on the lane (your worktree is created from the lane HEAD carrying the grouped emitters and the final rules text). Sibling worker u4 runs in parallel on disjoint paths.

## 1. Goal

Implement plan decision D8: freeze the new emitter as renderer version 1.14.0 (criteria 1, 4, 9 product leg).

## 2. Acceptance criteria

- `.claude/skills/dev-render-satellite/scripts/render-sites.ts`: `RENDERER_VERSION` `"1.13.5"` → `"1.14.0"`. `PACKAGE_MIN_RENDERER` stays `"1.12.0"`.
- `.claude/skills/dev-render-satellite/SKILL.md` and `kit/quickref.md`: version references updated to 1.14.0; the `{{{nav}}}`/`{{{nav_links}}}` description names the grouped emit (details.site-nav-group disclosures, menu nested lists) in whatever line already describes them.
- `bun .claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` completes: writes `renderers/1.14.0/render.js` + `assets/` + `closure.json` + `runtimes.json` and records `test/fixtures/renderer-expectations/1.14.0.json`.

## 3. Read-first list

- `render-sites.ts` — `RENDERER_VERSION` :81, `PACKAGE_MIN_RENDERER` :84.
- `.claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` — whole file (reads `RENDERER_VERSION`, builds the bundle, records expectations).
- `.claude/skills/dev-render-satellite/SKILL.md` — version line (:72, :141 area); `kit/quickref.md` — nav hooks line (:13 area).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.

## 4. Change list and interfaces

Owns: `render-sites.ts`, `SKILL.md`, `kit/quickref.md`, and every file the freeze generates under `renderers/1.14.0/` + `test/fixtures/renderer-expectations/1.14.0.json`. No test edits; do not edit `renderers/` by hand — the freeze script owns it.

## 5. Do-not, reasons, exceptions

- No test edits; a red or wrong planned test is a mismatch return.
- Do not edit any frozen `renderers/<v>/` content (the expectations hash would go stale); if the bundle misses grouped emit, return a mismatch naming the missing emitter, never patch render.js.
- Do not bump `PACKAGE_MIN_RENDERER` — 1.12.0 stays the package floor; exceptions: none.

## 6. Ordered steps (~3 edited + generated tree, under 15 turns)

1. Bump `RENDERER_VERSION` to `"1.14.0"` in `render-sites.ts`; update SKILL.md version mentions and the nav description, `kit/quickref.md` line.
2. `flock`-install deps (section 7), then `bun .claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` — read its output; it must write `renderers/1.14.0/` and the expectations JSON.
3. Run the targeted tests. `package-nav-groups.test.ts` must go fully green here; `package-freeze.test.ts`, `site-package-render.test.ts`, `package-desktop-nav.test.ts` green; `run-render-sites.test.ts` if it exists touching the version. If `record-expectations` reruns every version, expect minutes.

## 7. Commands

```
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'
bun .claude/skills/dev-render-satellite/scripts/freeze-renderer.ts
```
Targeted tests via `akrogon run-check --name <label> -- <cmd>` (cite `check <label>` lines):
```
bun test --isolate --timeout=240000 ./.claude/skills/dev-render-satellite/test/package-nav-groups.test.ts
bun test --isolate --timeout=240000 ./.claude/skills/dev-render-satellite/test/package-freeze.test.ts
bun test --isolate --timeout=240000 -t 'nav_links|site-nav|nav' ./.claude/skills/dev-render-satellite/test/site-package-render.test.ts ./.claude/skills/dev-render-satellite/test/package-desktop-nav.test.ts
```
All must pass. `package-nav-groups.test.ts` includes Playwright browser cases — a real browser launch is required; record the exact `launchIsolatedBrowser` error in your report if no Chromium resolves rather than editing tests.

## 8. Done-when, evidence and report

Commit only your chunk including the generated `renderers/1.14.0/` and expectations (`feat(nav-groups): freeze renderer 1.14.0 with grouped nav`); return the commit ID plus:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
