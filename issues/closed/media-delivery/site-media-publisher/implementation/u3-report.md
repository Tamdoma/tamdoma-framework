# U3 report — media-intake-spine stage 6: real publish + Astro build

Commit: a80f8112b test(spine): stage 6 real publish + astro build (U3)

## Changed files and reasons

- `.claude/hooks/tests/media-intake-spine.test.ts` — added `describe('stage 6: site media publish')` inside the stage-4/5 describe (reuses `stageRecordedDelivery`); removed `STANDINS` + the vacuous C9 unowned-stages test; updated the header table note for stage 6; added `SMP_SCRIPT`/`STAGE6_SITE` constants and a type-only import (`PublishResult`, `SiteMediaMap`).
- `.claude/hooks/tests/fixtures/media-intake/stage-6-site/astro.config.mjs` — `defineConfig({})` scaffold (client-voice-spine idiom).
- `.claude/hooks/tests/fixtures/media-intake/stage-6-site/manifest.yaml` — seeded extraction manifest, same shape as the voice-spine fixture.
- `.claude/hooks/tests/fixtures/media-intake/stage-6-site/src/data/pages/home.json` — `heroImage` carries the `assets/photos/home/team-at-work-ad96558a.webp` identity (direct-identity rewrite).
- `.claude/hooks/tests/fixtures/media-intake/stage-6-site/src/data/shared/site-chrome.json` — `logo` carries `/images/logo.svg` (basename-rule rewrite, unique match on `media/brand/logo.svg`).
- `.claude/hooks/tests/fixtures/media-intake/stage-6-site/src/pages/index.astro` — emits the mapped literal `/media/photos/home/van-exterior-4b69f879.webp` and renders `chrome.logo` + `home.heroImage` data values.
- Deleted `.claude/hooks/tests/fixtures/media-intake/stage-6-site-publisher.standin.json` — replaced by the real stage.

## Tests run

- `bun install --frozen-lockfile` under the akrogon lock: 619 packages, clean.
- `bun test ./.claude/hooks/tests/media-intake-spine.test.ts` — 19 pass, 0 fail (354 expects), ~3s. Stage 6: publish test 624ms, red-step 275ms.
- `bun run hooks:parity` + `bun run contracts:verify` (with `AKROGON_BASE`) — pass (contracts: ok; only pre-existing warnings in backlink subroutines).
- `bun run hooks:typecheck` — clean.
- `bunx biome lint` on the changed test file — no errors; warnings/infos are pre-existing file style.

## Publisher invocations (all `Bun.spawnSync`, cwd REPO_ROOT, site/spec/bundle under os.tmpdir)

- `bun .claude/skills/dev-build-astro/scripts/site-media-publisher.ts map --project-path <site> --spec-root <specRoot> --bundle-root <bundleDir>` → exit 0, writes `<site>/public/site-media-map.json` (`assets/photos/home/team-at-work-ad96558a.webp` → `/media/photos/home/team-at-work-ad96558a.webp`, `assets/logo.svg` → `/media/brand/logo.svg`).
- Same argv with `publish` → exit 0; output JSON reports `copied` incl. `media/photos/home/team-at-work-ad96558a.webp`, `media/brand/logo.svg`; `rewritten` = [{pages/home.json identity→url}, {shared/site-chrome.json `/images/logo.svg`→`/media/brand/logo.svg`}].
- Same argv with `check` → exit 0, findings [].
- Astro build: `Bun.spawnSync([process.execPath, <repo>/node_modules/astro/bin/astro.mjs, 'build', '--root', <site>], { cwd: <site> })` with repo `node_modules` symlinked into the tmp site (client-voice-spine idiom). `dist/index.html` contains `/media/brand/logo.svg`, `/media/photos/home/team-at-work-ad96558a.webp`, `/media/photos/home/van-exterior-4b69f879.webp`.
- Red step: mutate the page's mapped literal to `/media/photos/ghost.webp`, `check` → exit 1 with `SITE_MEDIA_URL_UNPROVEN:src/pages/index.astro:/media/photos/ghost.webp`; restore → exit 0.

## Known limitations

- The red-step mutates a URL literal in `index.astro`, not a `src/data/*.json` value as brief §4 literally suggests: the frozen publisher's `check` scans only .astro/.css/.js/.ts (JSON data files are never opened) and `publish` rewrites data values best-effort, so a JSON mutation cannot produce a failure. The brief's parenthetical "(or publish)" plus "assert the failure" narrows the choice to the page literal — documented in a code comment.
- Stage 6 runs the bundle lane only (no `--compositions`, per brief); `favicon_url` is null because the recorded bundle ships no favicon.
- `astro build` runs under bun via `process.execPath` (same as client-voice-spine), not under node.

## Unverified criteria

- None blocking. Note: brief §4's wording "mutate one data value" was satisfied via the page's URL literal for the reason above; every other criterion verified green.
