# Fork merged: live-repair

Sources: live-repair-A.md, -B.md, -C.md, -D.md. HEAD 048383df93 (B, C: 379f1cc9a5 and 29149a00d2, inspected files unchanged).

## Q1 route

- a (A,B,C,D): the swap command plans the same grouped `dilutor_refresh` on a deployed-baseline entry from one builder extracted from `republish.ts` `republishSite` (republish rule: snapshot against the last completed `09-deploy` output, no live-dist comparison). Cost: amends dilutor-overlap's "deployed route through cadence" sentence and swap-candidate-drain's "deployed-site exclusions are unchanged" for this command only; rebalance stays never-deployed (A,B,C,D). The extracted builder must also not become a third copy beside cadence's `baselineFor` (C).
- b rejected (A,B,C,D): duplicates `loadSwapContext`, selector, drain, tests. c rejected (A,B,C,D): rebuild stays blocked. d rejected (A,B,C,D): network-wide proposal, `UPDATE_CYCLE_OPEN`, `baselineFor` refuses a rebuilt dist.
- Pitfalls: `baseline: 'none'` on a live site breaks the `CycleSite` union, removed by building the deployed variant (A,C); no placeholder hash when `currentSnapshot` is null (C); recency counts the new idea already through `proposal-inputs.ts` `recencyForSite` (D).
- Open: a citing site that is deployed but not live (handed off, archived, tearing down): keep republish's live-only rule and refuse naming it (B).

## Q2 withdrawal

- a (A,B,C,D): record the withdrawal as never-deployed runs do and plan every citing site. While `challenge` stays terminal, a checker-blocked URL cannot pass any build in the network; the withdrawal stops the selector re-offering it and drains pending ideas holding it (B,C,D). Cost: a healthy page is lost to this network for good, and every carrier needs a swap (A,B,C,D); the receipt states it (B).
- b rejected: the opener has no probe (dilutor-swap-baseline item 5), so it cannot tell outcomes apart (B,C,D); leaves carriers to halt one by one (A,D). c rejected: a mode on the one writer whose wrong setting is silent (A,B,C,D).
- Beyond the fork: the recurring volume comes from the audit treating a checker-blocked, already-published link as terminal; a carry for URLs in the deployed snapshot is an N4 question (D U1, A).

## Q3 pre-write checks

- a in full (A,C): every refusal, candidate exhaustion included, before the first write; withdrawal, entries and ideas in one locked write. Cost: amends swap-candidate-drain 1a and its correction that the record survives `PREDEPLOY_NO_CANDIDATES` (A,C); the exhaustion interval lets other openers offer the URL (C).
- a minus exhaustion (D): arguments, binding, and every deployed precondition (live state, snapshot, baseline, placement) before the first write; then withdrawal; exhaustion stays after it as today, so the lock's drain-on-exhaustion holds. Restates 1a as "survives every halt raised after the preconditions pass".
- b under the lock (B): withdrawal first; deployed entries and plans validated before the entries/ideas mutation; a halt names the retained withdrawal and remedy. B rejects full a as reversing the lock.
- c rejected (A,B,C,D): partial success strands carriers behind `verify-network` `withdrawnRows`.
- Pitfalls: same-run subtraction must treat the URL as withdrawn in memory before selection (C); deployed checks re-run inside the locked write (B,C,D); a typo URL is withdrawn today before `PREDEPLOY_URL_NOT_BOUND` (D). One write order for both network kinds, never a mode (C).

## Q4 placement

- a (A,B,C,D): republish placement plus the opener's append-or-create; halt when the open cycle holds a closed or discarded entry for the site, naming the way forward. Keep an existing row's baseline and ideas (B). A non-citing deployed site gets no entry (D).
- b, c rejected (A,B,C,D): `openUpdateCycle` refuses an open cycle; refusing any open cycle blocks republish-then-swap.

## Q5 upgrade resume

- a with `--sites` naming the original targets (A,B,C).
- a with the order corrected (D): `dev-cf-pages-deploy` preflight lets a live site redeploy only with an open entry (`openCycleSite`), so a live upgrade already needs `/satellite-republish` for every target. Order: republish every upgrade target, swap (append), enter at `content-review`, rerun the upgrade; `affectedSites` then covers every target with no `--sites`. `--sites` alone builds sites that cannot deploy. A checked the preflight: confirmed.
- b rejected (A,B,C,D): the pin's site list lives in an `operator_intents` notes string (C); the swap would do republish's job.
- Done-criterion shape: fixture with three live sites and an upgrade pin, one citing a URL the loopback stub answers `challenge`; after the order, the citing page no longer links the URL, the idea is `applied`, every target builds at the pinned version and the comparison runs (B,C,D). The receipt prints the sites the next build targets (C,D).

## Q6 early liveness

- a, as its own leaf (B,C,D): a pre-pass calls the existing check (`runNamedCheck('check-dilutor-liveness', ...)` or the exported function) over every target before the first site write and halts naming every failing URL and site; per-site audit stays the evidence owner; skip `dev_source` (C); collect only the structured liveness halt and propagate anything else (B). Reason: signpost 7a, and each extra blocked URL otherwise costs a full content round (B,C,D). Cost: a second probe of every URL on every build (A,B,C,D). C: the first thing to cut.
- c (A): out of the chart, a second caller for a rare case.
- b rejected (A,B,C,D).
- Not a change to what blocks: same check, same outcomes, earlier (D asks the door to confirm; B: record under N4 only if A reads it as one).

## Q7 name

- a (A,B,C,D): keep the path and `PREDEPLOY_*` codes; rewrite the header, runbook paragraph and `verify-network.ts` deployed remedy to name this command.

## Differences to rebut

1. Q3: full pre-write (A,C) vs exhaustion after withdrawal (D) vs withdrawal-first (B).
2. Q5: `--sites` (A,B,C) vs republish-first order (D).
3. Q6: own leaf (B,C,D) vs out (A).
