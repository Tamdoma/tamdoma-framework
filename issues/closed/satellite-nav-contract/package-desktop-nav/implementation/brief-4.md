# Sub-brief 4 — W2-U4: renderer 1.13.3 freeze

## 1. Goal

Bump `RENDERER_VERSION` to `1.13.3`, run the freeze script, and record expectations — shipping the `nav_links`-capable renderer as a new frozen version. Plan decision P-D10. Wave 2: your worktree starts from the leaf HEAD which already contains U1's binding/render changes (cherry-picked before your worktree was created — verify with `grep nav_links .claude/skills/dev-render-satellite/scripts/site-package-render.ts`; if absent, return a mismatch immediately).

## 2. Numbered acceptance criteria

1. `render-sites.ts:81` `RENDERER_VERSION = '1.13.3'`; `PACKAGE_MIN_RENDERER` unchanged.
2. `renderers/1.13.3/` exists with a frozen bundle (`render.js` + assets) containing the `nav_links` expansion — `grep -n "navLinks\|nav_links" .claude/skills/dev-render-satellite/renderers/1.13.3/assets/site-package-render.js` (or wherever the bundle lands per `freeze-renderer.ts` output layout).
3. `expectations/1.13.3.json` recorded (the freeze script runs `record-expectations.ts --record`).
4. All §7 commands green — including `package-freeze.test.ts`, whose committed cases now spawn `renderers/1.13.3/render.js` and diff its dist byte-for-byte against `renderers/1.13.2/`'s output for the nav_links-free package.

## 3. Read-first list

- `.claude/skills/dev-render-satellite/scripts/render-sites.ts:81` — `RENDERER_VERSION` const.
- `.claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` — sole writer of `renderers/<v>/`; read its CLI contract before running.
- `.claude/skills/dev-render-satellite/test/package-freeze.test.ts` — committed cases: `VERSION_DIR` resolves `renderers/<RENDERER_VERSION>/`; `frozenRender` helper spawns `render.js` with a `RenderRequest` JSON; the `nav_links` expansion case + the 1.13.2-vs-current byte-diff case.
- `.claude/skills/dev-render-satellite/test/package-desktop-nav.test.ts` — its `1.13.2` collapsed case renders through `renderers/1.13.2/render.js` (unchanged) while other cases use `RENDERER_VERSION`.
- `/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths:
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` (one line)
- `.claude/skills/dev-render-satellite/renderers/1.13.3/**` (generated, committed)
- `.claude/skills/dev-render-satellite/expectations/1.13.3.json` (generated, committed)

Interfaces: nothing else changes; consumers pick up `RENDERER_VERSION` automatically.

## 5. Do-not, reasons and exceptions

- Do not bump `PACKAGE_MIN_RENDERER` — old packages must keep rendering.
- Do not hand-edit anything under `renderers/1.13.3/` — it must be the script's output, byte-for-byte.
- Do not touch test files or other units' paths.
- If the freeze script fails or produces a bundle where the committed `package-freeze.test.ts` cases still fail, that is a mismatch — return it with the failing output; do not patch the bundle or the tests. Exception: a revised brief from A.

## 6. Ordered steps

1. Install deps: `bun install --frozen-lockfile --backend=copyfile`.
2. `grep nav_links` sanity check (§1 precondition).
3. Edit `RENDERER_VERSION` to `'1.13.3'`.
4. Run the freeze: `akrogon run-check --name u4-freeze -- bun .claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` (read its `--help`/top-of-file usage first; pass whatever arg the script expects).
5. Verify generated artifacts (§2.2-2.3).
6. Run §7.
7. Commit everything (script line + generated tree): `chore(package-desktop-nav): freeze renderer 1.13.3`.

Advisory: 2 commands + verification, under 20 turns.

## 7. Commands

- `akrogon run-check --name u4-freeze -- <the freeze command from step 4>`
- `akrogon run-check --name u4-package-freeze -- bun test --isolate ./.claude/skills/dev-render-satellite/test/package-freeze.test.ts`
- `akrogon run-check --name u4-render -- bun test --isolate ./.claude/skills/dev-render-satellite/test/site-package-render.test.ts`

## 8. Done-when, evidence and report

`renderers/1.13.3/` + `expectations/1.13.3.json` committed; §7 green.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
