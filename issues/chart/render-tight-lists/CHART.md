# Chart: render-tight-lists

## Destination
`markdownBodyToHtml` emits well-formed HTML for every markdown shape writers produce, including tight lists, so live-replay's live run clears the network-build audit.

## Forks taken
- [owner](forks/owner.md): satellite-render side owns the fix, as a new leaf because satellite-build is merged.

## Open forks

## Fog

## Off route
- Loosening the network-build audit or browser-core text-style evidence to tolerate unclosed `<p>`. The audit caught real malformed HTML.
- Rewriting writer output to avoid tight lists. Tight lists are valid markdown.
- Reopening satellite-build. akrogon treats merged as terminal, so the fix is a new leaf.
Handed off 2026-09-28
