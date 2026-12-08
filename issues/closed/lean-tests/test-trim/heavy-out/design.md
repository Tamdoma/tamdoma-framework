# Design: heavy-out

## Binding decisions, verbatim

### Cut order (issues/chart/lean-tests/forks/cut-order.md)

Read `## Question`, `## Findings` and `## Taken` there. Taken Q1 governs this leaf.

### Scoped verify (issues/chart/lean-tests/forks/scoped-verify.md)

Taken Q1 defines a build, boot or browser test. The nomination method is the one in `issues/open/lean-tests/test-trim/cut-heavy-emdash/design.md` `Nomination`.

### Seat rule (issues/chart/lean-tests/forks/seat-full-verify.md)

Taken and corrections: no full verify in a seat; named test files only, one command at a time, at most 4 workers.

## Leaf architecture

Owned: `.claude/hooks/tests/verify-on-demand.txt`, the token list of `framework:verify:core`, the script lines of runners whose work is all listed, `test:emdash-conversion:serial` and `test:satellite-network:serial`, the pin and heavy chain cases of `.claude/hooks/tests/verify-aliases.test.ts`, and `implementation/heavy-list.json`.

Not touched: any other test file, `framework:verify:rest-*` lane lines (n1-released-trim-area and hook-lane-trim-area edit them), product code.

Nomination: from the latest merge run in `issues/verify-runs.jsonl` (main checkout) that has a full first-leg log, plus a read of each tracked test file and custom runner for a build, boot or browser call, direct or through a helper or spawned script. The cut-heavy leaves reuse this list.

Only-catchers kept wired until their cut leaf: the files C and D name in slots/scoped-verify-C.md ("Kept spines and P1-P11 / risk-area only-catchers") and slots/scoped-verify-D.md (F2, F3), for example `dev-render-satellite/test/text-gate.test.ts`, `dev-cf-workers-deploy/test/media-range.test.ts`, `deploy-core.test.ts`, `access-gate.test.ts`, `dev-build-emdash/test/import.test.ts`, `first-boot.test.ts`, `removal-persistence.test.ts`.

Order: blocked by `verify-area-lanes` (it rewrites the same lines and is in merge).
