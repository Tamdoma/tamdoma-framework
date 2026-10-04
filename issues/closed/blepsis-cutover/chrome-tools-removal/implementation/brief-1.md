# Brief 1: chrome-tools-removal (single unit)

## 1. Goal

Remove every framework route, allowance, warning and doc text for claude-in-chrome and chrome-cdp, per the leaf plan (decisions D1–D7). After this, the skill name `claude-in-chrome` classifies `unrelated`, `chrome-cdp` classifies `blocked('browser-skill')`, no `mcp__claude-in-chrome__*` matcher exists, `variant-builder-no-browser` blocks Bash only, and `browser-default.md` carries no personal-profile or user-browser-skill route.

## 2. Acceptance criteria

1. `grep -rn "claude-in-chrome\|chrome-cdp\|web-surface\|personal-browser-mcp\|PERSONAL_BROWSER_MCP" .claude/` returns only: the `claude-in-chrome` entry inside `classifier-cases.json` marked `"unrelated"`, and obsolete-path history files under `.claude/browser-core/` (do not touch that folder — another leaf owns it).
2. `bun run hooks:selftest` passes (runs `./.claude/hooks/tests`).
3. `bun run hooks:typecheck` passes.
4. `bun test --isolate ./.claude/hooks/tests/variant-builder-no-browser.test.ts` passes with a Bash-block test still present.
5. `grep -n "personal\|chrome-cdp\|claude-in-chrome" .claude/docs/browser-default.md` returns nothing.

Deleted tests are judged as a batch: every test for a removed behavior goes with it; tests guarding Bash blocking for variant workers stay.

