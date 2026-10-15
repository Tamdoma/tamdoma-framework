# Implementation report: deploy-gate-dist

Base: `3008d9008` (origin/main at implement start; branch already ancestor-clean, no rebase). Head: `9a80a7111`. Serial-solo (one unit, one owned file), no workers.

## Changed files

- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — commit `133b01c5` rewired `captureFixtureSiteOnce` to a stub `readDistSite`, rewrote `gate wiring: URL capture equals dist capture` to compare browser-vs-reader, and switched the join-prep 404 assertion (`:6509`) to the reader. Commit `9a80a711` implements `readDistSite`: per-route document from `resolveDistFile`, load refs from URL-bearing attrs/srcset/style/link/script positions plus `scriptRefSpans` literals in inline and referenced `.js`/`.mjs` (same-origin only, `http://192.0.2.1`), `{url,sha256}` responses deduped on url+sha (404 → sha of `"Not found"`), `htmlNormalized` via the ported `substitutableSpans`/`loadedRefs` algorithm, `formKeysFromHtml`, dist sitemaps, `closedRouteSet` by discovery vs `routes.json`. Span machinery is a verbatim port with `dist*` prefixes since `unchanged-output.ts` exports only `captureSite`; production `captureSite`/`deploy-core.ts` untouched per design exclusion.

## Commands and proofs

- `akrogon run-check --name 'gate-wiring-stub-red' -- bun test --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t 'gate wiring'` (on `133b01c5`, intended red): 30 fail / 2 pass, all `readDistSite not implemented`.
- `akrogon run-check --name 'gate-wiring-reader-2' -- bun test … -t 'gate wiring'` (on `9a80a711`): 32 pass, 0 fail, 3.81s — all 29 compare fixtures, identical-inputs dedup test, equality test, buildAtCommit.
- `akrogon run-check --name 'join-prep-404' -- bun test … -t 'protected route the dist server answers 404'` (on `9a80a711`): pass, 10.5s.

### Criterion 1 — one deliberate break per gate kind, run on `9a80a711`, each reverted after

- asset (`break-asset` run): zeroed `/assets/site.css` sha in candidate of 01 → `Expected: true / Received: false`, red.
- html (`break-html`): altered `/about` `htmlNormalized` in candidate of 01 → `Expected: true / Received: false`, red.
- missing (`break-missing`): dropped `/about` from candidate routes of 01 → `Expected: true / Received: false`, red.
- undeclared (`break-undeclared`): injected `/rogue` into candidate routes of 01 → `Expected: true / Received: false`, red.

All reverted; working tree clean afterward.

### Criterion 2 — browser capture vs browser-free dist read

`URL capture equals dist capture` (rewritten): `captureSite` over `serveDistDir` on `11-url-equality/live/dist` vs `readDistSite` on the same dist; route keys, `htmlNormalized`, `documentStatus`, response path+sha signatures, `formKeys`, `sitemaps` all equal. Green in `gate-wiring-reader-2` (3.25s, the one browser run).

### Criterion 3 — lane wall time

Contract change 21:31: idle-host precondition removed; run at any load, record it, rerun once if over cap, judge the better complete run.

- Run 1 (`/var/tmp/akr-1000/6855/fa0829d1/run.YAcFV0/log`): load1m=8.26, wall=94s, 361 pass / 0 fail — over the 90s cap.
- Run 2 (`…/run.YAcFV0/log2`): load1m=50.32, wall=77s, 361 pass / 0 fail — under cap. Better run 77s ≤ 90s: criterion met. Baseline 188s → 77s.

### Receipt

`akrogon verify` on `9a80a711`: green (`verify leaf 9a80a711…: green`), cheap check log at `implementation/check-cheap-1792004243543-2911888.log`.

## Known limitations

- `readDistSite` loads only same-origin refs and only tag/script/CSS positions the fixtures exercise; a fixture that loads a true external URL or a non-literal URL would diverge from the browser and the URL-equality test is the guard.
- `runPrep`'s production browser captures (`deploy-core.ts:1638-1640`) are unchanged — out of scope per design.
