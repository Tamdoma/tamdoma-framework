# Apply proof gaps after the port (#795 open items)

## Question

1. Which gaps in the ported apply's proof does this chart fix, and where? (1a) One follow-on leaf `apply-proves-its-run`, blocked-by the port leaf: `apply-gtm-api.ts` removes `outputs.json` before its first API call; the content check compares this skill's own resources exactly, so a second same-named resource halts before publish; the `DESIRED_STATE_MISMATCH` rule moves from `apply/execute-run.md` into `apply-gtm-api.ts`, and `run-execute-branch-live.ts` with its two recordings is deleted; stale text that contradicts the shipped shape is corrected (`SK/libraries/spa-tracking.md` destination-tag trigger lines, the "GA4 Configuration tag" message in `analytics-config-contracts.test.ts`, the `analytics-apply-output` description in `SK/verification-gates.json`, the console "published version" line on a readback-only run). (1b) The same fixes inside the port leaf. (1c) Record only.
2. Does a headless hit check join this chart? (2a) Record only, with the deferred `gtm.js` fact. (2b) Its own leaf.
3. How are retried POST creates handled? (3a) The exact content check in 1a catches a duplicate whatever caused it; `exchange` stays as copied. (3b) Limit POST retries in `exchange` to pre-execution rejections.

### Carries

- Lock: seed-795.md `## Taken`: "scripts do the API calls, publish, and read the live version back"; "The phase, the skill and its subroutines prove in code that the run worked"; "adapted only where framework paths differ".
- Signposts 3a (one executable definition), 5a, "simplify" reading. Standing design recorded-output line.
- slots/map-merged.md "Open items"; map-rebuttal-B.md B5-B8; map-rebuttal-C.md K8-4, K8-5, K8-6, Analytics.astro correction.

## Findings

Research: better-than-training · R1 `apply-gtm-api.ts` `runApply` (writes `outputs.json` only after readback) and `verify-analytics-apply.js` (checks targets, `matched`, live equals published), read 2026-11-22 (B, C; A confirmed no delete at R1) · run 1 publishes, run 2 halts, the gate passes on run 1's file · the gate the decision relies on can pass a failed run; removing the file at run start removes the stale state, not adds a check.

Research: better-than-training · R1 `apply-gtm-api.ts` `contentDiff` (A read 2026-11-22) · `stored` is a `Map` keyed by shape key, so two same-named resources collapse into one entry; a duplicate `gaawe` tag passes and double-fires an event · exact comparison of own resources removes it whatever created the duplicate (C's retry case, or a hand copy). Whether Tag Manager refuses a second same-named tag is unobserved.

Research: better-than-training · R1 `apply/execute-run.md` (`HALT: DESIRED_STATE_MISMATCH`), `apply-gtm-api.ts` `desiredStateSchema` reads only `conversions` (A read 2026-11-22, C) · the rule lives in prose only; `run-execute-branch-live.ts` buys two paid sessions to prove it, nothing in `package.json` runs it, and L1 changes its model-facing inputs (B B8, C) · moving the rule into the script (3a) lets the runner and its stale recordings be deleted with no paid re-record.

- 1b breaks "adapted only where framework paths differ" and blob identity with R1 that the live clause rests on (B B6, C accepts).
- `Analytics.astro` does not exist on framework main; dropped from the stale-text list (C). `property_name` stays as a v2 field (C).
- Hit check: main defers `gtm.js` (73812b9217, 2026-11-21); the reference hit check ran on an undeferred snippet, so no measurement covers the ported triggers on a main-built site; `Link Click - Call Now` is the exposed case, low confidence (B B5). The Done-when does not need it.
- `exchange` retries are copied code; changing them changes the fake's retry tests (B B7).

Pitfalls avoided: a stale success is removed by deleting `outputs.json` first; a duplicate tag is removed by the exact own-resource check before publish; a prose-only ID rule is removed by the script rule with a fake-backed test; stale recordings are removed by deletion, never re-recorded on a mechanical rule.

## Taken

A's picks under full autopilot, 2026-11-22: 1a, 2a, 3a.

1a, final shape after final-shape-B.md D1, D5 and final-shape-2 checks: leaf `apply-proves-its-run`, blocked-by `reference-apply-port`: `apply-gtm-api.ts` removes `outputs.json` before its first API call; the content check compares this skill's own resources exactly, so a second same-named own resource halts before publish; `DESIRED_STATE_MISMATCH` is deleted from `apply/execute-run.md` (Step 3a and its table and checklist rows), not moved, because `declined-import.md` Step 4 rewrites the desired state from the branch ID and `resolveTargets` halts `STREAM_NOT_FOUND` on a wrong ID; `.claude/workflow/scripts/run-execute-branch-live.ts` and `.claude/workflow/scripts/fixtures/execute-branch/{apply,declined}` are deleted; stale text that contradicts the shipped shape is corrected: `SK/libraries/spa-tracking.md` destination-tag trigger lines, the "GA4 Configuration tag" message in `analytics-config-contracts.test.ts`, the `analytics-apply-output` description in `SK/verification-gates.json`, the hand-set config-tag comment lines in `dev-build-astro/subroutines/analytics/gtm.md`, the console "published version" line on a `readback-only` run. Decided by the lock's "prove in code that the run worked" and the signposts' simplify reading (each fix removes a stale file, a dead rule or a paid runner, or makes the existing check exact). Rejected: 1b (breaks "adapted only where framework paths differ" and byte identity), 1c (the gate keeps passing failed runs).

2a: record only, with B's fact (main defers `gtm.js`, 73812b9217; no measurement covers the ported triggers on a main-built site; `Link Click - Call Now` exposed, low confidence). Decided by autopilot's rule that work the handed chart does not need stays recorded only. Standing dissent: B wanted a seed filed now.

3a: no change to `exchange`; the exact own-resource check in 1a catches a duplicate whatever caused it. Decided by the lock's copy rule. Standing dissent: C wanted POST retries limited.

#### 2026-11-22 correction after the leaf review (slots/leaves-review-B.md V1-V4, leaves-review-C.md)

A's correction under autopilot, one batch. Supersedes the exact own-resource check in 1a and the reason given for 3a.
- Cut: the exact own-resource content check. R1 `build` deletes every resource whose `notes` equals `SIGNATURE` and creates each wanted one once, so a duplicate needs a retried create after a timeout, and whether Tag Manager refuses a second same-named resource in a workspace is unobserved (B V4). A case for an unreachable state would be a vanity test and the `contentDiff` rewrite could only add false differences on real storage. Recorded in CHART.md `## Off route`; revisit when a stored duplicate is observed. 3a stands as "no change to `exchange`", now because no duplicate has been observed. Standing dissent: C (duplicates invisible to `contentDiff`, retries on POST).
- `outputs.json` removal is the first statement of `runApply`, and the CLI block removes it before `createGoogleClient()`, so a bad-input, schema, `BRANCH_NOT_APPLY` or `OAUTH_REFRESH_FAILED` halt also leaves no old file (B V1).
- The run summary text comes from one exported function of `ApplyOutputs`, used by the console line and `appendApiLog` (whose `- Published version:` line has the same wording), so the readback-only wording is observable without a live run (B V2).
- Step 3a's deletion takes `DESIRED_STATE_UNREADABLE`, its table row and the checklist row "Desired-state guard runs before any credential, token, or API step" with it (B V3).
