# Map rebuttal, slot B (framework-lean)

Slot B, 2026-12-03. Disagreements only.

## Wrong or misstated facts

- E1 · X9, `checksums.json`. It is already gone. Commit `70cb76dfcc` (2026-10-08) removed it, and `git ls-files` finds none today.
- E2 · X9, dropping the Read, Grep and Glob hooks. `permissions.deny` covers secret files only (`.claude/settings.json`, `Read(**/.env)` and five more patterns). `.claude/hooks/pretool/pretool-read.ts` also blocks `file-read-scope-outside` (a forked worker reading outside the repo and `.spec`) and `business-read-undeclared` (a worker reading client business records its handoff did not declare). Those are protection checks. Only its `artifact-size` rule is a cut candidate.
- E3 · "dev-build-astro loads 226 KB per dispatch (B)". My figure is `SKILL.md` plus kit plus required libraries from frontmatter. It is a computed ceiling, not a measured prompt. The measured figure is the assemble worker's first message, median 148,527 bytes (`issues/chart/batch-library-selection/slots/map-merged.md`).
- E4 · X2 misstates me. My shape is also one decide function. The difference is the trigger: only the advance command calls it, and hooks admit and record.
- E5 · Chart 7 pairs `dev-build-emdash` with the astro lane. No blueprint phase calls it. Only the `emdash-cms` and `emdash-add-offer` extensions reach it (`.claude/extensions/*/extension.yaml`). It needs an N1 mark first.

## Positions I hold against other slots

- X1 · Split it. Classes that touch no walk state go before the rebuild: already-warn checks, checks that cannot run, process-shape checks and skill gates. Phase and completion checks move into the rebuild, as A and C say. Cost of rebuilding first: every completion code, including the effort and log-form ones, gets ported with its replays and then deleted.
- X2 · Against hooks advancing (C). Deferred progressions, held stops and rechecks exist because hook events arrive out of order (`recheck-completion.ts`, 936 lines). A thinner dispatcher keeps that cause. Cost of mine: the orchestrator runs one command per phase and can forget it. One admission check ("previous phase not closed") covers that.
- X4 · Against full verify at leaf (A, C). Leaf verify ran 1,289 times in the window, 48% red, 182.6 hours (`issues/timings.jsonl`), and merge runs the same suite again. Cost of mine: more reds surface at merge, which is serial. So make the change only after the test chart shortens the suite.
- X5 · Against a 15 MB cap (C). Deduping removes 44.8 MB with no behaviour change. A size cap forces dropping spine cases to hit a number. Replace recorded service answers with seeded fakes where a kept blueprint calls the service (`slots/practitioners-B.md`, W3 and W6).
- X6 · Against "keep but stop testing" (C). Untested code on main still ships in every release and rots unseen. Cost of mine: a restore is a revert plus drift repair.
- X10 · Against an own chart for renderer pins (C). Taking 26 frozen versions out of every verify is a test-chart change. The pins stay.

## Dropped by the merge

- D1 · The keep list. `integrations/portal/` and `cast-draft-changelog` have no caller, so the removals chart will list them as dead. They are the 7a transport (`slots/portal-B.md`, K1 to K4).
- D2 · Consumer version spread. Only 1 of 51 marked consumers is on the release head, 41 have no marker and 11 use the first layout. Chart 15 needs this.
- D3 · 256 subroutine files (0.88 MB) and 101 of 238 routes are reached by no blueprint phase.
- D4 · 22 of 79 `_shared` libraries have exactly one consumer. Evidence for chart 10.
