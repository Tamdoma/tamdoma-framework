# Brief U5 — contrast measurement script + wiring

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/declared-surfaces-contrast-u5` (run `bun install` there first).

## 1. Goal

One function script measures text contrast on every page of the published build (plan D5), wired into `development-render-verify` as a test-verify verification-phase subroutine (D8). Leaf criteria served: brief 4, 6.

## 2. Acceptance criteria

1. New `.claude/skills/test-verify/scripts/measure-text-contrast.ts`: CLI `<project-path> --dist-root <abs-path>`; resolves the root through `parseDistRoot`/`assertDistRoot` from `.claude/skills/dev-build-astro/scripts/lib/dist-dir.js` (import the CJS via `createRequire`); on any `DIST_ROOT_*` error prints the named code and exits 1 — no fallback, no rebuild.
2. Route inventory: read `routes` from the dist's `.build-origin.json` (already emitted by pattern-build-origin.cjs); when the record lacks `routes`, walk `dist_root` for `**/index.html` and derive routes from paths. Covers every page kind in the inventory (custom, template, secondary, 404, thank-you, form-error — whatever the build emitted).
3. Serves dist via `_shared/libraries/static-http.mjs` `serveStatic`; measures with Playwright `chromium` (headless, `--trace=on` on failure output dir, no video). Viewports 360 and 1440 wide. Schemes: always light; dark too when emitted CSS contains `prefers-color-scheme: dark` (emit by `meta.theme_mode: both`). Per-element: computed foreground color, resolved background color compositing alpha up the ancestor chain to the page root background, font size and weight; text elements include elements whose text sits on a parent wrapper (no `childElementCount` skip, no element cap). Link and button text held to the TEXT threshold (4.5:1; 3:1 only ≥18pt or ≥14pt bold — same as other text). Sections whose background resolves to an image/gradient, opacity < 1 layer, or pseudo-element background → `unresolved`, never a pass.
4. Output JSON report: `{findings: [{route, viewport, scheme, selector, ratio, threshold, state: fail|unresolved, producer}], coverage_basis}` where `producer` resolves from the page's composition record component id when `composition_maps_path` is discoverable (input or conventional `.spec` path), else `dev-build-astro`. Exit nonzero iff any `fail` exists; `unresolved` is reported but does not fail. Prints the report path.
5. `--self-test` mode: negative `dist_root` cases (missing flag, nonexistent dir, file path, empty dir, populated-foreign-build) each produce their named `DIST_ROOT_*` error; a minimal synthetic dist fixture exercises pass/fail/unresolved collector branches.
6. New `.claude/skills/test-verify/subroutines/verify/text-contrast-measurement.md` following the `meta-content-coverage.md` contract shape: frontmatter inputs (`phase_handoff_path` required, `dist_root`), `coverage_basis` line (scope/surface/renditions), finding codes, gate-repairs.ts `failing_checks` kind mapping to `development-render-verify`, and the W3C G18 pixel-evidence repair path documented for `unresolved` (agent obtains numeric pixel evidence next to letters, or repairs and reruns).
7. `.claude/skills/test-verify/SKILL.md`: add `verify/text-contrast-measurement` to routes `default`, `render`, `render-minimal` (NOT `fixture-final`), subroutine table row, context_loading target.
8. Blueprint coverage rows (columns `id|produced_by|consumed_by|source_artifact|consumer_artifact|enforced_by|blocks_at_kind|blocks_at_target|failure_code|evidence`), one per blueprint at `development-render-verify`, modeled on the image-slot-coverage row shape: `.claude/workspaces/website/blueprints/local-business-website.md`, `ecommerce-website.md`, `national-brand-website.md`, `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`. failure_code: new prefix `TCM-<blueprint>-001` style consistent with each file's existing prefixes (PCC-LBW-*, PCC-ECOM-*, PCC-NBW-*, PCC-LAND-*).
9. `bun run contracts:verify` green (it parses the blueprint tables); script `--self-test` green.

## 3. Read-first

- `.claude/skills/dev-build-astro/scripts/lib/dist-dir.js` (the dist_root contract — reuse, don't reimplement)
- `.claude/skills/test-verify/subroutines/verify/meta-content-coverage.md` and `image-coverage.md` (subroutine contract shape, `coverage_basis`, repairs mapping)
- `.claude/skills/_shared/libraries/page-measure.mjs:56-81` (EXPR_CONTRAST collector to extend — port its DOM walk into the Playwright page.evaluate function)
- `.claude/skills/_shared/libraries/static-http.mjs` (serveStatic)
- `.claude/skills/dev-build-astro/scripts/verify-script-execution.js` (browser gate precedent)
- `.claude/skills/test-verify/SKILL.md` routes block; blueprint row examples `local-business-website.md:1534-1546`
- `.claude/skills/_shared/scripts/gate-repairs.ts:22` (ROUTE_KINDS for development-render-verify)
- `ponytail.md`: `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list

New files: `test-verify/scripts/measure-text-contrast.ts`, `test-verify/subroutines/verify/text-contrast-measurement.md`, plus a tiny self-test fixture dir under `test-verify/scripts/fixtures/` if needed (synthetic dist with .build-origin.json). Edits: `test-verify/SKILL.md` (routes + table + context_loading), 4 blueprint tables.

Numeric helpers: import `parseColor`/`compositeColor`/`relativeLuminance`/`contrastRatio`/`isLargeText` from `.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts` (shared helpers only — no satellite pairing tables, no `parseContrastTokens`).

## 5. Do-not

- Do NOT use blepsis or page-measure's launchIsolatedBrowser — the locked design names Playwright (headless Chromium, trace on, no video).
- Do NOT edit contrast-core.ts, semantic-carrier-contract.ts, or anything satellite-side.
- Do NOT make `unresolved` a failure and do NOT add any fallback when dist_root is absent/empty/wrong — named error, exit.
- Do NOT add a verification-gates.json row — this wires as a test-verify subroutine + blueprint `test-verify|verification-phase` row only.
- Do NOT touch blueprint content outside the coverage tables (and the phase-adjacent text only if contracts:verify requires a mention).
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A.

## 6. Ordered steps (advisory: ~8 files, ~45 turns)

1. Read meta-content-coverage.md + routes + contracts-verify rules; draft the subroutine doc.
2. Write `measure-text-contrast.ts` (dist_root gate → route inventory → serveStatic → playwright contexts per viewport/scheme → collector → findings → report + exit).
3. Self-test fixture + `--self-test` mode; run it green.
4. SKILL.md routes/table/context_loading edits.
5. Add the 4 blueprint rows; run `bun run contracts:verify`.
6. Run the section-7 command; commit.

## 7. Commands

`cd /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/declared-surfaces-contrast-u5 && bun install && AKROGON_BASE=148482e13f14200191a612a986f774c62574cf7c bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

All acceptance criteria green; contracts:verify green; commit on the detached worktree. If you change an existing test file, end the commit message with `Test-Change: <path> <source and reason>`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
