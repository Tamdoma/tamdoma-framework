# Last two forks: fixtures and wiring (slots B and C)

You are a consultant seat for the chart-issues door (A). Slot letter is in your prompt. Work alone: do not read the other slot's return (`slots/last-B.md`, `slots/last-C.md`) until yours is written.

The operator said today: "Always check with consultants when we're charting today". These are the last two forks of lean-tests. Read first: `CHART.md` (`## Forks taken`: kept-set, regrowth, flaky, cut-rule), `forks/fixtures.md`, `forks/wiring.md`, `slots/map-merged.md` sections F4, F5 and After rebuttals R4, R5, R11. Paths are under /home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-tests/.

Operator words that bear on these: "focus on removing garbage" (round 4b); "we need a detailed test and removal of all the crap that's redundant" (round 3); no caps and no gates on numbers (regrowth 2a: a single-fixture-file size check in `cheap` with the size "set in the fixtures fork", no time gate); "Make the tests small but meaningful"; "you don't have to refix what's already been actually fixed".

## Fixtures (forks/fixtures.md)

Settle: what goes (transcripts no test reads, unread PNGs, identical copies, untrimmed service answers), what stays (walk-control replays until lean-walk-control, step-bench capture scripts and what they read), how a trim is proven safe (spine outcome before and after), the single-file size limit for the `cheap` check (the number, with the measured basis: largest kept files after the trim), how a recording stays reproducible when models change (re-record rule, provenance stamp, stale replay fails never skips), and which leaf does it given cut-rule's step 1 and step 2 leaves (orphan fixtures leave with their tests). Measure today's sizes by folder and what tests read.

## Wiring (forks/wiring.md)

Settle: folder roots versus named scripts after the cuts; `verify-aliases.test.ts` deleted or replaced by a small wiring test, and where the "out of verify, file stays" unlock (flaky 3a) sits; custom non-bun runners (Playwright `node run.js`, `--self-test` scripts, fixture runners); the path-triggered renderer sweep (fail closed); emdash staying in verify; the serial group for browser, server and build tests (flaky 1a); what `issues/config.yaml` keeps (`checks`, `merge_checks`, `rerun`, `merge_covers`); what consumers outside the repo call (`framework:verify*` names, factory update); order against the cut leaves.

## For each fork

Your recommendation as options the operator picks from (a recommended option first, one or two others), with reason and cost; what each could break or invite later; objective checks versus judgment (signposts 4a). Practitioner research from August to December 2026 where it changes the answer (A's sources: `slots/research-regrowth.md`, `slots/seed-B.md`); say which searches found nothing. Say where you hold or change your earlier map position.

## Limits

Read-only: change no file except your return file. No paid model calls. A single small `bun test <path>` is allowed to settle a fact; no lanes.

## Return

`/home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-tests/slots/last-<your slot letter>.md`, sections `## Fixtures` and `## Wiring`, plain words, short sentences, a source for every claim, under about 2,500 words. Then run: `hc send t4vv "done <your slot letter>: <return path>"`
