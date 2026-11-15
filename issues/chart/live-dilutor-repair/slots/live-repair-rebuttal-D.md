# Rebuttal D: live-repair

Disagreements only. Paths are under `.claude/`. HEAD 048383df93.

1. Q3, against full a (A,C). I keep "a minus exhaustion". Moving exhaustion before the write drops the drain the lock exists for. `dilutor-opener.ts` `recordSwapIdeas` persists drained pending ideas in the same write and only then reports `unreplanned`. With no write on exhaustion, pending ideas keep the dead URL in `candidate_urls`, and a choice unit in the next `content-review` can pick it. C's own cost line says this. `test/predeploy-dilutor-swap.test.ts` asserts one withdrawal entry after `PREDEPLOY_NO_CANDIDATES`. Record: `issues/chart/swap-candidate-drain/forks/withdrawn-urls.md` corrections 1a and 3a.

2. Q3, against b (B). Withdrawal-first makes a refused run permanent. `predeploy-dilutor-swap.ts` `main` writes the withdrawal before `PREDEPLOY_URL_NOT_BOUND`, so a typo is recorded today, and no code removes an entry. A deployed precondition refusal would do the same to a live, correct URL. These checks need only read-only state, so they cost nothing to run first. The lock's reason (drain on exhaustion) does not cover them.

3. Q5, against `--sites` (A,B,C). `--sites` does not carry the upgrade to a live site. `skills/dev-cf-pages-deploy/subroutines/validation/preflight/index.ts` halts `LEDGER_STATE_CONTRACT_VIOLATION` for a live site with no open entry, and `run-network.ts` takes its candidates from `affectedSites`. A site built through `--sites` without an entry cannot deploy. The order must put `/satellite-republish` for every target first. A confirmed the preflight. The done-criterion should also observe that `affectedSites` equals the pin's `site_ids` after the swap, since that is what the deploy step reads.

4. Q6, against c (A). I keep the own leaf. "Rare" is not shown. The intake has three lost runs in one day on one host, and the host flipped within 24 hours. The swap takes one URL per run, so each further blocked URL found late costs a content walk and a partial build. The pre-pass pattern and its failure record already exist in `render-sites.ts` (`recordPrepassFailure`). I accept C's order: it is the first leaf to cut.

5. Q1 Open item, against "refuse naming it" (B) as written. It creates a dead end. `verify-network.ts` `main` builds `peerIds` from every ledger site with no state filter, and `withdrawnRows` scans them all. `republish.ts` `assertRepublishable` accepts only `live`. So one handed-off or archived carrier either refuses the whole swap (under Q3 pre-checks, the live carriers can never be repaired) or leaves a withdrawal that halts verify forever with no remedy. The fork needs a decision here. My pick: a carrier the network can no longer change is not planned, is listed in the receipt, and `withdrawnRows` skips it. That removes a block with no remedy, so it is an N4 row.

6. Attribution, Q3 line for D: "live state" in the precondition list is B's addition, not in my notes. I agree with it.
