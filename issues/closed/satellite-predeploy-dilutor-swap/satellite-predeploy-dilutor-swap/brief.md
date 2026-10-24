# Brief: satellite-predeploy-dilutor-swap

## What

One opener script, in an existing satellite skill, takes `network_id` and a failed dilutor URL and opens a pre-deploy update cycle through `openUpdateCycle()` inside the ledger lock:

- one cycle entry for every never-deployed site, with a pending `dilutor_refresh` idea on each site whose pages cite the URL and empty `ideas` on the rest, so `affectedSites()` still returns every site awaiting first deploy;
- each entry carries a typed "no deployed baseline" form, never a placeholder hash;
- each idea's `candidate_urls` is the intersection of the eligible URLs (`dilutor-eligibility.json`, checked with `assertFitCurrent()`) over every page of that site citing the URL, minus the failed URL and URLs already cited on any of those pages;
- run again for another URL while that cycle is open, it appends ideas to the open entries.

The operator then re-enters with `--at content-review`. The existing choice unit, swap repair and finalize replay do the swap, and each entry closes at that site's first deploy through the existing deploy finish path. Rejecting such a site at the human gate halts it instead of attempting a discard. (A,B) The runbook and the liveness check's halt guidance name the opener for never-deployed networks.

## Why

Tamdoma/tamdoma-framework#362: a dilutor cited on finalized content started returning 403 before deploy, and network-build halts `DILUTOR_LIVENESS_UNVERIFIED` for every citing site. The only swap mechanism opens through publish cadence, which needs a completed deploy and a deployed snapshot. The pre-deploy network had no supported repair besides hand-editing frozen content on every citing site.

## Done-criteria

1. On a never-deployed network of three sites where the failed URL is cited on pages of two sites, the opener writes one open cycle with an entry for all three sites: each citing site holds one pending `dilutor_refresh` idea whose `candidate_urls` follow the intersection rule above, the third holds no ideas, every entry carries the no-baseline form, and no drip bookkeeping changes. `affectedSites()` then returns all three sites.
2. When a citing site's candidate set is empty, the opener halts naming the site and URL, and the ledger is byte-identical.
3. Run for a second URL while that cycle is open, the opener appends the new ideas to the open entries, and the first idea and its outcome are unchanged.
4. A one-page swap run in the real order (the choice file judged on the old body, then the swap repair rewriting that body's link), through the steps a `--at content-review` re-entry runs, ends with the page's `dilutors.json` entry swapped, the ledger outcome `applied` with the chosen URL and the page slug, no body link to the failed URL, and content-verify passing with no repair items, with the assembled evidence and weave manifest bound to the rewritten body. (A,B)
5. Deploying a never-deployed site whose open entry has the no-baseline form takes the normal deploy path, never the hash-identical shortcut, and closes that entry as deployed; a stored cycle in today's deployed-baseline form still reads and behaves as on the base.
6. Rejecting a never-deployed site with an open no-baseline entry at the human gate records its halt reason and resolves the gate with the existing pre-deploy rejection behavior, without attempting snapshot restoration or recording that site for discard; a deployed-baseline entry keeps today's discard. (A,B)
