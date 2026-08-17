# Seeded Issue

## User Intent Snapshot

**Requested change:** Make the satellite-network audit's Lighthouse render stage complete reliably on Windows, so that a genuinely passing build is not blocked by a Chrome process-teardown race rather than by any measured audit signal.

**Outcome sought:** `check-lighthouse` (and the per-site audit it gates) runs the full live Lighthouse suite against the built `dist`, grades the real metrics, and returns a truthful pass/fail — without the audit halting on a temp-directory cleanup error that has nothing to do with page quality.

**Why this matters now:** A fully built, anonymized site could not clear its correctness gate because the audit deterministically aborted during Chrome teardown, not on any perf/SEO/a11y/best-practices result. The gate was reporting an infrastructure failure as an audit outcome.

## Observed Symptom

On Windows, the satellite audit deterministically halts at `check-lighthouse`. The surfaced code is `LIGHTHOUSE_VERSION_MISMATCH`, but that label is misleading: Lighthouse and Chrome resolve and launch correctly. The real failure is a teardown race. `chrome-launcher`'s `destroyTmp()` calls `rmSync(tempProfile, { recursive, force, maxRetries })` immediately after force-killing the main Chrome process tree, but Chrome's out-of-tree `crashpad_handler` child memory-maps `CrashpadMetrics-active.pma` inside that same temp profile and outlives the kill. `rmSync` then throws `EPERM` on the still-locked file, the Lighthouse child exits non-zero, and the render helper (`lighthouse-render.mjs`) treats any non-zero child exit as fatal — discarding the JSON report it may already have on stdout and propagating the failure up, which halts the whole per-site audit. Dozens of orphaned `Temp\lighthouse.*` profile directories accumulate as evidence, each containing a live `Crashpad/` subtree. The failure reproduced across repeated clean runs and against multiple Chrome builds.

## Expected Behavior

The Lighthouse render transport should grade the page and return the measured result. A Chrome-side cleanup fault that occurs after (or independent of) measurement must not be reported as, or conflated with, an audit failure. On the supported operator platform (Windows), the standard Chrome launch used for automated grading should not spawn the crashpad uploader that locks its own temp profile, and the transport's error handling should distinguish "Lighthouse could not measure the page" from "Chrome could not clean up its temp directory."

## Violated Intent

- The audit gate is meant to reflect page quality; instead it reported a process-lifecycle/filesystem error as a quality verdict.
- A deterministic, environment-specific teardown fault made a passing build undeployable, coupling correctness to an unrelated OS-level race.
- The render transport's non-zero-exit-is-fatal contract assumes the child's exit code is a faithful proxy for "grading failed," which is false when the non-zero exit originates in post-run temp cleanup.

## Why This Is Systemic

The defect lives in shared, framework-authored surfaces used by every satellite network's audit: the `test-audit-satellite-network` Lighthouse render transport and its dependence on `chrome-launcher`'s teardown behavior. The Chrome flags used for automated grading are hardcoded in one framework helper, and the only injection point for launch flags is that single hardcoded string. Any satellite network audited on Windows reproduces the halt by construction, regardless of the site's actual quality. It is not caused by operator input or by any one network's content.

## Broken Systemic Contract

The audit contract promises that `check-lighthouse`'s outcome is a function of the rendered page's measured Lighthouse scores against the declared floors. That promise is broken when the outcome is instead determined by whether Chrome's crashpad handler released a temp-profile lock before `chrome-launcher` tried to delete it. The render transport's exit-code contract ("non-zero child exit = grading failed") is likewise broken because a non-zero exit can originate entirely in post-measurement teardown.

## Scope Of The Problem

In scope (systemic):
- The Chrome launch flags used by the satellite audit's Lighthouse render transport, and where those flags are configurable.
- The render transport's handling of Chrome/`chrome-launcher` teardown faults versus genuine measurement failures.
- The dependence on `chrome-launcher`'s `destroyTmp()` behavior on Windows where an out-of-tree crashpad child outlives the killed main process.

