# Implementation report: recorder-local-probe

Serial-solo (one unit in one wave); A implemented directly, no workers.

Base: `cafcde718c` (= AKROGON_BASE; origin/main unchanged at refresh). Head: `d5159e1f78a67aa02764cb7bf2760b4d8648d1e0`.

## Commits

- `25fc895c02` — test(recorder-local-probe): planned criterion test `probe-ignore.js` (red-first at planning).
- `d5159e1f78` — fix(remote-image): recorder extraction + ignore rule + chain wiring.

## Changed files and reasons

- `.claude/skills/dev-build-astro/test/remote-image/recorder.js` (new) — `createRecorder({ report }) -> { server, log }`: counts every request as `${method} ${url}`; path-only requests with Host `127.0.0.1:<bound port>` or `localhost:<bound port>` are reported once and not counted; `CONNECT` always counts (D1, D2).
- `.claude/skills/dev-build-astro/test/remote-image/run.js` — inline `http.createServer`/`connect`/`proxyLog` replaced by `createRecorder` with `report` printing `remote-image: <line>` to stdout (D3).
- `.claude/skills/dev-build-astro/test/remote-image/probe-ignore.js` — raw-socket criterion test from planning.
- `package.json` — `test:remote-image` runs `probe-ignore.js` between `proxy-control.js` and `run.js` (D4).

## Commands run

| Command | Head | Result | Log |
|---|---|---|---|
| `node .claude/skills/dev-build-astro/test/remote-image/probe-ignore.js` | d5159e1f7 (working tree) | exit 0, all assertions passed | `implementation/check-impl-probe-ignore-1794602257581-3341696.log` |
| `bun run test:remote-image` | d5159e1f7 | exit 0 (~3s; fixture installs cached). proxy-control planted fetch counted (`[FAIL] no network attempts during build: CONNECT cdn.shopify.com:443`, expected exit 1 inside the self-test); probe-ignore passed; run.js `[PASS] no network attempts during build` + all assertions | `implementation/check-impl-test-remote-image-1794602272992-3347615.log` |
| `akrogon verify` | d5159e1f7 | `verify leaf d5159e1f78: green` | verify pass `541e94d9-63cf-46e2-85ec-329b0a96435d` |

## Criterion proof

1. Self-addressed path-only probes not counted, printed with method/URL/Host/UA/remotePort — `probe-ignore.js` first block, green.
2. Other Host, other port, HTTP/1.0 no-Host, full-URL, CONNECT each counted — `probe-ignore.js` second block, green.
3. Intentional fetch still fails, clean build passes — `test:remote-image` green: `proxy-control.js` exit-1 proof and `run.js` clean pass.

## Limitations / unverified

- The stated cost holds: a build step sending a path-only request to the listener's own address is no longer counted (operator-accepted).
- The 1-in-40 probe was not observed live; the classification itself is the proven criterion.
- Docs: none affected (per plan).

No credentials involved (`env_names: []`). No grants used. No retries or known-red judgments needed — no reds at implement end.
