# Seeded Issue

## Observed Behavior

Every `open_tab` call through the browser connector raised the Chromium window and took keyboard focus away from the operator, who was working in another application. Six tabs opened in sequence meant six focus steals. The operator asked for the window to stay in the background, and the connector offers no way to do that: `open_tab` uses `Target.createTarget` with the default foreground behaviour, and there is no `background` flag on the operation.

## Expected Behavior

Agent-driven browsing should not interrupt the operator. New tabs should open in the background by default, or the operation should accept a flag that keeps the window unfocused. Navigation inside an already-open tab should likewise never bring the window forward.

## Where It Happened

Consumer project, orchestrator session driving the `browser-core` CDP path against a live Chromium on Linux/Wayland. Operation: `open_tab <url>`.

## Reproduction Context

Operator is working in another window. Orchestrator opens several research tabs in a row. Each call brings Chromium to the front. Recurs on every live-browser task with more than one page.

## Urgency

Low. Nothing breaks, but it makes the live-browser path unusable while the operator is doing anything else on the same machine.

## Recommended Direction

Pass `background: true` to `Target.createTarget` in `open_tab`, and add an explicit `--foreground` opt-in for the rare case a human needs to watch. Avoid `Page.bringToFront` in `navigate`, `reload`, and `back`.

## Grounding Anchors

- `.claude/browser-core/scripts/cdp-core.mjs` — `open_tab` implementation calling `Target.createTarget`
- `.claude/browser-core/scripts/browser-core.mjs` — canonical `open_tab [url]` signature with no background option
- `.claude/browser-core/SKILL.md` — operation table documents `open_tab` without a focus contract
