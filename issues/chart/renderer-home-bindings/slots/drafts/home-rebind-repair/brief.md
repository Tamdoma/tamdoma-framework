# Brief: home-rebind-repair

## What

Design prep moves old satellite home templates onto the new bindings without spending a design repair. It admits every built site whose package pins below `RENDERER_VERSION` to `renderer-upgrade.json` (pooled sites excluded). Before request routing and the allowance block, it dispatches one rebind unit for each built, non-pooled package site whose home template lacks `{{{display.lines}}}` or still carries the current sidecar headline or a line as literal text: the designer makes `{{page.title}}` the visible cover headline, places `{{{display.lines}}}` for the lines, removes the literal hero copy and changes nothing else. The rebind spec keeps the manifest's `cycle` and `repairs_used` and advances `revision` by one, so it does not count against `DESIGN_REPAIR_ALLOWANCE`. The site-design unit and repair text teach new designs the same hero shape.

## Why

Network sun-aesthetic-2026-q4 has the home-display copy baked into all 10 home templates as literal markup; eight manifests already show `repairs_used: 1`, so new display copy needs an operator redesign per site (Tamdoma/tamdoma-framework#548). Built networks never adopt a renderer fix unless design prep pins them (Tamdoma/tamdoma-framework#547, #550). This leaf consumes the bindings delivered by home-display-render.

## Done-criteria

1. Design prep on a network with built package sites pinned below `RENDERER_VERSION` writes them to `renderer-upgrade.json` with the current version, leaves pooled sites out, and leaves sites already at the current version unchanged.
2. A qualifying site gets exactly one rebind unit even with `repairs_used` at the allowance and with a review request pending; that request stays pending with its normal routing and allowance; a rerun before the save emits the same unit, not a second one; after the rebound package saves, prep emits no rebind for it, and its `cycle` and `repairs_used` are unchanged while its revision advanced once. A site whose template binds the collection and holds no literal sidecar copy gets none.
3. A rebind output whose home template still lacks `{{{display.lines}}}`, or still holds a text node equal to the current sidecar headline or one of its lines, is dispatched again by the next prep run; the standard save check applies to the output like any repair.
4. The site-design unit and repair instructions state the hero shape (`{{page.title}}` visible as the cover headline, `{{{display.lines}}}` for lines, no literal display copy) and the rebind repair's scope, in agreement with the renderer's binding set.
