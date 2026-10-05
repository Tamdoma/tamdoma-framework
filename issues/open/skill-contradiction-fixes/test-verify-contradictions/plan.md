# Plan: test-verify-contradictions

Debate off (`debate: "no"`); synthesized directly from brief.md and design.md.

## Decisions

- D1: Scan surface is every file under `.claude/skills/test-verify/`: `SKILL.md`, all `subroutines/verify/*.md`, `schemas/redirect-coverage-report.schema.json`, `kit/fixtures/**` `case.json` files, and comments/docstrings inside `scripts/*.ts`, `scripts/*.js` and `test/*.ts`. Row fixes touch only markdown and kit text per the leaf architecture; script or test code changes only when a true row's chosen side requires it under the K4 proof (D5).
- D2: Every candidate row is recorded in `implementation/scan.md` (folded into `implementation/report.md` at the end) with: both sides quoted verbatim with `file:line`, class (`true`, `look-alike`, `unsure`), and for `true` rows the deciding evidence cite, or the judge's pick plus the accepting second agent's name and the judge's blind score on evidenced rows. Rows with a side outside `.claude/skills/test-verify/` are listed as seed candidates and change no file.
- D3: Adjudication uses three separate subagents per the design: the proposer (scanner output), a judge agent, and a second agent; neither the judge nor the second agent proposed any row. Evidence decides first (code, test, confirmed same-field consumer, dated source, computation). No-evidence rows go to the judge, who picks the smallest change fitting operator goals; the second agent accepts or rejects with one typed reason (breaks a named reader → row becomes evidenced for the other side; not the same case → reclass `unsure`, changes nothing; real tie → D4). The judge is also scored blind on every evidenced row; both scores go in the report.
- D4: Real ties are decided by the count rule: the side with more occurrences in the injected text for that route wins; equal counts keep the first judge's pick. Commit prefix `k4-tie:`; judge picks use `k4-policy:`. One row per commit, every occurrence of the losing side replaced, commit message names the row.
- D5: Pinned surface. `scripts/verify-spec-contracts.ts` pins literal strings in three specs: `report-coverage.md` (`SOCIAL_LAYER_MISSING`, `coverage_basis: scope=census; surface=report sections 3, 4, 11, 15`, the `kit/fixtures/report-coverage` path, `gate: <both|either|vacuous-pass>` whose declared rule must reproduce every corpus verdict), `meta-content-coverage.md` (every `META_*` code in both FAIL list and repairs table, both script paths, the `meta-mapping.md` glob, `60 characters`, `160 characters`, `noindex`, the `coverage_basis` line, `kind: unmappable`; emitted codes cross-checked against `dev-build-astro/scripts/verify-h1-meta-content.js`), and `invariant-adherence.md` (every `artifact-*` recipe kind mirrored in `.claude/hooks/infrastructure/operator-invariants.ts`, `INV_UNSUPPORTED_RECIPE_KIND`, `operator_invariant_refs`, its `coverage_basis` line). A true row touching a pinned string or a test/fixture file is fixed only under the two-direction proof: old test on new text fails, new test on old text fails, both commands and results recorded; case/assertion/fixture counts do not go down. If the pinned string is the losing side and the test already pins it, the test file changes only in that row's commit after both red proofs.
- D6: Byte-stable surfaces change nothing: the skill's `description:` value, and any fix inside a shared reference (e.g. `_shared/common-boilerplate.md`, injected libraries) is out of this leaf — such a row is a seed candidate. Unused-looking text is retained and listed for K11, unless a framework test requires it absent.
- D7: Look-alike and unsure rows change no file. A row reclassed `unsure` by the second agent's typed rejection is left alone and recorded.
- D8: `bun install` first if `node_modules` is absent (lesson 2026-10-05: a worktree without it masks real-import reds). All nine proof commands run once at base before scanning; a check already red at base is recorded as a base-defect in the report and is not this leaf's to fix. Hidden-dir test invocations use explicit `./` paths (lesson 2026-10-03).
- D9: Stale-fact fixes need a dated outside source; the second agent re-reads the source and confirms the quote — no confirmed quote, no fix. Wrong-by-math rows are proven by the formula source plus exact inputs; no human approval anywhere.

## Read-first

