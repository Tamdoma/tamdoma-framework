# Worker Report: chrome-tools-removal (brief-1)

Changed files and reasons:
- `.claude/settings.json` — deleted the `mcp__claude-in-chrome__.*` PreToolUse matcher block (pretool-web-surface route removed).
- `.claude/hooks/pretool/pretool-web-surface.ts` — deleted; hook existed only for the claude-in-chrome matcher.
- `.claude/hooks/infrastructure/browser-policy.ts` — deleted `USER_BROWSER_SKILLS`, `PERSONAL_BROWSER_MCP_TOOL_PATTERN`, `classifyBrowserToolName`, `warned()` helper, `warned` decision variant, `'personal-browser-mcp'` violation kind, `'user-browser-tool'` allowance. Added `IGNORED_BROWSER_SKILLS` set containing `'claude-in-chrome'` returning `UNRELATED_DECISION` (approved brief revision: BROWSER_TOKEN_PATTERN matches `claude-in-chrome`, so deletion alone would classify it blocked, violating locked design G4).
- `.claude/hooks/infrastructure/enforcement/rules/browser-path-policy.ts` — dropped `classifyBrowserToolName` import, the `mcp__` branch in classifyInvocation, and the `warned` warning branch in run.
- `.claude/hooks/infrastructure/enforcement/rules/variant-builder-no-browser.ts` — deleted `BROWSER_MCP_PREFIX` and the startsWith half of `isCoveredTool` (Bash only); updated header and tools-subscription comments; kept `tools: ['*']`.
- `.claude/hooks/tests/pretool-web-surface.test.ts` — deleted; tested only the removed hook/matcher/warn lane.
- `.claude/hooks/tests/hook-syntax.test.ts` — removed `pretool/pretool-web-surface.ts` from both entrypoint lists.
- `.claude/hooks/tests/browser-policy.test.ts` — dropped `classifyBrowserToolName` import and the runtime-tool-classifier warned test.
- `.claude/hooks/tests/browser-path-policy.test.ts` — deleted the proven personal-browser MCP warning test.
- `.claude/hooks/tests/variant-builder-no-browser.test.ts` — removed `webSurfaceHookPath`, header web-surface/claude-in-chrome lines, and the `mcp__claude-in-chrome__navigate` case; first test now asserts the Bash block through the remaining entrypoint; all Bash-block cases kept.
- `.claude/hooks/tests/fixtures/browser-policy/classifier-cases.json` — `claude-in-chrome` skillName → `"unrelated"`; `chrome-cdp` → `"blocked"` (no violationKind field; sibling blocked cases carry none).
- `.claude/hooks/tests/fixtures/browser-policy/hook-cases.json` — removed `chrome-cdp` and `claude-in-chrome` from `allowedSkills`; only consumer was the deleted pretool-web-surface test.
- `.claude/docs/browser-default.md` — deleted the chrome-cdp/claude-in-chrome carve-out bullet (replaced by the required "harness default, no stop/prompt/gate/marker" line), the proven mcp__claude-in-chrome__.* warning bullet, the chrome-cdp runtime paragraph, and the personal-profile wording (criterion-5 grep clean; checkpoint-review bullet reworded "personal browser" → "operator's own browser"). Also corrected the adjacent "standing user-tool carve-outs" line to "browser-core skill allowance" since its referent was deleted.
- `.claude/hooks/checksums.json` — regenerated last via `bun .claude/hooks/scripts/generate-checksums.ts` (254 checksums; web-surface entries gone).

Tests run:
- `bun run hooks:typecheck` — pass.
- `bun run hooks:selftest` — 2037 pass, 0 fail, 12908 expects across 132 files.
- `bun test --isolate ./.claude/hooks/tests/variant-builder-no-browser.test.ts` — 5 pass, 0 fail; Bash-block cases retained.
- `AKROGON_BASE=89714d0ae240fee67b54db5d9d0f5585e83a4a0a bun run hooks:parity && bun run contracts:verify` — parity 17 pass 0 fail; contracts: ok (pre-existing warnings in test-audit-backlink-portfolio only).
- Criterion-1 grep `claude-in-chrome|chrome-cdp|web-surface|personal-browser-mcp|PERSONAL_BROWSER_MCP` under .claude/ — remaining hits only: classifier-cases.json entries, the IGNORED_BROWSER_SKILLS classifier line (approved revision), and .claude/browser-core/ history files (other leaf).
- Criterion-5 grep `personal|chrome-cdp|claude-in-chrome` in browser-default.md — no hits.
- Direct probe: classifyBrowserSkillName → claude-in-chrome unrelated, chrome-cdp blocked(browser-skill), browser-core allowed, browser-control blocked.

Known limitations:
- Deviation approved by parent: brief's BROWSER_TOKEN_PATTERN claim was wrong (pattern does match `claude-in-chrome`), so a minimal `IGNORED_BROWSER_SKILLS` exclusion was added to honor locked design G4; this leaves exactly one code mention, tolerated by criterion-1.

Unverified criteria: none.
