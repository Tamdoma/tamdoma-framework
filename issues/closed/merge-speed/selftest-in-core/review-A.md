# Review A: selftest-in-core

Base `e35f61698` (AKROGON_BASE, rest-lanes head). Reviewed head `c45cdf6d0` (tree-identical to the measured head `ef84ee1f2`; top commit is a trailer-only Test-Change citation).

## Evidence read

- Diff `e35f61698..HEAD`: 12 files, package.json product change (selftest first direct member of `framework:verify:core`; `framework:verify` is cheap→core; `framework:verify:fast` deleted), three retargeted stage-shape test files, and criterion-4 repairs with committed fail-first repros.
- Live greps: `framework:verify:fast` survives only as a negative assertion and comment in `verify-aliases.test.ts` — no product, doc or script reference remains. `hooks:selftest` body unchanged. `hooks:verify:core` still contains selftest — a separate consumer, by design.
- Check logs under `implementation/`: `check-stage-shape-1792484548007-1041533.log` (58 pass / 0 fail on `ef84ee1f2`, after all product commits), planned red `check-stage-shape-1792482002712-4035470.log` (4 fail), three green base runs (`verify-base-1/2/3`, stage walls 75.6+150.2 / 73.3+146.1 / 74.8+147.6), six head runs 1–6 (2 and 5 green; 1/3/4/6 red diagnostics as reported), three green head runs 7–9 on `ef84ee1f2` (26.5+180.6 / 26.4+173.7 / 26.5+178.3), `check-cheap-1792489954860` (`verify leaf ef84ee1f2: green`), member JSONs both sides.
- Repro fail-first: `check-repro-gate-1792484492423` red→green after `c1db7b3c9`; `check-repro-teardown-1792484494068` red→`check-repro-teardown-1792484538746` green; `check-repro-fixtures-1792485434479` red (COPIER_ERROR) →`check-repro-fixtures-1792485515048` green.
- AREA.md: `.claude/hooks/AREA.md` and `.claude/skills/AREA.md` paths listed exist; the one "missing" candidate was a code-span parsing artifact — `fixture-install/index.mjs` exists and both files' verify claims stay accurate (no claim names the fast stage).

## Criterion judgments

1. **Selftest once, direct core member; cheap alone before core; red cheap → core not_run** — met. `stage-shape` green run on the final head proves direct membership, once-in-closure, no `fast` stage, and the destructive red-cheap→`core not_run` fixture (renamed, same mechanism).
2. **Same checks, same count; red selftest still fails verify; guards unchanged** — met. Closure-preservation test compares `effectiveSteps` of the whole `framework:verify` closure vs base and catches orphans/missing names; head-1's red shows a selftest red failing verify with other core output shown; guard files untouched in the diff; `hooks:selftest` script body byte-identical.
3. **3+3 runs recorded, head median faster, every head run green** — met. Base median 222.4 s, head median 204.8 s (−7.9%). Head-7/8/9 all exit 0 at `ef84ee1f2`; `c45cdf6d0` shares the same tree so the runs prove the delivered head. Every diagnostic red (head-1/3/4/6, two replica reds, one self-inflicted by the driver's uncommitted file) is recorded in `report.md` with causes.
4. **Head-only reds fixed at cause** — met. Four diagnosed causes, each with a committed fail-first repro (`repro-gate`, `repro-teardown`, `repro-fixtures` logs above) and a repair in the owning code: selftest fixtures now run on `mkdtemp` copies (script-execution gate + both coverage drivers), emdash-kit `afterAll` carries explicit `60_000` timeouts, `print-plan` timeout raised to 300_000. No guard narrowing, no retry, no re-skip.

Proof-command rule: `stage-shape` ran green on `ef84ee1f2`, after every change to the three files it executes and after the last change to `hooks:selftest`/package.json; `scratch-root-inventory`'s new cases are exercised by the green verify-head-7/8/9 and `akrogon verify` runs on the final head. `teardown-timeout.test.ts` is picked up by `test:emdash-kit`'s directory glob (`bun test ./.claude/skills/dev-build-astro/test/emdash-kit/`).

## Findings

### Fixes

None.

### Nits

- N1 — `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/verify-fixtures.test.ts` keeps the pre-change indentation inside `assertFixture`'s inner try/catch/finally (the block bodies sit one level shallow). Cosmetic only; the structure is correct, tests green. Deferred: re-indenting is ~30 lines of whitespace churn on a leaf that should stay minimal. Promotes to Fix only if a style gate starts enforcing indentation.
- N2 — `teardown-timeout.test.ts` pins afterAll timeouts via regex over source (`\}\s*,\s*\d[\d_]*\s*\)` within a 1000-char window). A restructured call (e.g. named function passed to `afterAll`, timeout as a `const`) would read red falsely. Deferred: it scans two sibling files written in exactly this shape, and a future refactor breaking the pin would surface as a clear message; promoting needs a real false-red incident.
- N3 — Member-replica driver serializes cheap and runs lanes without the checkout/root-state guards, so `head-member-times.json` core total (~840 s) is not comparable to real core walls (~180 s); per-member deltas still read correctly. Deferred: report already labels it report-only and uses stage walls for the criterion; a faithful replica would re-implement the stage runner for no criterion gain.

## Verdict

**nits** — every done-criterion is proven with recorded runs and logs; the three findings are cosmetic/robustness concerns with no consequence today.