Out of scope (excluded):
- The one-off interim unblock applied to `fredericksburg-hvac-2026-q3` (adding a crash-reporter-disabling launch flag to the render helper so the site-1 re-audit could complete). This is local remediation, not the durable systemic fix.
- The sibling `audit-render-transport` issue (the `file://` asset-resolution transport fix); cross-reference and co-plan since both concern the same Lighthouse render transport.

## Recommended Direction

Pick a coherent, durable contract for launching and tearing down Chrome under the audit, and make the transport honor it. Candidate directions (to be decided in planning):

1. **Make the metric-neutral launch flag canonical, not incidental.** Establish `--disable-crash-reporter` (which stops the crashpad uploader that locks the temp profile, and touches no measured metric) as part of the audit's standard Chrome launch, with a test asserting it is present. The interim edit proves it clears the race; the systemic version makes it intentional and guarded rather than a hardcoded string one contributor happened to change.
2. **Harden the teardown boundary.** Ensure the temp profile is removed only after the crashpad child has exited (kill the full process tree including crashpad, or retry/tolerate the locked-file window), so a cleanup fault cannot surface as a grading failure — via `chrome-launcher` configuration/upgrade or an explicit teardown wrapper.
3. **Separate teardown faults from measurement faults in the transport.** If Lighthouse produced a valid JSON report, do not let a post-run teardown non-zero exit discard it — while still failing loudly on genuine measurement errors (no success-shaped swallowing of real failures).
4. **Combination:** canonical metric-neutral flag + hardened teardown, so the race cannot occur and, if it somehow does, it is not misreported as an audit result.

Co-plan with `audit-render-transport` since both live in the same render-transport helper.

## Acceptance Criteria

- On Windows, the satellite audit's `check-lighthouse` completes the full live suite and returns a pass/fail derived from measured scores, with no `EPERM`/teardown-induced halt across repeated runs.
- A misleading `LIGHTHOUSE_VERSION_MISMATCH` is no longer emitted for what is actually a Chrome temp-profile teardown race.
- A framework test asserts the canonical Chrome launch configuration (including any metric-neutral flag chosen) and/or that a teardown-only fault does not fail a run that produced a valid report.
- No measured metric changes as a result of the fix (perf/SEO/a11y/best-practices scores are unaffected by the crash-reporter/teardown handling).
- No audit check is weakened, skipped, or made to swallow genuine measurement failures.

## Constraints And Exclusions

- Do not weaken, skip, or short-circuit any audit check to make runs pass; fix the launch/teardown contract instead.
- Do not introduce success-shaped error handling that could mask a real Lighthouse measurement failure; only teardown-origin faults may be tolerated, and only when a valid report exists.
- Preserve the meaning of the audit floors; the fix must not alter what "pass" means for any metric.
- Do not fold in the sibling `audit-render-transport` transport fix; cross-reference and co-plan it.

## Sanitized Evidence Summary

A satellite audit's Lighthouse render stage deterministically halted on Windows during Chrome teardown: `chrome-launcher` deleted the temp profile while Chrome's out-of-tree crashpad handler still held a memory-mapped file inside it, producing an `EPERM` that the render transport treated as a fatal non-zero child exit and surfaced (misleadingly) as a version mismatch. The result: a genuinely passing build was blocked by a process-cleanup race rather than by any measured quality signal. The defect is in the shared audit render transport and its hardcoded Chrome launch flags, reproducible on every satellite network audited on the platform.

## Grounding Anchors

- .claude/skills/test-audit-satellite-network/scripts/lighthouse-render.mjs
- .claude/skills/test-audit-satellite-network/scripts/dist-loopback-server.mjs
- issues/open/audit-render-transport.md

## Doc/Code Tensions

- `lighthouse-render.mjs` documents its purpose as serving the dist over loopback so Lighthouse grades a real render, implying the stage's outcome reflects measured page quality; in practice the stage's outcome on Windows was determined by a Chrome temp-profile teardown race, not by any measured score.
- The transport's non-zero-child-exit-is-fatal handling (`if (code !== 0) { ...; process.exit(code) }`) treats the Lighthouse child's exit code as a faithful proxy for grading success, but the exit code can be set by post-measurement `chrome-launcher` teardown, so the code and the contract it stands for diverge.
