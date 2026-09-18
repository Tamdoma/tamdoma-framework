# Plan: policy-segments

Debate off (`debate: "no"`); synthesized directly from brief + locked design.

## Decisions

- **D1 — Per-segment classification.** `classifyBrowserCommand(command, checkoutRoot)` splits via `splitShellSegments`, classifies each segment independently, and aggregates: first `blocked` segment in command order wins; else first `allowed` segment's allowance; else `unrelated`. Per-segment checks reuse the existing patterns (`APPROVED_COMMANDS`, UA-spoof, MCP-add, chrome-launch, engine patterns) applied to one segment at a time. `hasBlockedChromeLaunch`/`hasUaSpoofFetch` become single-segment predicates called from the segment classifier; the double-split disappears.
- **D2 — `splitShellSegments` upgrades.** `shellSeparatorLength(character, next, prev)` gains `'\n'` → 1 and `'&'` → 1 guarded: `&&` stays 2; single `&` is a separator only when prev is not `&|<` or `>` and next is not `&|>` (keeps `|&`, `>&`, `&>` redirections intact; `|&` still splits on `|` and the `&` prefix is stripped downstream as today). Heredoc bodies are skipped inside the splitter: a `<<` marker outside quotes/substitution pushes a pending delimiter; at the next unquoted `\n` the current segment closes, each pending body is consumed via `heredocBodyAt`, and the next segment starts after the last terminator line. Unterminated body consumes to end of command. Empty segments are never emitted (keeps `|&` and consumer offset-walks aligned).
- **D3 — Heredoc primitives relocate to `browser-policy.ts`.** Move `HeredocDelimiter`, `HeredocMarker`, `HeredocBody`, `HeredocWordPart`, `HeredocLine`, `singleQuotedHeredocPart`, `doubleQuotedHeredocPart`, `escapedHeredocPart`, `heredocDelimiterWord`, `heredocDelimiterStart`, `heredocMarkerAt`, `heredocLineAt`, `heredocBodyAt` verbatim from `classify-spec-bash-mutation.ts:34-46,668-735` into `browser-policy.ts` and export them; `classify-spec-bash-mutation.ts` imports them (validation→infrastructure import direction already exists via `splitShellSegments`). Its `commandSegments`/`splitAdditionalSegments`/`isBackgroundSeparator`/`isInterpreterSeparator` become harmless pass-throughs once `&`/`\n` split upstream — leave them; minimal diff.
- **D4 — Node-segment adapter resolution.** Command word = first token after stripping a leading `&` and `[A-Z_]*=value` env prefixes, basename-normalized, lowercased, `.exe` stripped. For `node` segments: the first non-flag token is the script candidate; resolve it by stripping quotes, mapping a leading `$(git rev-parse --show-toplevel)` to `checkoutRoot`, `~` to `os.homedir()`, relative paths against `checkoutRoot`; any remaining `$`/backtick makes it unresolvable. Normalized equality with `<checkoutRoot>/.claude/browser-core/scripts/browser-core.mjs` (case-insensitive on win32) → `allowed('browser-core-adapter')`. Mismatch or unresolvable where the literal token names `browser-core` (`/browser-core(?:\.mjs|[\\/])/i`) → `blocked('raw-browser-core')`. Unresolvable without browser-core text (`node "$ENTRY"`) → falls through to generic checks. `node` with no script arg (`-e`, flags only) → generic checks.
- **D5 — Violation kind reused, text matcher deleted.** Foreign/unresolvable adapter paths reuse `raw-browser-core` — the kind stays in `BrowserPolicyViolationKind` because `classifyStaticBrowserText` still emits it; only the Bash whole-text `RAW_BROWSER_CORE_PATTERN` and the `browser-core-adapter` entry in `APPROVED_COMMANDS` (superseded by D4) are removed, plus the now-unused `BROWSER_CORE_ENTRY`. No new kinds, no new tool matchers.
- **D6 — Rule call site.** `enforcement/rules/browser-path-policy.ts` passes `repoRoot()` from `../../paths` as `checkoutRoot`. In spawned hooks `repoRoot()` binds `CLAUDE_PROJECT_DIR` (the fixture root in tests); in unit tests it binds the worktree. No `EnforcementContext` change.
- **D7 — Fixtures.** `classifier-cases.json`: allowed adapter entries become the canonical `node "$(git rev-parse --show-toplevel)/.claude/browser-core/scripts/browser-core.mjs" <op> ...` form (resolves under any root — no placeholders needed). New blocked cases: `node /opt/other/.claude/browser-core/scripts/browser-core.mjs list_tabs` and the relocated `node ~/.claude/skills/...` / Windows `C:\...\browser-core.mjs` entries → `raw-browser-core`; `bun run browser-core:test && chrome --remote-debugging-port=9222`, the same joined by `\n`, and by single `&` → `chrome-debug-launch`; canonical adapter `&& chrome --remote-debugging-port` → `chrome-debug-launch` (allowed-then-blocked ordering). New unrelated: heredoc (`cat <<'EOF'\nchrome --remote-debugging-port=9222\nEOF`). New classified-after-terminator: `...EOF\nnpx playwright codegen https://example.com` → `browser-engine`. The three `node ~/.claude/... <sep> npx playwright codegen` compounds now expect `raw-browser-core` (first blocked segment). `hook-cases.json`: `allowedBash` adapter line becomes the `$(git rev-parse)` form; `blockedBash` gains a foreign-path adapter call and an `&`-separated chrome launch; `allowedBash` gains the chrome-text heredoc.
- **D8 — Docs.** `browser-default.md:66-69`: name the personal-browser carve-out "explicit operator request only" and route routine authenticated browsing to the dedicated profile. `:119-128`: the runtime-enforcement paragraph gains per-segment adapter path resolution and the foreign-path block. Static-scan safety (criterion 3, scan unchanged): no new line may match `STATIC_RAW_BROWSER_CORE_PATTERN` (`node ... browser-core.mjs` on one line) outside negation/allowed-command context — phrase the block as "a `node` segment whose script path is not the checkout adapter".
- **D9 — Stale teaching surface.** `write-network-link-plan/test/live.ts:9` still builds `%USERPROFILE%\.claude\skills\browser-core\scripts\browser-core.mjs` — the form this leaf blocks. Point it at the checkout adapter (lesson 2026-09-14: moving a path convention leaves templates teaching the blocked form).
- **D10 — Checksums last.** Regenerate `.claude/hooks/checksums.json` via `.claude/hooks/scripts/generate-checksums.ts` as the final write to the hook tree (lesson 2026-09-13).
- **D11 — Open limitation.** Variable-built adapter invocations (`ENTRY=...; node "$ENTRY"`) are unresolvable and classify `unrelated` — the connector's own pin-once pattern depends on this. The classifier is a bounded mechanism, not execution enforcement; `browser-default.md` already says so. Also `bun <path>` adapter invocations are not classified (criterion scopes the adapter check to `node`).

