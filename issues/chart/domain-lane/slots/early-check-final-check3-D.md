# Focused check 3, early-check, round 1, slot D

Defects only. Read 2026-11-12 at HEAD bb97317f0b. "Agent" marks a quote from my reader agent that I did not open myself. "Grep" marks a line I confirmed by search.

- D1 (X1 against another line of the shape, missing step). X1 drops the plan call because "a taken name found at plan has no supported rename step on an existing ledger ... a halt with no way forward". The same paragraph then says the script entry covers "networks already past phase 1, a rerun before the gate". Every one of those runs is on an existing ledger, so a taken name found there has the same missing exit: init returns early on an existing ledger (`init.ts:191-225`, agent), and Q3 names only the init step ("edit config `preferred_name`, rerun init"). The shape must say what the operator does after a script-entry stop for a taken name on an existing ledger. If no supported step exists at HEAD, say so in the halt text and record the gap, so the leaf does not print the init step where it cannot work. A missing-token stop is fine, since its step (add the token, rerun) works anywhere.

- D2 (X2 against X2, small). The launch line is to be added to `shutdown.md`, yet teardown is declared out of scope. `shutdown.md` says it is script-entry only and that the teardown is its producer (`dev-cf-pages-deploy/subroutines/phases/shutdown.md:20`, grep), and the real start is a spawn of `run-per-site.ts` from `teardown-core.ts:260,757,899` (agent). Editing the markdown line changes no run, and the text would then show a launch line the spawner does not use. Drop `shutdown.md` from the list, or leave it with the teardown items as recorded out of scope.

No defect found in X3.
