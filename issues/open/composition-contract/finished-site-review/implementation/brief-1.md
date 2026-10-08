# Brief 1 — finished-site-review U1: capture pipeline

## 1. Goal

Implement plan D2/D3/D9-fixture half: a deterministic capture pipeline for the finished-site rendered review. One shared library plus one `test-verify` CLI that resolves `dist_root`/`project_path` from a test-verify handoff, validates the published build, serves it and captures every published route at 360 and 1440 px into PNG + measured JSON + `capture-manifest.json`. Also write the two committed built-site fixtures the leaf uses for accept/reject evidence.

## 2. Acceptance criteria

1. `bun .claude/skills/test-verify/scripts/run-site-capture.ts --handoff <handoff.json> --out <dir>` exits 0 and writes `<dir>/capture-manifest.json` plus `<slug>-360.png`/`.json` and `<slug>-1440.png`/`.json` for every route listed in `<dist_root>/.build-origin.json`'s `routes` array, nothing more.
2. The same command exits non-zero with stderr `DIST_ROOT_MISSING`, `DIST_ROOT_NOT_FOUND`, `DIST_ROOT_NOT_DIRECTORY`, `DIST_ROOT_EMPTY` or `DIST_ROOT_FOREIGN_BUILD` (matching `.claude/skills/dev-build-astro/scripts/lib/dist-dir.js` codes and message contents: received path plus expected identity) when `inputs.dist_root` is absent, nonexistent, a file, empty, or a populated folder whose `.build-origin.json` `build_id` differs from `<project>/.build-published.json`. A `--dist-dir`-style flag is refused with `DIST_ROOT_LEGACY_FLAG`. No fallback to `project_path`, ever.
3. `SITE_REVIEW_CAPTURE_STUB=1` produces deterministic measured JSON and tiny PNG stubs without spawning a browser, so tests never need blepsis. Without the stub a browser failure exits non-zero with `BROWSER_UNAVAILABLE` on stderr (propagate `page-measure.mjs`'s contract).
4. `.claude/skills/test-verify/test/site-capture.test.ts` passes and covers: all-routes census, every `DIST_ROOT_*` negative, stub mode determinism, `.build-origin.json` route reading including `/404.html`.
5. Two committed fixture trees exist at `.claude/skills/test-verify/kit/fixtures/finished-site-review/acceptable/` and `unacceptable/`; each holds a `project/` (with `.build-published.json`) and `dist/` (with `.build-origin.json` `{site, base, built_root, build_id, built_at, routes[]}` — write one script-free deterministic `build_id` e.g. sha256 of sorted route list, computed once and embedded in both files). `acceptable/` is a small coherent site (home, one service page, thank-you, 404) with declared backgrounds delivered and a contact action on the service page. `unacceptable/` is the same site with three seeded defects: a section whose approved surface color is wrong, a service page missing its contact action, and a price list rendered as flat paragraphs. Fixture HTML is hand-authored as final built output (design: "fixture sites are built once and committed as built output"); keep it small but real (head, meta, sections with `data-section`, nav, footer).

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/dev-build-astro/scripts/lib/dist-dir.js` — `assertDistRoot`, `parseDistRoot`, `DIST_ROOT_CODES`, `readPublishedBuild` (port this contract verbatim to TS; do not change the `.cjs`)
- `.claude/skills/dev-build-astro/kit/pattern-build-origin.cjs` — `.build-origin.json` / `.build-published.json` shape
- `.claude/skills/_shared/libraries/satellite-site-capture.ts` — the pattern to mirror (stub mode, `pageDistFile` route→file mapping, manifest shape)
- `.claude/skills/_shared/libraries/page-measure.mjs` — `launchIsolatedBrowser`, `capturePage`, `evalOnPage`, `openPage`, `setViewport`, `closePage`, `closeBrowser`, `EXPR_STRUCTURE` (section inventory via `[data-section]`)
- `.claude/skills/_shared/libraries/static-http.mjs` — `serveStatic(root, transform)`; use `transform: null` (final built bytes; probe fields are the script's own evals, not the injected probe)
- `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/handoff.ts` — `resolveProjectPath`/`resolveDistPath` input-candidate ordering (test-verify inputs first, then producer-handoff `inputs`/`outputs` candidates); port the minimal resolution your CLI needs, don't import its domain schema
- `.claude/skills/test-verify/scripts/test-meta-content-coverage-cases.ts` — local test-file pattern (`createRequire` for `.js` imports)
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/composition-contract/finished-site-review/plan.md` D2/D3/D9

## 4. Change list and needed interfaces

Owned paths (create only; edit nothing else):

- `.claude/skills/_shared/libraries/finished-site-review/site-capture.ts` (new)
- `.claude/skills/test-verify/scripts/run-site-capture.ts` (new)
- `.claude/skills/test-verify/test/site-capture.test.ts` (new)
- `.claude/skills/test-verify/kit/fixtures/finished-site-review/acceptable/{project,dist}/**` and `unacceptable/{project,dist}/**` (new)

Interfaces you must satisfy (a sibling worker consumes them):

```ts
// site-capture.ts exports:
export const SITE_REVIEW_WIDTHS: readonly number[] // [360, 1440]
export class SiteCaptureHalt extends Error { code: string }  // message prefixed "HALT:"
export interface RouteCapture { url_path: string; png: string; measured_json: string; png_sha256: string; width: number }
export interface CaptureManifest { _schema_version: "1.0.0"; dist_root: string; build_id: string; routes: { url_path: string; captures: RouteCapture[] }[] }
export function readBuildOriginRoutes(distRoot: string): string[]           // .build-origin.json routes[], normalized
export function assertSiteDistRoot(projectPath: string, distRoot: string): { distRoot: string } | { error: { code: string; message: string } }  // verbatim dist-dir.js port
export async function captureFinishedSite(opts: { distRoot: string; projectPath: string; outDir: string; browser: import("../page-measure.mjs").IsolatedBrowser | null }): Promise<CaptureManifest>
```

Measured JSON per route per width = `capturePage`'s measured fields (overflow_x_px, console_errors, failed_requests, fonts_rendered, contrast_pairs, focus_order, js_off_visibility, reduced_motion_visibility, structure_signature via `EXPR_STRUCTURE`) plus one extra eval `evalOnPage` producing `action_inventory` (every rendered `a[href]`/`button` with visible label text and resolved href) and `section_surfaces` (per `section[data-section]`: id, computed `background-color`, computed `color`, bounding rect top/height) — the evidence fields the review agent reads. Keep eval expressions in `site-capture.ts` as constants mirroring `page-measure.mjs` style.

CLI args: `--handoff <test-verify handoff path>` (required), `--out <dir>` (required). Read `inputs.dist_root`, `inputs.project_path`, and `inputs.phase_handoff_path` (producer handoff fallback for `project_path` per the image-slot-coverage candidate ordering: test-verify `inputs.project_path`, producer `inputs.project_path`, producer `outputs.project_path`, producer `inputs.output_path`). Resolve repo-absolute paths via `.claude/hooks/infrastructure/paths.ts` `resolveRepoPathField` if importable from that location; if it is hooks-internal and imports cleanly, use it — otherwise replicate its resolution (repo-root join). Then `assertSiteDistRoot` → `serveStatic` → `launchIsolatedBrowser` (or stub) → `captureFinishedSite` → close server/browser → print `CAPTURED <manifest_path> <route-count>`.

Prior unit consuming you: none (Wave 1). Shared test resource: none.

## 5. Do-not, reasons and exceptions

- Do not modify `dist-dir.js`, `page-measure.mjs`, `static-http.mjs`, `satellite-site-capture.ts`, `image-slot-coverage` files or any SKILL.md/blueprint — port, don't refactor the originals (other consumers pin their behavior).
- Do not add peer manifests, state captures (menu-open/scrolled/anchor/header), `.page-map.json` reading or sitemap parsing — the design's route inventory is `.build-origin.json` only.
- Do not write a judgment or finding layer — capture measures only.
- Do not hand-write `site-review.json`/`findings.json` emitters — that is U2's subroutine and U3's adapter work.
- Do not commit anything under `issues/` — leaf artifacts belong to the registered checkout, not the worktree.
- If the list above conflicts with live code (a signature you must call does not exist, a needed export is missing, the work is materially larger than ~5 files + fixtures), return a mismatch naming the conflict, the evidence, and the smallest brief correction instead of changing scope. Exception: a revised brief from A authorizing it.
- Do not run a live browser in tests. All tests run under `SITE_REVIEW_CAPTURE_STUB=1`.

Reasons restated: these ports exist verbatim elsewhere and must not drift; the review's determinism boundary is capture, and judgment belongs to the agent pass; scope is capture + fixtures only.

## 6. Ordered steps

1. Read the read-first files; write `site-capture.test.ts` first (fixture trees second so the test has real input): stub-mode capture writes manifest + all routes; each `DIST_ROOT_*` case exits the CLI non-zero with its code; `--dist-dir` flag gives `DIST_ROOT_LEGACY_FLAG`; fixture `acceptable/` routes `[/, /services/<slug>, /thank-you, /404]` all appear.
2. Write `site-capture.ts` (assertSiteDistRoot port, readBuildOriginRoutes, captureFinishedSite, stub branch under env var).
3. Write `run-site-capture.ts` CLI + input resolution.
4. Write the two fixture trees; embed the same `build_id` in each tree's `.build-origin.json` and its `project/.build-published.json`.
5. Run `bun test ./.claude/skills/test-verify/test/site-capture.test.ts` until green; run the CLI once by hand against `acceptable/` under the stub env var and record output.

Advisory size: about 5 files plus fixture HTML; ~15 turns.

## 7. Commands

`AKROGON_BASE=286235e6e7d27ff78da601d7eb83c551466aa106; : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`

Plus your own targeted run: `bun test ./.claude/skills/test-verify/test/site-capture.test.ts`. If `bun install` is needed for either command, run `bun install` in your worktree first.

## 8. Done-when, evidence and report

All acceptance criteria pass with pasted outputs; commit your chunk on your detached worktree (`git add -A` only your owned paths — never `issues/`, never unrelated files) with a message like `U1: finished-site capture pipeline + fixtures` and return the commit ID. New test files need no trailer; you should not touch existing test files — if you must, end the commit message with `Test-Change: <path> <reason>`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
