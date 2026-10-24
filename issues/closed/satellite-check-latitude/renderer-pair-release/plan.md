# Plan: renderer-pair-release

## Decisions

- D1 — New version is `1.11.1` (patch). The change removes a halt and changes no bytes for conforming palettes; a minor bump has no mechanism backing.
- D2 — Remove `assertSemanticCarrierPair` and its now-unused helpers `contrastRatio`/`luminance` from `scripts/tokens-css.ts`, drop the call and import from `templates/styles.ts` `schemeDecls`, and update both files' header comments which currently promise the halt. Nothing else references them (live grep: only those two files). Emitted CSS is byte-identical for palettes that passed before.
- D3 — Ship through `scripts/freeze-renderer.ts` only: bump `RENDERER_VERSION` to `1.11.1` in `scripts/render-sites.ts` and `renderer_version` in `modules.json`, then run `bun .claude/skills/dev-render-satellite/scripts/freeze-renderer.ts`. Frozen `modules.json` therefore carries `1.11.1` and `loadVariantModuleTable("1.11.1")` resolves — a skipped bump halts `RENDERER_MODULES_MALFORMED` the design named.
- D4 — Version selection needs no other edits (design's open question): fresh sites take `RENDERER_VERSION` via `resolveRendererVersion` (`scripts/render-sites.ts:184-186`), pinned sites keep their build record or upgrade pin, and `resolveVariantAssignment` reads the running renderer's own `modules.json` through `ownModulesPath()`, which prefers the new frozen copy after the freeze.
- D5 — `DESIGN_MIN_RENDERER` stays `"1.11.0"` in `scripts/homepage-design-render.ts`; `designVersionLt` is a numeric minimum and 1.11.1 satisfies it. `templates/context.ts` and `_shared/libraries/homepage-design.test.ts` `1.11.0` strings are literals pinned to that version, not minimum checks.
- D6 — `test/record-expectations.ts` needs no new seam: `bundleHaltsBodyH1` distinguishes versions by `BODY_H1_PRESENT` only, and 1.11.1 fixtures produce identical bytes to 1.11.0 so no second seed is needed.
- D7 — `runtimes.json` and `closure.json` need nothing beyond what `freeze-renderer.ts` writes (seal + current Bun). `verifyVersion` in `record-expectations.ts` re-checks the seal on every sweep.
- D8 — Doc updates: `SKILL.md` Quality Criteria halt list and `kit/quickref.md` halt list scope `SEMANTIC_CONTRAST` to frozen versions `≤ 1.11.0`. `subroutines/phases/run.md` needs no edit (names only design halts).
- D9 — Re-pin per `forks/test-pinning.md`: only `test/design-render.test.ts` "renderer is frozen at 1.11.0" → `1.11.1` (its literal asserts the current version). Keep `design-render-e2e.test.ts`'s `to_version: "1.11.0"` (that test renders through the 1.11.0 bundle by design) and `_shared/libraries/homepage-design.test.ts` literals. Commit carries a `Test-Change:` trailer.
- D10 — Proof boundary: the frozen `render.js` subprocess on a real site tree, not a stylesheet unit call. A `homepage-design` manifest palette is the only schema-valid path a model-written palette reaches the renderer (`site-dist.ts` regenerates `tokens.yaml` from persona or manifest), so the fixture pins `variant-assignment.json` to the version under test and drops a manifest whose palette declares `muted` at `#e8e8e8` on `#ffffff`/`#fdfdfd` (~1.2:1).

## Read-first list

- `/.claude/skills/dev-render-satellite/scripts/tokens-css.ts` — `assertSemanticCarrierPair`, `hexString`, `resolveHex`.
- `/.claude/skills/dev-render-satellite/templates/styles.ts` — `schemeDecls` call site.
- `/.claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` — freeze + record seam.
- `/.claude/skills/dev-render-satellite/scripts/render-sites.ts` — `RENDERER_VERSION`, `resolveRendererVersion`.
- `/.claude/skills/dev-render-satellite/scripts/variant-assignment.ts` — `ownModulesPath`, `loadVariantModuleTable`, `RENDERER_MODULES_MALFORMED`.
- `/.claude/skills/dev-render-satellite/test/record-expectations.ts` — `bundleHaltsBodyH1`, `verifyVersion`, `verifySourceDrift`.
- `/.claude/skills/dev-render-satellite/test/renderer-pair-release.test.ts` — committed criterion proofs.
- `/.claude/skills/dev-render-satellite/SKILL.md`, `kit/quickref.md` — halt lists.
- `issues/chart/satellite-check-latitude/forks/renderer-pair-halt.md`, `forks/test-pinning.md` — binding picks.

## Needed interfaces (existing only)

- `parseTokensYaml`, `resolveHex`, `TokenHalt` — `scripts/tokens-css.ts`.
- `tokensToStylesheet` — `templates/styles.ts`.
- `loadVariantModuleTable(version)` — `scripts/variant-assignment.ts`.
- `renderers/<v>/render.js <request-path>` — frozen bundle entry (`{"site_root","site_id","site_url","seed"}` JSON request; `{"code","message"}` on stderr, exit 1 on halt).
- `freeze-renderer.ts` — `bun <script>`, no args.

## Checklist / waves

Serial-solo: one unit, implementing slot A runs it. `debate: no`; no positions or rebuttals exist.

### Wave 1 — U1 (one unit; steps must run in order)

1. Remove the halt per D2 (`tokens-css.ts`, `templates/styles.ts`).
2. Bump `RENDERER_VERSION` and `modules.json` to `1.11.1` (D3). Suite-window risk: between steps 2 and 3 `test:render-satellite` cannot pass — the same commit must not be checked with a partial tree.
3. Run `bun .claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` → `renderers/1.11.1/` + `test/fixtures/renderer-expectations/1.11.1.json`.
4. Update `SKILL.md` and `kit/quickref.md` halt lists (D8); re-pin `test/design-render.test.ts` (D9); commit with `Test-Change:` trailer.
5. Run proofs below; `test:render-satellite` + `test:renderer-expectations` inside `akrogon verify` before `implement` finishes.

Owned paths: `scripts/tokens-css.ts`, `templates/styles.ts`, `scripts/render-sites.ts`, `modules.json`, `SKILL.md`, `kit/quickref.md`, `test/design-render.test.ts`, `renderers/1.11.1/**`, `test/fixtures/renderer-expectations/1.11.1.json`.

Docs affected: `SKILL.md` and `kit/quickref.md` (one line each, D8). No other agent or human doc names `SEMANTIC_CONTRAST`.

## Done-criteria proofs

| # | Criterion | Test / command | Observation | Size | Rerun trigger |
|---|-----------|----------------|-------------|------|---------------|
| 1 | Low pair renders on the new version | `bun test -t "pinned to 1.11.1" -t "still halts SEMANTIC_CONTRAST" ./.claude/skills/dev-render-satellite/test/renderer-pair-release.test.ts` | `render.js 1.11.1` exits 0, `dist/index.html` written, CSS declares `--fg-light-base-muted: #e8e8e8;`; `render.js 1.11.0` exits 1 with `SEMANTIC_CONTRAST` | minutes | any change to tokens parsing, styles emission, or the frozen bundle |
| 2 | Bad input halts as 1.11.0 | `bun test -t "bad token input" ./.claude/skills/dev-render-satellite/test/renderer-pair-release.test.ts` | `#fff` → `TOKEN_SEMANTIC_MISSING`, `text.missing` ref → `TOKEN_VERIFY_FAILED`, identical codes on both bundles; source `resolveHex` throws `TokenHalt TOKEN_REF_UNRESOLVED` | seconds | any change to token parse/stamp/halts |
| 3 | Module table loads | `bun test -t "module table" ./.claude/skills/dev-render-satellite/test/renderer-pair-release.test.ts` | `loadVariantModuleTable("1.11.1")` returns a table — same call `resolveVariantAssignment` makes, so `RENDERER_MODULES_MALFORMED` cannot fire for the version | seconds | freeze output or modules.json change |
| 4 | Freeze recorded, older bytes kept | `bun test -t "freeze artifacts" ./.claude/skills/dev-render-satellite/test/renderer-pair-release.test.ts` plus `test:renderer-expectations` (inside `akrogon verify`) | `renderer-expectations/1.11.1.json` names 4 sites; `render.js` lacks `SEMANTIC_CONTRAST`, keeps `TOKEN_REF_UNRESOLVED`/`TOKEN_SEMANTIC_MISSING`; `closure.json`/`runtimes.json` seal the dir; every other `renderers/<v>/` blob hash equals its committed git blob | minutes | any commit touching `renderers/` |

Plan-time state recorded via `akrogon run-check --name "renderer-pair-release-tests"`: 3 pass / 7 fail — every `1.11.1`-dependent case red on the missing bundle (`render.js`/`closure.json`/expectations ENOENT, `RENDERER_VERSION_UNAVAILABLE`); the 1.11.0 `SEMANTIC_CONTRAST` mirror, the source `resolveHex` halt and the earlier-version byte identity case are green. Log: `implementation/check-renderer-pair-release-tests-1792837027050-1853032.log`.

## Notes for review

- Locked design ↔ brief: no conflict; the design already chose the new-version freeze route.
- Kept per design: `hexString` hex-only check, unresolved-reference halts, `SEMANTIC_CONTRAST` inside every earlier frozen bundle, `DESIGN_MIN_RENDERER = "1.11.0"`, `homepage-chain-recording`'s 1.11.0 pin untouched.
- Not proven here (design's exclusion): rendered contrast of the resulting pages (the audit's measured check) and hover/focus colours.
- `record-expectations.ts` `verifySourceDrift` after step 3 checks the edited source against `1.11.1` expectations — the intended outcome, not a skip.
