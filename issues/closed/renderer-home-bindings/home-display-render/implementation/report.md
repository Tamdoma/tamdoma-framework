# Implement report: home-display-render

Serial-solo run (every wave holds one unit). Base `ae04800dd6` (origin/main after refresh), head `deb73fbdfc`.

## Scope landed

Renderer 1.16.0, frozen:

- Home `<title>`/og:title/`{{page.title}}` h1 sources from `04-content/home-display.json` `headline.text`; other pages keep frontmatter titles (D3).
- New home-only html binding `{{{display.lines}}}`: 0–3 escaped lines joined as `<p class="display-line">`; emits `''` on 404 fallback (D4). `HOME_BINDINGS` row distinct from generic page kinds; `SITE_PACKAGE_RULES` regenerated verbatim in both subroutine files.
- Package home route without sidecar halts `INPUT_MISSING` naming `04-content/home-display.json`; invalid shape surfaces `HOME_DISPLAY_INVALID` via `parseHomeDisplay` — now also rejecting blank headlines (D2).
- `:where(section[data-section][style] > .bg-surface-card)` padding + `:first-child`/`:last-child` margin resets ahead of package CSS (D5).
- `checkPackagePagesRender` converts `SiteRenderHalt | HomeDisplayHalt` into a `<code>: <message>` violation line instead of crashing (D6).
- `parseHomeDisplay` + contract types moved to import-free `write-satellite-content/scripts/home-display-contract.ts`; `home-display.ts` re-exports; `site-dist.ts` imports the contract only (D8 — avoids `assemble-page.ts` module-load schema reads in the frozen bundle).
- `render-sites.ts` `RENDERER_VERSION` → 1.16.0; `freeze-renderer.ts` froze `renderers/1.16.0` (5 closure files, bun 1.4.4); `record-expectations.ts` recorded `fixtures/renderer-expectations/1.16.0.json` through seed-pins carrying the recorded `s1-display-copy` sidecars (D7).
- `audit-evidence/manifest.json` rebound mechanically (D9): per-state `inputs` recomputed via `synthesizeChainInputs`, `evidence_key` via `evidenceKeyForSite`, `versions.renderer` → 1.16.0; `captured_at`, lighthouse/chromium/blepsis versions, `passes`, `reused_from` preserved. No paid re-capture.
- `writeHomeDisplay(siteRoot, text)` helper in `test/fixture-ctx.ts` (D10) staged in 18 test sites/files across dev-render-satellite, _shared/scripts, write-satellite-content, design-satellite-homepage and satellite-network tests.

## Commits (base..head)

- `8dcf880954` test — leaf criterion/condition cases (committed in plan phase, carries the frozen hash).
- `7f48f72bc7` feat — U1 product change.
- `c7b1e5aadb` test — two expectation corrections to real output (save-check prints `INPUT_MISSING` as a violation line; 404 home-template fallback renders no `{{{display.lines}}}` error).
- `bee1ee474c` test — U2 sidecar staging sweep (17 files).
- `008fff3c59` feat — U3 version bump, frozen bundle, expectations, seed-pins, evidence rebind.
- `bd76be0cfc` test — sidecars in local-qa clone staging.
- `deb73fbdfc` test — retarget no-bundle pin 1.16.0→1.17.0; sidecar in design-instructions published-binding check.

## Proofs (akrogon run-check receipts under implementation/)

| Check | Commit | Result |
|---|---|---|
| `home-display-render` leaf test (15 cases) | fc13b87c4c→deb73fbdfc | 15 pass / 0 fail |
| `renderer-freeze` (freeze-renderer.ts) | 008fff3c59 | `recorded expectations for 1.16.0`, `froze renderer 1.16.0` |
| `renderer-expectations` | 008fff3c59 | all 20 versions reproduce; `current source reproduces frozen 1.16.0` |
| `test:render-satellite` (34 files) | deb73fbdfc | 271 pass / 0 fail |
| `test:homepage-design` (13 files) | deb73fbdfc | 153 pass / 0 fail |
| `framework:verify:cheap` (incl. `test:satellite-fixture-network` exercising the rebound manifest) | fc13b87c4c | green |
| `post-rebase-leaf` leaf rerun | deb73fbdfc | 15 pass / 0 fail |
| `akrogon verify` (cheap suite on fresh checkout) | deb73fbdfc | `verify leaf deb73fbdfc591d0f872dd9b58a99650009b60057: green` |

