# Lesson: `bun test` exits natively — `process.on('exit')` cleanup never runs

Case: scratch-lifetime (2026-10-15). The plan's mechanism for removing the bun test preload's `tamdoma-hooks-spec-*` root was `process.on('exit', () => fs.rmSync(specRoot, ...))`, the same pattern `createFixtureRoot` uses for its `dispose()`. A worker reported the observation still leaked the root. A preload probe writing marker files in `exit`, `beforeExit` and `SIGINT` handlers produced nothing under `bun test` 1.4.3 across green, red, `--isolate` and multi-file runs; `bun -e` does emit `exit`. Registering `afterAll` in the same preload file fired in every one of those runs, and the observation went clean.

Evidence: worker sa-6 return; A's marker-file probe (marker absent in all `exit`/`beforeExit` arms, `afterall-fired` present in all arms); commits `d3b5ab3a7`/`83da68fba` swapping the preload to `afterAll`, `74e87484f` adding `afterAll(() => fx.dispose())` to csp-spine.test.ts for the same reason.

Learning: under `bun test` (1.4.3) no `process.on('exit')` or `beforeExit` handler runs — the runner exits natively. End-of-test-process cleanup must use `afterAll` (which does run inside preload files and on failing runs), not exit handlers. Any library whose only cleanup path is `process.on('exit')` leaks under `bun test` even though `bun -e` behaves like Node.

Report: https://github.com/Tamdoma/tamdoma-framework/issues/987
