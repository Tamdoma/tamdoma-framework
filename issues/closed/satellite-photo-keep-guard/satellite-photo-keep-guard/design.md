# Design: satellite-photo-keep-guard

## Binding decisions, verbatim

Shared opening map, settled (A,B), `issues/chart/satellite-frozen-content-repair/INTAKE.md` section "Agent findings":
- "#369: `photo-gate.ts` `keep` (around `:356`, `:364`) should refuse when an inline-placed page's body hash changed and name the pages and the `done --placements` route. No fuzzy remap and no hash refresh into false evidence. The #368 repair changes bodies on existing networks, and this guard exposes that. (A,B)"
- Foreclosed: remapping block indexes by matching text (fuzzy, can attach a photo to the wrong block), and recomputing hashes over changed bodies (false evidence).

Fork `issues/chart/satellite-frozen-content-repair/forks/split.md` Taken (A's pick under autopilot): three standalone issues, one leaf each, no `blocked-by`, debate no. This leaf owns #369 only. The guard compares the recorded hash with the current body and does not know the cause, so one changed-body case covers an h1 removal (#368) and a dilutor link swap (#362); no combined release check. Foreclosed: ordering this leaf before the body repairs, and an integration check.

Door decision at handoff (A): an inline-placed page with no recorded hash is refused, because nothing proves its body is unchanged. Only inline targets are guarded: `hero` and data-section targets do not depend on body block positions.

Excluded binding decisions: content-verify's h1 check belongs to `satellite-verify-body-h1` (#368); the pre-deploy dilutor opener belongs to `satellite-predeploy-dilutor-swap` (#362).

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: no live, outside or model call is under test. Each criterion is proven by `dev-render-satellite`'s own `bun:test` tests calling the real `runPhotoGate` over hand-built network fixtures in temporary roots. Criterion 1 is the bug fix, red on the base and green after. Criteria 2 and 3 are the consequential edge and negative cases, set here at charting. No machinery is built or extended.

## Leaf architecture

Owned surfaces: `.claude/skills/dev-render-satellite/scripts/photo-gate.ts` (`replyEntries`, `buildPhotosDoc` or `runPhotoGate` as the plan finds best, and the header comment), `.claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md` step 6, and `.claude/workspaces/seo/satellite-network/runbook.md` (the two `keep` sentences). Tests in `.claude/skills/dev-render-satellite/test/photo-gate.test.ts`.

- Inline target test: `photo-image.ts` and `render-page.ts` each hold `INLINE_TARGET_RE` (`/^(\d+):(before|after)$/`). Open for the plan: reuse the `photo-image.ts` one (export it if needed) instead of a third copy; do not edit `render-page.ts`, which ships in the frozen bundle.
- Halt: a `PhotoGateHalt` with a new specific code; all sites are checked before any site writes, so a refusal leaves every `photos.json` unchanged.
- State change: keep no longer rewrites `_content_hashes` for changed inline-placed pages. Consumers: `render-sites.ts` and the renderer read `photos.json`; unchanged behavior on pass. Open for the plan: whether keep's existing "missing or unparseable photos.json is the empty set" rule needs any change (it holds no inline entries, so the guard does not fire).

Exclusions: `render-page.ts` and every frozen renderer bundle; the U1 entry/target validators; the `done` and `skip` replies.
