# Rebuttal C: test-portability

Changed my mind, three places. Q3: I take D's runner-owned `TMPDIR` plus dead-pid sweep over my registry. It needs no fixture edits (E5: one process, `os.tmpdir()` follows runtime `TMPDIR`) and is the only option that covers SIGKILL. Q5: my audit was wrong. `seedFixtureNetwork`'s default fixture root is a second post-archive live read (B, A checked). Q8: B is right on the producer. The failing test uses `_helpers/site-fixture.ts` `createFixture` (and `createShutdownFixture` shares the pattern), so (a) must be applied there, not only at `writeWranglerWrapper` in `deploy-core.test.ts` as I wrote.

Still disagree, Q1: E1 does not move me to B's (b). Shipping a recorded 6,295-file old checkout in every release so consumers without history can run bun-pin-drop costs every consumer forever. But B's condition should be adopted verbatim: under (a) plus skip, bun-pin-drop is framework-only in practice (0 of 4 consumers hold `16d679d841`), and the leaf must state full history as that fixture's supported environment rather than let the counted skip look like coverage. I also drop my allowlist fallback: D is right that the marker commit can be missing (E1), and E3 measured the ride-along at 34.5 MB, which does not justify it.

Still disagree, Q5: I keep the print-plan opt-out over B's archive-only removal, A's scratch source, and D's `.claude`-scoped refusal. Archive-only changes what trap a non-HEAD revision run gets, and nobody has shown an old trap stays compatible with the current driver. Scratch tests HEAD, not the working files. D's scope still refuses exactly when a developer edits `.claude` replay code, which is when this test matters. Both live reads are inputs print-plan exists to exercise, and print-plan produces no labelled evidence.

Misstatement, Q5: "any narrowed or removed refusal is a needs-sheet row (B,C,D)" attributes a position I did not take. The print-plan opt-out changes no phase gate and no production block, so I would not send it to the needs sheet. B's full removal would belong there.

Still disagree, Q6: against D's positive scope. `.claude package.json` misses `CLAUDE.md`, `docs/`, `shared/`, and `integrations/`, which agents read as instructions. A reference there is live.

Count note, Q3: the 10 (mine) and 17 (D) are different scopes, not a dispute. Mine counted `*.fixtures.ts` with `mkdtempSync` and no `finally`. Across all `*.ts` in `admin-factory-update/test/` today: 19 files use `mkdtempSync`, 11 with no `finally`.
