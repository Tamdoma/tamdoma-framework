# Implementation brief 6 — 15-site proof cases + builder

## 1. Goal

Land review-profile-teeth plan decision D8: a committed builder script producing the two committed rendered-review cases `distinct-15` and `lookalike-15` under `.claude/hooks/tests/fixtures/unit-outcome/rendered-review/<name>/case/`, each a 15-site network (`site-1`..`site-15`) with real renders and real captures.

Worktree: /home/ivan/.akrogon/worktrees/framework/review-profile-teeth-u6

## 2. Numbered acceptance criteria

1. Committed script `.claude/hooks/tests/fixtures/unit-outcome/rendered-review/build-review-cases.ts` (a bun script, run as `bun <path> [--case <name>]`): writes/overwrites the two `case/` dirs deterministically — same run, same bytes. Commit its output: running it twice must not produce a dirty tree. It is idempotent: `rm` a case dir, re-run, bytes restored.
2. Every site `site-1`..`site-15` in both cases carries under `case/sites/<id>/`:
   - `01-persona/persona.json`, `03-ia/sitemap.json`, and every input directory the reviewed site's `renderSites` needs (for peers only `01-persona` + `03-ia` + `07-build` are required);
   - `07-build/` complete: `variant-assignment.json` (schema 1.1.0, `profile` set, valid pool id for its `renderer_version`), `build-record.json` (real, written by `writeBuildRecord`), `dist/` with real rendered HTML pages matching the sitemap, `favicon-assignment.json` and the favicon PNG in dist — mark_id and PNG bytes distinct across all 15 sites;
   - `08-review/prior-review.json` valid under `parseSiteReviewValue`: p1 one `pass` per manifest capture, p2 covering both regions × each shared kind with `compared_with` naming all 14 other sites (evidence on each entry), `result: pass`, `findings: []`;
   - `08-review/capture/` real captures: at minimum every compared kind at width 1440 `default` (png+json) and 360 `default`, plus home 390 `menu-open` for the chrome region — produced by `captureSite` from `_shared/libraries/satellite-site-capture.ts` against the committed dist through a real headless browser (Playwright-managed Chromium is installed; `resolveBrowserBinary` finds it — do NOT set `CDP_BROWSER_BINARY`/`CHROME_PATH`).
   - The reviewed site additionally carries every input `renderSites(networkId, [reviewed], {frozen_time_iso})` needs: whatever `assertBodyBindings`, `planFavicons`, `ensureNetworkAssignments` and the pipeline read — discover them by running it, not by guessing (the leaf's spine test reruns this exact call).
3. `distinct-15`: all 15 sites visually distinct under the spreader (different slot pairs at chrome and main across every pair on shared kinds). `case.yaml`: `result: pass`. `network-config.json`, `review-manifest.yaml` (one unit, `unit_id` = reviewed, `review_only: true`), `_batch-assignments.yaml` present.
4. `lookalike-15`: same shape, but one named pair — the reviewed site `site-1` and one named peer, say `site-2` — is tuned to render look-alike on the `home` kind in the `main` region while its recorded `variant-assignment.json` keeps different `profile` ids and different module ids in `header_nav|footer` and `hero|columns`. Concretely: same persona family/archetype and copy, same tokens, same chrome strings, same photos; the look must be similar enough that a reviewer fails it under the new rubric while P1 stays clean on every site. Maximize the resemblance (compare the two `home-1440.png` captures yourself); a borderline pair is not committed.
   `case.yaml`: `result: fail`, `p2_fail: {peer: site-2, page_kind: home, region: main}`.
5. The pair's `prior-review.json` files cite `compared_with` like every other peer (the seed rebind handles hashes).
6. Both cases load under `loadRenderedReviewCase` and seed under `seedRenderedReviewCase` without error (run the spine test's seed path yourself before committing — a quick `bun -e` calling `seedRenderedReviewCase` into a temp dir then `loadRenderedReviewCase` proves it).

## 3. Read-first list

- `.claude/workflow/scripts/lib/rendered-review-case.ts` — loader/seed contract (read fully; U5 just extended it for peer priors + full inputs)
- `.claude/hooks/tests/fixtures/unit-outcome/rendered-review/stub/case/` — layout precedent
- `.claude/hooks/tests/satellite-review-spine.test.ts` — the committed replay: `ensureNetworkAssignments` over all sites must no-op byte-identically, `renderSites(networkId, [reviewed], {frozen_time_iso: '2026-09-30T00:00:00.000Z'})` must reproduce the committed dist byte-identically, `buildPayload` per site must produce a schema-3.2.0 payload with a valid favicon triple, `verifyRenderedReview` must pass `distinct-15` and emit a `profile`-carrying assignment repair for `lookalike-15`. Rehearsing this file's `staged()` function against your output is the cheapest validation loop.
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` (`assertBodyBindings`, `planFavicons`, `ensureNetworkAssignments`, `renderSites`, `resolveRendererVersion`), `scripts/site-dist.ts` (`renderSiteDist` — the direct path to render one site without the network driver), `scripts/variant-assignment.ts`, `scripts/profiles.ts`, `profiles.json` (16 pool ids)
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — `faviconize`, `chromeJsonFixture`, `satelliteConfigFixture`, `stageReviewNetwork` patterns to mirror (its `faviconize` uses `markId`, `drawFaviconPng`, `drawFaviconSvg` from `.claude/shared/favicon-marks/draw.ts`)
- `.claude/skills/_shared/libraries/satellite-site-capture.ts` — `captureSite(siteRoot, browser)` signature; stub env is OFF here
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- New file `build-review-cases.ts` under the fixture kind dir.
- New trees `distinct-15/case/` and `lookalike-15/case/` — committed bytes.

Prerequisites landed: waves 1-2 (case lib, measured emission, verify, repair). Owned paths: the builder + the two case dirs. Shared test resource: none at write time — but the spine test and `check-unit-outcome-proof` consume the dirs; keep `git status` clean of stray files under the fixture root.

## 5. Do-not, reasons and exceptions

- Do not edit any test file or `rendered-review-case.ts` — your output must satisfy the committed loader, not relax it.
- Do not set `SATELLITE_REVIEW_CAPTURE_STUB`, `CDP_BROWSER_BINARY` or `CHROME_PATH` — captures must be real.
- Do not invent a `site-review.json` — `prior-review.json` only; the recording worker writes the judged review later.
- Do not make peers' `prior-review.json` results fail — every site passes P1/P2 in its prior; the fail lives only in the lookalike recording the model writes later.
- Do not give `site-1` and `site-2` identical `variant-assignment.json` in lookalike — different `profile` ids and different module ids in the two compared slot pairs is the whole point (the repair redraws the profile, the slots stay).
- Do not fabricate `dist` HTML by hand for the reviewed site — `renderSites` must reproduce it byte-identically, so commit only renderer output it produces. Peers' dist may also come from `renderSiteDist` (cheaper, same output shape) — but byte-determinism still applies: commit what the tool wrote.
- Do not commit the builder's scratch roots — only `build-review-cases.ts` and the `case/` trees.
- Do not stop any process by pattern (`pkill -f` etc.); `akrogon stop-run <id>` only.

Restating: the exception to every exclusion is a revised brief from A naming the change and its evidence.

## 6. Ordered steps

Advisory: this is the leaf's biggest unit — builder + two 15-site trees. Budget generously (100+ turns), iterate rather than guess.

1. Read the spine test's `staged()` fully — it is the exact rehearsal of what your dirs must satisfy. Extract it into a scratch rehearsal script (uncommitted, under the worktree's `.temp/` or `$TMPDIR`) early.
2. Write `build-review-cases.ts` incrementally: config+ledger+personas+sitemaps for one site first, render one site through `renderSiteDist`/`renderSites`, capture it through `captureSite`, validate seed+loader on a one-site skeleton.
3. Scale to 15 sites per case with the spreader producing assignment draws (`ensureNetworkAssignments` on seeded roots, or `pickProfileForSite`/`pickModuleForSite` calls mirroring it — whichever the committed assignments must match: the spine asserts `ensureNetworkAssignments` no-ops on them, so generate assignments through `ensureNetworkAssignments` itself and copy the written records).
4. `distinct-15`: write priors + captures + manifests, rehearse seed → stage-1 → payload write → verify path with a scratch pass review (`result: pass`, coverage-complete) — the spine's verify on distinct expects `repairs: []`, so rehearse with a self-written pass review for site-1.
5. `lookalike-15`: clone the distinct machinery, then iterate the site-1/site-2 pair until the two home captures read as the same site. Compare PNGs; keep all profile/slot differences in the records.
6. Final rehearsal: fresh seed of each case, `loadRenderedReviewCase`, `ensureNetworkAssignments` no-drift, `renderSites` byte-identical on the reviewed site, `buildPayload` per site (each with `favicon` triple appended) passes `runNetworkComparison` indirectly via `verifyRenderedReview` — for distinct with a hand-written pass review you should see `repairs: []`; for lookalike, stop before verify (the model judges it later) but confirm seed+stage-1.
7. Commit: builder + both `case/` trees, message `feat(review-profile-teeth): 15-site rendered-review proof cases`.

## 7. Commands

```bash
bun install --frozen-lockfile --backend=copyfile   # once, first
bun .claude/hooks/tests/fixtures/unit-outcome/rendered-review/build-review-cases.ts --case distinct-15
bun .claude/hooks/tests/fixtures/unit-outcome/rendered-review/build-review-cases.ts --case lookalike-15
akrogon run-check --name u6-load -- bun -e 'import {loadRenderedReviewCase} from "./.claude/workflow/scripts/lib/rendered-review-case.ts"; for (const n of ["distinct-15","lookalike-15"]) { const k = loadRenderedReviewCase(`.claude/hooks/tests/fixtures/unit-outcome/rendered-review/${n}/case`); console.log(n, k.reviewed, k.peers.length, k.expected.result); }'
akrogon run-check --name u6-idempotent -- sh -c 'bun .claude/hooks/tests/fixtures/unit-outcome/rendered-review/build-review-cases.ts && git status --porcelain .claude/hooks/tests/fixtures/unit-outcome/rendered-review | grep -v "^??" ; test -z "$(git status --porcelain .claude/hooks/tests/fixtures/unit-outcome/rendered-review)"'
```

## 8. Done-when, evidence and report

Both case dirs committed and loading; the builder idempotent (second run leaves a clean tree); rehearsal evidence (seed + stage-1 render byte-identical for the reviewed site on both cases; distinct verify returns `repairs: []` with a self-written pass review); the lookalike pair's similarity described honestly in Known limitations if you could not get it near-identical. Cite `check` lines.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
