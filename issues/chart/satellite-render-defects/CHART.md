# Chart: satellite-render-defects

## Destination

A satellite site's open phone menu never draws the toggle over the brand, and front matter values containing apostrophes or other quoted YAML render exactly once. Sources #382, #383. (#381 moved to ../satellite-scrim-rule, fork renderer-release-shape.)

Route: lifecycle (debate no)

## Forks taken

- [open-menu-surface](forks/open-menu-surface.md): open menu container paints one opaque stamped surface over the viewport including the toggle row, proven in phone-chrome tests across kinds, variants, behaviours and 320/360/390 (A's pick)
- [frontmatter-read](forks/frontmatter-read.md): js-yaml `load` in `parseFrontmatter`, required keys non-empty strings, typed, non-mapping and malformed input halts `CONTENT_FRONTMATTER` (A's pick)
- [renderer-release-shape](forks/renderer-release-shape.md): one leaf freezes 1.11.2 with both fixes; #381 split to its own chart (A's pick, C dissents)
- [scrim-rule](../satellite-scrim-rule/forks/scrim-rule.md): moved to chart satellite-scrim-rule

## Open forks

none

## Fog

none

## Off route

- A `page_content` repair route for renderer defects (B, opening map): workflow scope, not needed once the frozen fix exists.
- A measured `menu_open` field for toggle-over-brand: the renderer's own tests prove it for every variant before any network renders, and a field would couple this leaf to the rubric re-record. (A,B,C)
- The slug-only front-matter readers (`photo-targets.ts`, `photo-gate.ts`, `homepage-design-render.ts`): the writer emits plain slugs; residual recorded in the leaf design. (A,B,C)
- Consumer network upgrades: existing `run-sites.ts --upgrade` path, operator-run per network.

## Pending steps

none

## Mode record

- mode 2026-10-24T10:18:39Z wA:pMT 417fa4a5-0911-4d0d-86eb-6894b207e7e1: on handed #381 #382 #383 #384 #385 #386; consultants B wA:pMS, C wA:pTE; INTAKE.md "Source: operator 2026-10-24 autopilot switch-on"
- mode 2026-10-24T11:05:30Z wA:pMT 417fa4a5-0911-4d0d-86eb-6894b207e7e1: handover 2026-10-24T11:05:30Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-render-defects/slots/handover-2026-10-24T11:05:30Z.log: handed #381 #382 #383 (satellite-render-defects), #385 #386 (chart not yet created); consultants B (wA:pMS, codex), C (wA:pTE, pi)
- mode 2026-10-24T11:06:34Z wA:pMT e4bd5eb8-0619-4926-80e1-6f4bff7df709: continue autopilot (handover 2026-10-24T11:05:30Z)

## Autopilot

- switch-on: INTAKE.md "Source: operator 2026-10-24 autopilot switch-on"
- consultant: B wA:pMS codex, C wA:pTE pi; restart on entry before this chart's first exchange
- route: lifecycle (direct not offered under autopilot)
- pick against recommendation: split (opening map, recorded in satellite-binding-seed): #381+#382+#383 one chart. C dissents.
- consultant: restarted B (codex, new session 01a16d97-bab3-78f1-9cac-9b7e4dce58d6) and C (pi) 2026-10-24T11:07Z on entry before this chart's first exchange; both returned every exchange
- pick against recommendation: none; the split of #381 out of this chart reverses the opening-map grouping on new evidence (paid grant wait), C dissents (slots/forks-rebuttal-C.md R3)
- recorded only: seeds #382, #383 full matches confirmed by A; seed #388 and #366 unrelated, not imported
- handoff review (A's pick): issue satellite-render-defects, one leaf satellite-renderer-1-11-2, sources #382 #383, debate no, no seats block, grants, needs and proofs none, no live-run criterion
- leaf review: B and C corrections adopted (criterion 2 computed-colour test instead of a removed contrast bound, dark arm via the scheme-foreground profile, closed and desktop header unchanged, frozen-bundle proof by source agreement, whitespace-only halts)
- handed off: satellite-renderer-1-11-2 (issues/open/satellite-render-defects), 2026-10-24
- usage: chart satellite-render-defects - operator wait 18.6 min, operator turns 1; A=46253, C=33087, B=11712 output (outcome done)
- friction: `akrogon pull` needs PATH prefixed with the gh 2.103.0 install (`gh` resolves to the removed 2.102.1).

Handed off 2026-10-24
