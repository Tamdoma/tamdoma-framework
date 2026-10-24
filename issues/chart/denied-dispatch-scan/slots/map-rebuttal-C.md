# Rebuttal: denied-dispatch-scan merged map, slot C

All evidence read 2026-10-21. Tiers: operator (intake and A's correction in the merged map), better-than-training (live source and Claude Code hooks docs inspected), model-knowledge (reasoning only).

## F1 Scan shape

No disagreement with 1a, 1b, rejecting 1c and 1d, or keeping the scan inside the strict mutation.

One wording correction: the merged map lists 1e (lazy reconcile on contention) as "rejected (C)". My map presented lazy reconcile as a viable option I recommended against as first choice because it restructures the claim path and delays evidence. I did not claim it was unsound. If 1a ever proved too slow at the target transcript size, 1e remains the fallback that removes the cost from the common path. Evidence: my own map text as summarized in the merged map, read 2026-10-21.

## F2 Silent launch on timeout (re-judged with settings in scope)

The correction removes my conditional. `.claude/settings.json` is in scope, so I support 2a's settings change and the paid host probe, and I keep the preference for landing L1 first. That part is now agreement, not conditional on a lock relaxation.

Disagreement: the merged map bundles "raise `HOST_VERSION_FLOOR` to 2.1.295" into 2a and into L2 as if settled. It is not a small or neutral change, and my map only said the floor question had to be decided.

1. `HOST_VERSION_FLOOR` does not only gate pretool admission. `classifyEvidence` in `effort-guard.ts` requires every observed host version at or above the floor for a `verified` evidence verdict, `mismatchReason` in `effort-evidence.ts` returns `host-version-below-floor` against the same constant, and `effort-preflight.ts` reports it. Raising the floor to 2.1.295 reclassifies evidence from 2.1.280-2.1.294 sessions as mismatches. That is a different decision from "the host must support `onFailure`". Better-than-training: live source read 2026-10-21, `effort-guard.ts` (`evaluateHostVersion`, `classifyEvidence`), `effort-evidence.ts` (`mismatchReason`).
2. The floor is pinned in tests and fixtures. `effort-guard.test.ts` expects `HOST_VERSION_FLOOR` to be `2.1.280`, `pretool-skill.test.ts` has boundary cases and transcript fixtures stamped `2.1.280` that expect admission, and `pretool-skill.ts` fix lines and comments name 2.1.280 as the version where ordered context pages were proven. A global raise updates all of those and changes what the number means. Better-than-training: live source search read 2026-10-21.
3. Slot A should pick explicitly between three shapes the merged map compresses into one: settings-only 2a plus a recorded residual for admitted 2.1.280-2.1.294 hosts (and an answer to the open question of what those hosts do with the unknown key); a separate onFailure-support minimum checked only on the pretool host-version path, leaving the evidence floor alone; or a global floor raise accepting the evidence reclassification. My recommendation is the second if the invariant is "no admitted host can launch a Skill record-less", and the first if L2 must stay a one-file settings change. Not the third by default. Model-knowledge reasoning on top of the source facts above.

Disagreement with a shared fact: "only a host-killed timeout lets a Skill call through without a record" overstates it. The hook fails closed on errors it catches, but the docs list failures it cannot catch: the command cannot start, exit codes other than 0 or 2, and invalid output are also non-blocking without `onFailure`. This widens, not narrows, the case for 2a. The docs also say a timed-out hook is "canceled"; they do not say how the process is killed, which is my Q1 in the merged map's open questions. Better-than-training: https://code.claude.com/docs/en/hooks, "Timeouts" and "Block the action when a hook fails", read 2026-10-21.

## F3 Other whole-transcript reads

No disagreement: 3a off-route with the residual recorded as the default, 3b as a separate leaf only if slot A widens scope.

Attribution correction only: `sessionTranscriptEnded` and the async-hook line in shared facts are tagged to C, but I did not write either. I accept the `sessionTranscriptEnded` fact from the live source (`openDeclaredOutputWindow` in `hook-state-tracking.ts`, read 2026-10-21). I have no independent evidence on the async claim beyond the docs line that timeout is not enforced for `async: true` hooks.

## F4 Proof form

No disagreement with the structural criterion. I withdraw my timed probe as a pass or fail cap set in advance, in line with the shapes-audit note in the merged map. What I keep is timing as recorded evidence: a before and after measurement on the same host, at a stated transcript size and record count, attached to the leaf report. The structural criterion proves the multiplier is gone; the timing shows headroom against the 8 second budget at the sized target, which the incident was about. Evidence: operator measurement in the intake (166 ms per scan, 46 records, 84 MB), read 2026-10-21.

## Split and dependency

No disagreement on L1, on having no L3 unless F3 takes 3b, or on no code dependency between L1 and L2 with L1 preferred first.

Disagreement following from F2: L2 described as "fail-closed pretool-skill entry plus floor" understates and mis-files the work until the three floor shapes above are decided. Settings-only L2 is one file plus the probe. The separate-minimum shape adds the pretool host check and its tests. The global floor shape adds evidence classification, preflight, fixture stamps, and fix-line text across `effort-guard.ts`, `effort-evidence.ts`, `pretool-skill.ts`, and at least `effort-guard.test.ts` and `pretool-skill.test.ts`. Slot A should name which shape L2 is before handoff, and if it is the global raise, the leaf contract should say so plainly because it refuses otherwise-working 2.1.280-2.1.294 hosts and changes evidence verdicts. Better-than-training: live source read 2026-10-21 as cited under F2.
