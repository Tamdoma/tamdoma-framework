# An error naming a log path inside throwaway scratch is dead evidence

## Case

emdash-offer-production-hub hit two `astro dev` start-deadline flakes (parallel and serial validation runs). The thrown error ended with `see /tmp/akr-run/run-…/fixture-…/.astro/dev.log`, but the harness deletes the whole scratch root on failure, so the log was already gone when the failure was inspected — both times the cause of a 240 s hang was unrecoverable, and the flake class stayed unrooted through hours of repro attempts that never recurred.

## Evidence

`check-final-parallel-green-1796133351544-394728.log` and `check-final2-serial-3-1796135657160-928602.log` in the emdash-offer-production-hub leaf: the referenced dev.log paths did not exist at inspection time. After `startLocalEmDash`/`startProductionEmDash` were changed to embed the log tail in the error message, validation went green three serial runs plus one parallel.

## Learning

When a failure path deletes or lets the caller delete the directory a diagnostic path points into, the error text must carry the diagnostic content itself (a bounded tail), not only the path. This applies to every harness that cleans up scratch in the same breath as reporting a failure.
