# Plan: chrome-tools-removal

Synthesis from brief and locked design (`debate: no`, no positions or rebuttals ran). The design's leaf architecture is the binding scope; live inspection confirmed every named surface and found no surface the design missed.

## Decisions

- D1: Delete the personal-browser lane wholesale, not surgically. `warned` status, `warned()` helper, `'personal-browser-mcp'` violation kind, `USER_BROWSER_SKILLS`, `'user-browser-tool'` allowance, `PERSONAL_BROWSER_MCP_TOOL_PATTERN`, `classifyBrowserToolName`, and the `warnings` branch in `browser-path-policy.ts` all exist only for claude-in-chrome and become dead the moment the matcher and pattern go. Removing them together satisfies done-criterion 1 (no rule or enforcement path warns on claude-in-chrome) and leaves no unreachable type surface.
- D2: After `USER_BROWSER_SKILLS` is deleted, the skill classifier needs no explicit cases: `claude-in-chrome` no longer matches `BROWSER_TOKEN_PATTERN` (tokens are `browser|chrome|playwright|puppeteer|cdp` hyphen/colon-delimited; "in" and "chrome" are separate words, so the pattern does not match) and returns `unrelated`; `chrome-cdp` matches the pattern and is neither in `BROWSER_CORE_SKILLS` nor approved, so it falls through to `blocked('browser-skill')`. The design's required outcomes are default behavior, not new branches.
- D3: Fixture edits mirror D2: in `classifier-cases.json`, `claude-in-chrome` moves to `unrelated` and `chrome-cdp` to `blocked`; in `hook-cases.json`, both leave `allowedSkills` (keep `session-helper` if it is unrelated-or-allowed per the fixture's contract — verified during implementation; if the test asserts allowed-only, `claude-in-chrome`/`chrome-cdp` are simply removed and `blockedSkill` coverage unchanged). Per the fixture-naming lesson, each case is grepped in its named file before editing.
- D4: `variant-builder-no-browser` keeps Bash-only coverage: drop `BROWSER_MCP_PREFIX` and the `startsWith` half of `isCoveredTool`; the doc comment loses its claude-in-chrome line. Its test's web-surface dependency is removed: the `mcp__claude-in-chrome__navigate` case at `variant-builder-no-browser.test.ts:167` and the `webSurfaceHookPath` setup/comment references go; Bash-block cases stay unchanged.
- D5: `browser-default.md` rewrites the two named spots in place: the `:67-68` standing carve-out bullet for user-level `chrome-cdp`/`claude-in-chrome` is deleted; the `:120` proven-MCP warning bullet is deleted; the `:134-136` chrome-cdp runtime paragraph is replaced by one line per design: without blepsis, an interactive agent uses whatever browser tool its harness provides by default, and the framework adds no stop, prompt, gate or marker. The `L3`-personal-profile text at `:59` is deleted. No blepsis install message is added here (blepsis-link owns it by reference).
- D6: Checksum regeneration is the last write to the hook tree (lesson 2026-09-13): delete the two `checksums.json` entries, then run the repo's checksum generation for the remaining edited hook files after all edits, before finishing.
- D7: `.claude/browser-core/` is out of scope (owned by blepsis-link); its README's chrome references are untouched. No edits under `issues/` or `learnings/` except this artifact.

## Read-first

1. `.claude/hooks/infrastructure/browser-policy.ts` — `:13` allowance union, `:20` violation kind, `:26-37` decision union, `:82-85` APPROVED_COMMANDS, `:106-107` sets/pattern, `:387` warned(), `:675-693` classifiers.
2. `.claude/hooks/infrastructure/enforcement/rules/browser-path-policy.ts` — `:5,16-17,32-41` import, mcp branch, warned handling.
3. `.claude/hooks/infrastructure/enforcement/rules/variant-builder-no-browser.ts` — `:5,26-29`.
4. `.claude/hooks/tests/fixtures/browser-policy/classifier-cases.json:263-283`, `hook-cases.json:40-45`.
5. `.claude/hooks/tests/{browser-policy,browser-path-policy,variant-builder-no-browser,pretool-web-surface}.test.ts`, `hook-syntax.test.ts:45,172`.
6. `.claude/settings.json:131-138`, `.claude/hooks/checksums.json` web-surface entries.
7. `.claude/docs/browser-default.md:59,67-68,120,134-136`.
8. `learnings/LESSONS.md` lines 34 (bun test `./` prefix), 56 (checksums last), 67 (grep each fixture case in its named file).

## Interfaces

- `classifyBrowserSkillName(skillName)` — unchanged signature; post-change: `claude-in-chrome` → `unrelated`, `chrome-cdp` → `blocked('browser-skill')`.
- `classifyBrowserCommand(command, checkoutRoot)` — unchanged.
- `BrowserPolicyDecision` — `warned` variant removed; `RuleResult.warnings` unaffected (other rules still emit warnings through `makeRuleResult`).

## Checklist

### Wave 1 (single unit — all edits share `browser-policy.ts` exports and fixture contracts; intermediate states do not typecheck)

U1: hook/policy removal + tests + docs. Owns:
- `.claude/settings.json` — delete matcher block `:131-138`.
- `.claude/hooks/pretool/pretool-web-surface.ts` — delete file.
- `.claude/hooks/checksums.json` — delete `pretool/pretool-web-surface.ts` and `tests/pretool-web-surface.test.ts` entries; regenerate checksums for edited hooks last (D6).
- `.claude/hooks/infrastructure/browser-policy.ts` — D1 + D2 deletions.
- `.claude/hooks/infrastructure/enforcement/rules/browser-path-policy.ts` — drop `classifyBrowserToolName` import, `mcp__` branch, warned block.
- `.claude/hooks/infrastructure/enforcement/rules/variant-builder-no-browser.ts` — D4.
- `.claude/hooks/tests/` — delete `pretool-web-surface.test.ts`; update `browser-policy.test.ts` (drop `classifyBrowserToolName` import + `:88-91` test), `browser-path-policy.test.ts` (drop `:91-97` warned test), `variant-builder-no-browser.test.ts` (D4), `hook-syntax.test.ts:45,172` entries.
- `.claude/hooks/tests/fixtures/browser-policy/{classifier-cases,hook-cases}.json` — D3.
- `.claude/docs/browser-default.md` — D5.
- Doc checklist: `browser-default.md` is the only agent or human doc affected (one line each done above). No other doc changes.

## Acceptance → proof

| Criterion (brief) | Proof command | Failure caught | Size | Rerun trigger |
|---|---|---|---|---|
| 1. No registration/rule/doc routes, allows, warns, or instructs claude-in-chrome or chrome-cdp outside exclusions | `grep -rn "claude-in-chrome\|chrome-cdp\|web-surface\|personal-browser-mcp\|PERSONAL_BROWSER_MCP" .claude/ .spec/` → only the `claude-in-chrome` unrelated fixture case and obsolete-path history | leftover registration, warn lane, or doc text | seconds | any edit |
| 2. `mcp__claude-in-chrome__*` triggers no hook; classifier: `claude-in-chrome` unrelated, `chrome-cdp` blocked | `bun run hooks:selftest` (runs `./.claude/hooks/tests`) | matcher left in settings.json, stale fixture, missed reference | minutes | any hook/fixture/settings edit |
| 3. variant-builder-no-browser still blocks Bash, no chrome branch | `bun test --isolate ./.claude/hooks/tests/variant-builder-no-browser.test.ts` | dropped Bash block or stale web-surface dependency | seconds | variant file edit |
| 4. `browser-default.md` has no personal-profile or user-browser-skill route | `grep -n "personal\|chrome-cdp\|claude-in-chrome" .claude/docs/browser-default.md` → no hits | leftover route text | seconds | doc edit |
| Typecheck | `bun run hooks:typecheck` | dead exports, removed import still referenced | seconds | any `.ts` edit |
| Configured checks | `bun run hooks:parity && bun run contracts:verify` | parity drift, contract break | minutes | finish |

Note: `bun test <path>` needs the `./` prefix (lesson 2026-09-13).

## Credentials

None named by the design; `akrogon status` shows no `Missing:` lines. No blockers.
