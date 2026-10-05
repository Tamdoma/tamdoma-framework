# Repair brief R2 — fixture-site analytics proof (unit E)

## 1. Goal

Review-B F2's second half: design names "a template build check on the existing analytics verifiers (`verify-consent-lifecycle.js`, `verify-analytics-id.js`) against a fixture site with a valid ID, a missing ID and a bound offer." The `test/mpa-navigation/` fixture site already builds real Astro and runs both verifiers (run.js :193-194) — extend it so the harness also proves the missing-ID halt consequence and the bound-offer no-op, and so the site exercises the `cta_click` markup rule output.

## 2. Numbered acceptance criteria

1. `test/mpa-navigation/analytics-config.yaml` `tracking.custom_events` gains the `cta_click` entry matching `kit/quickref.md`: `name: cta_click`, `selector: "[data-track-cta]"`, `on: click`, `params.location_attr: data-cta-location`. A CTA element in `src/` (index or contact page — reuse an existing CTA if one exists) carries `data-track-cta` + `data-cta-location="<page>"`.
2. `run.js` gains a `cta-markup` check after the build: assert some emitted `dist/*.html` contains `data-track-cta` and `data-cta-location` (simple fs/regex check; do not add a verifier script). This fails if the markup is dropped.
3. `run.js` gains a second negative phase next to the existing canonical negative block, using the same temp-copy pattern (`fs.cpSync` excluding `node_modules`/`dist`/`.astro` + `node_modules` symlink + `bunx astro build`):
   - **missing-id**: `src/data/analytics.public.json` `ga4_measurement_id` replaced with the denylisted placeholder `G-XXXXXXXXXX` (in `analytics-id-rules.js` DENYLIST). Build must succeed, `verify-analytics-id.js <tmp> --analytics-config-path <config>` must exit non-zero. Expected-fail like the existing sitemap negative.
   - **bound-offer**: remove `src/components/Analytics.astro`, the `Analytics` import/usage in `src/layouts/BaseLayout.astro`, and `src/data/analytics.public.json` (offer runs end the analytics entries, so no install). Build must succeed; then `verify-analytics-id.js <tmp>` **without** `--analytics-config-path` must exit 0 (`analytics-id-presence: ok (no analytics output)`). This is the exact existing `no-analytics-pass` semantic.
   - Keep both inside `if (!failed)`/`finally` cleanup matching the existing negative-phase style; copy code, don't abstract new helpers beyond what the pattern already uses.
4. `bun run test:mpa-navigation` exits 0 end-to-end in your worktree (full run: astro build + playwright + all gates + negative phases). This is the proof; log the tail in your report.

## 3. Read-first

- `.claude/skills/dev-build-astro/test/mpa-navigation/run.js` (build ~:148, gates :184-210, negative phase ~:222-260)
- `.claude/skills/dev-build-astro/test/mpa-navigation/analytics-config.yaml`, `src/components/Analytics.astro`, `src/layouts/BaseLayout.astro`, `src/data/analytics.public.json`
- `.claude/skills/dev-build-astro/scripts/verify-analytics-id.js` (self-test + DENYLIST semantics)
- `.claude/skills/arch-create-analytics-config/kit/quickref.md` :79-90 (`custom_events` shape)
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/fork-context-size/analytics-early-install/review-B.md` (F2)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

Owned paths: `.claude/skills/dev-build-astro/test/mpa-navigation/**` only (run.js, analytics-config.yaml, src pages/layout edits for the CTA). Do not touch skill subroutines, scripts, other fixtures, or hooks tests.

Interfaces: `run.js` already has `run()`, `distDir`, the gates array, and the negative-phase temp-copy pattern. `verify-analytics-id.js` args: `<projectPath> [--analytics-config-path <path>]`. Playwright runs inside the same harness — your changes must not break its specs (check `e2e/` dir for anything that counts nodes/sections if you add markup).

## 5. Do-not

- Do not add playwright specs, new verifier scripts, or a package.json script — extend run.js only.
- Do not weaken existing gates or the existing negative phase.
- Do not build GTM variant or offer-route dist trees — the missing-id and bound-offer negatives above are the named cases.
- Return a mismatch with evidence rather than widening scope; the exception is a revised brief authorizing it.

## 6. Ordered steps

1. Add the config event + markup + `cta-markup` dist check.
2. Add the two negative phases.
3. Run `bun run test:mpa-navigation` in full (it runs `bun install` itself ~:132-142; allow several minutes; `timeout` up to 600s).
4. Commit one commit. `run.js`, the config yaml and the page files are all under a `test/` path segment, so end the message with `Test-Change: <each changed path> <reason>` trailers (one per file).

## 7. Commands

```
bun run test:mpa-navigation
AKROGON_BASE=e3b3d39b425db79e46ac39ae9f2be6ec26b20e12 bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when

Full run green including both new negatives and the cta-markup check; one commit on detached HEAD.

Changed files and reasons: <paths and why>
Tests run: <commands and results, incl. full-run tail>
Known limitations: <limitations or none>
Unverified criteria: <criterion and why, or none>
