# Flake blind notes: slot B

## Q1. Poll viewport state, diagnose first, or move browser tests out of merge?

### Pick, reason and cost

**D1 Diagnose the actual unknown branch, then replace its readiness assumptions with bounded observation.** Keep the real browser test in merge. Retain selector/video presence, media errors, play rejection/pending state, toggle reachability, pause state and exit/re-entry rectangles when the probe cannot establish its outcome. Use that evidence to fix the demonstrated path, preserving false for a measured failure and unknown for unavailable evidence. Bound each phase and retain the final observed state on expiry. Do not poll until the expected answer happens.

Cost: one probe/fixture investigation and its real-boundary regression, followed by aggregate verification. No live browser run was performed in this note pass. Existing records establish variability, not its cause.

### Rejected options

- **O1 Viewport polls alone:** the recorded failure is the hidden-control case. That path can become unknown without reaching the exit/re-entry expression at all. Polling only its viewport checks assumes the diagnosis.
- **O2 Move timing tests out of merge:** removes coverage of the actual visitor control behavior. No equivalent cheaper proof has been demonstrated. Retries and quarantine remain off route.
- **O3 Larger sleeps:** still samples at an arbitrary time and raises every run's cost. Increasing test timeouts cannot make unknown into valid evidence.

### Evidence, tier, source and date

Primary code and retained failure evidence, inspected 2026-10-11:

- `issues/open/worktree-isolation/recording-consumers/review-B.md:173–199`: hidden-control result unknown on top, false on fresh base. No retained branch diagnostics identify the reason.
- `.claude/hooks/tests/playback-probe.test.ts:14–29`: runs both hidden and visible recorded fixtures through the actual probe and requires false/true respectively.
- `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.mjs:390,403,437–451`: unknown is the initial value. Missing video, missing toggle, reachable-but-already-paused video, or incomplete persistence measurement can leave it unknown. Blocked controls produce false directly.
- `.claude/hooks/tests/fixtures/mockup-video/regressions/variant-01-hidden-toggle.html:156,345–355`: although initially hidden, the button becomes visible when the page's play promise rejects. Combined with the probe's reachable-but-paused branch, this is a concrete alternative to the viewport theory. It is a source-supported possibility, not a reproduced causal claim.
- `playback-probe.mjs:153–166`: persistence uses fixed 600/1200 ms delays, but also verifies actual exit and re-entry. Keep those geometric requirements when changing waits.

### Pitfalls and what removes them

- **R1 A broken control eventually looks green:** wait for prerequisites or completion of the specific action, then judge its outcome. Preserve hidden-control, visible-control, denied/decode and unavailable-evidence cases.
- **R2 Polling shortens a persistence proof to one instant:** pause persistence and absence of network calls require an observation window or completed lifecycle. Keep that duration/coverage property instead of stopping at the first paused sample or first request.
- **R3 Total runtime grows invisibly:** use an explicit total deadline for the attempt, not a fresh full timeout at every sample. Report phase and total duration. Reproduce with delayed observer/media completion in a disposable fixture, and prove that an actual broken control still fails.

### Unasked question

**Q3 What does the regression promise when playback is denied and the page reveals fallback controls?** Settle that outcome before changing its assertion. A page intentionally revealing the button can invalidate an unconditional “hidden” expectation. Do not collapse unknown to false to satisfy it.

## Q2. One probe, or every merge-gating browser sleep?

### Pick, reason and cost

**D2 Fix the diagnosed playback class first. Inventory the other merge-gating waits, but do not replace them all in this leaf.** Each wait needs its own observable readiness or observation-duration contract. Independent browser families can follow as separate work once a defect is established. The sandbox Taken decisions remain binding and are not reopened.

Cost: the playback fix is bounded. An all-sleep rewrite spans motion, Astro forms, parity and analytics, changes production probe behavior as well as tests, and needs separate positive/negative behavior proofs for each family. It is substantially larger than changing two persistence sleeps.

### Rejected options

- **O4 Every sleep replaced mechanically:** polling intervals, deadline races and observation windows are not readiness sleeps. Replacing them by “wait until true” can weaken negative proofs.
- **O5 One literal sleep patched:** leaves other readiness assumptions on the same failing playback path. Scope should follow the diagnosed behavior, not one line.

