# Final-shape check: seed drafts (slot C)

Checked `forks/regrowth.md` (`## Taken`, `## Seed shape`), `slots/seeds-draft.md` (SD1–SD3), `akrogon/skills/seed-issue/SKILL.md` (`## Report`), akrogon source, and framework git/verify logs.

## 1. `## Operator decision` purity (`seed-issue`: never agent advice)

- **SD1 — two missing clauses, no smuggled advice:**
  - Bullet 5 drops the round 2b `1a` escape hatch (`forks/regrowth.md`, `## Taken`): *"a new file only with a run showing the kept tests stay green under that bug."* Restore it so SD1 matches what the operator took.
  - Bullet 2 (K5) omits *"unit tests only for objective checks"* beside the E2E-over-unit decision (kept only indirectly in Bullet 3).
- **SD2 — decided scope pushed to Background + wrong reply tag:**
  - Round 2b `3a` (`forks/regrowth.md`, `## Taken`) took *"counts on verify rows (**files, cases, test lines**, recorded never gated)"* — matching SD2's title. SD2's `## Operator decision` keeps only `test-file count` and pushes `cases` and `test lines` into `## Background: proposed, not decided`. Move them up (or confirm round 2b's prompt omitted them).
  - SD2 cites `(operator reply "2a": no time gate)` for *"Recorded, never a gate."* Round 2's `2a` was the framework-side fork; akrogon's *"recorded never gated"* came from round 2b `3a`.
- **SD3 — weakened `3a` decision:**
  - Round 2b `3a` explicitly took ***"one seed per rerun-rescued test"***. SD3's `## Operator decision` reverts to *"A rerun rescue files a seed for the named test"* and moves *"One seed per test, not per rescue"* to `## Background`. Move it back into `## Operator decision`.

## 2. A's reading of the operator's 2b words and `Done when:`

- **`Done when:` in SD1 is within the operator's words:** quotes them verbatim and puts A's deterministic-versus-model split in `## Background`.
- **One gap in A's reading:** the deterministic E2E test only proves `src/phase.ts` refuses an added test file lacking `Test-Change` and accepts one carrying it. That checks trailer syntax, not stopping uncontrolled test creation (an agent can attach `Test-Change` to 20 pointless files and pass). Only the recorded planner+reviewer run tests whether agents stop stacking tests. Saying *"with no expected value for what the model chose"* in SD1 Background risks letting a reviewer pass a run where the planner still stacked a needless file. Clarify: CI asserts no model wording, but the recorded acceptance run must show the planner actually chose record/extend over a needless file.

## 3. Fact, quote, path, and `seed-issue` format errors

1. **SD1 Background:** says *"Two projects shipped hard caps and removed them"* then lists **three** (`cdowin`, `OpenClaw`, `DorkOS`), while SD2 says *"three projects"*. Fix to *"Three"*.
2. **SD1 Observation:** says *"Four earlier framework charts"*, while `forks/regrowth.md` (`## Findings`) lists **five** (`verify-speed`, `test-cost`, `suite-reshape`, `verify-revisit`, `suite-regrowth`).
3. **SD2 `src/flaky.ts`:** claims `scanBunOutput` *"already holds every pass and fail line."* It stores only `[Nms]`-bracketed lines deduped by title (`ms` map); it drops untimed lines, ignores `Ran N tests across M files`, and counts neither test files nor test lines.
4. **SD1 `shapes.md`:** under taken `2b` (`2a` foreclosed), note `skills/chart-issues/assets/shapes.md` (`## Done-criteria`) is listed only to align proof forms with `standing-design.md`, not to reopen `2a`.
5. **Missing `seed-issue` `## Report` fields:** SD2 and SD3 omit `<Not inspected or would disprove>` and destination-versus-installed source provenance on `<Files read>`; SD3 also omits `<Related reports>`. SD1 cites *"installed akrogon release"* without flagging destination-source comparison.
6. **SD1 git reproducibility:** live `git log --since=2026-11-04 --diff-filter=A -- '*.test.ts'` is now `218` (`+150,010/-20,853`), not `215` (`+148,953/-20,705`); pin the SHA or `--until` date in `## Reproduction`. (SD3's `52 of 114` and `10 + 8 = 18` with 0 overlap verified exact for `2026-11-23..2026-12-03`.)

## 4. Risks the drafts leave out

- **SD1 — `requireFrozenCitations` (`src/phase.ts`):** SD1 names only `requireTestChangeCitations`, but `requireFrozenCitations` also gates post-planning `A` test files. Both must align on `A` citations and cut-ledger globs, or leaves will hit conflicting refusals.
- **SD1 — Rubber-stamp trailers, glob abuse, and spine cramming:** Allow `Test-Change` globs only when citing an existing approved cut-ledger path on disk; make ungrounded added-file citations and off-flow assertions crammed into kept E2E spines blocking review Fixes.
- **SD2 — Single wrapped command:** `akrogon` sees only `verify: bun run framework:verify`, not inner `package.json` scripts, unless parsing runner output (which misses non-`bun test` commands). State that boundary so SD2 does not hardcode framework's wrapper in akrogon.
- **SD3 — Nameless and load-spike noise:** Auto-file only for real named test titles (skip `(script)`, `(unnamed)`, `(no test name)`) and avoid filing a burst of seeds from one host load spike (e.g. trigger on 2nd rescue or note concurrent rescues).
