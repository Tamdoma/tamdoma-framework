# Review B: bfcache-window-events

Date: 2026-11-18. Phase: check.review, initial blind review.
Base: `def6a2465a33cdb69451fb8209fbc2a269073b07`.
Reviewed head: `85bd1b106b5620e21e5489281a9aa0636e706b39`.
Verdict: **ready**. No Fixes, Nits or operator actions.

## Scope and judgment

Reviewed the whole 27-file diff against brief criteria 1–6, design decisions,
plan decisions D1–D10 and the implementation report. No peer review was read
and no peer was contacted. Worktree was clean at the reviewed head.

- F1: All three kit templates use window for their existing pageshow/pagehide
  listeners. DOMContentLoaded stays on document. The typed header gains no
  listener. Check 23 removes the three positive listener requirements and
  rejects the old document target with the required migration guidance.
  Inline and named handlers are covered. A listener-free layout passing this
  check follows the locked design and is not a finding.
- F2: Migration preflight visits the Astro files, selects document-bound
  lifecycle lines as legacy even without router markers, and stepRouter
  applies transformLayout. The rewrite leaves DOMContentLoaded and click
  listeners intact and is idempotent. Existing astro:page-load bridge output
  now also uses window. The written-file probe covers this selection and
  transformation boundary.
- F3: The suite compares the fixture observer bytes and lifecycle script
  against the kit before any build. Resolving kitDir through scriptsDir
  retains the real-kit comparison in scratch copies. The observer is a kit
  copy. The extracted server/spawn helpers preserve their previous behavior.
  Added home-page blocks provide offscreen animated elements for the restore
  observation without removing the existing CTA, menu or form coverage.
- F4: The Chromium spec records actual attribute/style mutations between
  window pagehide/pageshow markers, requires a persisted restore of the same
  document, and observes teardown plus re-init. Browser configuration retains
  Chromium and removes the default bfcache-disable argument. The recorded
  document-target break fails the browser teardown assertion itself.

Opened the changed guides and the unchanged layouts/version-migration phase
contracts and typed-nav-rendering guide. The four libraries consistently teach
window lifecycle targets. The unchanged guides describe events without an
incorrect target and point to the updated mount contract. No AREA.md or index
pointer changed. No lesson retirement or model-choice gate is present.

## Verification evidence

Reused current implementation evidence. The report commands match the planned
proof commands, with paths relative to the skill directory in the report.
No proof-command correction, runner filtering, disabled test or changed expected
outcome without a brief source was found. All final criterion proofs postdate
the latest changes to their tests, fixture inputs and helpers.

All paths below are relative to `implementation/`. Each cited log was read
through `akrogon log`; run exit statuses were checked in `issues/timings.jsonl`.

| Criterion | Result | Kept log |
|---|---|---|
| 1, 6 | exit 0, template binding split and library assertions pass | `check-proof-c1-c6-mockup-prefix-1794990042639-1640821.log` |
| 2 | exit 0, motion-mount cases pass | `check-proof-c2-motion-mount-1794990042854-1640903.log` |
| 3 | exit 0, selection, rewrite, other listeners and idempotency pass | `check-proof-c3-lifecycle-1794990043008-1640973.log` |
| 4 | exit 0, both planted drifts detected | `check-proof-c4-drift-meta-1794990046133-1641100.log` |
| 5 | exit 0, all 10 Chromium specs pass | `check-proof-c5-mpa-e2e-1794990058262-1641350.log` |
| 5 negative control | exit 1, 9 pass and motion assertion fails at mpa.spec.ts:207 | `check-proof-c5-mpa-e2e-break-1794990071538-1642473.log` |

The earlier pre-product browser red in
`check-c5-mpa-e2e-1794989048010-1201382.log` fails the same teardown assertion.
`check-run-meta-1794989931254-1619517.log` passes the existing runner meta-test.
The negative control was reverted to the already-proven bytes. No source
change remains, so that completed green proof remains applicable.

Required cheap checks have an exit-0 leaf receipt on the exact reviewed head:
`c88f7b6e-54bd-4a1b-9ba4-810ad13698a0`, tree
`2347d7b75742b45285fb21a661f441ac582cd7e1`, setup exit 0,
`bun run framework:verify:cheap` exit 0, log
`check-cheap-1794990104297-1644245.log`. Receipt is recorded in
`issues/verify-runs.jsonl` and the log was inspected. No rerun was needed.
The excluded stale-finalizer suites are not reported as passing here.
No covered live or paid operation was launched by this review. No grants,
counts, retained resources or cleanup obligations apply.

## Test-Change audit

