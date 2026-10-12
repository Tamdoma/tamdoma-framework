# Plan: motion-probe-lane

Move `test:motion-probe` out of `framework:verify:rest-a` into its own
`framework:verify:core` member, measure the full core 3 runs each side, keep
the move only when the median longest lane gets shorter. `debate: no` —
synthesized directly from brief + design.

## Decisions

- D1. The only product change is two lines in `package.json`: remove
  `test:motion-probe` from the `framework:verify:rest-a` member list
  (package.json:165) and add it as a direct member of
  `framework:verify:core` (package.json:164), placed after
  `test:audit-satellite-network` and before `framework:verify:rest-a`.
  No new runner, no wrapper script: the design rules one out and
  `bun run --parallel` already runs direct members as parallel lanes and
  prints `<name> | Done in Xs` per member (verified live on a fixture
  manifest).
- D2. Lane timing source is the `<lane> | Done in X.Xs` line `bun run
  --parallel` prints per direct member. The "longest lane" of a run is the
  max of those numbers; the run comparison is the median longest lane over
  3 runs each side, per standing design (noise up to 60 s makes single runs
  meaningless). rest-a's `Done` line covers its whole sequential remainder
  after the move — that is exactly what criterion 1 wants measured.
- D3. Measurement ordering: the test update (W0) lands on the branch
  BEFORE any core measurement. Both measurement sides then run `bun run
  framework:verify:core` directly in this worktree — before side on the
  test commit with `package.json` untouched, after side on the committed
  `package.json` move. Same checkout, same `bun.lock`, same release-history
  refs; nothing is cloned or stashed (design baseline validity).
- D4. Keep/revert: if median longest lane after < median longest lane
  before, keep both commits and record the 6-run table in `report.md`. If
  not, `git checkout -- package.json`, restore the test expectation to the
  six-lane list (second `Test-Change:` trailer on that follow-up commit),
  record the table, and end the leaf with scheduling unchanged — brief
  criterion 2's own ending, not a failure.
- D5. Criterion 3 (same motion proof outcome) is proven by `bun run
  test:motion-probe` exit 0 run once on each side, plus the lane outcome
  inside the after-side core runs. The probe installs into a tmpdir
  outside the repo (run.js:19-21), so parallel execution beside other
  lanes adds no checkout write — the design's (C).
- D6. No doc updates: grep over docs/, .claude/docs, .claude/guides,
  .claude/agents and non-test hooks/workflow sources finds no reference
  to `test:motion-probe` or the rest lanes' membership. `heavyLanes` in
  verify-aliases.test.ts is the single enumeration to update.

## Read-first

- `package.json:158-166` — `test:motion-probe`, `framework:verify:core`,
  `framework:verify:rest-a` bodies.
- `.claude/hooks/tests/verify-aliases.test.ts:104-109` (`heavyLanes`),
  `:488-508` (lane-membership + once-per-core test), `:535-545`
  (emdash-kit test reads `restLanes` the same way).
- `.claude/skills/test-audit-design-impeccable/test/motion-probe/run.js:1-30`
  — tmpdir fixture install; out-of-repo scratch.
- `docs/reference-index.md` — grounding index (issues/config.yaml
  `grounding.index`).
- `learnings/LESSONS.md` — relevant: 2026-09-12
  criterion-names-red-baseline-check (a red baseline makes a criterion
  unverifiable — D3's ordering keeps the after side green); 2026-09-13
  bun-test-path-needs-dot-slash (`./` prefix on `bun test`).

## Interfaces needed

None new. `bun run --parallel` per-lane `Done in` output is the
measurement interface; `directTokens`/`reachableScriptNames` in
verify-aliases.test.ts already read the new membership.

## Units and waves

### Wave 0 (planner, already on branch before measurement)

- U0 `verify-aliases test update`
  - Owns: `.claude/hooks/tests/verify-aliases.test.ts`
  - Add `'test:motion-probe'` to `heavyLanes` (line ~105) and retitle the
    test `framework:verify:core is six lanes …` → names seven lanes /
    drop the count. Committed with `Test-Change:` trailer citing the
    brief's move (expected member list updated for the planned lane
    change; the once-per-run and beside-rest-a assertions are unchanged
    logic).
  - Red proof: fails on unedited `package.json`.

### Wave 1 (single unit; measurement is inherently sequential)

