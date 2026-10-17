# Review A: emdash-header-parity

Base reviewed: `1f2201dea`. Head reviewed: `d18d3df79` (commits `0ded46e66`, `050f81c20`, `757bfe14f`, `d18d3df79` on `707e00eeb` test commit). Blind review; B's review not read.

## Evidence

- `akrogon verify` green on `d18d3df79`: `verify cheap: 0 …/check-cheap-1792139064944-2617920.log`.
- Criterion proofs: `check u3-worker: 0`, `check u3-cache: 0`, `check final-write-profile: 0`, `check u4-docs: 0`, `check u4-baseline: 0`, `check u1-csp-compiler: 0` — all under `implementation/`.
- Diff inspected in full against plan D1–D11 and brief criteria 1–8.

## Checks against decisions and criteria

- D1/D4: `wrapResponse` sets merged map (paths outside `/_emdash`/`/_emdash/` only) → CSP → `X-Robots-Tag: noindex` on `url.hostname !== canonical-host.json.host`; ordering makes map-held CSP/X-Robots-Tag keys inert. Criteria 1–4, 6 proven at the real boundary (bundled `site/src/worker.ts`, stubbed adapter, constructed Requests on canonical/workers.dev/preview hosts; 301/410/404/page/admin/media shapes).
- D2/D5: required `worker.canonical_host` → `INVALID_CONFIG`; `{ host }` written; `computeWrittenPaths` lists it. Criterion 7 proven.
- D3: `mergeSecurityHeaders` has no refusal (EmDash keeps reserved keys); `renderHeaders` refusal + output preserved (26 green csp-compiler tests + U1's shape-equality evidence). Static `_headers` unchanged.
- D6: middleware merge removed; media + 404 rules intact; C5 proven via bundled real middleware + worker pass-through.
- D7/D8: site copies byte-equal (worker `cmp` evidence); docs carry wrapper ownership + `canonical-host.json`/`worker.canonical_host`; C8 assertions green.
- Criteria 1–2 are red-on-base proofs (recorded in plan.md); kept-behavior tests proven by deliberate breaks (`check break-passthrough: 1`, `check break-media: 1`).

## Doc-claim sweep

Changed docs (`convert.md`, `kit/README.md`, `kit/quickref.md`) match live behavior; `csp-security-guide.md`/`setup.md` `--out-policy` claims still true. No `AREA.md` in the diff; paths the changed docs name (`src/worker.ts`, `src/middleware.ts`, `src/emdash/{security-headers,canonical-host}.json`) all exist as write-profile outputs/patterns.

## Pre-existing failure (no leaf cause, not a Fix)

- `route-fidelity.test.ts` `documented convert…` case: bare `run-gates --project` returns `DIST_ROOT_MISSING` per-gate where the test expects `CONSENT_MISSING_CONFIG`. Red identically on head (`check-rf-head-retry: 1`), new base `1f2201dea` (`check-rf-base-run: 1`) and old base `35ac65ec9` (`check-rf-old-base: 1`). The leaf diff touches no run-gates ordering; clean-base reproduction per the Nit rule. The leaf's added doc test in that file is green. Candidate for an operator-filed issue; not repaired here (outside leaf surfaces).

## Nits

- N1 — `wrapResponse` compares `request.url` hostname (always lowercased) to `canonical-host.json`'s raw `host` string. A deploy config with a mis-cased `canonical_host` (`WWW.Example.com`) would set `noindex` on the canonical host forever. Deferred: the same value feeds Cloudflare routes/domains verbatim in deploy-core, so a mis-cased value has earlier, louder consequences; no production or fixture input hits this today. Promotion: a real deploy config carrying an uppercased `canonical_host` (or a report of unexpected noindex on the canonical host).
- N2 — `site/src/{worker,middleware}.ts`↔kit parity is by convention (plan D7), not pinned by a test; a future kit edit without the sync would leave `worker-response.test.ts` testing a stale copy. Deferred: byte-equal today, the diff synced them, and adding a parity guard is a new check the brief didn't name. Promotion: any future divergence observed in a diff.

## Verdict

`nits` — every done-criterion carries green proof on the reviewed head; no Fix found. No AREA.md or operator-blocking items.
