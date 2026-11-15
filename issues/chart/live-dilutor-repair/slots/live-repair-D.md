# Fork notes D: live-repair

Slot D, blind. Framework HEAD 048383df93, 2026-11-13. Read-only. Paths are under `.claude/`. Evidence tiers: T1 inspected code at HEAD, T2 real outside reply recorded today, T3 closed-chart record, T4 model knowledge.

Shared evidence, cited by code below:

- E1 (T1) `skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts` `main`: the withdrawal is written before `loadSwapContext`. New ideas are planned over `ctx.neverDeployed` only. The `PREDEPLOY_URL_NOT_BOUND` halt runs after the withdrawal write.
- E2 (T1) `skills/write-satellite-content/scripts/dilutor-opener.ts` `recordSwapIdeas`: one locked write, append into the last open cycle or create a cycle, entries always `baseline: 'none'`, loops over `ctx.neverDeployed`.
- E3 (T1) `skills/admin-satellite-republish/scripts/republish.ts` `republishSite`: builds a deployed-baseline entry from `currentSnapshot`, halts `REPUBLISH_BASELINE_MISSING`, `REPUBLISH_BASELINE_MISMATCH`, `REPUBLISH_CYCLE_BUSY`, adds to any open cycle or opens a new one. A cycle may already mix `none` and deployed entries this way.
- E4 (T1) `skills/write-satellite-content/scripts/verify-network.ts` `withdrawnRows` and `main`: every site's pages are scanned against the withdrawal list, deployed peers included. An uncovered hit halts `VERIFY_WITHDRAWN_DILUTOR_LINK`, naming "publish cadence" for a deployed site.
- E5 (T1) `skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts` `main`: throws `UPDATE_CYCLE_OPEN` when the last cycle has an open site. `cycleIdeas` writes `dilutor_refresh` ideas on deployed-baseline entries, so the content lane already runs that shape.
- E6 (T1) `skills/test-audit-satellite-network/scripts/audit-core.ts` `checkDilutorLiveness`: any `challenge` or `unverified` row halts. It reads only the site's `04-content/dilutors.json`.
- E7 (T1) `skills/dev-cf-pages-deploy/subroutines/validation/preflight/index.ts`: a live site may deploy only when `openCycleSite` is not null. `workspaces/seo/satellite-network/lib/update-cycle.ts` `affectedSites`: all config sites when no cycle exists, open-entry sites only once one does.
- E8 (T1) `skills/dev-render-satellite/scripts/render-sites.ts` `renderSites`: pre-passes before the first site write already exist (text gate, favicon plan, assignments) and record through `recordPrepassFailure`. The site loop breaks on the first audit failure.
- E9 (T2) 2026-11-13T22:12:39Z, this host, Bun 1.4.4, the audit's request shape with no headers: `https://jaxpubliclibrary.org/about-library` answered 403 with `cf-mitigated: challenge`. `curl` got 200 for the same URL in the same minute. Limit: one host, one IP, one time.
- E10 (T3) `issues/chart/swap-candidate-drain/forks/withdrawn-urls.md` Taken 1a, 3a and corrections. `issues/chart/dilutor-liveness/forks/liveness-agreement.md` Taken Q4. `issues/chart/satellite-frozen-content-repair/forks/dilutor-swap-baseline.md` Taken items 2 and 5.

## Q1 Route

- Pick: a. The existing command plans the same grouped idea on a deployed-baseline entry built by the function `republishSite` uses. Reason: only the opener excludes deployed sites (E2). The content lane, finalize and deploy already run this idea shape on deployed entries (E5). One opener, one entry builder. Cost: the entry builder moves out of `republish.ts` into a shared function, and `loadSwapContext` consumers stop assuming `neverDeployed`.
- Rejected b: a second command duplicates grouping, selection, drain and the tests. Rejected c: leaves no narrow repair and keeps the dead end in E4 plus E5. Rejected d: cadence refuses an open cycle (E5), checks candidates against citations not per-page fit, and requires every processed site in the proposal. The never-deployed scope was the size of #362, not a decision against deployed sites (E10, dilutor-swap-baseline item 2).
- Evidence: E2, E3, E5 (T1). E10 (T3).
- Pitfalls: a live page changes outside cadence pacing. Removed by: `recencyForSite` in `proposal-inputs.ts` reads every ledger cycle, so the idea counts toward cadence recency with no new record, and the normal walk still passes the human gate. The deployed route in the dilutor-overlap lock is about overlap repair, so rebalance must stay never-deployed. Removed by: changing only the failed-URL command.
- Unasked: none here. See the end.

