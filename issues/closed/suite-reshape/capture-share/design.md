# Design: capture-share

## Binding decisions, verbatim

### capture-cost (chart issues/chart/suite-reshape/forks/capture-cost.md)

Operator 2026-10-19: "1a | 2a | 3b |" (answered the plain-language rewrite of round 1 after "elid").

- 1a: storefront-evidence takes one default capture and one `--no-card-measure` capture; every real-capture test reads those two read-only outputs; the scroll-0 comparison uses the shared default as its run A. 8 real captures become 2. Estimate: suite about 12.2 → 7.7 min.
- 2a: both widths (360 and 1440) stay in these real-Chrome tests.
- 3b: the per-op browser-helper spawn (page-measure.mjs `bc()`, 556 spawns per capture run) is fixed inside this chart. Superseded by lanes 3a (2026-10-19): the fix moved to chart [capture-session](../../capture-session/forks/spawn-cost.md).

Binding avoidance mechanisms (1a): tests read the shared output and never write into it; one deliberate break of the shared capture shows every test that fails today still fails, with its stderr (B); the same tests and assertion counts run (68 tests, 343 expects in meta-content-coverage) (C).

Reason: seven of the eight captures run identical arguments on the same committed fixture; Fowler 2011 and Meszaros 2007 hold that a shared fixture is safe when it is immutable and no test writes to it. Foreclosed: capturing 360 only (2b, loses a 1440-only crash signal), a scroll-0 test with its own private pair (removes one fewer capture with no assertion gained; stub determinism is checked separately in site-capture.test.ts), a throwing shared setup (hides which cases fail and their stderr).

### lanes (chart issues/chart/suite-reshape/forks/lanes.md)

- 2a: separate framework leaves in order: capture sharing first (no dependency), then session transport if kept here (blocked-by the blepsis leaf), then lanes last, balanced from the earlier leaves' merge logs.
- 3a: the blepsis session transport leaves this chart (moved to chart capture-session). This chart keeps two framework leaves: capture sharing first, lanes last.

Exclusion: lanes 1a (meta's own core member, the rest-b remnant split) and its binding avoidance mechanisms belong to leaf `core-lanes`. This leaf changes no `package.json` script and no lane layout.

### Standing design

Installed path: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md.

Interpretation for this leaf: the product is the suite itself, so its proof is the suite run on the real fixture in headless Chrome, which is the existing boundary. No test is added and no assertion is deleted or loosened: every expectation moves unchanged onto the shared outputs. The deliberate breaks in criterion 5 are one-off demonstrations recorded in the report, not committed tests. No machinery is built. A shared-capture helper inside the test file is ordinary fixture setup, not a runner.

## Leaf architecture

Owned surface: `.claude/skills/test-verify/test/storefront-evidence.test.ts` only.

Current shape (read 2026-10-19): `runCapture(root, extraArgs, stub)` spawns `bun run-site-capture.ts --handoff <root>/handoff.json --out <root>/out` synchronously and returns `{status, stdout, stderr, outDir}`. Each case wraps its run in `withRoot`, which makes and removes a private temp dir. Real-capture cases: first-screen, consent, image, card, scroll-0 (run A default, run B `--no-card-measure`), throwing measurement, per-route timings. That is eight real captures. The stub case runs with `SITE_REVIEW_CAPTURE_STUB=1` and stays private.

Change:
- One shared temporary root per file, holding two distinct `runCapture` roots (for example `<shared>/default` and `<shared>/no-card`), because `runCapture` always writes `<root>/handoff.json` and `<root>/out`. One root would make the second capture overwrite the first, and the scroll-0 case would then compare a directory with itself and pass vacuously (C). Today's scroll-0 case already uses two sub-roots, `a` and `b`. One default `runCapture` result and one `--no-card-measure` result are each produced once on first use and kept as the full `{status, stdout, stderr, outDir}` value. Each case keeps its own `expect(run.status, run.stderr).toBe(0)`, so a failed shared capture fails each dependent case with stderr instead of failing a setup hook.
- The scroll-0 case reads the shared default as its run A and the shared no-card result as its run B.
- The shared root is removed when the file finishes, on success and failure.
- `FIXTURE_ROUTES`, `measured`, `manifest` and every expectation stay as they are.

State changed and its consumers:
- Capture outputs become shared across cases in one file. Consumers: the seven real-capture cases in this file, which only read `<outDir>/<slug>-<width>.json` and `capture-manifest.json`. No other file reads this file's temp outputs.
- Per-case timeouts (240000 ms, scroll-0 480000 ms) now cover at most the capture a case triggers first. The first real case pays the default capture. The scroll-0 case may pay the no-card capture. Both fit the existing timeouts at about 45 s per capture.
- Bun runs the cases of one file in order in one process, so a lazily produced shared result is produced once.

Shared results are produced lazily, on first use inside the case that needs them, not in a `beforeAll`. Each real-capture case already carries a timeout sized to pay a capture itself, and the file sets no hook timeout, so a lazy memo keeps the capture cost under the timeout of the case that pays it, as today. A `beforeAll` would move about 90 s of synchronous work into an untimed hook whose failure path the file has never exercised. (C)

Exclusions:
- `page-measure.mjs`, the blepsis transport and production capture code are owned by chart capture-session.
- `package.json` lane layout is owned by leaf `core-lanes`.
- Other files in `.claude/skills/test-verify/test/` are out of scope: they run in meta's lane, which is not the slowest lane after lanes 1a (chart Off route).
