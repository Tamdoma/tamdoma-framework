# Intake: renderer-release-1-0-1

## Scope
One leaf under satellite-network-simplify/satellite-render: release renderer 1.0.1 frozen from current source, which includes render-tight-lists `ce0e1b655`. Unblocks live-replay.

## Provenance
- Legacy path: issues/open/satellite-network-simplify/satellite-route/live-replay/implementation/report.md, blocker #4b
- Operator: 2026-09-28 watch session messages

## Source: operator 2026-09-28
Restart them, don't ask me. If something's not working, you should be doing those things. Seed the issue to akrogon if the skill doesn't tell you to do that. The intent is for me not to be here at all. You are my complete replacement.
it's fine, whatever needs to be done
where is it, keep it moving

## Agent findings
live-replay failed blocked@implement after run 13:

    live run blocked: frozen renderer 1.0.0 lacks the merged tight-list fix; satellite-build must re-freeze/release; see implementation/report.md blocker #4b

Confirmed: `render-sites.ts:63` `RENDERER_VERSION = "1.0.0"`, and `renderers/1.0.0/render.js` still emits `<p class="text-role-body">` without the `hidden` guard. satellite-build design, Frozen renderer versions (Q43): "The commit that sets `RENDERER_VERSION` to a new value also runs `scripts/freeze-renderer.ts`", and the version directory "is generated and never edited".