## Q2 Withdrawal on a deployed network

- Pick: a. Record the withdrawal exactly as never-deployed runs do. Reason: while `challenge` is terminal (liveness lock Q4, E6), a checker-blocked URL cannot pass any build of any site in this network. The withdrawal states that fact once, plans every citing site, and stops the selector offering the URL as a replacement elsewhere. Without it a plan-only swap can hand the same blocked URL to another idea, and the other carriers (up to 3 sites) halt later one by one. Cost: a live, correct source is lost to this network for good, even if the host lifts the challenge next week (E9 shows the page itself is fine).
- Rejected b: the command has no probe (dilutor-swap-baseline item 5), so it cannot know the outcome. It would need the caller to say, which is c. Rejected c: a mode flag on the one writer makes two behaviors and a second kind of "failed URL" that eligibility, drain and verify do not know. It weakens "one record decides" (withdrawn-urls 1a).
- Weighing: the lock makes the withdrawal permanent because the URL is dead. For a blocked-but-live URL the permanence costs one source per network. That cost is small next to an unrecorded exclusion that every reader would have to learn. The cost becomes large only in volume: every host that starts challenging Bun forces a swap, a content rerun and a gate. That volume is removed by the unasked question U1 below, not by weakening the record.
- Evidence: E1, E4, E6 (T1). E9 (T2). E10 (T3).
- Pitfalls: the operator withdraws a URL, then wishes to undo it. No undo exists. Removed by: Q3 a, so a refused run writes nothing, and the receipt naming every site that will be planned. A typo URL is withdrawn today before `PREDEPLOY_URL_NOT_BOUND` fires (E1). Removed by: Q3 a.

## Q3 Checks before the first write

- Pick: a, with one clause cut. Before any write the command checks arguments, that the URL is bound or cited, and every deployed precondition for every citing deployed site (snapshot present, baseline matches the last deploy, cycle placement allowed). Then it writes the withdrawal, then entries and ideas. The clause "every citing site can be planned" stays after the withdrawal, as today. Reason for the cut: withdrawn-urls correction 1a and 3a require the withdrawal to survive `PREDEPLOY_NO_CANDIDATES`, because the same run drains tainted pending ideas and persists that drain. Moving exhaustion ahead of the write reopens that lock. Reason for the rest: these refusals are knowable from read-only state, and a permanent record should not be the side effect of a refused run. Cost: the citing-site and snapshot reads run once before the write and the context loads after it. A restatement of lock 1a: "survives every halt raised after the preconditions pass".
- Rejected b: a refused run leaves a permanent network-wide record. For a blocked-but-live URL that is real harm, since verify then halts on every carrier (E4). Rejected c: `not_covered` is how today's run exits 0 while leaving deployed carriers linked to a withdrawn URL. That is the reported defect.
- Evidence: E1, E3, E4 (T1). E10 (T3).
- Pitfalls: the pre-check and the locked write disagree after a concurrent ledger change. Removed by: the entry builder re-checking inside the lock, as `republishSite` does (E3). The exhaustion halt on a deployed site leaves a withdrawal with no idea. Removed by: the verify remedy text naming the swap command for deployed rows too, so the loop "widen fit, rerun" works as it does before deploy.

## Q4 Entry placement

- Pick: a. Append into the site's open entry. Otherwise add a deployed-baseline entry to the open cycle, or open a new cycle when the last one is closed. Halt when the open cycle already closed this site's entry. Reason: this is `republishSite`'s placement rule and `recordSwapIdeas`'s append-or-create rule (E2, E3). No new rule. Cost: `recordSwapIdeas` handles two entry kinds.
- Rejected b: `openUpdateCycle` halts `UPDATE_CYCLE_OPEN` when a cycle is open, and the reported network is mid-upgrade with one open. Rejected c: same reason, it refuses the reported case.
- Evidence: E2, E3 (T1).
- Pitfalls: in create mode on a mixed network, never-deployed sites all get entries and only citing deployed sites do. Removed by: stating it in the receipt. A site closed in the open cycle halts. Removed by: the halt naming the way forward (finish or discard the open sites, then rerun), checked before the write under Q3.
- Unasked: does a deployed site that cites nothing get an entry? My answer: no. It needs no change, and an idle entry would force a redeploy.

