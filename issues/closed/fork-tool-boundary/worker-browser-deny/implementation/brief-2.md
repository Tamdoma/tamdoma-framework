# Brief 2: narrow browser-default.md to the new rule

Worktree: `/home/ivan/.akrogon/worktrees/framework/worker-browser-deny-u2` (detached at leaf HEAD 53d39399d7).

## 1. Goal

Implement plan decision D6 (browser-default.md half) for leaf
`worker-browser-deny`: update `.claude/docs/browser-default.md` so the doc
states the rule as it now is — the harness-browser carve-out applies to the
main session only, and a project PreToolUse hook runtime-enforces the personal
browser deny on subagents (skill forks, Agent children, their children).

## 2. Numbered acceptance criteria

1. The "Without a dedicated browsing harness…" carve-out bullet is narrowed to
   the main session only (e.g. "an interactive agent in its main session"),
   and states that subagent calls to personal-browser MCP tools
   (`mcp__claude-in-chrome__*`) are denied by a PreToolUse hook
   (`personal-browser-forbidden`) naming `connectors/browser-automation` as
   replacement.
2. The "PreToolUse runtime enforcement is limited to …" list gains one line
   naming the subagent deny: e.g. "`mcp__claude-in-chrome__*` calls carrying
   `agent_id` are denied (`personal-browser-forbidden`); the main session
   passes and remains an instruction-only Tier-4 rule."
3. No other content of the file changes; heading structure, documented
   exceptions, verifier overview stays.

## 3. Read-first list

- `.claude/docs/browser-default.md` — the file; carve-out is under `## Exceptions` → `### Standing Carve-Outs`, last bullet; the enforcement list is under `## Verifier Overview` after "PreToolUse runtime enforcement is limited to the enumerated live matchers and fixture-proven classifier shapes:".
- `.claude/hooks/infrastructure/browser-policy.ts` — `classifyStaticBrowserText` patterns: the scan flags lines containing `node|bun … browser-core|blepsis.mjs`, `require('puppeteer`, `import … playwright`, or `.claude/services/browser-automation`. Keep new wording adjacent to negation words like "forbidden"/"denied"/"limited to" and never introduce those literal patterns outside negation context (the scanner checks the line plus one line each side).
- `.claude/hooks/infrastructure/default-browser-policy.ts` — `NEGATION_MARKERS` includes `do not`, `never`, `forbidden`, `block`, `deny` (as substring of "denied"); `.claude/docs/` files with text extensions are scanned.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

File this unit owns (touch nothing else): `.claude/docs/browser-default.md`.

- Edit the carve-out bullet to scope it to the main session and name the
  subagent deny.
- Add one bullet to the runtime-enforcement list describing the subagent deny
  and the instruction-only main-session Tier 4.

## 5. Do-not, reasons and exceptions

- Do not touch the scan-skip list, documented exceptions, Tier list, or any
  other file — criterion 4 pins "no new finding"; minimal diff.
- Do not write `personal-browser-forbidden` in a way that claims main-session
  calls are denied — they are not; the rule denies only calls carrying
  `agent_id`.
- Do not mention `mcp__claude-in-chrome__*` in a non-negated sentence in a way
  that could read as permitting it — keep negation context.
- Restated: wording only, minimal diff; return a mismatch with evidence rather
  than restructuring the doc, unless A sends a revised brief.

## 6. Ordered steps

1. Read the file; locate the two edit points.
2. Make the two edits.
3. Run the targeted command (section 7) through `akrogon run-check`.
4. Commit with message `docs(worker-browser-deny): narrow browser carve-out to main session`.

Advisory size: 1 file, under 8 turns.

## 7. Commands

Run through `akrogon run-check --name u2-<label> -- <cmd>` from the worktree
root and cite the printed `check u2-<label>: <exit> <path>` line:

- `bun test ./.claude/hooks/tests/default-browser-policy.test.ts` (must stay green — zero violations on the live tree)

## 8. Done-when, evidence and report

Done when: the scan test passes on your committed HEAD with zero violations,
and the two criteria hold. Report back with:

Changed files and reasons: <paths and why>
Tests run: <commands and results, citing check lines>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

Plus the commit ID.
