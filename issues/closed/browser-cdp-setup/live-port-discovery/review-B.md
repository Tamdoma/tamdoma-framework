# Review B: live-port-discovery

Base: `1865e8bd3a710f20a6ecdc0a2d3cce3b2ccf5507` — Reviewed head: `a64f148aa`

Diff: 3 files, +259/−72. `cdp-core.mjs` (probe extraction, async `getWsUrl`, dead-candidate loop, three awaited call sites), `discovery.test.mjs` (new env-isolated tests), `port-override.test.mjs` (live stubs + awaits).

## Verification evidence

- `node --test --test-concurrency=1 "tests/unit/**/*.test.mjs"` in `.claude/browser-core` → 134 pass / 0 fail (baseline 132/0).
- `bun run hooks:parity` → 13 pass / 0 fail. `bun run contracts:verify` → `contracts: ok` (pre-existing warnings).
- Tests assert real behavior: live `http.createServer` stub, genuinely closed ports, no mocks of the unit under test. Criteria 1–4 each have a matching test; malformed-file and all-dead cases assert `dead_candidates` shape including `port: null` and `reason`.
- `probeCdpVersion` extraction is verbatim from `applyPortOverride`'s fetch/ok/json block; `applyPortOverride` keeps 5000ms, `webSocketDebuggerUrl` validation, file write, `CDP_PORT_FILE` set. Criterion 5 holds.
- No AREA.md in the diff; no other code references `getWsUrl` or `invalid_port_file` outside the touched files.

## Findings

### Fix

- **F1 — `invalid_port_file` documented as a thrown error code, but nothing throws it.** `.claude/skills/_shared/subroutines/connectors/browser-automation.md:171` lists `invalid_port_file` in the "Known codes" table that tells consumers to "always inspect the `code`". After this diff the code appears only as a `dead_candidates[].reason` under `chrome_not_found`; `grep "code: 'invalid_port_file'"` over `scripts/*.mjs` returns nothing. The error-envelope contract doc is now wrong about the surface. Repair: update that row (and `chrome_not_found`'s wording if needed) to state malformed port files surface as a `dead_candidates` reason on `chrome_not_found`. One-line doc change; no code change. Cites: plan D3's flagged behavior change; skill rule that implement updates affected docs before review.

### Nits

- **N1 — Probe accepts any 2xx JSON as "live".** `getWsUrl` treats a candidate as live when `/json/version` returns parseable JSON, without checking `webSocketDebuggerUrl`. A non-CDP HTTP server on a stale port would be selected and the ws URL would fail downstream. Rare in practice (port files are browser-written); `applyPortOverride`'s stricter validation could be reused if this ever bites.
- **N2 — Duplicate probe when `CDP_PORT_FILE` equals the runtime file.** After `applyPortOverride`, `CDP_PORT_FILE` and `RUNTIME_DIR/DevToolsActivePort` are the same path, so a dead pinned file is probed twice (~1s extra). A `new Set` dedup would remove it; cost is bounded and the path is rare.
- **N3 — Discovery latency grows linearly with dead candidates** (~1s each). Bounded by the number of browser profile layouts; acceptable, recorded in the implementation report.

## Verdict

`fix` — F1 only; N1–N3 are non-blocking.
