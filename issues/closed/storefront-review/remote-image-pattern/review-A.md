# Review A: remote-image-pattern

Base `38985e4ad`, reviewed head `3597d40f4`. Diff: component + checklist + kit README + new `test/remote-image` fixture + package.json wiring. Debate off (`debate: "no"`), no positions/rebuttals expected.

## Verification evidence

- `check-remote-image-full` (3597d40f4): all 147 assertions green incl. zero-entry proxy log.
- `check-remote-image-live` (3597d40f4): green; emitted `?width=400` candidate fetched anonymously → 200 `image/jpeg` measured 400x400.
- `verify cheap` (3597d40f4): 0.
- Report consistent with logs; planned commands used; no test or runner skipped. `run.js` unchanged since its last green run on the final head.
- No `Test-Change:` trailers needed: the branch adds new test files only; no file matched by the path rule was modified.

## Criterion-by-criterion

1. Shopify srcset: asserted per candidate (each `width=` equals its `w` descriptor, other params kept, `width=900` replaced once, sizes/dims/loading/fetchpriority). Green.
2. Non-CDN: bare original `src`, no srcset, dims present. Green.
3. Live rendition: recorded URL/status/type/measured dimensions in report. Green.
4. Local: srcset `w` descriptors, every candidate file in dist; baseline one-size evidence recorded at planning. Green.
5. Build under recording proxy, zero entries. Green.
6. Checklist section assertions. Green.

Exclusions held: `pattern-astro-config-template.mjs` untouched (no `domains`), EmDash wrapper untouched, image-coverage untouched.

Docs: checklist remote example, kit README section and component doc comment updated; `prohibitions.md` raw-`<img>` ban and SKILL.md table remain accurate (remote form is still the wrapper). No other doc describes image-src rules.

## Findings

No Fixes. Nits:

- N1 — `new URL(src)` accepts any absolute scheme (`ftp:`, `data:`), while docs say http(s); an `ftp:` src emits a `<img>` a browser can't load, caught only downstream by image-coverage. Deferred: no reachable security or data-loss path today (browsers do not execute `img src` javascript:), consequence is a dead image on an input outside documented use. Promotion: a real caller passing a non-http(s) source, or a reachable scheme shown exploitable.
- N2 — Local srcset without a caller `sizes` makes the browser default `100vw`: a fixed-width image can now pick an oversized candidate where it previously fetched one size. Deferred: the criterion required adding candidates and the doc note says pair with an accurate `sizes`; the magnitude is unmeasured. Promotion: capture evidence of oversized downloads caused by the 100vw default; fix would be a `sizes` floor like `(min-width: Wpx) Wpx, 100vw`.
- N3 — Proxy instrumentation blind spot: `spawnSync` blocks the event loop during `astro build`, so a fire-and-forget connection attempt could sit in the backlog and be dropped by `proxy.close()` before its `connect` event fires. Awaited fetches — the only way a build actually obtains an image — stall the build until timeout and cannot evade. Deferred: no unawaited network path in Astro's build is demonstrated. Promotion: an unawaited attempt shown to complete during a build; fix would drain the log a beat after `spawnSync` returns.
- N4 — With `width` ≪ `src.width`, fixed candidates 400/800/1200 can exceed 2× rendered width, building extra assets. Deferred: harmless extra files, no correctness issue. Promotion: evidence of real build bloat.
- N5 — `url.toString()` normalizes (root path gains `/`, `+` in query becomes `%20`); emitted src differs byte-wise from input. Same target, no behavior change. Promotion: a consumer byte-comparing emitted src to the authored string.

## Verdict

`nits`
