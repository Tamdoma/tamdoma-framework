# renderer-release-shape

## Question

Q1. How are the leaves cut and the new renderer version released?
- (a) one renderer leaf owns #382 and #383 and freezes one new version (1.11.2 or 1.12.0), plus a separate rubric leaf for #381 with no renderer change;
- (b) two renderer leaves (#382, #383) sharing one freeze, plus the rubric leaf;
- (c) another cut.
Name any actual dependency (blocked-by) between the leaves, and which version number the semver rules in the renderer's freeze tooling require.

Q2. What does a consumer network need to heal (re-render with `run-sites.ts --upgrade`, re-review), and is anything beyond the existing upgrade path in scope?

### Carries

- renderer-pair-release merged 2026-10-24 and froze 1.11.1 (`issues/closed/satellite-check-latitude/renderer-pair-release`), so the opening map's blocked-by on it no longer applies.
- Precedent: `issues/chart/satellite-renderer-1-10-3` fork leaf-shape (one leaf, several fixes, one freeze).
- Freeze tooling: `.claude/skills/dev-render-satellite/scripts/` (freeze script and `renderers/<version>/`), `test/freeze-renderer.test.ts`, `test/renderer-pair-release.test.ts`.
- In-flight leaf homepage-chain-recording (issues/open/satellite-homepage-design, phase implement) records a homepage chain; check whether a new renderer version or the rubric edit touches its recordings.
- The #381 rubric leaf needs a paid re-record grant (fork scrim-rule Carries); its handoff waits for operator approval while other leaves need not.
- Shared opening map section "Renderer release shape (#382, #383)".

## Findings

Full notes: ../slots/forks-B.md, ../slots/forks-C.md, merged ../slots/forks-merged.md section "renderer-release-shape", rebuttals ../slots/forks-rebuttal-C.md (R3).

- better-than-training, `scripts/freeze-renderer.ts` `main`, read 2026-10-24: halts `RENDERER_VERSION_FROZEN` when `render.js` exists; no semver rule; re-records expectations through `test/record-expectations.ts --record`. (B,C)
- better-than-training, `render-sites.ts` `RENDERER_VERSION = "1.11.1"`, `resolveRendererVersion` keeps pins unless an upgrade intent lists the site. (A,B,C)
- better-than-training, `run-sites.ts` `parseArgs`: `--upgrade <file.json>` with `to_version` and `site_ids`. (B,C)
- better-than-training, chart-issues SKILL.md `## Take` and `## Autopilot`: a paid proof call waits for the operator's grant approval and grant approval is operator-only, so a chart holding the #381 rubric leaf waits as a whole; one handoff per chart and an occupied issue folder refuses a second write (shapes.md "Preflight and validation"). (A)
- C R3 disputes the split: the leaf-level wait already isolates the renderer leaf, and the sequencing note would live in two charts. A: C did not have the SKILL rules above; a chart has one handoff and one marker, so a leaf-level wait does not exist.

## Taken

A's pick (autopilot), 2026-10-24.

Q1: (a) with a chart split. One renderer leaf owns #382 and #383 and freezes 1.11.2; #381 moves to its own chart `satellite-scrim-rule` (source section moved verbatim, fork scrim-rule moved with its Findings and Taken), whose single rubric leaf waits on the operator's grant approval. No blocked-by. Reason: one freeze needs one owner (`freeze-renderer.ts` refuses a frozen version); the chart, not the leaf, waits on an operator-only approval, so keeping #381 here holds the renderer fix with no dependency. Rejected: (b) two renderer leaves sharing a freeze, which forces a blocked-by (A,B,C); keeping #381 in this chart (C). This reverses the opening-map grouping on evidence the map lacked.

Q2: existing path only, `run-sites.ts --upgrade <file.json>` naming `to_version: 1.11.2`, then a fresh rendered review. No sweep, no `page_content` repair route. The handoff names that a network reviewed on 1.11.2 before the rubric leaf lands can still fail a literal reviewer on the scrim. (A,B,C)

Standing dissent: C (R3) on the split.
