# Rebuttal C, drain 2026-09-28b

No disagreements with the verdicts. The merged citations I had not inspected check out: `git-executor.ts:158-161` skips commits on main, `:178` falls back to every eligible file, `:203-204` fakes the phase index from the commit count, `git-messages.ts:118,144` appends a co-author, `run-fixture-network.ts:806` arms the v2 gate by hand, and `remove-legacy-route/implementation/brief-6.md:56-58` keeps the runbook pin. I drop my "retired" on #93 for X6's residual.

One recommendation I flip. Question 3 (X5, #102): I now lean 3a, not my 3b. Deriving all-noindex from the built pages (no `sitemap*.xml` in dist and a robots noindex meta on every HTML page) needs no new input and cannot disagree with what ships. The intent file adds a second source that `deploy-core.ts` would have to reconcile with dist.
