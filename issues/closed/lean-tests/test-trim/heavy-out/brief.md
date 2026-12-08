# Brief: heavy-out

## What

Take every test file and runner that builds a site, boots a dev or preview server, wrangler or workerd, or drives a browser out of the merge run at once, without deleting them. The cut-heavy leaves delete them later. List each such file on `.claude/hooks/tests/verify-on-demand.txt`, drop the heavy chain token from `framework:verify:core`, set a runner's own script line to `true` when nothing it runs stays in the merge run, and change the wiring test's pin cases so they accept on-demand files. A file that holds an only-catcher of a P1-P11 row or risk area stays wired until its cut leaf replaces it.

## Why

Operator, 2026-12-06, verbatim: "but why are we then still testing that which will be eliminated? What's the point of that?" Lean-tests forks/cut-order.md Taken Q1: the in-flight trims and every land still pay for the tests the cut-heavy leaves will delete. This leaf stops that at once, built on `verify-area-lanes`, which already split the emdash and satellite-network heavy files into their own serial scripts.

## Done-criteria

1. `implementation/heavy-list.json` lists each file and runner taken out, with the build, boot or browser call that put it on the list (path:line, direct or through a helper or spawned script) and its seconds in the latest land log that has a full first leg. It also lists each file kept wired as an only-catcher, with the P row or risk area it guards (from issues/chart/lean-tests/slots/scoped-verify-C.md and -D.md).
2. No listed file or runner runs in `framework:verify`: each listed file is on `verify-on-demand.txt` and in no script `framework:verify` reaches, and each runner whose work is all listed has its script line set to `true` or its token removed from `framework:verify:core`. Lane lines `framework:verify:rest-*` are left alone.
3. The wiring test (`.claude/hooks/tests/verify-aliases.test.ts`) accepts a file listed on `verify-on-demand.txt` in place of a lane, in the emdash pin cases and the heavy chain cases, with one Test-Change trailer. It still fails a tracked test file that is in no lane and not on the list (a scratch copy shows it red, then green on the tree).
4. No test file other than `verify-aliases.test.ts` is edited or deleted.
5. Cheap is green on the leaf head. No seat runs a full verify (forks/seat-full-verify.md). After the land, the door reads from this leaf's own land log that no listed file ran, and the new core wall time.
