# Implementation report: policy-segments

Base: `9c1969b8776d930c42fa7f173f1c2308e68b07a0`
Head: `b9a09ece2` — `policy-segments: per-segment browser classification with resolved adapter path`

## Changed files and reasons

- `.claude/hooks/infrastructure/browser-policy.ts` — heredoc primitives relocated and exported; `splitShellSegments` recognizes `\n` and single `&`, skips heredoc bodies, emits no empty segments; `classifyBrowserCommand(command, checkoutRoot)` classifies per segment with command-word extraction and resolved adapter-path equality; `RAW_BROWSER_CORE_PATTERN`, `BROWSER_CORE_ENTRY` and the `browser-core-adapter` approved-regex entry removed; `raw-browser-core` kind retained for foreign/unresolvable adapter paths and the static scan.
- `.claude/hooks/validation/classify-spec-bash-mutation.ts` — relocated heredoc helpers deleted, now imported from `browser-policy.ts`.
- `.claude/hooks/infrastructure/enforcement/rules/browser-path-policy.ts` — passes `repoRoot()` as `checkoutRoot`.
- `.claude/hooks/tests/fixtures/browser-policy/classifier-cases.json` — allowed adapter entries use the `$(git rev-parse --show-toplevel)` form; foreign-path adapter calls blocked `raw-browser-core`; `&&`/`\n`/`&`-chained chrome launches blocked `chrome-debug-launch`; heredoc chrome text unrelated; post-terminator `npx playwright codegen` blocked `browser-engine`; `node ~/.claude/... <sep> npx playwright codegen` compounds now expect `raw-browser-core` (first blocked segment).
- `.claude/hooks/tests/fixtures/browser-policy/hook-cases.json` — same adapter form; blocked gains foreign adapter path and `&`-chained chrome; allowed gains chrome-text heredoc.
- `.claude/hooks/tests/browser-policy.test.ts` — passes `'/fixture-checkout'` as `checkoutRoot`.
- `.claude/docs/browser-default.md` — :66-69 carve-out is explicit operator requests only, routine authenticated browsing uses the dedicated profile; :122-128 boundary paragraph states per-segment classification, adapter allow by resolved path equality, foreign/unresolvable blocked.
- `.claude/skills/write-network-link-plan/test/live.ts` — adapter path built from `git rev-parse --show-toplevel` instead of `%USERPROFILE%\.claude\skills\...` (stale teaching surface, lesson 2026-09-14).
- `.claude/hooks/checksums.json` — regenerated last, after all hook-tree writes.

## Commands run

- Worker 1 red: `bun test ./.claude/hooks/tests/browser-policy.test.ts` — 6 pass, 1 fail (new `raw-browser-core` expectation vs old `browser-engine`); manual old-splitter probes showed `\n`/`&`/heredoc cases unhandled.
- Worker 1 green: `bun test ./.claude/hooks/tests/browser-policy.test.ts ./.claude/hooks/tests/browser-path-policy.test.ts` — 12 pass, 0 fail; `bun run hooks:typecheck` — exit 0; `test_changed` (`bun run hooks:parity && bun run contracts:verify`) — 13 pass, contracts ok.
- Worker 2: `bun test ./.claude/hooks/tests/default-browser-policy.test.ts` — 9 pass, 0 violations across 2333 files; `test_changed` — 13 pass, contracts ok.
- B full suite: `bun run hooks:selftest` — 1436 pass, 0 fail across 98 files; `bun run hooks:parity` — 13 pass, 0 fail; `bun run hooks:typecheck` — exit 0; `bun run contracts:verify` — ok (pre-existing test-audit-backlink-portfolio warnings only).

## Known limitations

- Heredoc bodies stay inside their owner segment, so unanchored patterns (`INLINE_BROWSER_ENGINE_PATTERN`, `BROWSER_MCP_ADD_PATTERN`) still scan body text — a heredoc containing `require('puppeteer')` blocks. Conservative; command-anchored patterns (chrome launch, fetch UA, CLI engines) do not fire inside bodies.
- Variable-built adapter invocations (`node "$ENTRY"`) are unresolvable and classify `unrelated` — the connector's pin-once pattern depends on this; bounded classifier, per plan D11.
- `bun <path>` adapter invocations are not classified (criterion scopes the adapter check to `node`).

## Unverified criteria

None. Criterion 5 verified: `bun run hooks:parity && bun run hooks:typecheck` pass; the spawned-process fixture (`pretool-web-surface.test.ts`) passes inside `hooks:selftest`.
