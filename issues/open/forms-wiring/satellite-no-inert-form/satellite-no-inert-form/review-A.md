# Review A — satellite-no-inert-form

Base: `5319be650` · Reviewed head: `64fa5361b` · Phase: check.review (initial, blind)

## Verdict: nits

## Verification evidence

- `akrogon verify` on head `64fa5361b`: receipt `7fbb03ab-5a1a-4052-8eaa-dc17fded7ad7` (tree `900e69ca…`, reused — identical tree hash; the three commits after `722798de5` are empty trailer-citation commits).
- Cited red proofs: `check-render-page-red-1792310462348-1374616.log` (2 no-form tests fail on the 1.7.0-era emitter), `check-anatomy-contract-red-1792310465223-1378349.log` (anatomy contract red on the shipped fixture). The other `check-render-page-red-…1368179.log` failed on a missing `js-yaml` install, not a test — immaterial, the real red run exists beside it.
- Live evidence read from `.temp/satellite-live-replay/6d1ed9871/consumer/` (preserved): `service-hours` body carries `## Reach note` with "This page has no way to send a message. Nothing is sent or stored from it." — the exact honest state the contact subroutine now mandates.
- `criterion-4-proof.md` re-render verified against the same files at head: `run-sites.ts --upgrade 1.8.1`, `comparison=pass`, 0 `<form` over 93 pages, `overflow_x_px` 0 at 360px, `header_fit` rows 1 / overflow 0 at 1440 on all 4 sites.

## Judgments against the brief

1. **No form markup**: `contactForm()` deleted from `render-page.ts`, `PageSource.contactForm` field dropped, `site-dist.ts` `briefContactPair` + `briefsDir` removed, `button.text-role-body` style deleted. Confirmed the only other markup button is the `<summary>` menu (styled separately); the deleted accent rule served only the submit. Frozen `renderers/1.8.1/render.js` holds zero `contactForm`/`<form`.
2. **Instructions**: contact `required_sections` is now `invitation`+`reach-note`; `reach-note` forbids naming a way to send and promises no reply. Thank-you `confirmation` rewritten to the dead-end state; `privacy-note` dropped per design (nothing describes a submission). The new "`confirmation` claims no delivery" validation line is a list bullet, not machinery — inside scope.
3. **Tests/fixtures**: anatomy fixture + contract test pin the new sections; e2e assertions inverted to absence; stale `contactForm` literals dropped from `PageSource` literals. `favicon-e2e` `to_version 1.8.1` matches `RENDERER_VERSION` + `modules.json` at 1.8.1. Red-before-green evidenced.
4. **Real build at leaf head**: satisfied. The `6d1ed9871` live run built the network under 1.8.0; head then advanced to `722798de5` (CSS-only). The preserved consumer was synced to the head's frozen bundle and re-rendered through the real `--upgrade` path — the upgrade the gate would itself apply — with zero forms and the halting defect measured gone.
5. **`contact_pair` staleness**: sitemaps still carry it into briefs but nothing reads it; the live contact body confirms writers are not misled. Design explicitly accepts this — no finding.
6. **In-branch harness fixes** (7 commits): each traces to a pre-existing defect surfaced by a replay run. `verification-gate-failure` now admits `handoff.skill` — the exact mechanism that deadlocked the batch lane; four new tests cover it incl. the wrong-phase still-blocks case. `slotPoolMembers` groups by the worker pin instead of slot-1 — correct, tests updated. `runBatchChunk` retry loop is bounded by `MAX_VERIFICATION_REPAIR_ROUNDS`, rebuilds the watch per attempt, and consumes the abandoned `done` promise. `scriptRepairsAbs` fix is a one-line root cause. `be777e1b4` freeze-completeness fix verified: both 1.8.0 and 1.8.1 `closure.json` list `satellite-tokens.schema.json` with identical sha256.

## Docs and index

- `analytics-tracking.md` mentions "contact form" only as example user goals for real website forms — not the removed inert renderer form. No documented behavior changed; nothing to edit.
- AREA.md trace: all 37 paths named by `.claude/hooks/AREA.md`, `.claude/skills/AREA.md`, `.claude/workflow/AREA.md` exist (one shell listing).

## Nits

- **N1 — duplicated repair seam across the two replay drivers.** `openCheckerDispatches` + the `repair` seam (+ ~40 lines of retry loop) are near-copied into `run-satellite-update-replay.ts` with two divergences: update lacks the `events.push` on repair dispatch and uses `launchSkillSession` vs `launchCheckedAsync`. These drivers were already near-copies, so this follows file convention; deferred because no defect exists today — only drift risk. Promoted if the two copies diverge behaviorally again.

## Notes, not findings

- The replay receipt never reached `network-human-gate` (halted on the chrome overflow now fixed in 1.8.1). Criterion 4's text — real build at leaf head, no form, no receipt claim — is proven; the human-gate receipt is the replay's own completion artifact, not a brief criterion. `report.md` records this honestly.
- `isGateRerun` now also admits when `skillName` is null but `handoff.skill` matches (was: non-null `skillName` required). Non-consequential widening — a handoff-bearing invocation names a skill — noted for completeness.
