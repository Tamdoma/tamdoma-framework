# Map A: framework-systemic-wins

Single slot. Written 2026-11-09 after the signposts answers. Evidence marked (A) was read or run by the door. Evidence marked (agent) came from a read-only fact agent and is not rechecked unless it also carries (A).

## The shared shape

Most repeat reports share one shape. The fix lands where the failure showed, not where it is produced. Each such fix adds a rule, field, check or tolerated old shape. Those piles only grow, and a bigger pile produces the next failure. Nothing drains them.

Piles observed: about 46 refusal reasons in recheck-completion.ts (agent), 3 hand-listed repeat checks in verify-network.ts (agent), about 190 verify scripts (A, package.json:181-186, :226), 45 frozen renderer versions (agent), 11 verify-speed charts since 2026-10-03 (A, issues/chart).

## Candidates, ranked by signpost 1a

### W1 One lock and one growing file decide every dispatch

- Class: a dispatched skill never closes. Chain A, 8 issues (#466, #513, #522, #533, #534, #545, #563, #567). Top fix hot spot in 60 days: hook-state-tracking.ts 46, skill-completion.ts 22, hook-state-core.ts 21, advance-phase.ts 19, recheck-completion.ts 16 (A).
- Mechanism (A): all hook state is one file, `.spec/orchestrator/.hook-state.json` (hook-state-core.ts:691-693). Every change reads, edits and rewrites the whole file under one lock file with a 5,000 ms limit (:711, :751-785). On timeout the change throws and is not saved (:1027-1029). The file here is 4,424,804 bytes, 4.1 MB of it `agent_lifecycle`. A consumer file holds 122,913 bytes for 3 dispatches (Stopsol).
- Loop: longer run, bigger file, slower rewrite, more lock timeouts, lost event, dispatch cannot close, new recovery rule, more states.
- Recovery today: recheck-completion.ts, 970 lines, rebuilds the outcome from transcripts (header :1-54, A) with about 46 refusal or unresolved reasons (agent).
- Change: each hook writes its event as its own small file, so there is no shared lock and nothing to lose. One function computes a dispatch's outcome from those events and the worker's log, and can run at any time. Rules that exist only to recover lost writes are deleted.
- Open: which recovery rules exist for lost writes and which for other causes (session restart, killed child, open background shell). Hook time per tool call is unmeasured.

### W2 Sameness across a network is fixed one field at a time

- Class: sites in one network repeat something. Chains B and C, 15 issues (#328, #398, #504, #526, #528, #529, #530, #536, #537, #539, #542, #544, #558, #561, #564).
- Two shapes: a pool smaller than the number of sites (3 about slugs for 10 sites in #537, 2 slugs in #564, 4 providers across 11 lists in #558), found only on a real 10-site network. And a repeat check that compares a hand list of fields: sentences, headings, chrome (verify-network.ts:1738, :1776, :984, agent).
- Change: one helper that hands out distinct values across a network and refuses at plan time when the pool is too small. And a repeat check that reads every visible text slot of the rendered sites and fails any repeat that is not on a short shared-on-purpose list.
- Open: how long the shared-on-purpose list must be (nav labels, legal text). Whether the fixture network can run at 10 sites inside the gate.

### W4 A rule is stated in the writer's instructions and again in the checker

- Class: the checker refuses valid writer output, or the writer follows a rule the checker does not hold. Chain D (#440, #549, #554, #559, #566), #572, open #584. Lessons 2026-09-29, 2026-11-05, 2026-11-06.
- Cost: each mismatch is a paid repair round. One plant ran 10 repair rounds (LESSONS.md:3).
- Change: the checker's rule table is the only definition, and writer and repair briefs are generated from it. One projection for prep and repair briefs landed last week (repair-brief-projection).
- Open: a real inventory of duplicated rules. The agent's four pairs are low confidence.

### W3 Old networks need every new fix taught to each reader

- Class: a network planned before a fix cannot receive it. Chain E, 6 issues (#523, #524, #543, #546, #547, #574). Recorded plan values are locked by PLAN_DRIFT (network-plan.ts:322-331, agent; LESSONS.md:268).
- Pile: 45 renderer version folders, 41.5 MB (agent).
- Change: one plan upgrade step that rewrites an old recorded plan to the current shape, in one place, instead of each reader tolerating each old shape.
- Open: signpost 6 is unanswered. Under 6a this candidate is off route.

### W5 Verify reds that cannot be named

- Evidence (A): `akrogon flaky` lists 12 verify failures with no test name, 35 with the log gone and 2 unnamed. One verify run takes 4m27s and a red run is rerun (discard-audit-stamp, `akrogon timing`). Verify speed was charted 11 times since 2026-10-03 and the run sits near its floor of about 4 minutes (merge-verify-time).
- Loop: a red that names nothing cannot be fixed, so it taxes every merge again.
- Change: every red verify run names the script and test that failed. Named flakes are then fixed at their wait, as parity-settle-wait did.
- Open: whether the missing names come from run-verify-stages.ts or from akrogon's parser. The wait for the merge turn is in akrogon.

### W6 Every batch worker gets the whole library list

- Mechanism (A): a batch run prints `batch.libraries` whole, while a non-batch run prints only the libraries of its selected subroutines (context-build.ts:259-273).
- Size: 84,229 bytes for dev-assemble-batch on an earlier agent run, not re-measured (agent). Up to 10 workers per wave (meta-batch-slot-1..10).
- Change: pick a batch's libraries by the unit types it carries, as the non-batch path does. Measure, from existing worker transcripts, how much of a worker's first call is read from cache.
- Open: which unit types need which libraries. Whether shared text is cached across workers at all.

## Not yet wins

- Recorders are four large one-off scripts with 18 to 35 fix commits each. Only headers were read (agent).
- Repo weight: 37,254 tracked files, 142 MB of hook test fixtures (agent), 41.5 MB of frozen renderers.
- Orchestrator runbooks total 235 KB (agent). Which ones load in a normal run is unchecked.
- #506 was closed without a code change and returned as #582. That is lifecycle process, outside this repo.

## Earlier decisions that stand

- Full verify at every merge, no test selector (verify-gate 2c, verify-speed round 3 1a).
- Flaky tests are fixed or folded, never rerun or quarantined (verify-revisit cut rules).
- Wave scheduling of core measured below the bar (verify-core-waves, closed 2026-10-26).