- U1 `package.json move + before/after core measurement`
  - Owns: `package.json` (lines 164-165 region only).
  - Shared test resource: the whole machine's core run — nothing else may
    time alongside it; runs are sequential, 3 per side.
  - Depends on: U0 (so the after side is green and the before side is the
    committed test state, not a working-tree mix).
  - Steps: (a) `bun run test:motion-probe` standalone on the before side;
    (b) 3× `bun run framework:verify:core`, capture full output; (c) apply
    the D1 edit; (d) `bun run test:motion-probe` standalone on the after
    side; (e) commit `package.json`; (f) 3× `bun run framework:verify:core`,
    capture; (g) decide keep/revert per D4, record the table.

## Done-criteria → proof

| # | Criterion | Proof | Catches | Size | Rerun trigger |
|---|-----------|-------|---------|------|---------------|
| 1 | motion proof runs exactly once per core run, beside rest-a remainder | `AKROGON_BASE=$(akrogon config \| awk '/AKROGON_BASE/{print $2}') bun test --isolate ./.claude/hooks/tests/verify-aliases.test.ts` — updated `six lanes` test asserts direct member set includes `test:motion-probe` and `duplicated`/`union` clauses fail any second reach | probe left inside rest-a; probe listed in two lanes | seconds | any edit to the three verify script lines |
| 2 | kept only when measured longest core lane shortens | Recorded 6-run table of `Done in` lane times + median comparison in `report.md`; keep per D4 | keeping a slower schedule | hours (6 core runs ≈ 5 min each) | missing/incomplete timing evidence; **F1 repair: re-measure on the refreshed 8-lane schedule — playback-probe present on both sides, only motion-probe membership varies (implementation note 2026-10-11)** |
| 3 | same motion proof outcome | `bun run test:motion-probe` exit 0 on both sides (recorded); green `test:motion-probe` lane in after-side core output | a move that silently breaks the probe | minutes | product edit to motion-probe inputs (none planned) |

Note: criterion 2's proof is recorded measurement evidence, not a test —
the brief defines the keep condition itself. No new proof machinery:
`bun run`, `bun test` and `git` are all existing invocations; the edited
assertion reuses the file's existing helpers.

Checks: `parity`, `contracts`, `test`, `test_changed`, `selftest`,
`cheap` — all run `hooks:selftest` (covers verify-aliases.test.ts) except
parity/contracts/test/test_changed which run hooks:parity +
contracts:verify; `verify-aliases.test.ts` lives under
`.claude/hooks/tests` → `hooks:selftest`/`cheap` surface it.
On the keep path every check is green on the final tree. On the revert
path the restored expectation keeps them green.

## Planned test (written by planner this pass)

`verify-aliases.test.ts` — the existing `framework:verify:core is six
lanes` test updated per U0. Its intended red before the product edit:
`expect(core direct members).toEqual([...heavyLanes, rest-a, rest-b])`
with `heavyLanes` now including `test:motion-probe` fails because
`package.json` still has six lanes.

## Test red output (recorded this pass)

`AKROGON_BASE=$(akrogon config | awk -F': ' '/^AKROGON_BASE/{print $2}') bun test --isolate ./.claude/hooks/tests/verify-aliases.test.ts`:

```
(fail) verify-aliases > framework:verify:core is seven lanes with each script reached exactly once
error: core direct members
  [
    "framework:verify:rest-a",
    "framework:verify:rest-b",
    "test:audit-satellite-network",
    "test:cf-workers-deploy",
-   "test:motion-probe",
    "test:render-satellite",
    "test:variant-review",
  ]
- Expected  - 1
+ Received  + 0
 16 pass  1 fail
```

Intended red: `test:motion-probe` is not yet a direct core member. Every
other test in the file passed (16/17).

## Implementation notes

- 2026-10-11 (check.fix, B's F1): the first measurement ran on base
  `349c15739` (7-lane after schedule); sibling leaf playback-to-core
  merged during implement, making the reviewed schedule 8 lanes. F1
  correction: criterion 2's deciding table must be produced on the
  refreshed base — `test:playback-probe` is a core member on BOTH sides
  and only `test:motion-probe` membership varies. The D4 keep/revert rule
  is unchanged; on revert both branch commits' expectations are restored
  (package.json move reverted AND heavyLanes loses test:motion-probe).
- 2026-10-11 (check.fix): every probe/core run is prefixed `TMPDIR=/tmp`
  — the inherited worktree TMPDIR is too long for Chrome's singleton
  socket and hangs `verify-motion-coverage.js` (observed 2026-10-11,
  worker sa-1). Core runs are wrapped `timeout 3600` and gated on no
  other live `framework:verify:core` process (pgrep poll).
