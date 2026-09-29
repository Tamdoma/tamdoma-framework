# Intake: ranked-list-heading

## Scope
One leaf under satellite-network-simplify/satellite-render: `firstRankedListItem` in `test-audit-satellite-network/scripts/audit-core.ts` locates the ranked list the way the renderer emits it. Unblocks live-replay.

## Provenance
- Legacy path: issues/open/satellite-network-simplify/satellite-route/live-replay/implementation/report.md, blocker #9
- Operator: 2026-09-28 watch session messages

## Source: operator 2026-09-28
Restart them, don't ask me. If something's not working, you should be doing those things. Seed the issue to akrogon if the skill doesn't tell you to do that. The intent is for me not to be here at all. You are my complete replacement.
it's fine, whatever needs to be done

## Agent findings
live-replay labelled run 15, network-build audit on site-2:

    HALT NETWORK_BUILD_FAILED site=site-2: site site-2 audit:
    CLIENT_LINK_PAYLOAD_MISSING {planned 13, present 12,
     missing: [{slug drain-specialists, route /drain-specialists,
     reason position_mismatch}]}

Confirmed on origin/main: `audit-core.ts:827` finds the section with `h2.text.trim() === 'ranked-list'`, the literal section key. Real renders emit the humanized heading `Ranked list`, so the item resolves null and every rank-placement page fails. The anchor is correctly in the first `<li>` of the ranked `<ol>` in dist. Audit fixtures hand-write `<h2>ranked-list</h2>`, so tests never saw real output.
