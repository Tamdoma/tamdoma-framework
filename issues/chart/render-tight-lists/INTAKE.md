# Intake: render-tight-lists

## Scope
One leaf under satellite-network-simplify/satellite-render: the custom open rules in `markdownBodyToHtml` respect markdown-it's `hidden` flag, proven by a tight-list case. Unblocks live-replay.

## Provenance
- Legacy path: issues/open/satellite-network-simplify/satellite-route/live-replay/implementation/report.md, blocker #4
- Operator: 2026-09-28 watch session messages

## Source: operator 2026-09-28
Restart them, don't ask me. If something's not working, you should be doing those things. Seed the issue to akrogon if the skill doesn't tell you to do that. The intent is for me not to be here at all. You are my complete replacement.
it's fine, whatever needs to be done
where is it, keep it moving

## Agent findings
live-replay failed blocked@implement after run 12:

    live run blocked at network-build audit by pre-existing renderer bug (custom paragraph_open ignores markdown-it hidden flag, drops </p> in tight lists); satellite-build must guard it; see implementation/report.md blocker #4

Confirmed in code: `.claude/skills/dev-render-satellite/scripts/render-page.ts:81` sets `paragraph_open = () => '<p class="text-role-body">'` with no `hidden` check. The default `paragraph_close` honours `hidden`, so tight lists render `<li><p>...</li>`. Run 12 site-1 had 15 `<p` opens and 12 closes. browser-core `extract_text_style_evidence` then reports `unresolvedReason` "expected exactly one semantic surface class, found 0".
