# Brief 1: per-segment browser-policy classifier

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/policy-segments`

## 1. Goal

Implement plan decisions D1-D7: `classifyBrowserCommand` classifies each shell segment independently, `splitShellSegments` recognizes `\n` and single `&` and skips heredoc bodies, `node` segments are judged by resolved adapter path, and the `raw-browser-core` whole-text Bash matcher is removed.

## 2. Acceptance criteria

1. `classifyBrowserCommand(command, checkoutRoot)` evaluates segments from `splitShellSegments` independently: command word first; for `node` segments the resolved adapter path must equal `<checkoutRoot>/.claude/browser-core/scripts/browser-core.mjs`; heredoc bodies are not scanned as commands.
2. The `raw-browser-core` Bash violation is removed as a whole-text matcher; the kind stays in `BrowserPolicyViolationKind` for the static scan and is reused for foreign/unresolvable adapter paths.
3. `classifier-cases.json` covers: allowed adapter call (`node "$(git rev-parse --show-toplevel)/.claude/browser-core/scripts/browser-core.mjs" <op> ...`), adapter call from a foreign path (blocked `raw-browser-core`), `bun run browser-core:test && chrome --remote-debugging-port=9222` (blocked `chrome-debug-launch`), the same after a newline and after a single `&` (blocked), a heredoc containing chrome text (unrelated), an executable command after a heredoc terminator (classified `browser-engine`).
4. `classifyBrowserSkillName`, `classifyStaticBrowserText`, `classifyBrowserMcpRecord` and `classifyBrowserToolName` are unchanged.
5. `bun test ./.claude/hooks/tests/browser-policy.test.ts ./.claude/hooks/tests/browser-path-policy.test.ts` green; `bun run hooks:typecheck` green.

## 3. Read-first list

- `.claude/hooks/infrastructure/browser-policy.ts` — whole file; :50-60 `APPROVED_COMMANDS`, :97-127 lexer + `shellSeparatorLength`, :130-159 `splitShellSegments`, :193-232 `classifyBrowserCommand`
- `.claude/hooks/validation/classify-spec-bash-mutation.ts` — :34-46 heredoc types, :95-96 token regex, :399-460 segment helpers, :660-880 heredoc machinery to relocate, :904-911 consumer
- `.claude/hooks/infrastructure/enforcement/rules/browser-path-policy.ts` — call site
- `.claude/hooks/infrastructure/enforcement/rules/integration-write-non-canonical.ts:237` — other `splitShellSegments` consumer
- `.claude/skills/_shared/libraries/repo-paths/index.ts:20-72` — `repoRoot()` binding
- `.claude/hooks/tests/fixtures/browser-policy/{classifier-cases.json,hook-cases.json}`, `.claude/hooks/tests/{browser-policy,browser-path-policy,pretool-web-surface}.test.ts`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `browser-policy.ts`:
  - Relocate verbatim and export from `classify-spec-bash-mutation.ts`: `HeredocDelimiter`, `HeredocMarker`, `HeredocBody`, `HeredocWordPart`, `HeredocLine`, `singleQuotedHeredocPart`, `doubleQuotedHeredocPart`, `escapedHeredocPart`, `heredocDelimiterWord`, `heredocDelimiterStart`, `heredocMarkerAt`, `heredocLineAt`, `heredocBodyAt`.
  - `shellSeparatorLength(character, next, prev)`: `'\n'` → 1; `'&'` → 1 only when prev is not `&|<` or `>` and next is not `&|>` (`&&` stays 2; `|&`, `>&`, `&>` stay intact).
  - `splitShellSegments`: pass prev char; skip heredoc bodies — a `<<` marker outside quotes/substitution pushes a pending delimiter, at the next unquoted `\n` the current segment closes, pending bodies are consumed via `heredocBodyAt`, next segment starts after the last terminator line; unterminated body consumes to end. Never emit empty segments.
  - `classifyBrowserCommand(command: string, checkoutRoot: string)`: per segment — extract command word (strip leading `&`, `[A-Za-z_][A-Za-z0-9_]*=\S+` env prefixes; basename-normalize, lowercase, strip `.exe`). `node` segments: first non-flag token is the script candidate; strip quotes, map leading `$(git rev-parse --show-toplevel)` to `checkoutRoot`, `~` to `os.homedir()`, relative paths against `checkoutRoot`; remaining `$`/backtick = unresolvable. Normalized equality with `<checkoutRoot>/.claude/browser-core/scripts/browser-core.mjs` (case-insensitive on win32) → `allowed('browser-core-adapter')`; mismatch or unresolvable where the token matches `/browser-core(?:\.mjs|[\\/])/i` → `blocked('raw-browser-core')`; otherwise fall through to generic checks. Non-node segments: `APPROVED_COMMANDS` patterns, UA-spoof, MCP-add, chrome-launch, engine patterns as today. Aggregate: first `blocked` in command order wins; else first `allowed` allowance; else `unrelated`.
  - Delete `RAW_BROWSER_CORE_PATTERN`, `BROWSER_CORE_ENTRY`, and the `browser-core-adapter` `APPROVED_COMMANDS` entry. `hasBlockedChromeLaunch`/`hasUaSpoofFetch` become single-segment predicates.
- `classify-spec-bash-mutation.ts`: delete the relocated helpers, import them from `../infrastructure/browser-policy`. Leave `commandSegments`/`splitAdditionalSegments`/`isBackgroundSeparator`/`isInterpreterSeparator` untouched.
- `browser-path-policy.ts`: `classifyBrowserCommand(invocation.command ?? '', repoRoot())` with `repoRoot` imported from `../../paths`.
- `classifier-cases.json` per criterion 3; the three `node ~/.claude/... <sep> npx playwright codegen` compounds now expect `raw-browser-core` (first blocked segment); the two global-path `browser-core-adapter` allowed entries move to blocked `raw-browser-core` and the allowed adapter entries use the `$(git rev-parse --show-toplevel)` form.
- `hook-cases.json`: `allowedBash` adapter line → `node "$(git rev-parse --show-toplevel)/.claude/browser-core/scripts/browser-core.mjs" list_tabs`; `blockedBash` gains `node /opt/other/.claude/browser-core/scripts/browser-core.mjs list_tabs` and `bun run browser-core:test & chrome --remote-debugging-port=9222`; `allowedBash` gains `cat <<'EOF'\nchrome --remote-debugging-port=9222\nEOF`.
- `browser-policy.test.ts`: pass a fixed fixture root (e.g. `'/fixture-checkout'`) as `checkoutRoot` in the three `classifyBrowserCommand` loops and the chrome-launch test.
- `browser-path-policy.test.ts` and `pretool-web-surface.test.ts`: no edits needed — the rule resolves `repoRoot()` and the `$(git rev-parse)` fixture form resolves under any root.

## 5. Do-not, reasons and exceptions

- Do not change `classifyBrowserSkillName`, `classifyStaticBrowserText`, `classifyBrowserMcpRecord`, `classifyBrowserToolName` — criterion 3 of the leaf pins them unchanged.
- Do not add new violation kinds or tool matchers — design excludes them.
- Do not make `splitShellSegments` drop `|&`/`>&`/`&>` handling or emit empty segments — `classify-spec-bash-mutation.ts` `shellSeparators` walks segments by offset and `integration-write-non-canonical.ts` consumes the same splitter.
- Do not edit `browser-default.md`, `live.ts`, or `checksums.json` — later units.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change. Restating: the pinned classifiers, the kind set, splitter consumer contract, and file scope are the exclusions; a mismatch return is the only path around them.

## 6. Ordered steps

1. Update `classifier-cases.json` + `hook-cases.json` first (criterion 3); run `bun test ./.claude/hooks/tests/browser-policy.test.ts` — new `\n`/`&`/heredoc cases must fail (red).
2. `browser-policy.ts`: relocate heredoc primitives, upgrade splitter, rewrite classifier (criteria 1, 2).
3. `classify-spec-bash-mutation.ts`: swap to imports (criterion 1).
4. `browser-path-policy.ts`: pass `repoRoot()` (criterion 1).
5. `browser-policy.test.ts`: add the fixture root arg (criterion 5).
6. Run the two test files + `bun run hooks:typecheck` — green.

Advisory size: about 6 files, under 30 turns.

## 7. Commands

- `bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=9c1969b8776d930c42fa7f173f1c2308e68b07a0` (changed-tests command).
- `bun test ./.claude/hooks/tests/browser-policy.test.ts ./.claude/hooks/tests/browser-path-policy.test.ts` and `bun run hooks:typecheck` as the unit's targeted evidence.

## 8. Done-when, evidence and report

All five criteria met; pasted red output from step 1 and green output from step 6; `test_changed` output pasted.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
