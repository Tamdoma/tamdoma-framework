# Browser Core — Tests

Three separate test lanes. Keep them separate so a failure in one does not mask a failure in another.

## `unit/`

Pure-function tests: DevToolsActivePort discovery parsing, flag construction, profile-path computation, NDJSON framing, error classification. No browser required.

Runner: Node's built-in `node --test`. Add files as `tests/unit/<feature>.test.mjs`. Keep tests file-local and side-effect-free.

Run:

```bash
npm test
# or from repo root
bun run browser-core:test
```

## `integration/`

Tests against live Chrome or the managed render path. Lanes kept separate
inside this directory:

- `launch/` — browser discovery, endpoint resolution, reuse-vs-launch
- `attach/` — CDP WebSocket attach, reconnect, daemon lifecycle
- `actions/` — control primitives end to end (navigate, click, type, snapshot, screenshot)
- `render.*` — managed render path (render_html, capture_creative)
- `adapters/` — Claude and Codex adapter smoke tests

Runner: Node's built-in `node --test`.

Run:

```bash
npm run test:integration
```

## `e2e/`

Playwright specs that drive real Chromium against shipped output. `satellite-live-replay.spec.mjs` is the reader side of the satellite live-replay env contract: it serves each site `dist/` and the network `STATUS.html` over loopback and asserts status codes, internal links, the 404 page, no console errors, no `_astro` marker, and one review block per site with a resolving evidence link. It reads `SATELLITE_REPLAY_EVIDENCE_DIR` and `SATELLITE_REPLAY_SITES_JSON`, both written by `run-satellite-live-replay.ts`; traces are retained under `<evidence>/e2e`.

Runner: `@playwright/test` (pinned 1.63.0), root package script only:

```bash
npm run test:e2e:satellite-live-replay
```

## Phase status

Phase A: directories exist, no test files yet. Phase B adds unit tests for CDP helpers and at least one integration smoke test. Phase C adds render integration tests. Phase D adds adapter integration tests.
