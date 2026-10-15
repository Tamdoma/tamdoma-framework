# Review A — test-port-per-check

Base: `e4a0ce854` · Reviewed head: `fc59aa974` (12 commits) · Slot: A · Phase: check.review

## Evidence

- Read every changed file in `e4a0ce854..fc59aa974` (18 files, +397/-34): both `serve.mjs`, both `fixture-server.mjs`, both `playwright.config.ts` fixtures, both specs, four astro configs, `port-contract.test.ts`, `port-parallel.test.ts`, `verify-aliases.test.ts`, `test-changed-paths.json`, `package.json`, new fixture `package.json`.
- Checks (recorded in `implementation/report.md`, commands from plan.md): `selftest` 3754/3754 in 109s; `cheap` exit 0; `test_changed` exit 0 including `test:port-parallel` 2/2 (motion-probe 46.9s, formspark 1.2s, distinct ports); `port-contract.test.ts` 10/10.
- Live surface: all four astro runners still `listen(0)` and export their `*_BASE_URL` (run.js lines verified), so the configs' new `?? throw` only fires for unsupported direct invocation — matching criterion 3.
- No `webServer`/`reuseExistingServer` remains in any touched config. No fixed port literal remains in code paths: `grep 8177|8123|4333-4336` over the touched dirs finds only a dead HTML input default (N1) and a comment.
- `static-http.mjs` (blepsis probe stage server) already binds `listen(0)` — unchanged and port-safe.
- AREA.md paths listed in diff exist; formspark AREA.md line ("self-contained, ad-hoc, consumer dev dependency") remains accurate — the per-fixture fixture-server copy + local `package.json` reinforce it.
- `Test-Change:` trailers on `e4a0ce854..HEAD` cite a source for every changed/created test-file-rule path.

## Criterion check

1. Two concurrent motion-probe + two formspark runs pass on distinct ports — proven by `test:port-parallel` (green, exit 0 both pairs, disjoint bound-port sets).
2. Servers bind port 0 and publish the bound origin; no probe-and-release exists anywhere (kernel allocates at listen(0)); `PORT=<busy>` exits non-zero naming the port — proven by contract tests.
3. Four astro configs hold no fallback and fail naming the missing `*_BASE_URL` — proven by contract tests.
4. `test_changed`, `cheap` pass — recorded.

## Findings

N1 — `formspark/static-botpoison.html` still carries `value="http://127.0.0.1:8123/static-botpoison.html"` on the `page_url` hidden input. Consequence today: none — the page's inline script overwrites `page_url`/`landing_url` from `location.href` before submit, and the ported spec passes on any bound port. Deferred: dead markup, not a behavior. Promote to Fix if a JS-off submit path is ever added to the fixture or if the HTML is quoted as port documentation.

N2 — The "killed run leaves no server behind" path (stdin EOF → `process.exit`) has no automated proof: `port-contract.test.ts` kills children explicitly; the `/dev/null` and pipe-EOF behavior was verified manually during implement. Deferred because the brief's criteria name port outcomes, which are all proven; promote to Fix if a leaked-serve.mjs incident recurs — a test would spawn serve.mjs with piped stdin, exit the parent, and assert the port is released.

## Verdict

`nits` — request `merge`.