Check log cites: `check home-display-render-final: 0 …/check-home-display-render-final-1793804876922-570503.log`, `check render-satellite2: 0 …/check-render-satellite2-1793804764723-508279.log`, `check homepage-design2: 0 …/check-homepage-design2-1793804866503-563967.log`, `check renderer-expectations: 0 …/check-renderer-expectations-1793804550213-301344.log`, `check renderer-freeze3: 0 …/check-renderer-freeze3-1793804496522-288417.log`, `check verify-cheap: 0 …/check-verify-cheap-1793804648946-438962.log`, `check post-rebase-leaf: 0 …/check-post-rebase-leaf-1793804934720-636219.log`.

## Wall time

- `framework:verify:cheap`: ~40 s (parallel tasks, longest `test:satellite-fixture-network` 20.8 s).
- `test:render-satellite`: 32.6 s.
- `test:homepage-design`: 27.1 s.
- `renderer-expectations` sweep (all frozen versions): ~3 min.
- `akrogon verify`: ~6 min.

## Refresh

Branch rebased `fe9b363b37→ae04800dd6` (`origin/main`, writer-move-duties merge). No conflicts; changed surfaces disjoint (about/home subroutine prose + two writer tests). `AKROGON_BASE` refreshed to `ae04800dd6`.

## Deviations from plan

- Seed-pins path corrected to `test/fixtures/renderer-expectations/seed-pins/` (see Implementation notes).
- Two test-file staging gaps found post-freeze (local-qa clones, design-instructions) and one stale "future version" pin (1.16.0→1.17.0); all test-only, committed with `Test-Change:` trailers.

## Known limitations

- `local-qa-answer-attribution` sidecar headlines are placeholders (`"Home site-N"`); JSON-LD comparisons are title-independent so this is sound.
- The save-check leg renders through frozen RENDERER_VERSION, which post-freeze is 1.16.0 itself — the intended steady state.
- No unverified done-criteria; all five leaf criteria green on the committed head.

## check.fix pass (2026-11-04)

Reviewed head at handoff: `a981b12dd7`; B repair head: `7b68d7bc2f`. B repaired F1 itself (`build_input_hashes.home_display` freshness tracking + `home-display-freshness.test.ts`) and handed F2 + F3 to A.

### F2 repair — genuine audit recapture

- Reverted the metadata-only manifest rebind (`git checkout ae04800dd6 -- audit-evidence/manifest.json`), restoring genuine prior provenance.
- `synthesizeChainInputs` (`run-fixture-network.ts`) and `synthCtx` (`chain-evidence.test.ts`) now stage the recorded `s1-display-copy` sidecar per site, so recomputed `build_input_hashes.home_display` binds the bytes the audited chain renders. Without it, a sidecar-free synth emits `EMPTY_SHA256` and the real-chain key never matches.
- Ran the real `bun run chain-evidence:capture`: plan `live=[site-1,site-2,site-2-repair] replay=[]` — all three states recaptured under renderer 1.16.0. Recorded `contrast.json` now shows `html > body > main > h1 :: Tucson plumbing, planned past the next fix` (the sidecar h1 the earlier recording lacked); manifest carries `versions.renderer: 1.16.0`, new genuine `captured_at`, and `build_input_hashes.home_display` in every state's inputs. No paid/covered launch; lighthouse/contrast/exiftool are local tooling.
- Consumers rerun green: `check evidence-test: 0` (chain-evidence + chain-recorded-audit, 13 pass) and `check fixture-network-f2: 0` (`test:satellite-fixture-network` full contract spine).
- Commit `5f047851b6` (fix) with `Test-Change:` trailers for the synth edits and every rewritten evidence file.

### F3 correction — proof command prefix

- `plan.md` criterion commands corrected `bun test .claude/...` → `bun test ./.claude/...` (Bun file filters need `./` for hidden-dir paths); old command's red runs and the corrected command's 15/15 green run recorded in the plan's review-corrections note. Same file, same cases — equivalence per `plan.synthesis`.

### Post-repair proofs

- `check evidence-capture: 0 …/check-evidence-capture-1793806446711-1331997.log`
- `check evidence-test: 0 …/check-evidence-test-1793806484216-1622741.log`
- `check fixture-network-f2: 0 …/check-fixture-network-f2-1793806498559-1627782.log`
- `akrogon verify` on committed head: see below.
