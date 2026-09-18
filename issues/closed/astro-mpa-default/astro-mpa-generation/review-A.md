# Review A: astro-mpa-generation

Base: `0bde7fe637326d74c36e718787f5623dc61b7549` · Reviewed head: `778bf8468` (`astro-mpa-generation: MPA-only generation for dev-build-astro`)

Debate off (`debate: "no"`); no positions/rebuttal artifacts expected or present.

## Verification evidence

- `node .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js --self-test-motion-mount` → `[PASS] motion mount fixtures verified` (rerun by A)
- `node .claude/skills/dev-build-astro/scripts/verify-mockup-prefix.js --self-test` → `Mockup prefix fixtures: PASS` (rerun by A)
- `AKROGON_BASE=0bde7fe637326d74c36e718787f5623dc61b7549 bun run hooks:parity` → 14 pass, 0 fail (rerun by A)
- `bun run contracts:verify` → `contracts: ok` with pre-existing test-audit-backlink-portfolio warnings (rerun by A)
- `bun run test:mpa-navigation` → report claims exit 0, 14/14 gates; corroborated by live artifacts: `test/mpa-navigation/dist/` (4 pages + sitemap), `test-results/.../trace.zip`, `node_modules` installed. Dist HTML inspected: `DOMContentLoaded`×3, `pageshow`×4, `pagehide`×1, `gtag/js?id=G-MPA1234567`×1, zero `astro:page-load`/`ViewTransitions`/`ClientRouter`.
- No AREA.md files in the diff; the AREA check is vacuous.

## Criteria check

1. **Layout contract** — `pattern-layout-template.astro`: router import, `<ViewTransitions />`, `enableViewTransitions`, `transition:*` attrs, and the mockup bridge all removed; `DOMContentLoaded` init + `pageshow`-persisted re-run + `pagehide` teardown present; `initMotion()` calls `teardownMotion()` first so init is idempotent. `typed-header-template.astro` converted to the same listener pair with its `data-typed-nav-ready` guard intact (no observers → no teardown needed). Kit grep: zero remaining `astro:page-load`/`ViewTransitions`/`ClientRouter`/`transition:*`/`enableViewTransitions` outside intentional checker/fixture strings. Pass.
2. **Check 23 + mockup-prefix** — `motion-check.js` fails `ViewTransitions`/`ClientRouter` import or usage, passes `fade`/`slide` helper imports, requires the MPA listener triple; self-test fixtures cover MPA-pass / router-fail / helper-pass. `inspectScript` renamed `mockupShims`→`bridgeMarkers`; `routerViolation` fails on router markers OR bridge; `bridge-emitted` fixture added, `mockup-shim` is now the bridge-free pass case, all 26 fixture HTMLs stripped of the bridge (grep confirms only `bridge-emitted` retains it). Pass.
3. **Docs** — all named docs emit/require the MPA shape; `view-transitions-guide.md` rewritten to the optional CSS `@view-transition { navigation: auto }` at-rule with reduced-motion opt-out and client routing marked out of scope; `#inline-script-compliance` anchor retained and still referenced by `verification-gates.md`. Pass.
4. **Analytics defaults** — `analyze-requirements.md` `spa_mode` default `false` at all five sites; `apply-config.md` Step 4 writes `false` with no import inference; `config-schema.yaml` and `quickref.md` examples `false`. Pass.
5. **Playwright** — spec covers three fresh native loads (distinct doc ids, one loader hit + one `config` each), `/about` no-store reload path (new doc id, loader refetch), bfcache restores (same doc id, `persisted=true`, one additional `config`, no loader refetch), menu/form single-flight guards post-restore, and forward-restore. `G-MPA1234567` satisfies `GA4_ID_PATTERN`. Pass.
6. **Checks** — blocking `checks` commands verified above; gate suite evidence in dist/test-results. Pass.

## Findings

### Nits

- **N1 — `kit/pattern-astro-config-template.mjs:93`.** Comment still says inline stylesheets prevent the `document → ClientRouter.js → styles.css` chain; ClientRouter is gone from generated sites. Stale comment only, no behavior.
- **N2 — `arch-create-analytics-config/kit/quickref.md:53-60`.** The "SPA Tracking" section headed "For sites with client-side navigation (Astro View Transitions, SPA frameworks)" now shows `spa_mode: false` as the example value, which reads oddly under that heading. Cosmetic.
- **N3 — `test/mpa-navigation/.astro/` committed.** Four generated Astro type stubs (`content-assets.mjs`, `content-modules.mjs`, `content.d.ts`, `types.d.ts`) are tracked; the fixture `.gitignore` covers `dist/`/`test-results/` but not `.astro/`. Regenerated on build; noise, not a defect.
- **N4 — `mockup-shim` fixture name.** The pass fixture is still named for the removed shim. Renaming would churn 26 fixture paths for no functional gain; noted only.

### Fixes

None.

## Verdict

`nits` — all six acceptance criteria verified against the live diff and reran checks; findings are cosmetic only.

---

## Re-check after check.fix (round 1)

Repair diff `778bf8468..a2f22b7be` (8 files, +4/−205).

### Earlier findings confirmed

- **B's F1 (Fix)** — `run.js` gates array now includes `['motion-coverage', 'node', [verify-motion-coverage.js, here]]`; the script exists, takes a project path, and `node scripts/verify-motion-coverage.js test/mpa-navigation` → `motion-coverage: ok` (rerun by A). Resolved.
- **B's F2 / A's N1** — `pattern-astro-config-template.mjs:93` comment now reads `document → styles.css render-blocking chain`. Resolved.
- **B's F3 / A's N2** — quickref SPA example now shows `spa_mode: true` under the "client-side navigation" heading with a comment noting `false` is the MPA default. Resolved, with one deviation noted below.
- **A's N3** — `.astro/` added to fixture `.gitignore` and the four generated stubs untracked. Resolved.
- **A's N4** — `mockup-shim` fixture name unchanged; remains a cosmetic nit.

### New findings from the repair diff

- **N5 — Nit — plan deviation in quickref.** D7 specified `kit/quickref.md` example → `false`; the repair sets it to `true`. Not a defect: the example sits under the "SPA Tracking / client-side navigation" heading where `true` is the coherent value, the comment preserves the MPA default, and criterion 4's functional surfaces (`analyze-requirements` default, `apply-config` write, `config-schema.yaml` example) all remain `false`. Recorded for the record; no repair needed.

No defects introduced by the repair. Verdict: `nits`.

---

## Merge evidence

- Rebase: `origin/main` `644e2483f` — clean, no conflicts. Prior reviewed head `778bf8468` + repair `a2f22b7be` → rebased heads `f086c6b11` + `266d849d2`. `AKROGON_BASE` refreshed to `644e2483f88f85664d596684e4c0d887e3bb70c8`.
- `AKROGON_BASE=644e2483f… bun run hooks:parity` → 17 pass, 0 fail
- `bun run contracts:verify` → `contracts: ok` (pre-existing test-audit-backlink-portfolio warnings)
- `bun run hooks:selftest` → 1498 pass, 0 fail
- Advisory: none configured.
