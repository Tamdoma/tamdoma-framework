# Brief 1: remove the Bash enforcement surface, add lease observer

## 1. Goal

Delete every framework Bash PreToolUse block and leave a non-blocking lease-refresh observer. Plan decisions D1–D5. Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/bash-guard-removal-u1` (you are in it).

## 2. Numbered acceptance criteria

1. `bun run hooks:typecheck` exits 0.
2. Spawning the observer with a valid `Bash` payload exits 0; malformed stdin (`{`, `42`, missing fields) exits 0; no stdout/stderr decision output.
3. `git grep -l "classifySpecBashMutation\|pretool-bash-astro-init\|variant-builder-no-browser\|integration-write-non-canonical\|classifyBrowserCommand\|splitShellSegments" .claude/` returns no source file outside tests/fixtures that unit 2 owns (their edits are pending; do not touch them) and `learnings/`.
4. `settings.json` Bash PreToolUse matcher lists exactly one hook: `bun "$CLAUDE_PROJECT_DIR/.claude/hooks/pretool/pretool-bash-lease.ts"`, `timeout: 8`. All `permissions` allow/deny entries unchanged.
5. The deleted `.ts` files are gone from disk and from the index.

## 3. Read-first list

- `.claude/hooks/pretool/pretool-grep.ts` — the observer pattern to copy exactly.
- `.claude/hooks/infrastructure/session-lease.ts` — `refreshLease` (:328) and `leaseNow` (:73).
- `.claude/hooks/infrastructure/hook-logger.ts` — `readHookStdinJson` (:185) nullable reader, `exitAllow` (:247).
- `.claude/hooks/pretool/pretool-bash-astro-init.ts` — the file being deleted; see its imports before deleting to know what callers lose.
- `.claude/hooks/infrastructure/enforcement/engine.ts:24-36`, `rules/browser-path-policy.ts`, `infrastructure/browser-policy.ts`, `validation/business-write-gate.ts`.
- `ponytail.md` in the implement-issue skill folder (read it).

## 4. Change list and needed interfaces

Delete:
- `.claude/hooks/pretool/pretool-bash-astro-init.ts`
- `.claude/hooks/validation/classify-spec-bash-mutation.ts`
- `.claude/hooks/infrastructure/enforcement/rules/variant-builder-no-browser.ts`
- `.claude/hooks/infrastructure/enforcement/rules/integration-write-non-canonical.ts`

Create `.claude/hooks/pretool/pretool-bash-lease.ts`:
```ts
import { readHookStdinJson, exitAllow } from '../infrastructure/hook-logger';
import { leaseNow, refreshLease } from '../infrastructure/session-lease';
```
Main: `const hookData = await readHookStdinJson(); if (!hookData) exitAllow();` then `if (hookData.sessionId !== null) { try { refreshLease(hookData.sessionId, leaseNow()); } catch {} }` then `exitAllow()`. Wrap nothing else; the whole body stays fail-open like `pretool-grep.ts` (any error → `exitAllow()`). Keep the same file header comment style.

Edit `.claude/settings.json`: in the `PreToolUse` `Bash` matcher entry replace the `command` with the observer path above. No other settings change.

Edit `.claude/hooks/infrastructure/enforcement/engine.ts`: delete the `'variant-builder-no-browser': 15` and `'integration-write-non-canonical': 17` lines from `RULE_PRIORITIES` (~:31-32). `ALLOWED_RULE_IDS` derives from it; no other change.

Edit `.claude/hooks/infrastructure/enforcement/rules/browser-path-policy.ts`: remove `classifyBrowserCommand` import; `classifyInvocation` becomes `return classifyBrowserSkillName(invocation.skillName || invocation.skillNameFromText || '')`; `appliesTo.tools` becomes `['Skill', 'Agent']`.

Edit `.claude/hooks/infrastructure/browser-policy.ts`: remove the command classifier and shell parser — `classifyBrowserCommand`, `splitShellSegments`, `splitShellSegmentsWithSpans`, all exported heredoc helpers (`heredocMarkerAt`, `heredocBodyAt`, `heredocLineAt`, `heredocDelimiterWord`, `heredocDelimiterStart`, `singleQuotedHeredocPart`, `doubleQuotedHeredocPart`, `escapedHeredocPart`), `HeredocDelimiter`/`HeredocMarker`/`HeredocBody`/`HeredocWordPart`/`HeredocLine`/`ShellSegmentSpan` types, and every private helper/pattern that exists only for them (`classifySegment`, `parseShellToken`, `scanShellCharacter`, `shellSeparatorLength`, `stripEnvPrefixes`, `extractNodeScriptCandidate`, `classifyRunnerScriptToken`, `hasBlockedChromeLaunch`, `hasUaSpoofFetch`, `stripSurroundingQuotes`, `COMMAND_TOKEN`, `TRAILING_ARGUMENTS`, `SHELL_COMMAND_BOUNDARY`, `PACKAGE_RUNNER_PREFIX`, `PACKAGE_VERSION`, `PLAYWRIGHT_CLI_PATTERN`, `PUPPETEER_CLI_PATTERN`, `INLINE_BROWSER_ENGINE_PATTERN`, `CHROME_EXECUTABLE_NAME`, `CHROME_LAUNCH_PATTERN`, `REMOTE_DEBUGGING_PATTERN`, `BROWSER_CORE_PATH_PATTERN`, `BROWSER_MCP_ADD_PATTERN`, `FETCH_EXECUTABLE_PATTERN`, `BROWSER_UA_SIGNATURE_PATTERN`, `USER_AGENT_VALUE_PATTERNS`, `APPROVED_COMMANDS`, `BLEPSIS_PATH_TOKEN_PATTERN`, `NODE_BUN_TOKEN_PATTERN`, `BLEPSIS_MJS_TOKEN_PATTERN`, `BROWSER_CORE_TOKEN_PATTERN`, `UNRELATED_DECISION` if only the command path used it — keep it if `classifyBrowserSkillName`/`classifyBrowserMcpRecord` still reference it). Keep `BROWSER_POLICY_CODE`, `CANONICAL_BROWSER_REPLACEMENT`, `BrowserPolicyDecision`, `BrowserMcpRecord`, `StaticBrowserPolicyViolation`, `classifyBrowserSkillName`, `classifyBrowserMcpRecord`, `classifyStaticBrowserText`, and every pattern/type they use (`BROWSER_TOKEN_PATTERN`, `IGNORED_BROWSER_SKILLS`, `BLEPSIS_SKILLS`, `STATIC_*`, `RELAY_PATH_PATTERN`, `allowed`/`blocked` helpers). Narrow `BrowserPolicyAllowance` to `'blepsis-skill'` and `BrowserPolicyViolationKind` to `'browser-skill' | 'browser-mcp-registration' | 'relay-browser-path'` only if typecheck confirms no other consumer needs the removed members — `classifyStaticBrowserText` emits `raw-browser-core`/`browser-engine` violations, so keep those members; run `git grep` on each symbol before deleting it, and if a consumer you do not own still uses it, keep it.

Edit `.claude/hooks/validation/business-write-gate.ts`: remove the `'bash-cp' | 'bash-mkdir' | 'bash-write' | 'bash-delete'` members from `DecideBusinessWriteInput.operation`, the three `bash-*` branches inside `decideBusinessWrite`, and the exported `isBusinessAncestorOrSelf` + `hasBusinessSymlinkComponent`. Keep `resolveBusinessRealPath`, `resolveBusinessPhasePermission`, `decideBusinessWrite`'s Write/Edit paths and all helpers they call verbatim. If `hasSymlink`/`walkBase`/`nearestParent`/`toAbsolute`/`hasBusinessSymlinkComponent`'s internals become unused, remove only what typecheck says is dead.

Owned paths: the files listed above only. Do not touch test files, fixtures, docs, `checksums.json`, `integrations/` or `learnings/` — other units own those.

## 5. Do-not, reasons and exceptions

- Do not touch any `.test.ts` file or `tests/fixtures/` — U2 owns them; a red test referencing deleted code is expected until U2 lands.
- Do not edit `pretool-skill.ts`, `index.ts`, or `posttool/*` — verified to need no change (Skill path still runs `runEnforcement`; index.ts never does).
- Do not edit `settings.json` permission lists or other matchers — retained by the design.
- Do not keep `classifyBrowserCommand` "just in case" — the brief's DC3 requires no dangling surface; a real missing consumer is a mismatch, return it with evidence.
- Do not regenerate `checksums.json` — U4 owns it.
- Do not write under `issues/` — the leaf artifacts live in the registered checkout, never on this branch.

Restated: tests/fixtures/docs/checksums are excluded because sibling units own them; unexpected surviving consumers of a deleted symbol are a brief mismatch — report it, do not expand scope.

## 6. Ordered steps

1. Read read-first files; spawn-check observer pattern (criteria 2).
2. Delete the four files; edit `engine.ts`, `browser-path-policy.ts`, `browser-policy.ts`, `business-write-gate.ts`, `settings.json`; create the observer (criteria 1, 3, 4, 5).
3. `bun install` if `node_modules` is absent, then `bun run hooks:typecheck` (criterion 1).
4. Manual spawn proofs (criterion 2): `echo '{"tool_name":"Bash","tool_input":{"command":"sed -i s/a/b/ x.md"},"session_id":"s1"}' | bun .claude/hooks/pretool/pretool-bash-lease.ts` and `echo '{' | bun .claude/hooks/pretool/pretool-bash-lease.ts` — both exit 0, empty stdout.
5. `git grep` sweep (criterion 3).

Advisory size: ~10 files, under 40 turns.

## 7. Commands

`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=09f8b8047c826a5cc98d1d02b925427b3afcc062`. If a hooks-parity fixture references a deleted file, report it as a known limitation; U2 owns test files.

## 8. Done-when, evidence and report

Done when criteria 1-5 pass with pasted outputs. Commit one commit on this detached HEAD; if an existing test file must change for the commit to stand, return a mismatch instead (test files are U2's).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
