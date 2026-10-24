# Brief: rest-lanes

## What

`framework:verify:core`'s sequential rest work runs in four lanes instead of three: rest-a splits in two and `test:variant-parity` moves out of rest-b (C). Today `framework:verify:rest-a` (80 items, 200-209 s in merge logs) is core's slowest member and sets core's wall, while rest-b (145-154 s) and rest-c (126-137 s) finish early. The four lanes are balanced from measured per-member times. The five mocked retry cases in the index-urls runner test stop waiting real seconds between retries.

## Why

A framework merge takes 280-347 s, and core's share is rest-a's sequential chain. Splitting the rest work across four lanes lets core finish near its next-slowest direct member (cf-workers-deploy, 111-115 s). The retry waits are about 13 s of real sleep against a mocked server, proving nothing.

## Done-criteria

1. Core runs four sequential rest lanes, each a direct member of `framework:verify:core` named with the `framework:verify:rest` prefix. rest-a's members are split across two lanes, and `test:variant-parity` is no longer in rest-b (C). The lanes are balanced by per-member times from a core run on this leaf's base on this host, and the times used are recorded in the implementation report. By those base times, no move of one item, or of the ordered emdash-kit pair as one item, from the slowest planned lane to another lane lowers the slowest planned lane's total (A, C final F1). `test:emdash-kit` runs before `test:e2e:emdash-kit` in one lane. The lane that holds `test:backlink-promotion-map` keeps the name `framework:verify:rest-b`.
2. Every check `framework:verify` runs today still runs, the same number of times. Inside core, each member is reached from exactly one lane root. The only new script name is the new lane alias. `framework:verify:fast` still runs before core. No check is retried, skipped or loosened, and a failing member in any lane still shows its failure and makes core exit non-zero. The playback-proof guard covers the new lane too.
3. The index-urls runner's mocked retry scenarios keep their retry behavior and results without waiting real backoff time, and the minute-reset scenario keeps its behavior (B). The file's wall time on this host, before and after, is recorded in the implementation report.
4. The core stage's wall time on this host is lower after the change than on this leaf's base. Both runs are recorded in the implementation report with per-member times. A member that fails only under the new layout is moved back or fixed at its isolation cause, never rerun until green.

## Repair scope

A red seen only under the new layout is diagnosed for its cause, and the cause is fixed where it lives. That may be a core member's own code or tests, when it shares scratch, order or checkout state with a member it now runs beside. Such a fix changes no locked decision, adds no feature and changes no acceptance rule. Each one gets a fail-first reproduction in the owning code's own tests, and every changed stage and its consumers rerun. The before-and-after measurements in the criteria are taken on the final repaired head. When a cause cannot be fixed within those limits, the leaf stops `failed` and names the cause, the member and the evidence. (A,B,C)
