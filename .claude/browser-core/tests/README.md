# Browser Core — Tests

Two separate test lanes. Keep them separate so a failure in one does not mask a failure in the other.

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

## Phase status

Phase A: directories exist, no test files yet. Phase B adds unit tests for CDP helpers and at least one integration smoke test. Phase C adds render integration tests. Phase D adds adapter integration tests.
