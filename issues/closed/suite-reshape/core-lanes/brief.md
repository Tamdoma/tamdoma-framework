# Brief: core-lanes

## What

`framework:verify:core` runs `test:meta-content-coverage` as its own direct member instead of inside the sequential `framework:verify:rest-b` chain. The remaining rest-b members are split into two sequential lanes inside core, balanced by per-member times measured on this leaf's base. The slowest core lane shrinks while every check still runs as often as today with the same verdicts.

Consumes from `capture-share` (blocked-by): its merged storefront evidence sharing, which drops meta-content-coverage from about 420 s to an estimated 150 s (sharing alone; the further spawn saving belongs to chart capture-session) (C). The lane weights must come from a core run on a base that includes it. Today's 45 s captures and 420 s meta no longer exist there.

## Why

Core runs its members in parallel, so its wall time is its slowest member. Today that is rest-b (about 656 s), a chain of 45 members run one after another, and meta-content-coverage is the largest of them. After `capture-share`, rest-b is still the slowest lane at about 6.5 min of merge time. Giving meta its own member and splitting the remnant (about 235 s) into two balanced lanes is estimated to take the merge verify from about 7.7 to about 4.4 min. Meta's own lane (about 150 s) and rest-a (188-193 s in measured green logs) then sit close, so the before and after core runs are compared per member, not by total alone. (C)

## Done-criteria

1. `test:meta-content-coverage` is a direct member of `framework:verify:core` and is no longer reached through any sequential rest lane.
2. The other rest-b members run in two sequential lanes inside core, both named with the `framework:verify:rest` prefix. The lane that holds `test:backlink-promotion-map` keeps the name `framework:verify:rest-b` (B). The lanes are balanced by per-member times from a core run on this leaf's base on this host, and the times used are recorded in the implementation report. `test:emdash-kit` runs before `test:e2e:emdash-kit` in one lane.
3. Every check `framework:verify` runs today still runs, the same number of times, including the existing duplicate `test:backlink-promotion-map` run in cheap and in a rest lane. Inside core, each member is reached from exactly one lane root. The only new script name is the new lane alias. `framework:verify:fast` still runs before core, and no check is retried, skipped or loosened. The playback-proof guard covers the new lane too. (B,C)
4. The core stage's wall time on this host is lower after the change than on this leaf's base. Both runs are recorded in the implementation report with per-member times. A member that fails only under the new layout is moved back or fixed at its isolation cause, never rerun until green.
