# Intake: capture-settle-order

## Scope

framework, autopilot pass of 2026-10-30 over the 3 open pulled reports, split at the shared opening map (A,B; slots/map-merged.md). This chart: #495. Recorded only here: #434 (handed work; no deleting actor found, a Bash text guard would be form not function; see Agent findings). #505 is chart copy-judgment-convergence. Prior recordings: #495 recorded only in chart satellite-package-seams (2026-10-29) and #434 in satellite-design-lane and satellite-content-output; none put either identity into leaf sources, so no owner is reassigned (shown as a conflict in CHART.md Autopilot).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#495
- GitHub: Tamdoma/tamdoma-framework#434
- Operator: door pane wA:pMT, 2026-10-29T23:28Z

## Source: operator 2026-10-29T23:28Z

check the 3 new pulled issues. Consult with slot b and c (active herdr panes already here in this herdr tab), and run on autopilot. Nudge watch-framework tab (watcher agent) when you're done, so it can kick off the production.

## Source: Tamdoma/tamdoma-framework#495

# test:cf-workers-deploy capture-settle tests (deploy-core.test.ts:10060, :10259) fail intermittently in full merge verify, forcing retries and fix rounds

Source: Tamdoma/tamdoma-framework#495
URL: https://github.com/Tamdoma/tamdoma-framework/issues/495

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