### Evidence, tier, source and date

Primary code and gate wiring, inspected 2026-10-11. The inventory below counts **25 explicit fixed-delay call sites** traced into `framework:verify`, including shared production routines invoked by browser tests. It counts source sites, not loop executions or elapsed seconds. Timers used as poll intervals/deadlines are excluded. This is a source inventory, not measured flake frequency.

| Code | Sites with file:line | Count | Merge gate route |
|---|---|---:|---|
| I1 | `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.mjs:100,124,160,164,180,225,244,269,401,444,479,500` | 12 | Seven sites reachable through background-only `hooks:selftest`; all roles through core `test:variant-review` self-test, which seeds playback maps and calls the real probe (`review-variants.mjs:224–229,412–435`). |
| I2 | `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/motion-probe.mjs:135,146,154,158,325` | 5 | Core `test:motion-probe`, also `test:variant-review`. |
| I3 | `.claude/skills/test-audit-design-impeccable/test/motion-probe/motion-probe.spec.ts:51` | 1 | Core `test:motion-probe`; its runner executes the Playwright spec, then the actual probe. |
| I4 | `.claude/skills/dev-build-astro/test/action-activation/e2e/actions.spec.ts:87` | 1 | Core/rest-b `test:e2e:action-activation`; waits 300 ms before judging provider-request presence. |
| I5 | `.claude/skills/arch-create-analytics-config/scripts/verify-offer-tracking.ts:154` | 1 | Core/rest-b `test:offer-tracking`; self-test calls real browser collection (`:405–428`), waits 600 ms per visit. |
| I6 | `.claude/skills/dev-build-astro/scripts/verify-variant-parity.ts:94,143,226,243` | 4 | Core/rest-b `test:variant-parity`; self-test calls `runParity` (`:265–279`). `:143` consumes fixture-declared wait actions, rather than a hardcoded duration. |
| I7 | `.claude/skills/dev-build-astro/scripts/migrate-to-baseline.js:891` | 1 | Core/rest-b `test:version-migration`; the runner invokes the migration engine (`test/version-migration/run.js:142,168`), whose baseline/candidate captures observe analytics (`migrate-to-baseline.js:902–909,1074,1107`). |

`package.json:164–168` composes those gates. `issues/config.yaml:14–16` requires full framework verification for merge.

Do not inflate this count with:

- `playback-probe.mjs:258`, `motion-probe.mjs:143`, `page-measure.mjs:315`: existing bounded polling intervals. Playback `:119,195,221,252` bounds pending operations. The helper at `:314` is not another call site.
- `dev-build-astro/test/emdash-kit/e2e.spec.ts:104`: server-readiness polling, although this suite gates merge.
- `dev-render-satellite/test/site-dist-photos.test.ts:333,351`: filesystem timestamp separation, not browser readiness.
- `workflow/scripts/e2e/mockup-video-playback.spec.mjs` and `dev-build-emdash/test/e2e.spec.ts`: separate browser suites not selected by the current aggregate. The standalone `test:emdash-conversion` script is also outside that aggregate. Being in package.json does not make a test merge-gating.

### Pitfalls and what removes them

- **R4 Inventory becomes a cleanup mandate:** count waits, classify their purpose, and propose work only where the relevant behavior is fragile. Preserve explicit time-based scenarios.
- **R5 Analytics negative checks pass before late requests:** I5/I7 currently collect over windows. Define completion and the required observation interval before replacing them. Request presence and request absence need different evidence.
- **R6 Two observers agree on a wrong snapshot:** I2/I3 compare probe output to independent Playwright observations. Keep independent observation and deliberate broken-fixture checks, rather than making both consumers share the same outcome shortcut.

### Unasked question

**Q4 Is “every sleep” intended to include production probe and analytics semantics?** Most counted sites live in product routines exercised by tests. Recommend explicit behavior contracts for those families before widening the playback repair.

No peer notes or flake Findings were read. Only this return file was written. No live browser runs or checkout mutations were performed.
