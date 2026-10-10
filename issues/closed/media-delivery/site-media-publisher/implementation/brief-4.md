# Brief 4: media-intake-spine stage 6 — real publish + Astro build (leaf site-media-publisher, unit U3)

## 1. Goal

Implement plan D12: replace the stage-6 stand-in in `media-intake-spine.test.ts` with a real end-to-end pass — stage the recorded mockup bundle, run `site-media-publisher.ts map|publish|check` real, and prove `astro build` renders the mapped `/media/` URLs. Delete the stand-in fixture.

## 2. Acceptance criteria

1. A `describe('stage 6: site media publish', …)` block exists in `.claude/hooks/tests/media-intake-spine.test.ts`. It reuses `stageRecordedDelivery(specRoot)` (the stage-4 helper) on a fresh tmp spec root, then runs the publisher CLI via `Bun.spawnSync` against a fixture Astro site copied to a tmpdir — never against the repo's `public/` or `.spec/`.
2. Fixture site `fixtures/media-intake/stage-6-site/` (committed, modeled on `fixtures/client-voice-spine/website/inputs/rewrite/site/`): `astro.config.mjs` (`defineConfig({})`), `manifest.yaml` (same shape as the voice-spine fixture), `src/data/pages/home.json` + `src/data/shared/site-chrome.json` carrying media values the publish rewrite resolves (an `assets/photos/<rel>` identity and a `/images/<basename>` literal the basename rule maps), one page (e.g. `src/pages/index.astro`) that emits a mapped `/media/photos/…` URL literal and renders a data value.
3. The test: `map` writes `public/site-media-map.json`; `publish` copies bytes under `public/media/photos/…` (and `media/brand/…` for `assets/logo.svg`), rewrites the data file values to mapped urls, and the output JSON reports `copied`/`rewritten`; `check` exits 0 after publish; `astro build` (invoked as `node_modules/astro/bin/astro.mjs` via `runScript`/`Bun.spawnSync` with the repo `node_modules` symlinked into the site — the client-voice-spine idiom at `.claude/hooks/tests/client-voice-spine.test.ts:1150-1156`) renders the emitted url in `dist/index.html`.
4. A red-step: inside the same test block, mutate one data value to an unmapped identity, rerun `check` (or `publish`), assert the failure (`SITE_MEDIA_URL_UNPROVEN` or `SITE_MEDIA_DERIVATIVE_MISSING`), then restore. Or as a separate test — either is fine.
5. `STANDINS` loses the `stage-6-site-publisher.standin.json` entry; the fixture file is deleted. If STANDINS becomes empty, keep the `C9 unowned stages` test with an empty list or delete the test — follow the file's own idiom, prefer deleting the now-vacuous test and the `STANDINS` constant.
6. The full spine file still passes: `bun test ./.claude/hooks/tests/media-intake-spine.test.ts`. Stage 6 may be the slowest test; give it `{ timeout: 120000 }` or higher like sibling real-build tests.
7. No edits outside: `media-intake-spine.test.ts`, `fixtures/media-intake/stage-6-site/**` (new), deletion of `fixtures/media-intake/stage-6-site-publisher.standin.json`. The publisher script is frozen — if its behavior blocks a criterion, return a mismatch rather than editing it.

## 3. Read-first list

- `.claude/hooks/tests/media-intake-spine.test.ts` — stage-4 block (`stageRecordedDelivery` at :756, `verifyRecordedPool`, `resolveReviewedBundle` usage), `STANDINS` at :88 and the unowned-stages test at :200.
- `.claude/hooks/tests/client-voice-spine.test.ts:1140-1160` — astro build idiom (`runScript`, `expectOk`, `node_modules` symlink, `--root`).
- `.claude/skills/dev-build-astro/scripts/site-media-publisher.ts` — CLI contract (`map|publish|check`, `--project-path --spec-root --bundle-root --compositions --offer-slug --map-path`), `SiteMediaMap` shape, `check` equivalence rules.
- `.claude/hooks/tests/site-media-publisher.test.ts` — how sibling tests drive the CLI over tmp spec roots.
- `.claude/hooks/tests/fixtures/client-voice-spine/website/inputs/rewrite/site/` — minimal Astro fixture shape.
- `.claude/hooks/tests/fixtures/mockup-bundle/delivery/` — recorded bundle (assets/, pages/, sources/, `provenance.recorded.json`).

## 4. Interfaces

- `stageRecordedDelivery(specRoot)` returns `{ bundleDir, provenanceFiles, recorded }`; `bundleDir` is a staged reviewed bundle (with `assets/provenance.json`) → pass it as `--bundle-root`.
- `specRoot` is a tmpdir holding the staged pool (`photo-map.json` under `.spec/shared/business/media/web/`) → pass as `--spec-root`.
- Publisher CLI: `bun .claude/skills/dev-build-astro/scripts/site-media-publisher.ts <cmd> --project-path <site> --spec-root <spec> --bundle-root <bundleDir>` (cwd `REPO_ROOT`, `Bun.spawnSync` idiom already in the file — `runSlotCheck` is the model).
- Site `public/` is inside the copied-to-tmp fixture site; the site's `src/data/**/*.json` values get rewritten by `publish`.
- `--compositions` is optional; stage 6 runs the bundle lane only (assignment coverage already exists in stage 3b + publisher unit tests).

## 5. Do-not

- Do not modify `site-media-publisher.ts`, `mockup-bundle.ts`, or any other test/fixture file; return a mismatch if blocked.
- Do not commit the generated `public/site-media-map.json` or `public/media/**` inside the fixture — the test copies the fixture to tmp first.
- Do not write real assets under the repo's `public/` or `.spec/` — the spine lesson requires the temp root.
- Reasons restated: the publisher is a frozen sibling unit; committed derived bytes would fail clean-copy checks; repo-tree writes leak state between runs.

## 6. Ordered steps

1. Create `fixtures/media-intake/stage-6-site/` (astro.config.mjs, manifest.yaml, src/data files with rewrite-resolvable values, src/pages/index.astro emitting a mapped url and a data-driven `backgroundImage`/img).
2. Add `describe('stage 6: site media publish')` with the map → publish → check → astro-build flow, plus the red-step.
3. Remove the STANDINS entry + delete `fixtures/media-intake/stage-6-site-publisher.standin.json`; delete the vacuous unowned-stages test.
4. Run `bun test ./.claude/hooks/tests/media-intake-spine.test.ts` until green.

Advisory size: ~5 files, under 40 turns.

## 7. Commands

`AKROGON_BASE=93951b58933ee704b2cac3b52a10f48e8ba7d1c4` then:
`flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'`

Targeted test: `bun test ./.claude/hooks/tests/media-intake-spine.test.ts` (slow — stage 1/2 run real ffmpeg/sharp; allow up to 10 min and watch for hung `bun`/`astro` children).

## 8. Done-when, evidence and report

- `bun test ./.claude/hooks/tests/media-intake-spine.test.ts` green end-to-end including stage 6.
- `dist/index.html` from the real build contains a `/media/` url from the committed map.
- Report names the fixture files, the exact publisher invocations, build command, and unverified criteria.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
