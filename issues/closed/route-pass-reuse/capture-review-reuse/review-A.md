# Review A: capture-review-reuse

Base `6cb1c73dfedeaa57f95de7e7539980a9bb616a5c` · reviewed head `d2a5d5d335`.

## Scope checked

- Diff `6cb1c73..d2a5d5d33`: `site-capture.ts` (+161), `run-site-capture.ts` (+20), `finished-site-review.md` (±11 lines), new `site-capture-reuse.test.ts` (481), three small test-file edits.
- Judged against plan D1–D10, brief criteria 1–7, design exclusions (six md hunks only; `captureSlug` collisions, reviewed-dir carry, per-route saves, kill-resume recorded only), and the Buffalo f772a0b07 source hunks.

## Findings

None — `ready`.

Mechanics verified against the live code, not the plan text:

- `priorPass` reads `site-review.json` at `dirname(stored.dir)`, requires `capture_id ∈ stored.capture_ids`, a `routes[]` `pass` entry with array `judgments`, zero `findings[].route === urlPath` (producer never inspected, so operator findings refuse reuse), and re-hashes both stored PNG and JSON bytes — all four reuse conditions of lock item 4 present.
- `capture_id` covers `build_id`, every route's `verdicts.key(htmlRel)` (C2, pre-measurement memoized key) and every capture's `png:png_sha256:json_sha256` in census order; `stored`/`manifestRoutes` preserve that order.
- `capture_ids` writes `[reviewed, captureId]` for carried routes, `[captureId]` fresh — the dead-reviewer property (criterion 6) exercised and passing.
- `dependsOn` members: `import.meta.path`, `page-measure.mjs`, `static-http.mjs`, `browser-owner/index.mjs`, `reaper.mjs`, `mockup-types.ts` (repo-rooted 5-up path verified: file exists at `integrations/lens/mockup-types.ts`), `...opts.dependsOn` — C4 complete; `settings.browser` carries `binaryPath` or `"stub"`.
- `htmlRel` keys by `resolveStaticFile`, so `/404` and `/404.html` share the served file (D2).
- `run-site-capture.ts` `designInputs` = five handoff keys + checklist md, verbatim Buffalo; `ran=`/`reused=` counts derive from the manifest itself.
- `finished-site-review.md` is exactly the six #793 hunks; Buffalo's dev-assemble and redirect hunks absent (already on main, out of scope).
- `site-review.json` gain is additive; `priorPass` tolerates extra fields; no schema-validated reader exists for this shape on main (`site-review.schema.json` is the satellite contract, unrelated).
- Test lock held: `Test-Change` trailers on `26a0b8ed94` name each edited file and cite the red checks; new-file commit `fbfa9dc08a` needs none.

## Evidence

- `check capture-reuse: 0` — 7/7 green on head (`implementation/check-capture-reuse-1795229319884-1033563.log`): criteria 1–6 at the `captureFinishedSite` boundary plus mirrored-CLI criterion 3 and the wiring case.
- `check site-capture: 0` (15/15), `check file-format: 0` (2/2), `check fsr-stub: 0` (26/26), `check meta-content-coverage: 0` (80/80 incl. real-browser storefront captures, 45.7 s).
- `akrogon verify` on `d2a5d5d335`: green receipt.
- Planned red evidence stands: all new cases failed for the intended reason before the product commit (`check-capture-reuse-red`, `check-site-capture-red`, `check-fsr-stub-red`).

## Notes not blocking

- Reuse tests reuse one `outDir` per site, so `copyFile` between distinct out dirs is untested; production's `--out` is stable per gate dir and the path is trivially `from !== to`-guarded — Nit-level gap, no consequence today.
- Reviewer's `prior_review` carry and `capture_id` write is model-facing and stays unproven until `site-review-rerecord` (grant N1) — recorded in plan and report, consistent with the leaf's interpretation note.

## Verdict

`ready`
