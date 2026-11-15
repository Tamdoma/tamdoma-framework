# Plan: recorder-local-probe

Slot A, plan.synthesis. Source: brief.md + design.md (locked; no conflicts). Live checkout: `/home/ivan/.akrogon/worktrees/framework/recorder-local-probe`, HEAD `cafcde718c` (= AKROGON_BASE).

## Decisions

- **D1 — Extract the listener into `recorder.js`.** New module `.claude/skills/dev-build-astro/test/remote-image/recorder.js` exports `createRecorder({ report }) -> { server, log }`. The `http.createServer` handler, `connect` handler and classification move there unchanged except for the ignore rule; `run.js` imports it and replaces its inline `http.createServer(...)`, `proxy.on('connect', ...)`, `proxyLog` and `proxy.listen(0, '127.0.0.1')` block, keeping `proxyAddr`/`proxy`/`proxyLog` names or their equivalents so the build env and `no network attempts during build` check stay identical.
- **D2 — Ignore only path-only requests addressed to the listener's own address, from any sender.** In the request handler: if `req.url.startsWith('/')` and `req.headers.host` equals `127.0.0.1:${server.address().port}` or `localhost:${server.address().port}` (exact string, port read from the bound socket at request time), report and do not push to `log`. Every other request pushes `${req.method} ${req.url}` and gets `502`. The `connect` handler is untouched: `CONNECT` always counts.
- **D3 — Report one line per ignored request on stdout.** `run.js` passes `report: (line) => console.log(line)`; the module builds one line containing `req.method`, `req.url`, `req.headers.host`, `req.headers['user-agent']` and `req.socket.remotePort` (e.g. `ignored probe GET /probe host=127.0.0.1:NNN ua=x remotePort=NNN`). Missing UA reports as empty string. Ignored requests still answer `502` like counted ones.
- **D4 — Proof by raw-socket test `probe-ignore.js` inside `test:remote-image`.** New file `.claude/skills/dev-build-astro/test/remote-image/probe-ignore.js` drives the real listener over `node:net` (HTTP clients cannot emit these shapes). `package.json` `test:remote-image` gains one step: `node .../probe-ignore.js`, placed after `proxy-control.js` and before `run.js`; the chain stays in `framework:verify:rest-d`.
- **D5 — No credentialed or model stage.** `env_names: []`, `grants: []`, `Missing:` lines: none. No paid or live operation; `REMOTE_IMAGE_LIVE` stays opt-in and unused.

Notes for review: the rule locks the operator's stated cost — a build step that sends a path-only request to the listener's own address is no longer counted. HTTP/1.1 with no Host stays uncounted (Node answers 400 before the handler; counting it would need `requireHostHeader: false`, outside the operator's rule).

## Read-first paths

- `.claude/skills/dev-build-astro/test/remote-image/run.js` — listener and check under change
- `.claude/skills/dev-build-astro/test/remote-image/proxy-control.js` — planted-fetch self-test (criterion 3)
- `package.json` — `test:remote-image` chain (line ~29), `framework:verify:rest-d` membership (line ~227)
- `docs/reference-index.md`, `learnings/LESSONS.md` — grounded; no lesson applies to this leaf
- `.claude/skills/dev-build-astro/SKILL.md` — confirm no doc claims about the test folder (see Doc lines)

## Needed interfaces

- `createRecorder({ report }) -> { server, log }` from `./recorder.js`; `report` called once per ignored request with the printable line; `log` is the counted-entry array `run.js` already gates on.
- `server.address().port` — listener's own port, read inside the request handler (never before `listen`).
- `req.headers.host` — raw `host:port` string; `undefined` when absent (HTTP/1.0 probes). Verified live: node 26.13.1 keeps `req.url` verbatim for absolute-form targets and leaves `host` undefined on HTTP/1.0 without the header.

## Criterion proofs

### Criterion 1 — self-addressed path-only probes not counted, each printed with method, URL, Host, User-Agent, remote port

- Test: `.claude/skills/dev-build-astro/test/remote-image/probe-ignore.js` (first block)
- Command: `node .claude/skills/dev-build-astro/test/remote-image/probe-ignore.js` → run as `bun run test:remote-image` once wired (D4); stand-alone `node` invocation proves the criterion during development.
- Observation: raw `GET /probe-127` with `Host: 127.0.0.1:<port>` and raw `HEAD /probe-localhost` with `Host: localhost:<port>` sent over real sockets to the bound listener; after each, counted `log` stays empty and `reported` gains one line containing method, request-target, exact Host, User-Agent and the socket's local port (= server's remote port). Catches: the leaf's product failure — a local probe counted as a network attempt — and a silent ignore that prints nothing.
- Size: seconds. Rerun trigger: any change to `recorder.js` classification or reporting, or `run.js` listener wiring.
- Condition checks beside D2: (a) Host must be one of the two exact forms — covered by criterion 2's other-host and other-port cases below; (b) `req.url` must be path-only — covered by criterion 2's full-URL and CONNECT cases; (c) ignored means not counted *and* printed — each probe asserts both; a break that counts anyway trips `log.length === 0` first.