Read the installed command source `src/test-files.ts`: path segments such as
`test`, `tests`, `fixtures` and `e2e`, and test/spec filename patterns define
the rule. Every changed pre-existing file matching that rule has a trailer.
The additional trailers on embedded self-tests and the new migration probe
are also consistent with their changes.

- A1: `3172e712f` cites criteria 1–6 and the old kit/document behavior for
  changing the self-test literals, adding lifecycle observations and sharing
  the existing runner helpers. These replace the wrong target expectation
  and retain the existing navigation assertions.
- A2: `4364f49921` cites criteria 4–5 for all seven changed existing fixture
  files. Observer synchronization, lifecycle cast removal, component target
  changes, drift checks and the taller data-driven page directly serve the
  kit-equality and browser-observation outcomes. Existing content assertions
  are not weakened.
- A3: `85bd1b106b` cites criterion 2 for all four fixture layouts. They carry
  the kit's old lines and need the corrected target to remain valid examples
  under the new document-target ban.

Exact trailers in base..HEAD follow.

### 3172e712ff1cafd586c3dbbfeeb62b10d13ab8f7

- Test-Change: .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js — motion-mount self-test: mpaScript rewritten to the window-bound shape, new document-pageshow/pagehide fail cases with window+migrate-to-baseline.js detail assertions, and a window-named pass case; shown red on the current document-bound check (check-c2-motion-mount)
- Test-Change: .claude/skills/dev-build-astro/scripts/verify-mockup-prefix.js — layout-template-contract asserts window-bound pageshow/pagehide; new kit-lifecycle-window asserts per-file listener counts on all three kit templates and the four libraries' window form; shown red on document-bound kit (check-c1-c6-mockup-prefix)
- Test-Change: .claude/skills/dev-build-astro/test/version-migration/lifecycle-events.test.mjs — new: classifies the kit's old document lines legacy, rewrites to window via stepRouter, asserts idempotency and untouched non-lifecycle document listeners; shown red on missing exports (check-c3-lifecycle-events*)
- Test-Change: .claude/skills/dev-build-astro/test/mpa-navigation/e2e/mpa.spec.ts — brief criterion 5: motion lifecycle trace via attribute patches plus ph/ps marks; asserts rm after pagehide and rm+set after persisted pageshow; shown red on the document-bound fixture (check-c5-mpa-e2e)
- Test-Change: .claude/skills/dev-build-astro/test/mpa-navigation/run.js — brief criteria 4-5: mechanical move of run/createServer to e2e-shared.mjs (import only, no behavior) so run-e2e.mjs and run.js share the dist server; shown red via check-c4-drift-meta

### 4364f49921c9943c0cc45a72440a714dfb626214

- Test-Change: .claude/skills/dev-build-astro/test/mpa-navigation/run.js — brief criteria 4-5: drift block hoisted above the red phase with new KIT_OBSERVER_DRIFT and KIT_LIFECYCLE_DRIFT checks resolving the kit via scriptsDir; shown green by drift-meta, run-e2e, run-meta
- Test-Change: .claude/skills/dev-build-astro/test/mpa-navigation/src/layouts/BaseLayout.astro — brief criteria 4-5: pageshow/pagehide bound on window and the PageTransitionEvent cast dropped so the initMotion script block is byte-equal to kit/pattern-layout-template.astro
- Test-Change: .claude/skills/dev-build-astro/test/mpa-navigation/src/components/NavMenu.astro — brief criteria 4-5: pageshow bound on window (typed fixture script keeps its cast) so bfcache restore fires the listener
- Test-Change: .claude/skills/dev-build-astro/test/mpa-navigation/src/components/ContactForm.astro — brief criteria 4-5: pageshow bound on window (typed fixture script keeps its cast) so bfcache restore fires the listener
- Test-Change: .claude/skills/dev-build-astro/test/mpa-navigation/src/scripts/motion-observer.js — brief criteria 4-5: byte copy of kit/pattern-motion-observer.js (armed attribute, viewport check, teardown scrubbing); verified by cmp and KIT_OBSERVER_DRIFT
- Test-Change: .claude/skills/dev-build-astro/test/mpa-navigation/src/pages/index.astro — brief criterion 5: renders data.blocks so the index page is tall enough for [data-animate] elements to leave the viewport and the persisted-pageshow re-arm assertion observes real sets
- Test-Change: .claude/skills/dev-build-astro/test/mpa-navigation/src/data/pages/index.json — brief criterion 5: block/cta replaced by six data-driven blocks adding page height for the motion lifecycle trace

### 85bd1b106b5620e21e5489281a9aa0636e706b39

- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/raster-gate/project/src/layouts/BaseLayout.astro — brief criterion 2: fixture layout rebinds pageshow/pagehide on window so it passes Check 23's document-bound listener ban; DOMContentLoaded stays on document
- Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/raster-gate/offer-bound/src/layouts/BaseLayout.astro — brief criterion 2: offer-bound fixture rebinds pageshow/pagehide on window so it passes Check 23's document-bound listener ban; DOMContentLoaded stays on document
- Test-Change: .claude/hooks/tests/fixtures/deferred-gates-enable/project/src/layouts/BaseLayout.astro — brief criterion 2: deferred-gates fixture rebinds pageshow/pagehide on window so it passes Check 23's document-bound listener ban; DOMContentLoaded stays on document
- Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/site/src/layouts/BaseLayout.astro — brief criterion 2: emdash-kit fixture rebinds double-quoted pageshow/pagehide on window so it passes Check 23's document-bound listener ban; DOMContentLoaded stays on document


## Merge attempt 865bb91d-a666-4b06-b64c-b15ad5a03ed6 (2026-11-18)

Applied rebase target: `5dd899868d339802c8699d38607e74ff25155d41`.
Prior reviewed base/head: `def6a2465a33cdb69451fb8209fbc2a269073b07` /
`85bd1b106b5620e21e5489281a9aa0636e706b39`.
Rebased top and rejected tested head:
`c387affa69394095eca41422cf14ee56ec546834`.
Worktree was clean. Read both reviews and all pass inputs. Computed
`git range-diff def6a2465a33cdb69451fb8209fbc2a269073b07..85bd1b106b5620e21e5489281a9aa0636e706b39 5dd899868d339802c8699d38607e74ff25155d41..c387affa69394095eca41422cf14ee56ec546834`:
all six commits are unchanged patches, with no conflict-resolution changes.

### R1: merge verification found unwired criterion tests

Automatic invocation: `akrogon verify --attempt 865bb91d-a666-4b06-b64c-b15ad5a03ed6`.
Receipt `9963ec1e-a6b6-47f6-9763-0decf7f01093`, command exactly
`bun run framework:verify`, exit 1. Kept log:
`implementation/check-verify-1794994265358-3420692.log`, read with `akrogon log`.
The failing unit was
`verify-aliases > framework:verify closure preserves fast steps, base verify files and base verify names`.
It reported:

```text
unwired: [
  ".claude/skills/dev-build-astro/test/mpa-navigation/drift-meta.test.mjs",
  ".claude/skills/dev-build-astro/test/version-migration/lifecycle-events.test.mjs"
]
```

The hooks runner ended with 5448 pass, 7 skip and 1 fail. This failure is
caused by the leaf adding two tests without putting them in the root verify
closure, so the unrelated-red retry/known-red path does not apply.

Mechanical repair commit `08e322db2`: prepend each existing test script with
an isolated Bun run of its new criterion probe. Both existing Node suite
commands remain intact. The original planned Node proof commands, tests,
expectations, brief and design are unchanged. This integrates the tests into
the merge runner, rather than correcting a planned proof command. No test-file
content changed, so no Test-Change trailer is needed on the package-only fix.

Current narrow proof, including the pre-existing coverage guard and both
newly wired probes:
`check merge-wiring-proof: 0 implementation/check-merge-wiring-proof-1794994362455-3830818.log`.
Read back via `akrogon log`. The exact failing coverage test now passes and
both probe scripts report PASS. The manual assertion probes run at module
load, so Bun reports 0 named tests for those two files while their checks
execute. Setup used the configured frozen install under the install lock.
Full merge verification started on repaired head `08e322db2` with the same
attempt, run `2021853f-5fad-4e63-86a3-27b0d94fe7a6`; result pending.


### Merge verification result

`akrogon verify --attempt 865bb91d-a666-4b06-b64c-b15ad5a03ed6`
completed green on `08e322db25ae3b550cff210c1a5c8c44cb3637c3`.
Receipt `2021853f-5fad-4e63-86a3-27b0d94fe7a6` records setup exit 0
and `bun run framework:verify` exit 0. Evidence:
`verify verify: 0 implementation/check-verify-1794995021331-3833220.log`.
Read the kept log with `akrogon log`: the coverage guard passes, both newly
wired probes report PASS, hooks have zero failures, all four verification
groups complete, and MPA navigation passes. No remaining red or advisory
failure was reported. No test expectations were changed during this pass.

Final merge gate: `akrogon phase bfcache-window-events merged --slot B --check --attempt 865bb91d-a666-4b06-b64c-b15ad5a03ed6` returned `ok`. Gathered the standalone completion owner brief before requesting the command-owned push.
