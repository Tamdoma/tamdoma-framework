# Implementation report: label-sentence-end (slot A, phase=implement)

## Commits

Branch commits over base (planning test commit first, then this pass):

- `878362102f75c4108147e9996907eaafd214876e` test(label-sentence-end): add period-label coverage steps, red before implementation (planning seat; criteria 1-4 steps in the kept fixtures/tests, red on base per plan.md `## Red run`)
- `6e95217258242621ef3cbb09d20fa3bf58fe5209` fix(label-sentence-end): refuse split pairs only at a real sentence end in the label (this pass)
- `63df6fa0adb6e40840736af6445d16032b13e30a` docs: test-census reason for label-sentence-end steps (this pass)

Base and head at handoff: base `3ba1df6bcf4fb63ddd799c42c74081e67881ae6a` (origin/main after refresh), head `63df6fa0adb6e40840736af6445d16032b13e30a`.

## Changed files and reasons (this pass)

- `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/matcher.ts`: the label guard now refuses a split pair only at a real sentence end (`/[!?]|(?<!(?:^|\s)(?:dr|mr|mrs|ms|prof))\.[^\p{L}\p{N}]*\s/u`, the design's tried form), so a period after dr/mr/mrs/ms/prof and a period just before the colon no longer refuse. New `labelRendered` helper: the label counts when the corpus contains it, or when the corpus ends with the label stripped of closing punctuation (page text loses its own closing punctuation at its end; end-only comparison, never a shortened label anywhere). Both coverage checks use this shared matcher, so both get the result. `labelBodyPair` name and shape kept (sole-owner test).
- `.claude/skills/_shared/libraries/mockup-paragraph-coverage/INDEX.md` step 10: states the new rule (criterion 5). Before: "a label side of at most 80 characters with no `.`, `!` or `?`". After: no real sentence end, defined as any `!`/`?` or a period followed by whitespace with closing quotes/brackets allowed between; title periods and a period just before the colon are not sentence ends; page-end label counts at the corpus end stripped of closing punctuation.
- `.claude/test-growth/label-sentence-end.md`: test-census reason naming `.claude/skills/_shared` and `.claude/hooks` for the planning commit's kept-test growth. Required by the cheap check (see first verify below).

No test files were written or edited in this pass; the criterion steps are the planning commit's.

## Refresh

- Start: fetched; origin/main equalled the base `4b52ec722031375af2ad37439643599850e8c64a`, no move.
- Implement end: fetched again; origin/main had moved to `3ba1df6bcf4fb63ddd799c42c74081e67881ae6a` (two publish-job commits, no overlap with leaf files). Rebasing the leaf branch onto it moved the head `1b8ddef4ba4cea06e5a376fef96b1432536cc314` -> `63df6fa0adb6e40840736af6445d16032b13e30a` with no conflicts. Prior base `4b52ec722031375af2ad37439643599850e8c64a`, new base `3ba1df6bcf4fb63ddd799c42c74081e67881ae6a`. `AKROGON_BASE` re-read from `akrogon config`: still `4b52ec722031375af2ad37439643599850e8c64a`.

## Proof results

Cheap proof first: `akrogon verify` (the configured `cheap` check) ran before the criterion proofs on each head.

1. First verify on `f9d72dba62` (pre-rebase fix commit): red, `verify cheap: 1 .../check-cheap-1797330368840-1579371.log`. Cause had no product cause: `check:test-census` reported the planning commit's test growth (+60 lines `.claude/hooks`, +18 `.claude/skills/_shared`) with no reason file (narrow rerun: `check test-census: 1 .../check-test-census-1797330384745-1584888.log`). Fixed by the reason-file commit; not a known-red.
2. Verify on `1b8ddef4ba` (pre-rebase head): green. `verify cheap: 0 .../check-cheap-1797330404822-1585414.log`; `verify leaf 1b8ddef4ba4cea06e5a376fef96b1432536cc314: green`. Wall time about 11s.
3. Verify on rebased head `63df6fa0adb6e40840736af6445d16032b13e30a`: green. `verify cheap: 0 .../check-cheap-1797330458378-1677199.log`; `verify leaf 63df6fa0adb6e40840736af6445d16032b13e30a: green`. Wall time about 11s.

Done-criterion proofs (command: `bun test ./.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/verify-fixtures.test.ts -t 'split-label-body|cli matches a split period label'; bun test ./.claude/hooks/tests/composition-spine.test.ts -t 'titled label-body|real sentence end'`, through `akrogon run-check`):

- Criteria 1-2 on `1b8ddef4ba`: `check criteria-green: 0 .../check-criteria-green-1797330409894-1587672.log` — verify-fixtures 2 pass, 0 fail (split-label-body fixture pass; cli test pass: Marine G. MATCHED split in variant-01, MISSING bodyless in variant-02, MATCHED at page end in variant-03, MISSING with `Marine Grant` page end in variant-04; stdout `missing=4`).
- Criteria 3-4 on `1b8ddef4ba`: same log — composition-spine 3 pass, 0 fail (titled Dr. Smith split passes; surname-only still fails; real-sentence-end values `Adults only. Price: $49`, `“Adults only.” Price: $49`, `Valid for plan A. Price: $49` stay MISSING against the $79 page).
- Same command rerun on rebased head `63df6fa0adb6e40840736af6445d16032b13e30a`: `check criteria-green2: 0 .../check-criteria-green2-1797330462005-1724488.log` — 2 pass / 0 fail and 3 pass / 0 fail again. Wall time under 1s each run.

Regex sanity (10 cases: marine g., dr. smith, plain/quoted/plan-A. sentence ends, a period-free label, mr./prof., `!` and `?`): all matched expectations, `check regex-sanity: 0 .../check-regex-sanity-1797330354034-1548351.log`, on the pre-commit working tree.

Criterion 5: no test step by plan design. Evidence is the step 10 text above, read beside `labelBodyPair` in matcher.ts by the reviewing seat.

## Deliberate breaks for never-red sub-cases (plan.md `## Red run`)

Each break was applied to matcher.ts on top of the committed fix, run once through `akrogon run-check` with that criterion's kept tests, recorded, and reverted with `git checkout` before any commit; the tree was clean after each revert.

1. Allow any period in the label (sentence-end guard removed): composition-spine `real sentence end` test red — `Expected: "fail", Received: "pass"` for `Adults only. Price: $49` (the wrong-price $49 from `Child price $49` passed). `check break-anyperiod: 1 .../check-break-anyperiod-1797330418700-1589175.log`.
2. Drop the title requirement (strip a leading dr/mr/mrs/ms/prof. from the label): surname-only test red — `Expected: "fail", Received: "pass"` (page showing only `Smith` passed), while the titled split case stayed green. `check break-notitle: 1 .../check-break-notitle-1797330423915-1589556.log`.
3. Match a shortened label anywhere (`corpusText.includes(pageEndLabel)` instead of `endsWith`): verify-fixtures cli test red — stdout `COVERAGE fail matched=13 missing=3 invented=14` against wanted `missing=4` (`Marine Grant` page end passed on the shortened `marine g`). `check break-shortlabel: 1 .../check-break-shortlabel-1797330428237-1603865.log`.

## Known limitations

- Criterion 5 is proved by the reviewing seat reading INDEX.md step 10 beside matcher.ts (plan F5); no guard test pins the prose.
- The page-end comparison is a suffix comparison, so a label can match inside a longer page-end name (design held disagreement F2, overruled at leaf review; period-free labels already match inside longer words today).
- No paid sessions were run and no readiness grants were used (grants list is empty).
