# Intake: unnamed-verify-reds

## Scope

Every red verify run must name what failed, so flaky tests can be fixed. The flaky list is this chart's intake. One of six charts split from the 2026-11-09 session map in issues/chart/framework-systemic-wins.

## Provenance

- Operator: 2026-11-09 door pane t3k, `/chart-issues` note
- Operator: 2026-11-09 door pane t3k, mid-turn scope correction
- Operator: 2026-11-10 door pane t3k, split answer
- Operator: 2026-11-11 door pane t3k, autopilot switch-on and the no-new-issues instruction
- Command: `akrogon flaky` 2026-11-11T14:57Z, the intake the operator confirmed with 1a in the split round (2026-11-10)

## Source: operator 2026-11-09 note

I need you to go through the framework, and find me some wins that will resolve the systemic issues from the past week that we've had and had to fix. Check the merges, and see if there's an underlying issue somewhere. Think about the problem as a systems thinker (feedback loops, reinforcing, balancing, stock and flow analysis). Is there something we can change or fix to make the framework more elegant, faster, more efficient (tokens, speed) without removing the core functionality or by making the functionality even better?

## Source: operator 2026-11-09 scope correction

In fact, you don't even have to look at the past weeks merges, look at the entire framework, and check if you can suggest something.

## Source: operator 2026-11-10 split answer

1a, 2b, 3 - this repo only. Seed the issue into akrogon if needed

## Source: operator 2026-11-11 autopilot switch-on

"1a | 2a | 3b | From now on, do these on autopilot."

Sent while the door was recording that answer: "Don't pull any new issues, finish these first."

A's reading, not operator words: "these" is the rest of this session's chart list in its recorded order (in-flight-plan-upgrade, unnamed-verify-reds, batch-library-selection, humanizer-occurrence-count, directions-duplicate-site, review-metadata-suffix, framework-check-review, topic-theme-fit). The first three picks answer the replan-contract round of in-flight-plan-upgrade and stay the operator's. Nothing new is imported this session.

## Source: akrogon flaky 2026-11-11T14:57Z

Output of `akrogon flaky` run by the door at the registered root on chart entry, verbatim. Columns: count, last seen, check, test.

```text
12 2026-11-09T00:24:21.359Z verify (no test name)
1 2026-11-08T19:21:05.223Z verify assemble parity (criterion 4) > assembled pages and evidence drafts are byte-identical to the pre-extraction assembler
2 2026-11-08T18:16:28.408Z verify image evidence records size, srcset choice, lazy state, bytes and remote flags
2 2026-11-08T18:16:28.408Z verify scroll-0 evidence is identical with and without card measurement
4 2026-11-08T18:16:28.408Z verify font gate at the browser boundary > a loaded fallback font with no visible text use refuses
2 2026-11-08T18:16:28.408Z verify font gate at the browser boundary > a loaded font missing every visible glyph assigned to it refuses
2 2026-11-05T11:56:40.547Z verify capture waits for a fetch chained off a delayed response at both widths
1 2026-11-05T09:27:13.052Z verify capture fails its settle bound naming route, width and a load-blocking request
1 2026-11-04T15:50:25.923Z verify F5: operator redesign supersedes the exhausted review request in a new cycle
1 2026-11-03T14:43:22.953Z verify autoplay rejection records the reason instead of passing the toggle proof
2 2026-11-03T01:11:56.608Z verify (unnamed)
1 2026-11-02T22:53:39.082Z verify capture enforces its settle bound while a load handler blocks page tasks
9 2026-11-02T19:32:00.228Z verify capture waits for the current document load after a previous document loads during goto
2 2026-10-29T18:37:34.620Z verify capture-verify.ts --case record keeps failure evidence at caller and default holders
1 2026-10-29T11:15:17.305Z verify recapture checks changed package fonts even when a recording trio exists
3 2026-10-29T10:26:02.531Z verify font gate at the browser boundary > a valid font the pages use passes the gate
2 2026-10-29T10:26:02.531Z verify font gate at the browser boundary > corrupt font bytes with a matching manifest sha refuse
1 2026-10-29T10:26:02.531Z verify font gate at the browser boundary > a valid font face the page text never uses refuses
1 2026-10-28T11:16:17.052Z verify join prep keeps wrangler.jsonc and hub fields byte-identical and records the candidate
1 2026-10-28T08:38:32.469Z verify join prep records an unbuilt liveness route as notBuilt
1 2026-10-28T01:13:49.179Z verify root-state-guard > process-group SIGTERM prints the stage line and re-raises the signal
35 2026-10-26T20:04:06.595Z verify (log gone)
1 2026-10-14T17:49:23.309Z cheap (log gone)
```

## Agent findings

Candidate W5 of the session map, copied 2026-11-10 from issues/chart/framework-systemic-wins/slots/map-A.md. Evidence marked (A) was read or run by the door. Evidence marked (agent) came from a read-only fact agent and is not rechecked.

- Evidence (A): `akrogon flaky` lists 12 verify failures with no test name, 35 with the log gone and 2 unnamed. One verify run takes 4m27s and a red run is rerun (discard-audit-stamp, `akrogon timing`). Verify speed was charted 11 times since 2026-10-03 and the run sits near its floor of about 4 minutes (merge-verify-time).
- Loop: a red that names nothing cannot be fixed, so it taxes every merge again.
- Change: every red verify run names the script and test that failed. Named flakes are then fixed at their wait, as parity-settle-wait did.
- Open: whether the missing names come from run-verify-stages.ts or from akrogon's parser. The wait for the merge turn is in akrogon.