- `issues/open/skill-contradiction-fixes/test-verify-contradictions/design.md` — binding fork answers (row record shape, adjudication, count rule, K4 proof).
- `issues/chart/skill-model-rewrite/forks/contradictions.md` and `forks/scope.md` — full rule text cited by the design.
- `.claude/skills/test-verify/SKILL.md` — routes, subroutine table, repairs epilogue contract.
- `.claude/skills/test-verify/subroutines/verify/` — all 16 specs; the scan corpus.
- `.claude/skills/test-verify/scripts/verify-spec-contracts.ts` — the pinned-surface inventory (D5).
- `.claude/hooks/infrastructure/operator-invariants.ts` — hook-side `artifact-*` kinds the invariant spec mirrors.
- `.claude/skills/dev-build-astro/scripts/verify-h1-meta-content.js` — emitter whose `META_*` codes must stay declared.
- `.claude/skills/test-verify/kit/fixtures/**` — corpus whose verdicts the declared `gate:` must reproduce.
- `.claude/skills/_shared/scripts/gate-repairs.ts` — `ROUTE_KINDS` and emit semantics the SKILL.md epilogue describes.
- `.claude/skills/_shared/common-boilerplate.md` — shared text quoted by SKILL.md; out-of-scope side marker.
- `learnings/LESSONS.md` — worktree `bun install` and `./`-path lessons (D8).

## Interfaces

- No new code interfaces. The scan emits a record file, not code.
- Pinned-string contract: `verify-spec-contracts.ts` reads spec markdown with `includes`/regex; any fixed row must keep declared anchors internally consistent (FAIL codes ↔ repairs rows ↔ emitted codes ↔ hook kinds ↔ declared gate ↔ corpus verdicts).
- `implementation/` artifacts under the leaf folder carry the scan record and adjudication record consumed by review.

## Waves

### Wave 1 (1 unit)

- U1 (scan): Reads every file in the D1 surface, produces `implementation/scan.md` with every candidate row (both sides `file:line`, class, evidence cite where present). Owns `implementation/scan.md`. Shared test resource: none. Runs baseline proof commands first and records base results (D8).

### Wave 2 (1 unit)

- U2 (adjudication): Subagents per D3 judge and second-agent-check every row lacking code/test/consumer/source/math evidence; evidenced rows are also blind-scored by the judge. Produces `implementation/adjudication.md`: pick per row, typed rejections, tie outcomes, judge blind score. Owns `implementation/adjudication.md`. Depends on U1 (needs the row list).

### Wave 3 (up to 3 units, shaped at dispatch)

- U3a..U3c (fixes): Accepted `true`/`policy`/`tie` rows partitioned by the files they touch — all rows touching the same file go to one unit, so owned paths stay disjoint. Each unit applies its rows one commit each (`k4-policy:`/`k4-tie:` prefixes where applicable), running the D5 two-direction proof for any pinned-string or test/fixture touch and recording commands and results. Owns only the skill files its rows edit plus its section of the report evidence. Depends on U2.

### Wave 4 (1 unit)

- U4 (verify + report): Re-runs all nine proof commands at head, verifies chosen-side-only state (grep the losing side per fixed row returns nothing inside the skill), confirms D6/D7 non-edits, and writes `implementation/report.md` folding scan, adjudication, fix commits, base-vs-head results and K11/seed lists. Owns `implementation/report.md`. Depends on Wave 3.

## Affected docs

One line each: no agent or human doc outside `.claude/skills/test-verify/**` is affected; skill-internal markdown is the fix surface itself and is covered row by row.

## Done-criterion → proof

| Criterion | Proof command / check | Failure it catches | Size | Rerun trigger |
|---|---|---|---|---|
| 1. Scan record held | `implementation/report.md` + `implementation/scan.md` exist; every row carries both quoted sides with `file:line`, class, and evidence or judge decision with accepting second agent and blind score (manual shape check at review) | unquoted rows, missing class, unrecorded adjudication | minutes (manual) | scan/adjudication file edits |
| 2. True rows fixed, one commit each | `git log --oneline $AKROGON_BASE..HEAD` names each fixed row; per row `grep -rn "<losing-side>" .claude/skills/test-verify/` returns no occurrence; the chosen side appears at every former occurrence | partial fix, surviving losing side, missing commit | seconds per row | any fix commit |
| 3. Look-alike/unsure and out-of-scope rows change nothing | `git diff $AKROGON_BASE..HEAD --stat` touches only files named by fixed rows inside the skill; report lists out-of-scope-side rows as seeds | stray edits, scope creep | seconds | any commit |

Blocking checks, run at base and head (design proof list): `bun run hooks:parity`, `bun run contracts:verify`, `bun run hooks:selftest`, `bun run test:invariant-adherence`, `bun run test:proper-noun-consistency`, `bun run test:redirect-continuity`, `bun run test:report-coverage`, `bun run test:verify-spec-contracts`, `bun run test:meta-content-coverage`. Size: minutes each at most; rerun trigger: any change under `.claude/skills/test-verify/` or its cross-checked counterparts. No `merge_checks` run here; the brief names no whole-suite requirement.

## Notes

- The ~6 true-row count from the earlier sample is a hint; the scan outcome decides the real count. Zero true rows is a valid outcome still requiring criteria 1 and 3.
- Credentials: design names none; `akrogon status` `Missing:` lines are not consulted for values — none needed.
- A row whose losing side is pinned and whose fix would break `verify-spec-contracts` in a way that cannot be repaired consistently is kept open in the report as a real limitation, not silently dropped.