On 2026-10-28 and 10-29, merge verify (`bun run framework:verify`) went red in `test:cf-workers-deploy` on four leaves whose diffs do not touch the deploy capture code. The failing cases are capture-settle tests added by capture-settle-signal (#470's fix, commits `ef709120e4` and `48237645d3`):

- `capture waits for the current document load after a previous document loads during goto`, at `deploy-core.test.ts:10259`. It expected the SHA-256 of `loaded` and received `undefined`.
- `capture waits for a fetch chained off a delayed response at both widths`, at `deploy-core.test.ts:10060`.

Affected leaves:

- forms-empty-map: red, green on retry, merged.
- slot-claim-liveness: red, green on retry, merged.
- draft-handoff-identity: red 3 times, now in fix round 3. Two full runs on its head were red and the base comparison was green, so the merge seat treated the failure as leaf-caused and handed it to A.
- contact-form-profiles: red 2 times, now in fix round 4. The narrow case passes (`check-f5-narrow`), and the full `bun run test:cf-workers-deploy` passes 575/0 (`check-f5-suite`) on the same head.

## Location

- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts:10060` and `:10259`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts` (captureSite load-state handling)
- `package.json` `test:cf-workers-deploy`, run inside `framework:verify:core`

## Reproduction

Intermittent, and seen only in full `framework:verify` merge runs while about 12 leaves were active on the host. Isolated case runs and the standalone component suite pass on the same heads. Evidence logs:

- `issues/open/pipeline-plumbing/draft-handoff-identity/review-B.md` ("merge: M2 red after full retry and base comparison"), with runs `3cd27fad`, `c4989dbd` and known-red `236f12f1`
- `issues/open/satellite-sameness/contact-form-profiles/review-B.md`, latest section
- `issues/closed/pipeline-plumbing/slot-claim-liveness/review-B.md` and `issues/closed/pipeline-plumbing/forms-empty-map/review-B.md`, merge sections

## Expected behavior

The capture-settle tests pass deterministically under a loaded parallel verify, or fail only when capture behavior is actually wrong.

## Urgency

Each red costs a 4-6 minute verify retry, or a full check.fix → review → merge cycle when the base comparison happens to pass. At least two leaves have spent multiple fix rounds on a failure their diffs do not explain. The known workaround is an unchanged-head retry, which sometimes passes.

## Suspected cause

The tests or captureSite's load-state wait depend on timing that holds in isolation but not under host load. One example would be the delayed-response windows in the fixture server against the capture's settle wait. They were added with the #470 fix the same day these reds began. This is not confirmed: no trace of request timing was captured at the failure.

Whose view: agent (watch operator).

Files read: `deploy-core.test.ts` lines 10250-10265, the review-B sections listed above, and `git log` for the tests and the library.

Not inspected: the fixture server's delay values and captureSite's settle logic after `48237645d3`. A request-timing trace from a failing full run would confirm or disprove this.

Related reports: #470 (closed). Its fix added these tests, and this report is a separate defect in that fix's tests or settle logic. Searches of Tamdoma/tamdoma-framework for "capture waits deploy-core" (all states, limit 10) and of the filer's reports from the last two days found nothing else that covers this.

## Source: Tamdoma/tamdoma-framework#434

# Parallel design-satellite-homepage forks share the parent session scratchpad, and the orchestrator's scratch folder disappeared while they ran

Source: Tamdoma/tamdoma-framework#434
URL: https://github.com/Tamdoma/tamdoma-framework/issues/434

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

During `network-homepage-design` for network cvva-pbn-2026-q4, the orchestrator session kept a folder `o10/` in its Claude Code session scratchpad. It held backups of local renderer bundles, moved-aside site builds, old design logs and test output files. Five `design-satellite-homepage` site handoffs were then dispatched in parallel, as `context: fork`, `background: true` skills. When they returned, `o10/` and everything in it was gone. The scratchpad held only files the forks had written: `base.json`, `b.json`, `fonts.json`, `h.json`, `j.json`, `render.ts`, `s4-bodoni.json`, `s4-jost.json`, `shot-*.png` and a `shots/` folder of page screenshots. Which fork removed `o10/`, and with what command, was not captured.

## Location

Skill `design-satellite-homepage` (`context: fork`, `allowed-tools: [Read, Write, Bash]`), site-design route, dispatched 5 at a time from the network-homepage-design phase lane. The scratchpad is the per-session directory Claude Code gives the parent session. The forks wrote their own scratch files into it.

## Reproduction

1. Put files in the parent session's scratchpad.
2. Dispatch several design-satellite-homepage site handoffs in parallel.
3. After they return, list the scratchpad.

Seen once. A second batch of 5 forks ran afterwards, but nothing of the parent's was left in the scratchpad to lose.

## Expected behavior

Not provided.

## Urgency

The parent session's working files can be deleted without warning while forks run. Here it lost backups of local work: frozen renderer bundles that weren't needed in the end, plus old design logs. Workaround: keep nothing in the scratchpad while design forks run.

## Suspected cause

No supported hypothesis. The forks clearly share the parent's scratchpad, because their scratch files landed there. Neither the skill's subroutines nor `_shared/subroutines` contain scratch cleanup instructions. A grep for "scratch", "tmpdir" and "rm -rf" under design-satellite-homepage found none. The deletion may come from a fork's own end-of-task cleanup choice, or from harness behaviour. To decide, we'd need the fork transcripts for the 5 site-1 to site-5 dispatches, searched for a removal command on the scratchpad path.
Whose view: agent.
Files read: design-satellite-homepage SKILL.md and subroutines (grep only).
Not inspected: the fork transcripts.
Related reports: none found (Tamdoma/tamdoma-framework, query "scratchpad deleted fork", state all, limit 6).

## Agent findings

Shared opening map (A, B, 2026-10-30, HEAD be6bb957cf): slots/map-merged.md, with map-A.md, map-B.md and map-rebuttal-B.md beside it. C dropped (pi 403 client_attestation_denied).

- #495 recurs after the covering repair 8f093c9246 (01:08Z 2026-10-29): red runs 35769d81, 74191bf1, 07b2d190 (10:48Z, 16:30Z, 19:39Z), each green on same-tree retry; retained logs show `/loaded.txt` digest expected, `undefined` received, in "capture waits for the current document load after a previous document loads during goto" (B, logs via akrogon readLog; A via akrogon `flips()`). The chained-delayed-response case has no flip after the fix (A,B). The 2026-10-29 recording "no red after landing" no longer holds.
- #495 code reading (A, untraced): in `unchanged-output.ts` captureRoute, `loaded` is reset only in `onFramenav` when the main-frame document `request` event reached Node first; the code's own comment says requestWillBeSent can arrive after a renderer round trip under load. A late request leaves `loaded` true from the previous document. B: `startedSeq` is written but never read.
- #434 recorded only (A,B): third recording. No deleting command in local transcripts (no consumer transcript for cvva-pbn-2026-q4 on this host); Write/Edit fork scratch already confined by validate-fork-scratch.ts (30eb2e894c, 2026-09-26, before the 2026-10-27 report); Bash stays the open lane, and a guard on shell text is defeated by variables and expansions. Reopen with the consumer's fork transcripts or a real deletion trace.
