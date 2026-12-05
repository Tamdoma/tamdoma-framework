# bun -t joins describe and test names with a space, not " > "

Case: emdash-test-audit audit workers (T2-U6) needed to re-run individual generated cases inside loops (endSuite targets, test.each rows). First plant attempts filtered with `bun test -t 'describe > test'` and matched zero tests, producing a misleading all-pass green before anyone noticed. The correct filter is the space-joined concatenation of describe and test titles as printed in the output, e.g. `-t 'end offer gone via the CLI each unpublished entry'`.

Evidence: the deleted plant attempt logs in unit T2-U6 (noted in the worker return); verified live by every audit unit's `-t` filtered plant runs in `implementation/check-plant-*` logs.

Learning: when filtering bun tests by name, copy the exact space-joined title from the reporter output, and after any `-t` run confirm the filter matched — a run reporting 0 pass 0 fail means the filter matched nothing and proves nothing.
