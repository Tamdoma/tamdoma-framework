# Implementation Evidence

Issue root: `issues/open/polish-framework-quality/03-prose-config-bridges/16p-polish-browser-bridges/`
Worktree: `issues/worktrees/polish-browser-bridges` (branch `worktree-polish-browser-bridges`, base commit `5b157763`).

## Baseline Record (Step 0, 2026-07-04)

Environment note: the fresh worktree required dependency setup before the lanes were runnable: `bun install` at the worktree root and `npm install` in `.claude/browser-core/` (the primary checkout has no `node_modules` in the dev home, so lane 5 was never runnable there).

| # | Lane | Result | Classification |
|---|------|--------|----------------|
| 1 | `bun run browser-core:test` | 116 tests: 113 pass, 3 fail, 0 skipped; exit 1 | pre-existing failures (see below) |
| 2 | `bun run browser-core:test-render` | 6 tests: 3 pass, 3 fail, 0 skipped; exit 1 | same three pre-existing failures; live Chrome available, nothing environment-skipped |
| 3 | `bun run browser-core:install-verify` | green (both mirrors verified, self-checks OK); exit 0 | ran green — note it verifies the *stale* 14-op mirrors and passes, confirming version checks cannot detect the drift |
| 4 | `bun run integrations:verify` | `integrations: ok`; exit 0 | ran green |
| 5 | `cd .claude/browser-core && npm run typecheck` | 315 `error TS*`; exit 2 | pre-existing failure (breakdown below) |
| 6 | `bun test integrations/tests` | 94 pass, 0 fail across 6 files; exit 0 | ran green |
| 7 | `bun .claude/hooks/tests/test-browser-core-install.ts` | 5 passed, 0 failed; exit 0 | ran green |

### Pre-existing test failures (lanes 1–2)

1. `render CLI preserves observable NDJSON field names` (`tests/integration/render.launch.test.mjs:61`): deepStrictEqual on `render.start` key order — actual emits `channel` after `sourceKind`, test expects it last. Deterministic assertion mismatch, present on the untouched checkout.
2. `tests/integration/render.parity.test.mjs`: `render-harness.mjs:21` throws `Unable to locate parity fixtures for issue 06-unify-render-engine under <root>/issues` — the fixture issue folder no longer exists in the primary checkout either.
3. `tests/integration/render.pipeline.test.mjs`: same missing-fixture root cause via the shared harness.

### Typecheck baseline (lane 5)