## Q5 Resuming the upgrade

- Pick: a, with the order corrected. A live site can deploy only with an open cycle entry (E7, preflight). So an upgrade of a live network already needs `/satellite-republish` for every target. The stated order is: republish every upgrade target, run the swap (append mode), enter at `content-review`, rerun the upgrade. `affectedSites` then returns the full target set and `--sites` is not needed. Naming targets with `--sites` alone builds sites that cannot deploy. Cost: runbook text and a receipt line. No code.
- Rejected b: the swap would read the upgrade pin and open entries for sites it does not repair. Two concerns in one command. Rejected c: the narrowing in E7 is silent, 1 site builds instead of 15.
- Done-criterion would observe, on a fixture network with at least three live sites, a pending upgrade pin, and one site citing a URL the loopback liveness stub answers as `challenge`: after republish and swap, `affectedSites` equals the pin's `site_ids`; after the `content-review` walk, the citing page no longer links the URL, `dilutors.json` holds the replacement and the idea's outcome is `applied`; the rerun of `renderSites` with the pin returns one receipt per pin member at `to_version`, and the network comparison status is not `not_run`.
- Evidence: E7 (T1). The reported network's cycle state is unverified, since the consumer repo is not on this machine.
- Pitfalls: a network upgraded with no cycle in the ledger (all sites built by default) gets narrowed by the swap's new cycle. Removed by: the receipt printing the sites that will build next and the republish step in the order.

## Q6 Learning every failure before rendering

- Pick: a, as its own leaf in this chart. Reason it belongs: the swap takes one URL per run. Without the full list the repair loops: build, halt on URL 1, swap, content rerun, build, halt on URL 2 on a later site. Each loop costs a content walk and a partial build. Signpost 7a asks for outside prerequisites at the first cheap point with the same code, and 1a ranks late stops. Under "do more with less" it adds one caller and no new rule: the pre-pass pattern and its failure record exist (E8), and the check is already callable per site (`runNamedCheck`). Cost: each URL is fetched twice per build, about 60 extra GETs on 15 sites.
- Rejected b: renders and audits sites that cannot ship this run, and writes failed entries for them. Rejected c: one failure per run, after renders and Lighthouse. The report shows three runs lost that way.
- Evidence: E6, E8 (T1). Intake r12 to r14.
- Pitfalls: the pre-pass grows its own outcome rules. Removed by: calling the same function and adding none. A host passes the pre-pass and challenges the per-site check. Removed by nothing; the per-site halt stays terminal and correct. It changes when a block happens, not what blocks, but the door should confirm that reading against N4.
- No dependency on the swap leaf. Different files.

## Q7 Name

- Pick: a. Keep `predeploy-dilutor-swap.ts`, fix its header, the runbook paragraph and the verify remedy text. Reason: the path is what the operator types and what verify prints. Signpost 3a sends the removal of an operator-typed entry to the needs sheet. The halt codes `PREDEPLOY_*` (three codes) and the cycle name stay either way, so a file rename is half a rename. 12 files outside `issues/` reference the name. Cost: a name that says "predeploy" on a command that also serves live sites.
- Rejected b: churn across 12 files and consumer habits for no behavior change, plus an N4-style operator row.
- Evidence: `git grep` at HEAD, 2026-11-13 (T1).
- Pitfalls: an operator skips the command on a live network because of its name. Removed by: verify's remedy naming the exact command for deployed rows.

## Questions the fork does not ask

- U1 Should a `challenge` or `unverified` answer on a URL the live site already publishes block a rebuild at all? E9 shows the answer says nothing about the page. A carry limited to URLs in the deployed snapshot's `dilutors.json`, with new URLs and `dead` still terminal, removes the recurring class and would have unblocked #624 with no content change. It partly reopens liveness lock Q4 and changes what blocks, so it is an operator row (N4). I recommend asking it. Without it, Q1 to Q5 give a repair, and the repair gets used every time a host starts challenging Bun.
- U2 Should the remedy text in `verify-network.ts` for deployed rows change in the same leaf as Q1? Yes. Left as "publish cadence" it sends the operator to a refusal (E4, E5).
- U3 Is `00-network/dilutor-eligibility.json` current on a live network after cadence appended pages? `assertFitCurrent` halts `PLAN_FIT_STALE`, and its remedy is a model-judged step. The leaf should name that way forward.
