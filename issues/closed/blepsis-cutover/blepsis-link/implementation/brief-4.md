# Brief 4 — W2U1: runtime policy + chain validator for `blepsis`

## 1. Goal

`browser-path-policy` allows the exact `blepsis` command token and the `blepsis` skill name; blocks `node`/`bun` runs of `browser-core.mjs`, `blepsis.mjs` and `browser-core/` script paths; blocks a chained raw engine after an allowed `blepsis`; block message names `blepsis <op>` + the install message (plan D2, D3). `browser-default-chain` accepts the documented chain naming `blepsis <op>` and rejects a browser-core script path (brief criterion 5).

Binding strings:
- `CANONICAL_BROWSER_REPLACEMENT` new value: `` `blepsis <op>` — Install blepsis: `git clone https://github.com/Tamdoma/blepsis && cd blepsis && ./blepsis install` (Node 22+, Chrome-family browser). `` (one string, includes both required parts).
- The connector doc (landed by wave 1) now carries `**Entrypoint (both runtimes):**` `` `blepsis` `` — chain validator expects exactly `blepsis` as the extracted entrypoint.

## 2. Numbered acceptance criteria

1. `browser-policy.ts`:
   - `CANONICAL_BROWSER_REPLACEMENT` = the binding string above.
   - New allowance `'blepsis-command'` in `BrowserPolicyAllowance`, replacing the deleted `'browser-core-script'` and `'browser-core-adapter'` entries (both are dead: `bun run browser-core:*` package scripts and the canonical node path are gone — cite that when removing).
   - `APPROVED_COMMANDS`: drop the `bun run browser-core:…` regex; playwright-install and playwright-package-script stay untouched.
   - `classifySegment`: before the APPROVED_COMMANDS loop, parse the raw executable token via `stripEnvPrefixes` + `parseShellToken` + `stripSurroundingQuotes` (NOT `extractCommandWord` — that strips directories). If it equals exactly `blepsis` → `allowed('blepsis-command')`. If it ends with `/blepsis` or `\\blepsis` or equals `blepsis.mjs` or ends `/blepsis.mjs` (a path/basename spelling) → `blocked('raw-browser-core')`.
   - Node/bun script-run block: when the raw executable token is `node` OR `bun`, `extractNodeScriptCandidate`'s first non-flag arg is classified: matching `BROWSER_CORE_TOKEN_PATTERN` (`browser-core` + `.mjs` or path sep) OR `/blepsis\.mjs$/i` → `blocked('raw-browser-core')`. The canonical-path `allowed('browser-core-adapter')` branch and `GIT_TOPLEVEL_PREFIX`/`checkoutRoot` machinery for it is deleted (simplify `classifyNodeScriptToken` accordingly — it becomes "block or null").
   - `BROWSER_CORE_SKILLS` = `new Set(['blepsis'])`; allowance name `'browser-core-skill'` → `'blepsis-skill'` (or keep name — pick `blepsis-skill`, updating the union type).
   - `USER_BROWSER_SKILLS`, `PERSONAL_BROWSER_MCP_TOOL_PATTERN`, `classifyBrowserToolName`, `classifyBrowserMcpRecord`, heredoc/segment machinery: untouched.
   - `classifyStaticBrowserText`: update `STATIC_RAW_BROWSER_CORE_PATTERN` to also match `bun` as the runner and `blepsis.mjs` — e.g. `/(?:node|bun)\s+.*(?:browser-core(?:[\\/].*scripts[\\/].*browser-core\.mjs|\.mjs)|blepsis\.mjs)/i`; update `expectedReplacement` strings to name `blepsis <op>` and the connector (they feed `scan-snapshot.json` expectations — update those too).
2. Fixture `classifier-cases.json`: `allowedCommands` cases become `blepsis` variants — `blepsis list_tabs`, `blepsis navigate ABC https://example.com`, `BLEPSIS_QUIET=1 blepsis eval ABC 'document.title'`, `blepsis --port 9222 list_tabs` (allowance `blepsis-command`). `blockedCommands` covers: `node ~/.claude/skills/browser-core/scripts/browser-core.mjs list_tabs` (existing), `node .claude/browser-core/scripts/browser-core.mjs eval ABC x`, `bun browser-core/scripts/browser-core.mjs list_tabs`, `node blepsis.mjs list_tabs`, `bun /opt/blepsis/scripts/blepsis.mjs eval ABC x`, `./blepsis list_tabs`, `~/bin/blepsis navigate ABC https://x`, `blepsis list_tabs && npx playwright codegen` (violationKind `browser-engine` from the second segment — keep per-segment precedence). `unrelatedCommands`: `node "$B" navigate`, `$runner list_tabs`, `echo blepsis list_tabs`, `echo 'Install blepsis: git clone …'` (data, not execution), plus existing unrelated cases minus removed ones. `skillCases`: `blepsis` allowed; `browser-core` blocked (`browser-skill`); chrome-cdp/claude-in-chrome keep `allowed`/`user-browser-tool` (untouched by this leaf); other browser-token skills blocked. `mcpCases` unchanged.
3. Fixture `hook-cases.json`: same case-class updates (blocked commands list mirrors classifier-cases blocked additions; allowed list mirrors allowed).
4. `scan-snapshot.json`: `expectedReplacement` strings updated to the new `classifyStaticBrowserText` messages.
5. `browser-default-chain.ts`: `CANONICAL_BROWSER_CORE_ENTRYPOINT` → `CANONICAL_BROWSER_ENTRYPOINT = 'blepsis'`; the mismatch error names the expectation; `extractEntrypoint` keeps the `**Entrypoint (both runtimes):**` marker. Rejecting a browser-core path falls out of the constant equality, but make the error message explicit: `connector entrypoint mismatch: expected blepsis, got <x>`.
6. `browser-default-chain.test.ts`: keep the two positive flow tests (they resolve against the live connector doc which now says `blepsis`); ADD one negative test using a synthetic repo root whose connector doc names a browser-core script path → expect the mismatch error (construct with `resolveBrowserDefaultChains(syntheticRoot)` and a minimal fixture tree written under `fs.mkdtempSync`, or a checked-in fixture — pick whichever is smaller).
7. `browser-policy.test.ts`/`browser-path-policy.test.ts`: no code change needed beyond what fixtures drive (they read fixtures); update inline expectations only if an assertion names a removed allowance/string.
8. `bun test ./.claude/hooks/tests/browser-policy.test.ts ./.claude/hooks/tests/browser-path-policy.test.ts ./.claude/hooks/tests/browser-default-chain.test.ts` all pass; `bun run hooks:selftest` may still be red from OTHER units' pending wave-2 files — do not chase those, only your owned tests must pass.