315 errors total, exit 2. By location: `node_modules/pngjs/**` 168 (pulled in through `tests/helpers/render-harness.mjs`'s pngjs import; `exclude` does not stop import-following into untyped JS), `scripts/render.mjs` 63, `scripts/cdp-core.mjs` 9, `tests/**` 75. The plan's Step 1 gate "typecheck green" is unattainable at baseline; the operative gate becomes match-or-beat: no new errors, touched-file error count strictly reduced.

## Staleness Report (before-state, pre-install)

- **Mirror-to-mirror**: `diff -r ~/.claude/skills/browser-core ~/.codex/skills/browser-core` → empty; mirrors byte-identical to each other. Payload shape: `SKILL.md` + `scripts/` (6 `.mjs` files).
- **Op-set drift**: installed adapter `--help` exposes 14 operations; repo adapter exposes 26. Missing from mirrors: `back`, `emulate_device`, `press_key`, `reload`, `render_pdf`, `scroll`, `select_option`, `set_geolocation`, `set_user_agent`, `set_viewport`, `upload_file`, `wait_for_selector`.
- **Version collision**: repo `--version` and mirror `--version` both print `0.4.0-phase-d`; `install-verify` passes against the stale mirrors — version-based checks are blind to this drift.
- **Playwright-era prose**: installed `SKILL.md` describes the render path as "Render (Playwright, internal; opt-in install)", instructs `PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm install playwright` inside the installed skill directory, and labels `render.mjs` "internal Playwright render engine".
- **Adjacent artifact**: `~/.claude/skills/browser-core.zip` (26,270 bytes, dated 2026-06-22) sits beside the Claude mirror only; no counterpart under `~/.codex/skills/`. Disposition tracked in the deferred-findings ledger.

## Parity Notes (per changed file)

- `.claude/browser-core/scripts/cdp-core.mjs` — type-level only: 6 `@type {any}` sites replaced with concrete types (`AxNode` typedef, CDP target-info shape, network-entry shape, daemon request shape, `Record<string, number>` for `MODIFIER_BITS`); `CDP` class private fields declared with types; `devToolsCandidatePaths` filter given a type predicate; `sleep` gained `export`. One code-shape change with identical behavior: `childrenByParent` population uses a fetched-once `siblings` local instead of `has()`+`get().push()` (fixes a possibly-undefined error without changing insertion order). Typecheck 9 → 0 errors in this file; all unit tests match baseline.
- `.claude/browser-core/scripts/render.mjs` — `sleep` local removed; now imported from `./cdp-core.mjs` (dedup candidate applied; both test lanes match baseline). No other changes; 62 pre-existing typecheck errors remain (ledgered).
- `.claude/browser-core/SKILL.md` — op table completed 16 → 26 rows, matching `COMMAND_MAP` exactly (verified by set-diff against adapter `--help`: empty). Phase D op enumeration replaced with a reference to the table (single source). Dead `BROWSER_CORE_PROFILE_DIR` env row removed (zero code references; grep hit only two doc rows). Installer prose corrected from "either both update or neither" to best-effort rollback wording matching `install.mjs:83-98`. C-fix also corrected the Layout annotation from "atomically" to "updates both global skill locations with best-effort rollback"; repo and both installed copies now match that wording.
- `.claude/skills/_shared/subroutines/connectors/browser-automation.md` — removed the same dead `BROWSER_CORE_PROFILE_DIR` row from the environment table (the only other reference repo-wide).

### Step 3 (integrations)

- `integrations/verify.ts` — top-level failure print consolidated onto the existing `describeError` helper from `_internal/errors.ts` (was an inline `error instanceof Error ? ... : String(error)` subset).
- `integrations/lens/shared.ts` — same consolidation inside the invalid-`target_json` error message; `describeError` added to the existing `_internal/errors` import. On non-`Error` throw values the description now JSON-stringifies instead of `String(...)` — strictly more informative, same green gates.
- `integrations/seo-spider/README.md` — `--export-tier` documented default corrected `extended` → `full` (live default: `config.yaml:22` `default_export_tier: full`).
- Gates after Step 3: `integrations:verify` ok; `bun test integrations/tests` 94 pass / 0 fail (matches baseline).

## Post-Install Parity Report (Step 4, 2026-07-04)

- `bun run browser-core:install` ran once from the issue worktree; installer reported both targets updated (`OK: both locations updated`, exit 0).
- `bun run browser-core:install-verify` green post-install.
- `diff -r ~/.claude/skills/browser-core ~/.codex/skills/browser-core` → empty (mirrors byte-identical).
- Installed payload matches repo exactly: `diff` of installed `SKILL.md` vs `.claude/browser-core/SKILL.md` empty; `diff -r` of installed `scripts/` vs repo `scripts/` empty.
- `bun .claude/hooks/tests/test-browser-core-install.ts` → 5 passed, 0 failed.
- Installed adapter `--help` now exposes the canonical 26 operations (set-diff vs `COMMAND_MAP` empty); Playwright-era prose gone from installed `SKILL.md` by construction.
- Blocker escape not triggered; no hand edits to either mirror at any point.

### C-fix payload re-run (2026-07-04)

- `bun run browser-core:install` re-ran after the shipped `SKILL.md` Layout wording fix; installer reported both targets updated (`OK: both locations updated`, exit 0).
- `bun run browser-core:install-verify` green.
- `git --no-pager diff --no-index -- ~/.claude/skills/browser-core ~/.codex/skills/browser-core` → empty (warnings only about future CRLF normalization).
- Installed payload matches repo exactly: `git --no-pager diff --no-index -- .claude/browser-core/SKILL.md ~/.claude/skills/browser-core/SKILL.md` empty and `git --no-pager diff --no-index -- .claude/browser-core/scripts ~/.claude/skills/browser-core/scripts` empty.
- `bun .claude/hooks/tests/test-browser-core-install.ts` → 5 passed, 0 failed.
- `rg "atomically|best-effort rollback|best-effort" .claude/browser-core/SKILL.md ~/.claude/skills/browser-core/SKILL.md ~/.codex/skills/browser-core/SKILL.md` found no `atomically` hit and confirmed the best-effort rollback wording in repo plus both mirrors.

### C-fix install.mjs payload re-run (2026-07-04)

- `bun run browser-core:install` re-ran after the shipped `install.mjs` header wording fix; installer reported both targets updated (`OK: both locations updated`, exit 0).
- QA re-ran `bun run browser-core:install-verify` → green for both global skill locations.
- QA re-ran `git --no-pager diff --no-index -- C:\Users\ijura\.claude\skills\browser-core C:\Users\ijura\.codex\skills\browser-core` → empty (warnings only about future CRLF normalization).
- QA re-ran installed payload diffs: repo `scripts/` vs `C:\Users\ijura\.claude\skills\browser-core\scripts` empty; repo `SKILL.md` vs `C:\Users\ijura\.claude\skills\browser-core\SKILL.md` empty.
- QA re-ran `bun .claude/hooks/tests/test-browser-core-install.ts` → 5 passed, 0 failed.
- QA re-ran `rg -n "Cross-target atomicity|either both locations update|best-effort, not transactional|rollback cleanup" ...install.mjs` → only best-effort / rollback cleanup hits in repo plus both mirrors; no stale atomicity wording remains.

## Closeout Verification (Step 5, 2026-07-04)

| # | Lane | Baseline | Closeout | Verdict |
|---|------|----------|----------|---------|
| 1 | `browser-core:test` | 113 pass / 3 fail | 113 pass / 3 fail (same three) | match |
| 2 | `browser-core:test-render` | 3 pass / 3 fail | 3 pass / 3 fail (same three) | match |
| 3 | `browser-core:install-verify` | green (stale mirrors) | green (fresh 26-op mirrors) | match-or-beat |
| 4 | `integrations:verify` | ok | ok | match |
| 5 | dev-home `npm run typecheck` | 315 errors | 305 errors (cdp-core 9 → 0; render 63 → 62) | beat |
| 6 | `bun test integrations/tests` | 94 pass / 0 fail | 94 pass / 0 fail | match |
| 7 | hooks `test-browser-core-install.ts` | 5 pass | 5 pass | match |

Frozen-token check: full worktree diff spans exactly 7 files; grep over the diff for op names, `config.yaml` keys (no config.yaml appears in the diff), env vars (`BROWSER_CORE_QUIET`, `CDP_PORT_FILE`, `CDP_HOST`, `BROWSER_CORE_RUNTIME_DIR`, `CHROME_PATH`, `SEO_SPIDER_SSH_*`), and NDJSON `render.start`/`render.ok` → no frozen token added, removed, or renamed (the only env-var line touched is the removal of the dead, never-read `BROWSER_CORE_PROFILE_DIR` doc row, sanctioned by the plan). `adapter.test.mjs` 26-key assertion green in lane 1.

C-fix closeout re-run (2026-07-04): `bun run browser-core:test` remains 113 pass / 3 fail with the same three failures; `bun run browser-core:test-render` remains 3 pass / 3 fail with the same three failures; `npm.cmd run typecheck` remains the documented pre-existing type debt bucket; `bun run integrations:verify` is ok; `bun test integrations/tests` remains 94 pass / 0 fail; post-install checks are green as recorded above.

## Deferred-Findings Ledger

1. **Silent-catch cluster in `cdp-core.mjs`** (lines ~71, 591, 597, 1499, 1683, 1849, 1867, 1888–1899, 1982 and `render.mjs` ~388–402): intentional best-effort cleanup/probe semantics. Flagged detail loss: the daemon connect probes (`try { return await connectToSocket(sp); } catch {}` at cdp-core.mjs:1888/1899) discard the probe failure reason entirely — a fresh-connect fallback masks *why* an existing daemon socket was unusable. Changing this alters observable error output; deferred as behavior-changing.
2. **`render.mjs` residual type debt**: 62 typecheck errors (implicit anys, untyped option juggling around `options.output` incl. 5 `@type {any}` casts). Typing them requires reshaping the `RenderOptions` flow; deferred as beyond the behavior-preserving bar for this leaf.
3. **Typecheck lane not green-able**: 168 baseline errors leak from untyped `node_modules/pngjs` via the test harness import; making the lane green requires a tsconfig/dependency decision (e.g. `@types/pngjs` or maxNodeModuleJsDepth tuning) that is a config change outside this leaf's frozen-config constraint.
4. **`waitForDevToolsActivePort` restructure (render.mjs:306)**: evaluated and intentionally not applied — the function already factors its lifecycle into named `finish`/`tryResolve` helpers with `settled` guarding; any further restructure is churn with timing risk and no readability gain.
5. **`browser-core.zip` disposition**: retained. Contents are a 9-file snapshot whose `SKILL.md` is byte-identical to the pre-reinstall installed mirror; no script references it (grep empty). After the reinstall it is the only surviving copy of the old payload — it serves as the operator's pre-install backup. Removal would be an irreversible deletion of operator-owned data with no gain.
6. **Pre-existing test failures** (NDJSON key-order assertion; parity/pipeline missing fixtures for archived `06-unify-render-engine`): repairing them means either changing observable NDJSON emission order or resurrecting archived fixtures — both outside this leaf's behavior-preserving scope. Recorded at baseline; unchanged at closeout.
7. **Integrations scan findings evaluated and intentionally not changed**: (a) `_internal/errors.ts` catch fallbacks (lines 6, 17–23) are the load-bearing semantics of the error-description boundary — each catch returns a fallback description rather than swallowing; not silent handling. (b) `_internal/registry.ts:94–96` silently skips an integration directory whose `config.yaml` is unreadable — making it raise is a behavior change (verify would start failing on malformed folders); deferred. (c) Scan proposed removing `'enabled'` from `StructuredDataExtractionState` (seo-spider/shared.ts:17) as dead — rejected: `integrations/tests/seo-spider-subroutines.test.ts:98` asserts downstream subroutine docs handle `structured_data_extraction` = `enabled`; it is a forward contract, not dead code. (d) `registry.ts:124` and `lens/commands/doctor.ts:40,72` use contextual fallbacks, not `describeError` duplications.
8. **Root `package.json` duplicate `ajv` dependency** (lines 73 and 90, flagged by `bun install` warning): config-file cleanup outside this leaf's scope (root package.json is not a bridge surface).