## Read-first

- `.claude/hooks/infrastructure/browser-policy.ts` — whole file; :50-60 approved patterns, :97-127 lexer/`shellSeparatorLength`, :130-159 `splitShellSegments`, :193-232 classifier, :234-237 tool-name WARN
- `.claude/hooks/infrastructure/enforcement/rules/browser-path-policy.ts` — call site for `checkoutRoot`
- `.claude/hooks/validation/classify-spec-bash-mutation.ts` — :34-46 heredoc types, :95-130 `scanShellQuote`/token regex, :399-460 segment helpers, :660-880 heredoc machinery to relocate, :904-911 consumer
- `.claude/hooks/infrastructure/enforcement/rules/integration-write-non-canonical.ts:237` — other `splitShellSegments` consumer
- `.claude/skills/_shared/libraries/repo-paths/index.ts:20-72` — `repoRoot()`/`detectRepoRoot` binding order
- `.claude/hooks/tests/fixtures/browser-policy/{classifier-cases.json,hook-cases.json}`, `.claude/hooks/tests/{browser-policy,browser-path-policy,pretool-web-surface,default-browser-policy}.test.ts`
- `.claude/docs/browser-default.md:55-130`
- `.claude/skills/_shared/subroutines/connectors/browser-automation.md:85-110` — canonical invocation + pin-once pattern
- `.claude/skills/write-network-link-plan/test/live.ts:9`
- `.claude/hooks/scripts/generate-checksums.ts`, `.claude/hooks/checksums.json`
- `learnings/LESSONS.md` — artifacts in authoritative checkout; checksums regenerate last; `bun test` needs `./` prefix

## Interfaces

- `classifyBrowserCommand(command: string, checkoutRoot: string): BrowserPolicyDecision` — signature gains `checkoutRoot`.
- `splitShellSegments(command: string): string[]` — now `\n`/`&`-aware, skips heredoc bodies, emits no empty segments.
- Exported from `browser-policy.ts` for `classify-spec-bash-mutation.ts`: `HeredocDelimiter`, `HeredocMarker`, `HeredocBody`, `HeredocWordPart`, `HeredocLine`, `heredocMarkerAt`, `heredocLineAt`, `heredocBodyAt` (plus the word-part helpers they need).
- `browser-path-policy` rule: `classifyBrowserCommand(invocation.command ?? '', repoRoot())`.

## Ordered checklist

1. `browser-policy.ts` — relocate heredoc primitives (D3), upgrade `shellSeparatorLength` + `splitShellSegments` (D2), per-segment classifier with adapter resolution (D1, D4, D5) → criteria 1, 2
2. `classify-spec-bash-mutation.ts` — delete relocated helpers, import from `browser-policy.ts` → criterion 1
3. `browser-path-policy.ts` — pass `repoRoot()` → criterion 1
4. Fixtures `classifier-cases.json` + `hook-cases.json` (D7); test call sites pass a fixture checkout root in `browser-policy.test.ts` → criterion 2
5. `browser-default.md:66-69,119-128` (D8) and `write-network-link-plan/test/live.ts:9` (D9) → criterion 4
6. Regenerate `checksums.json` — last hook-tree write → repo requirement
7. `bun test ./.claude/hooks/tests/browser-policy.test.ts ./.claude/hooks/tests/browser-path-policy.test.ts ./.claude/hooks/tests/pretool-web-surface.test.ts` → criteria 1, 2, 3, 5
8. `bun run hooks:parity && bun run hooks:typecheck` → criterion 5

## Verification

- `bun run hooks:parity && bun run hooks:typecheck` green (criterion 5).
- `bun test ./.claude/hooks/tests/` green — includes the spawned-process fixture (`pretool-web-surface.test.ts`) and `classify-spec` consumers of `splitShellSegments`.
- Negative cases mandatory: foreign adapter path blocked, `&&`/`\n`/`&`-chained chrome launch blocked on the second segment, heredoc chrome text allowed, post-terminator command classified.
- `default-browser-policy` repo scan stays at zero violations after the doc edits (D8 phrasing constraint).
- `git status` clean of `issues/` artifacts in the worktree; `plan.md`/`implementation/` live in the authoritative checkout only.
