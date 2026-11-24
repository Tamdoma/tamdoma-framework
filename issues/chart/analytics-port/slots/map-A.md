# Map A, analytics-port, 2026-11-22

## 1. Port mechanics

- Buffalo's installed framework is release `bb3eedcf17` = framework main `d5f0d61912` (2026-11-18 10:44), read from Buffalo `git log` before `f772a0b07` (commit 73b390315 "framework: update to release bb3eedcf17"). `d5f0d61912` is an ancestor of `1533d719d7` (the shared map's baseline), so the drift range is `d5f0d61912..HEAD`. The drifted set is the same under either base.
- Reference range `f772a0b07..12d61837f`: 182 files, 54 outside `SK/scripts/fixtures/` (`git diff --name-status`). No later Buffalo commit touches SK or `_shared/libraries/google-api`.
- Drifted in the framework since `d5f0d61912` (hunk merge needed, 16 files): `.claude/docs/analytics-tracking.md` (2), `hooks/tests/analytics-config-contracts.test.ts` (1), `hooks/tests/context-loading-coverage.md` (4), `hooks/tests/validate-handoff-schema.test.ts` (9), `SK/SKILL.md` (2), `SK/kit/config-schema.yaml` (2), `SK/kit/contracts.md`, `SK/kit/quickref.md`, `SK/kit/templates/implementation-guide.md.j2`, `SK/libraries/goal-event-mapping.md`, `SK/subroutines/output/write-deliverables.md` (2), `dev-build-astro/subroutines/analytics/gtm.md` (3), the three blueprints (4-5 each), `.env.example`. Main driver: 6d2f1f9286 (open-event-items: SKILL.md plan route, write-deliverables, implementation-guide, config-schema `container.load` removed, goal-event-mapping, analytics-tracking.md) and 9d7cd87357 (consent ad signals).
- Not drifted (whole copy is safe): every SK script in the changed table (`gtm-import-rules.js`, `serialize-gtm-import.js`, `verify-gtm-import.js`, `prepare-offer-import.js`, `verify-analytics-apply.js`), `run-execute-branch-live.ts`, the two SK tests, the removed files, and all three fixture dirs (`git log d5f0d61912..HEAD -- SK/scripts/fixtures/{gtm-import,offer-import,analytics-apply}` empty).
- Dependencies present on framework main: `_shared/libraries/secret-env/` (imported by the reference `google-api/index.ts` as `../secret-env`), `zod`. Scripts `skills:typecheck`, `hooks:typecheck`, `hooks:verify` exist in `package.json`.
- Framework-only code the reference never saw: `SK/scripts/open-event-items.ts` and `SK/test/open-event-items.test.ts` (GA4 click bindings 02f43369cb..593e3dd820). It reads GTM custom-event triggers (`GTM_BUILDER_EVENTS`). It must still pass after the port, since the port changes tag shapes in fixtures it may read (low confidence: not checked whether its fixtures read `gaawc`).

## 2. Scope

The lock's Done-when says "ships the reference code below", and "below" is the whole "Reference implementation" section: code tables, templates/docs/blueprints, trim commit, removed files, fixtures. A's reading: whole range. Signpost 3a supports the trims (prose that restated scripts now points at them). "Adapted only where framework paths differ" bars additions beyond the reference, so the seed's "Open items" are not ported fixes.

## 3. Live Done-when

- `apply-gtm-api.ts` converge plan (Buffalo `SK/scripts/apply-gtm-api.ts`, `plan` near `ours`): live version ours (description `SIGNATURE` and `contentDiff` empty) -> `readback-only`, no publish (`if (plan.run !== "readback-only") await publish(...)`).
- Fact: the framework scripts' import file for Buffalo is produced by the same unchanged serializer, so a framework run on Buffalo's container (GTM-WM22RG2N, live v10 from the reference) converges to `readback-only` and does not publish. The lock's "publishes and reads back clean" therefore cannot be met on Buffalo's container unless its content changes. Non-blocking finding against the decision (a real container that needs a change exists, or the operator accepts readback-only); goes under seed-795 `## Findings`.
- Who runs it: a leaf seat runs `check-google-access.ts` (read-only) then `apply-gtm-api.ts --deliverable-dir <dir>` with the three keys in the framework repo's `.env`. No model call. Identity and container come from N1.
- 6a: publishing a GTM container version is a live change to the client's analytics, not a change to the Buffalo site repo. Not touched, but it is a live client change, so the grant must name the container.

## 4. Open items

Inside outcome: none beyond the port (lock bars additions). Recorded only (separate future destinations): headless base-goal hit check (readback matched on v7 while the lead could not fire; the trigger fixes that caused it are in the reference); `outputs.json` not cleared on halt (stale success can outlive a halted run; `verify-analytics-apply.js` would read it); retried POST duplicate; second config tag on offer/declined paths; stale text (`verification-gates.json:13`, `spa-tracking.md:40-43`, `Analytics.astro` comment, `property_name`); `form_name` custom dimension; GA4 account link; `dest_ga` console import unmeasured.

## 5. Forks

- F1 Leaf split. (a) Two leaves: port (pure script proof, no keys) and live apply (blocked-by port, waits on N1). Removes the N1 wait from the port. Invites a leaf with no product code; it commits the live run's recorded `outputs.json` and readback as a fixture. (b) One leaf, whole chart waits on N1. Recommended a (signpost 5a's cut rule, applied to a live wait).
- F2 Live target and a no-op rerun. (a) Live criterion: on the N1-named real container the run is `built` or `published-existing` and readback matched; a `readback-only` result does not pass. N1 row says the container must need a change. (b) Accept `readback-only` on Buffalo as clean. Breaks the plain words "publishes". A cannot pick b against the lock. Recommended a.
- F3 Whole range vs code tables only: settled by A's reading in 2 unless a seat finds otherwise.

## 6. Removals

Five removed subroutines and four templates. Readers on framework main outside files the reference also changes: `connectors/setup/google-oauth.md` names `gtm-api.md` and `ga4-admin-api.md` (reference rewrites it); `analytics-preflight-election.test.ts` names `resolve-target.md`; `analytics-config-contracts.test.ts` names `execute-api-sequence.md` (both changed by the reference). Low confidence: grep by basename only.

## 7. Proof

Port leaf: the seed's four self-tests, `bun test` of SK/test plus the three hook tests, typechecks, `hooks:verify`, and `open-event-items.test.ts` still passing. All script, no outside call. Live leaf: one real run, no model, no paid call (Google APIs are free). Read-only `check-google-access.ts` is the charting probe once N1 lands.

## 8. Pitfalls

- Hunk merge drops framework drift: removed by framework's own tests in the leaf's verify (open-event-items, consent ad signals) and a done-criterion that `git diff d5f0d61912..HEAD` hunks in the 16 files survive (reviewer reads).
- Live publish over client hand edits: removed by the reference's `RESOURCE_NAME_CONFLICT`, `UNPUBLISHED_VERSION_AHEAD`, note-scoped replace.
- Retried POST duplicate: reference open item; content check halts on a second config tag before publish.
- Keys printed: `secret-env` `redact` in `GoogleApiHalt`.
- Fixture regenerated against wrong shape: fixtures copied whole, not regenerated.

## 9. Split

L1 `analytics-apply-port` (#795 in sources). L2 `analytics-live-apply` blocked-by L1, waits on N1. Both under one issue so #795 closes on both. No wait on other charts.

## 10. Needs beyond N1

N1 refinement: the named container must be one where the run publishes (not a container already holding this skill's matching live version), with its GA4 property and web stream.