### Criterion 2 — other Host, other port, no Host, full URL and CONNECT each still counted

- Test: same `probe-ignore.js` (second block)
- Command: same as criterion 1.
- Observation: five raw requests — `Host: 169.254.1.1:1`, `Host: 127.0.0.1:<port+1>`, HTTP/1.0 with no Host, `GET http://example.com/full-url` (absolute-form target), `CONNECT example.com:443` — each increments `log` by exactly one with the verbatim `${method} ${url}` entry. Catches: an exception broader than the operator's rule (the stated cost growing) and a regression that stops counting real attempts.
- Size: seconds. Rerun trigger: same as criterion 1.
- Condition checks: (a) exact Host match — other-host and other-port cases send Host strings differing only in host or port; a substring/prefix/port-agnostic match lets one through and fails `log.length === before + 1`. (b) Path-only guard — full-URL and CONNECT cases have `url` not starting with `/`; an unconditional path-ignore leaves them uncounted. CONNECT additionally proves the connect handler still counts. (c) Absent Host — the HTTP/1.0 case cannot match a form requiring a Host string; an unsafe compare would throw or match falsely.
- Deliberate break (planning, done): temp `recorder.js` ignoring every path-only request regardless of Host → test red at `request was not counted: GET /other-host` after both criterion-1 blocks passed (log below). Discarded before the test commit.

### Criterion 3 — intentional remote fetch still fails; clean build still passes

- Covered by existing machinery: `proxy-control.js` plants a real `fetch` in the fixture page and asserts `run.js` exits 1 (fetch counted, no-network check fails); `run.js` itself is the clean-build pass. No new test.
- Proof command: `bun run test:remote-image` (runs `proxy-control.js`, then `probe-ignore.js`, then `run.js`).
- Observation: real boundary — the built site attempts `fetch(shopifyPlain)` through `HTTP(S)_PROXY` pointed at the listener; exit 1 proves the fetch was counted and gated. The build that fetches nothing exits 0.
- Size: minutes (real astro build, ~P-RL1 record). Rerun trigger: any change to `recorder.js`, `run.js` listener/check wiring, or the chain.

## Red evidence recorded at planning

- `plan-probe-ignore-missing-module`: exit 1, `ERR_MODULE_NOT_FOUND .../remote-image/recorder.js`. Log: `implementation/check-plan-probe-ignore-missing-module-1794602190919-3320559.log`.
- `plan-probe-ignore-deliberate-break`: exit 1, `AssertionError: request was not counted: GET /other-host (0 !== 1)`; the two ignored-probe blocks before it passed, proving count-and-report assertions. Log: `implementation/check-plan-probe-ignore-deliberate-break-1794602196164-3321599.log`.

No other planned checks; `checks` config unchanged (`cheap` untouched — `test:remote-image` is not in `verify:cheap`; it runs in `framework:verify:rest-d` inside `framework:verify:core`, i.e. merge-time `akrogon verify`, exactly where the brief's failure matters).

## Waves

Serial-solo: every wave holds one unit, so A implements directly per implement-issue's rule.

### Wave 1 — U1: listener extraction + ignore rule + wiring

- Owns: `.claude/skills/dev-build-astro/test/remote-image/recorder.js` (new), `.claude/skills/dev-build-astro/test/remote-image/run.js` (replace inline listener/connect/`proxyLog` with `createRecorder` + `report: console.log`), `package.json` (`test:remote-image` gains `node .claude/skills/dev-build-astro/test/remote-image/probe-ignore.js` between `proxy-control.js` and `run.js`), `.claude/skills/dev-build-astro/test/remote-image/probe-ignore.js` (test file, committed first at planning).
- Verify: `node .claude/skills/dev-build-astro/test/remote-image/probe-ignore.js` green (criteria 1+2), then `bun run test:remote-image` green (criterion 3 + chain wiring).

## Doc lines

- Agent docs: none affected — no SKILL.md or AREA.md describes the test folder's internals; the change is internal to `test/remote-image/`.
- Human docs: none affected — the listener's ignore rule is test-support behavior with no operator-facing doc.

## Open limitation (preserved)

The false red may still occur for other causes on a starved host (design: not promised). The rule accepts the stated cost: a build step sending a path-only request to the listener's own address is no longer counted.
