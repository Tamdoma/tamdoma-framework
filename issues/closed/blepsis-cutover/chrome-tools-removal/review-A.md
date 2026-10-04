# Review A: chrome-tools-removal

Base: `89714d0ae240fee67b54db5d9d0f5585e83a4a0a`
Reviewed head: `fc6e5014e` (single commit, +39/−459, 14 files)
`debate: no` — no positions/rebuttals exist, expected.

## Verification evidence

- `bun run hooks:selftest` → 2037 pass / 0 fail / 132 files (A's implement pass).
- `bun run hooks:typecheck` → clean.
- `bun run hooks:parity` → 17/0; `bun run contracts:verify` → ok (pre-existing warnings only).
- Criterion-1 grep over `.claude/` (ts/json/md/mjs/js/yaml/sh/toml): remaining mentions are `IGNORED_BROWSER_SKILLS` in `browser-policy.ts:99` and the two `classifier-cases.json` cases — exactly the design's permitted remainder. `.spec/` absent in this checkout.
- Criterion-4 grep over `browser-default.md`: zero hits.
- Checksum tree verified consistent by re-running `generate-checksums.ts` — produced zero content diff (reverted the timestamp-only change).
- `hook-cases.json` consumer check: no live `.ts` file references it; orphaned by the deleted test.
- Doc trace: `architecture.md:100` and `framework-overview.md:526` pointers to `browser-default.md` resolve; page describes the changed behavior accurately (harness-default fallback line present, no personal-profile or user-skill route).

## Judgments

- **Deviation correct**: plan D2's regex claim was wrong (verified live — `BROWSER_TOKEN_PATTERN` matches `claude-in-chrome`); `IGNORED_BROWSER_SKILLS` is the minimal honoring of locked G4, not a scope change.
- **Test deletions judged as batch**: all deleted tests target removed behavior (matcher, hook, warned lane, MCP-variant case). Bash-block coverage for variant workers retained (5 tests). Deletion source = the brief/design's explicit removal scope — a cited source.
- **`variant-builder-no-browser` keeps `tools: ['*']`**: correct — it still needs every tool to filter Bash inside `run()`.
- **`browser-path-policy` MCP fall-through**: removing the `mcp__` branch routes MCP tools to `classifyBrowserSkillName` on the skill name; `mcp__` tools carry no skill name → `unrelated`. Net behavior for `mcp__claude-in-chrome__*` = silent pass, matching G4's "ignore completely". No new blocked behavior introduced (a `mcp__` tool name was never a skill name).
- **Doc rewording** ("personal browser" → "operator's own browser", "user-tool carve-outs" → "browser-core skill allowance"): preserves the human-checkpoint carve-out while removing the referent's stale name. Correct.
- **`hook-cases.json` left as data**: stale `allowedSkills`/`blockedSkill` fields removed for the two names; the fixture is now orphaned but the design lists it as an owned surface to edit, not delete. Correct per scope.

## Findings

Nits:

1. `hook-cases.json` is now fully orphaned (no consumer). Deferred because the design names it an owned surface and nothing consumes it — no consequence today. Promotion evidence: a future test re-adding a consumer that reads the stale shape.
2. `architecture.md`/`framework-overview.md` still describe `connectors/browser-automation` and `browser-core` as the default path — accurate today, will be stale after blepsis-link lands. Deferred because that leaf owns the follow-up doc pass.

No Fixes.

## Verdict

ready — every done-criterion proven, configured checks green, diff minimal and inside owned surfaces, exclusions respected (`.claude/browser-core/`, `issues/`, `learnings/` untouched).

## 2026-10-04 re-check (after check.fix)

Prior reviewed head: `fc6e5014e`. Repaired head: `31d8603b9`. Inspected only the repair diff (4 files, +230/−2): `browser-policy-hooks.test.ts` (F1), `browser-hook-registration.test.ts` + `native-browser-tools.json` fixture (F2), checksum additions.

Judgments:
- F1 repair correct: 7 surviving Bash/Skill integration tests restored verbatim from the deleted file, now consume `hook-cases.json` (removes my recorded orphan Nit). Verified live: 8 tests pass across the two new files.
- F2 repair correct: registration test asserts zero matcher applicability for `mcp__claude-in-chrome__{read_page,navigate}` across all three real hook events (confirmed `PostToolUseFailure` exists in live settings). B demonstrated the deliberate break (restored matcher → red, then restored). Satisfies done-criterion 2's missing-proof gap exactly.
- F3/F4 (merge findings, A's own check.fix): environment-only — absent `node_modules`; `bun install` then every previously failing check green (render-satellite 145/0, emdash-kit 116/0, audit-satellite 14/0, satellite-content 256/0, skills:typecheck, renderer-colour/expectations). No code changed; head unchanged.
- No new defects introduced by either repair commit. Checksums updated for new test files.

Re-check verdict: ready. All earlier findings confirmed resolved or superseded; no blocking finding introduced by the repairs.