## 3. Read-first

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/hooks/infrastructure/browser-policy.ts` — allowance union `:7-14`, violation kind `:15-24`, decision union `:26-37`, `warned()` `:387`, `USER_BROWSER_SKILLS`/`PERSONAL_BROWSER_MCP_TOOL_PATTERN` `:106-107`, skill classifier `:675-686`, `classifyBrowserToolName` `:689-693`.
- `.claude/hooks/infrastructure/enforcement/rules/browser-path-policy.ts` — import `:5`, mcp branch `:16-17`, warned branch `:32-41`.
- `.claude/hooks/infrastructure/enforcement/rules/variant-builder-no-browser.ts` — comment `:5`, `BROWSER_MCP_PREFIX`/`isCoveredTool` `:26-29`.
- `.claude/hooks/tests/fixtures/browser-policy/classifier-cases.json:263-283`, `hook-cases.json:40-45`.
- `.claude/hooks/tests/{browser-policy,browser-path-policy,variant-builder-no-browser,pretool-web-surface}.test.ts`, `hook-syntax.test.ts:45,172`.
- `.claude/settings.json:131-138`, `.claude/hooks/checksums.json` (`pretool-web-surface` entries at lines ~84, ~172).
- `.claude/docs/browser-default.md:59,67-68,120,134-136`.

## 4. Change list

Paths this unit owns (all of them; no other worker exists):

- `.claude/settings.json` — delete the `mcp__claude-in-chrome__.*` matcher block.
- `.claude/hooks/pretool/pretool-web-surface.ts` — delete file.
- `.claude/hooks/tests/pretool-web-surface.test.ts` — delete file.
- `.claude/hooks/tests/hook-syntax.test.ts` — remove `pretool/pretool-web-surface.ts` from both lists (`:45`, `:172`).
- `.claude/hooks/checksums.json` — delete the `pretool/pretool-web-surface.ts` and `tests/pretool-web-surface.test.ts` entries; then regenerate checksums for the edited hook files as the LAST hook-tree write: `bun .claude/hooks/scripts/generate-checksums.ts` (inspect its usage first; it must reflect your edited `browser-policy.ts`, `browser-path-policy.ts`, `variant-builder-no-browser.ts` and test files).
- `.claude/hooks/infrastructure/browser-policy.ts` — delete `USER_BROWSER_SKILLS`, `PERSONAL_BROWSER_MCP_TOOL_PATTERN`, `classifyBrowserToolName`, the `warned()` helper, the `warned` variant of `BrowserPolicyDecision`, `'personal-browser-mcp'` from `BrowserPolicyViolationKind`, and `'user-browser-tool'` from `BrowserPolicyAllowance`. Do NOT touch anything else (BROWSER_CORE_SKILLS, command classifiers, patterns).
- `.claude/hooks/infrastructure/enforcement/rules/browser-path-policy.ts` — drop the `classifyBrowserToolName` import, the `mcp__` branch in `classifyInvocation`, and the `decision.status === 'warned'` branch in `run`.
- `.claude/hooks/infrastructure/enforcement/rules/variant-builder-no-browser.ts` — delete `BROWSER_MCP_PREFIX` and the `startsWith` half of `isCoveredTool` (Bash only); update the header comment so it no longer names claude-in-chrome; keep the `tools: ['*']` subscription (the rule still needs every tool to see Bash).
- `.claude/hooks/tests/browser-policy.test.ts` — drop the `classifyBrowserToolName` import and the `runtime tool classifier` test (`:88-91`).
- `.claude/hooks/tests/browser-path-policy.test.ts` — delete the `proven personal-browser MCP tools` test (`:91-97`).
- `.claude/hooks/tests/variant-builder-no-browser.test.ts` — remove the `webSurfaceHookPath` constant, the header comment's web-surface/claude-in-chrome lines, and the `mcp__claude-in-chrome__navigate` test case (`:167` area); keep every Bash-block case.
- `classifier-cases.json` — `claude-in-chrome` skillName case → `"status": "unrelated"`; `chrome-cdp` → `"status": "blocked"` (add `"violationKind": "browser-skill"` if sibling blocked cases carry that field — check the file's shape first). Grep each case in its named file before editing.
- `hook-cases.json` — remove `chrome-cdp` and `claude-in-chrome` from `allowedSkills`; check how the consuming test uses `allowedSkills`/`blockedSkill` first so the fixture stays consistent.
- `.claude/docs/browser-default.md` — delete the user-level `chrome-cdp`/`claude-in-chrome` carve-out bullet (`:67-68`), the proven `mcp__claude-in-chrome__.*` warning bullet (`:120`), and the `chrome-cdp` runtime paragraph (`:134-136`); delete the `L3` personal-profile line (`:59`) if present; add exactly one line where the personal-profile content was: without blepsis, an interactive agent uses whatever browser tool its harness provides by default, and the framework adds no stop, prompt, gate or marker.

No prerequisite chunks. No shared test resource.

## 5. Do-not, reasons and exceptions

- Do not touch `.claude/browser-core/` — the blepsis-link leaf owns it; its README may keep chrome references.
- Do not add any new hook, prompt, marker, gate or install message — the operator's decision is to ignore claude-in-chrome entirely.
- Do not add blepsis allow/block rules or env renames — blepsis-link owns them.
- Do not edit anything under `issues/` or `learnings/`.
- Do not weaken or delete tests that guard unrelated behavior (Bash blocking for variant workers, engine blocks, UA-spoof blocks) — only tests of removed behavior go.
- A conflicting requirement returns a mismatch with evidence, not a scope change; the exception is a revised brief from A.
Restated: keep hands off `.claude/browser-core/`, `issues/`, `learnings/`; add nothing; preserve unrelated test coverage; return mismatch over silent expansion.

## 6. Ordered steps

1. Read the read-first files. Verify `BROWSER_TOKEN_PATTERN` does not match `claude-in-chrome` (hyphen/colon-delimited tokens: `browser|chrome|playwright|puppeteer|cdp`; `in` sits between `claude` and `chrome`, so `chrome` is not a boundary-delimited token). (criterion 2)
2. Delete the matcher in `settings.json`; delete `pretool-web-surface.ts` and its test; remove both `hook-syntax.test.ts` entries. (criteria 1, 2)
3. Edit `browser-policy.ts`, `browser-path-policy.ts`, `variant-builder-no-browser.ts` per section 4. Run `bun run hooks:typecheck`. (criteria 2, 3)
4. Edit the three test files and two fixtures per section 4. Run `bun run hooks:selftest`. (criteria 2, 4)
5. Edit `browser-default.md` per section 4; run the criterion-5 grep. (criterion 5)
6. Regenerate checksums LAST, after every hook-tree edit is final. (criterion 2 — stale checksums break parity)
7. Run the full verification in section 8; commit per-section (one commit is acceptable, or one per concern — code/tests/docs — matching repo style). Commits changing existing files under `tests/` or `fixtures/` paths end with a `Test-Change: <exact path> <source and reason>` trailer per file.

Advisory size: ~15 files, under 60 turns.

## 7. Commands

Changed-tests command (the only check you run besides the criterion greps/typecheck above):

```
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

with `AKROGON_BASE=89714d0ae240fee67b54db5d9d0f5585e83a4a0a`. A runs the full done-criterion proof separately.

## 8. Done-when, evidence and report

Every acceptance criterion green with pasted outputs; `git status` clean except your commits; no `.claude/browser-core/`, `issues/` or `learnings/` files modified. Commit(s) carry `Test-Change:` trailers for each changed pre-existing test/fixture file.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
