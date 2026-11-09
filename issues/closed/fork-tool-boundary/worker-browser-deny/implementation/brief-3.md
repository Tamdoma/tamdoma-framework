# Brief 3: orchestrator.md Browser Access + hooks README

Worktree: `/home/ivan/.akrogon/worktrees/framework/worker-browser-deny-u3` (detached at leaf HEAD 53d39399d7).

## 1. Goal

Implement plan decision D6 (orchestrator.md/README half) for leaf
`worker-browser-deny`: state in `.claude/workflow/orchestrator.md`'s Browser
Access section that the personal-browser deny on subagents is
runtime-enforced while main-session Tier 4 stays instruction-only, and add the
new handler to the `.claude/hooks/README.md` pretool tree.

## 2. Numbered acceptance criteria

1. `.claude/workflow/orchestrator.md` Browser Access gains one sentence stating
   that a project PreToolUse hook denies `mcp__claude-in-chrome__*` calls
   carrying `agent_id` (subagents, skill forks, Agent children) at runtime,
   and that Tier 4 for the main session remains enforced by instruction only.
2. The Tier-4 bullet itself keeps its meaning (personal-browser MCP tools
   forbidden for framework work); small wording adjustments only where needed
   for consistency.
3. `.claude/hooks/README.md` pretool listing gains a line for
   `pretool-personal-browser.ts` describing it (e.g. `# Deny personal-browser MCP tools in subagents`).
4. No other content changes.

## 3. Read-first list

- `.claude/workflow/orchestrator.md` — `## Browser Access`, lines ~65-74; add the sentence in or right after the tier list / the paragraph naming personal-tab tools.
- `.claude/hooks/README.md` — the `pretool/` tree block near line 36-39.
- `.claude/hooks/infrastructure/default-browser-policy.ts` — `.claude/workflow/*.md` is scanned; `NEGATION_MARKERS` covers "forbidden", "denied", "block", "never", "not". Keep new text adjacent to such markers and never emit lines matching `browser-core|blepsis.mjs` invocations, `require('puppeteer`, `import … playwright`, or `.claude/services/browser-automation` outside negation context.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Files this unit owns (touch nothing else):

- `.claude/workflow/orchestrator.md` — one sentence in Browser Access.
- `.claude/hooks/README.md` — one tree line.

## 5. Do-not, reasons and exceptions

- Do not state or imply main-session `mcp__claude-in-chrome__*` calls are
  blocked — they pass by design (operator's own tab).
- Do not mention grant/proof details or internal issue numbers — the doc is a
  durable contract.
- Keep diffs minimal; no reformatting of adjacent lines.
- Restated: wording only; return a mismatch with evidence instead of
  restructuring, unless A sends a revised brief.

## 6. Ordered steps

1. Read both files at the named spots.
2. Make the edits.
3. Run the targeted command (section 7) through `akrogon run-check`.
4. Commit with message `docs(worker-browser-deny): record runtime subagent deny in browser policy`.

Advisory size: 2 files, under 10 turns.

## 7. Commands

Run through `akrogon run-check --name u3-<label> -- <cmd>` from the worktree
root and cite the printed `check u3-<label>: <exit> <path>` line:

- `bun test ./.claude/hooks/tests/default-browser-policy.test.ts` (must stay green — orchestrator.md is scanned)

## 8. Done-when, evidence and report

Done when: the scan test passes on your committed HEAD with zero violations
and the criteria hold. Report back with:

Changed files and reasons: <paths and why>
Tests run: <commands and results, citing check lines>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

Plus the commit ID.
