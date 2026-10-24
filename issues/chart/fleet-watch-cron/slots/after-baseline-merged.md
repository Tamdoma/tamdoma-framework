# Merged notes: after-baseline

## Q1 options

- Wait on the reporter's failing-deploy settings, no leaf, #300 stays open (A,B). Reason: two live runs (2026-10-02, 2026-10-20) fired cron and delivered alerts with the blamed exports; non-reproduction bounds the claim but does not explain the reporter's incident. Cost: report stays open; reporter keeps the local patch and its `framework:update` conflict.
- Close #300 as not reproduced (rejected A,B): discards a possibly real environment-dependent failure; closing is not a delivery or duplicate and is the operator's outward act.
- Hand off the default-only `worker.ts` change anyway (rejected A,B): no causal benefit shown; a redeploy plus propagation delay explains the reporter's improvement equally; adds a module and review cost.

## Evidence

- Baseline 2026-10-20: `_alerts/sent/c5-baseline-20261020T055415Z.json` ok:true with message id at 06:10:31Z, queued key 404, no manual invocation, `workers_dev: false` (A,B).
- `WatchEnv` is a type export, erased at bundle; runtime exports are `buildSend`, `runWatch` (B).
- Installer poll counts requests only; scheduled provenance needs `workersInvocationsScheduled` (A,B). Empty at 06:12Z (dataset lag), reread pending (A,B).

## Pitfalls and removals

- Non-reproduction read as disproof: record tested revision and environment; keep #300 open (A,B).
- Crediting the refactor for a redeploy effect: any later comparison holds date, flags, bindings and tooling constant and records scheduled events (A,B).
- Proof incomplete without scheduled-event provenance: finish the reread and tie it to the deploy window, or state the limit (A,B).
- Probe resources left running while waiting: run the granted cleanup with authenticated 404 reads now (A,B).

## Open questions

- What the reporter is asked: compatibility date and flags, wrangler version, deployment/version id, cron config and event history in UTC, and whether both entry shapes were compared after propagation (A,B).
- Who posts it: the operator; A drafts the comment (A). B: operator decides whether to keep or close administratively if no evidence comes (B).

## Differences

None material.