## 3. Read-first list

- `browser-policy.ts` whole file (classifier), `enforcement/rules/browser-path-policy.ts` (rule plumbing — unchanged unless block text needs the constant)
- `fixtures/browser-policy/{classifier-cases,hook-cases,scan-snapshot}.json`
- `browser-default-chain.ts` + its test
- `default-browser-policy.ts` `classifyStaticBrowserText` import use
- `ponytail.md`.

## 4. Change list and needed interfaces

Owned: `.claude/hooks/infrastructure/browser-policy.ts`, `.claude/hooks/infrastructure/browser-default-chain.ts`, `.claude/hooks/tests/browser-policy.test.ts`, `.claude/hooks/tests/browser-path-policy.test.ts`, `.claude/hooks/tests/browser-default-chain.test.ts`, `.claude/hooks/tests/fixtures/browser-policy/classifier-cases.json`, `hook-cases.json`, `scan-snapshot.json`, any new negative-chain fixture you add (prefer under `fixtures/browser-policy/`).

Interfaces: `BrowserPolicyAllowance` union is imported by tests — keep names in sync. `browser-path-policy.ts` rule consumes `CANONICAL_BROWSER_REPLACEMENT` via `decision.replacement` — no rule edit needed. `scanDefaultBrowserPolicy` reads `classifyStaticBrowserText` `expectedReplacement` — update scan-snapshot in lockstep.

## 5. Do-not, reasons and exceptions

- Do NOT touch `USER_BROWSER_SKILLS`, `classifyBrowserToolName`, `pretool-web-surface`, `variant-builder-no-browser`, `.claude/settings.json`, `default-browser-policy.ts` — peer leaf / W2U2 own those.
- Do NOT allow `blepsis` basename paths (`./blepsis`, `~/bin/blepsis`) — design forecloses basename matching; they are blocked cases.
- Do NOT block unresolved executables (`$B`, `$runner`) — foreclosed; they stay unclassified.
- Do NOT weaken fixtures: every removed `browser-core` allowed case must be replaced by an equal-or-stronger `blepsis` case plus a blocked spelling, citing the deleted upstream surface as the old expectation's contradiction.
- Return a mismatch with evidence instead of widening scope; exception: revised brief from A.
- Restating: only the owned files; no peer surfaces; no unresolvable-exec blocking; fixture edits carry the citation; conflicts come back as mismatch.

## 6. Ordered steps

1. Write new `classifier-cases.json` cases first (AC2) — they define the contract; confirm current tests fail (red) before code where a new case exercises new behavior (blepsis allow, basename block, bun block).
2. Edit `browser-policy.ts` (AC1); run `bun test ./.claude/hooks/tests/browser-policy.test.ts` green.
3. `hook-cases.json` (AC3); run browser-path-policy test.
4. `scan-snapshot.json` + static pattern strings (AC4); run `bun test ./.claude/hooks/tests/default-browser-policy.test.ts` ONLY to check the scanner-signature section still matches — that file belongs to W2U2 but its scan-snapshot expectations are yours; if it fails for reasons outside your snapshot/strings, stop and report (don't edit it).
5. `browser-default-chain.ts` + test incl. negative synthetic-root case (AC5-6).
6. Full owned-test run + `test_changed`; commit. `Test-Change:` trailers for the five `.claude/hooks/tests/*` files and fixture JSONs (fixtures/ dir matches the rule) — reason "blepsis cutover: D2/D3 policy contract".

Advisory size: ~8 files, under 50 turns.

## 7. Commands

```
AKROGON_BASE=89714d0ae240fee67b54db5d9d0f5585e83a4a0a && bun run hooks:parity && bun run contracts:verify
bun test ./.claude/hooks/tests/browser-policy.test.ts ./.claude/hooks/tests/browser-path-policy.test.ts ./.claude/hooks/tests/browser-default-chain.test.ts
```
Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/blepsis-link-u4` — `bun install --frozen-lockfile` first.

## 8. Done-when, evidence and report

ACs hold; pasted test output; commit ID(s).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
