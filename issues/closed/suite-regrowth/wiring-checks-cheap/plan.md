# Plan: wiring-checks-cheap

Synthesis A, 2026-11-21. Sources: leaf `brief.md`, locked `design.md` (Q4), live `package.json` and `.claude/hooks/tests/verify-aliases.test.ts` in the leaf worktree. No `Open for the plan:` questions in the design; no env values required (`env_names: []`, `grants: []`, no paid launches this pass).

## Read first

- `package.json` — lines 8 (`hooks:selftest`), 170 (`test:backlink-audit-spine` pattern), 188 (`framework:verify:cheap`), 203 (`hooks:verify:core`).
- `.claude/hooks/tests/verify-aliases.test.ts` — `unwiredNewTests` (~line 488), spine ignore-pattern test (~line 627), alias/file conflict tests (~lines 617, 622); the new wiring test lands beside the spine test.
- `.claude/hooks/tests/hooks-verify-chain.test.ts` — `hooks:verify:core` member list is inclusion-only; adding a member is safe.
- `.claude/hooks/tests/run-with-root-state-guard.test.ts` — verifies `hooks:verify:core` is a `bun run --sequential --no-exit-on-error` member list; adding a member is safe.
- `.claude/hooks/AREA.md` — selftest command doc (see Doc impact).
- `.claude/hooks/selftest-timings.json` — already holds stale keys for ignored files (`backlink-audit-spine`); the three moved files' keys go stale the same way, matching the existing pattern (stale keys are records, not read by coverage checks).

## Interfaces

- `unwiredNewTests(candidates, base|null, coverage, allowedOrphans)` in `verify-aliases.test.ts` — flags a tracked test file under `.claude/` or `integrations/` that is absent at `AKROGON_BASE` and covered by no `framework:verify` step. `AKROGON_BASE` is set in leaf worktrees (verified: `AKROGON_BASE=4884e34cb` equals `git merge-base HEAD origin/main`; readiness proof P3).
- `expandScriptFiles`/`directTokens`/`coreCoverage`/`findAliasConflicts`/`findConflicts` — the coverage machinery the wiring test and the existing conflict tests run on.
- `bun test --isolate <file> <file> <file>` accepts multiple explicit file args (verified live: all three moved files pass in one invocation, 3.6 s).

## Decisions

- **D1.** New alias `test:wiring-checks` = `bun test --isolate ./.claude/hooks/tests/verify-aliases.test.ts ./.claude/hooks/tests/validate-handoff-schema.test.ts ./.claude/hooks/tests/blueprint-resolution.test.ts`. `test:` prefix, file list in the order above; the `--isolate` flag satisfies the `every bun test invocation runs each file in a fresh global` test.
- **D2.** `framework:verify:cheap` gains `test:wiring-checks` appended after `test:backlink-audit-spine`.
- **D3.** `hooks:selftest` gains three `--path-ignore-patterns=<file>` flags (one literal path each, matching the existing spine form).
- **D4.** `hooks:verify:core` gains `test:wiring-checks` appended after `test:image-prop-wiring`.
- **D5.** `verify-aliases.test.ts` gains the new test shown under Criterion tests below. No other file edits; no other test moves; no rest-lane or core membership changes (suite-lanes owns those).

## Criterion proofs

### C1 — `bun run framework:verify:cheap` runs the three checks once each; `hooks:selftest` no longer runs them; every-script-reached-once passes

- **Observation:** `akrogon run-check --name cheap -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c "bun install --frozen-lockfile --backend=copyfile" && bun run framework:verify:cheap'` — the configured `checks.cheap` command, exit 0. Output shows the `test:wiring-checks` step running the three files (bun's per-file pass lines name `verify-aliases`, `validate-handoff-schema`, `blueprint-resolution`), `hooks:selftest` is not in cheap at all, and `verify-aliases`' own tests green (once-only, exclusion, conflicts). Before/after state: package.json keys; failure caught: unwired/moved check silently not running. Size: ~25 s. Rerun trigger: any package.json or `.claude/hooks/tests/` change; this is the leaf check, rerun on every implement/check/merge.
- **Condition trace (checked before the test was written):**
  - C1-a "each of the three runs once in cheap": violations = alias token listed twice, file still covered by `hooks:selftest`, file missing from alias. Case = the new wiring test asserts exact file expansion + `not.toContain` in selftest expansion. Red at plan: `check planned-red-wiring-test: 1` — `expandScriptFiles(..., 'test:wiring-checks')` → `[]` vs the three files (alias does not exist yet).
  - C1-b "every-script-reached-once in the cheap+core closure": violation = a script token reached twice. Existing case `no executable check alias is reached twice across cheap+core`. Shown red at plan by temporary edit duplicating `test:schema-version-bumps` in cheap: `(fail) ... "test:schema-version-bumps reached 2 times via framework:verify:cheap"`; edit discarded.
  - C1-c "no file covered twice": violation = a moved file still inside selftest expansion (i.e., ignore flag missing). Existing case `no test file is reached twice across cheap+core scripts`. Shown red at plan by temporarily deleting the spine `--path-ignore-patterns` flag: `(fail) ... ".claude/hooks/tests/backlink-audit-spine.test.ts: hooks:selftest, test:backlink-audit-spine"`; edit discarded.

### C2 — plant an unwired new tracked test file → `bun run framework:verify:cheap` exits non-zero and names it; removal passes

- **Observation (implementation verification, needs no committed test — the `unwiredNewTests` mechanism and its fixture case already exist and are themselves run by `test:wiring-checks` in cheap):**
  1. `mkdir -p .claude/wiring-plant && printf '<a bun:test one-liner>' > .claude/wiring-plant/plant.test.ts && git add .claude/wiring-plant/plant.test.ts` — the plant **must not** sit under `.claude/hooks/tests/` (selftest's directory arg already covers that path; verified at plan: a plant there stayed green).
  2. `akrogon run-check --name cheap-unwired-plant -- bun run framework:verify:cheap` → non-zero; `verify-aliases` failure output names `.claude/wiring-plant/plant.test.ts` in the `unwired` diff.
  3. `git rm -qf .claude/wiring-plant/plant.test.ts` then `akrogon run-check --name cheap-unwired-removed -- bun run framework:verify:cheap` → exit 0.
- **File-scope mechanism proof recorded at plan** (same red the cheap run shows at file scope): with the plant staged, `bun test --isolate ./.claude/hooks/tests/verify-aliases.test.ts` failed `framework:verify closure preserves...` with `unwired: [".claude/wiring-plant/plant.test.ts"]`; plant removed, file green again.
- Size: minutes (one extra cheap run each way). Rerun trigger: any change to coverage machinery or package.json wiring.
- **Condition trace:** the criterion's "must fail" condition is the guard's live binding — `AKROGON_BASE` set (verified env) + file under `.claude/` + tracked + uncovered. The plan demo above is the condition case; a plant under `.claude/hooks/tests/` was the traced negative (covered, correctly green).

### C3 — `bun run hooks:verify` still runs the three checks

- **Observation:** `akrogon run-check --name hooks-verify -- bun run hooks:verify` → exit 0; output lists the `test:wiring-checks` step inside `hooks:verify:core` (sequential runner names each member) and bun's per-file pass lines name the three files. Before/after: `hooks:verify:core` member list; failure caught: wiring checks silently dropped from the hooks suite. Size: several minutes (hooks suite). Rerun trigger: package.json wiring change; this is a criterion-named invocation, locked.
- **Condition trace:** "still runs" violations = alias absent from `hooks:verify:core` or a file still double-covered by selftest inside it. The wiring test's `hooks:verify:core` membership assertion and the per-file `not.toContain` cover both; red shown under C1-a.

### Model-choice criteria: none. All three criteria are mechanical.

## Criterion tests (committed before product code)

One new test in `.claude/hooks/tests/verify-aliases.test.ts` beside the spine test (already written and shown red — see C1-a):

```ts
test('wiring checks run under test:wiring-checks in cheap and hooks core, not hooks:selftest', () => {
  const wiringFiles = [
    '.claude/hooks/tests/verify-aliases.test.ts',
    '.claude/hooks/tests/validate-handoff-schema.test.ts',
    '.claude/hooks/tests/blueprint-resolution.test.ts',
  ];
  const tree = worktreeTree(sourceRoot);
  expect(expandScriptFiles(current.scripts, 'test:wiring-checks', tree)).toEqual(wiringFiles);
  expect(directTokens(script(current, 'framework:verify:cheap'))).toContain('test:wiring-checks');
  expect(directTokens(script(current, 'hooks:verify:core'))).toContain('test:wiring-checks');
  const selftestFiles = expandScriptFiles(current.scripts, 'hooks:selftest', tree);
  for (const file of wiringFiles) {
    expect(selftestFiles).not.toContain(file);
  }
});
```

Planned red: `check planned-red-wiring-test: 1` (`implementation/check-planned-red-wiring-test-1795287228476-4048349.log`) — `test:wiring-checks` expands to `[]` pre-change.

No other committed tests needed: C2's mechanism is already covered by the `unwiredNewTests` fixture test and the end-to-end cheap runs are an implementation verification; C3's command is locked and observed directly. No new proof machinery — all proofs use `bun test`, `bun run`, `akrogon run-check`.

## Checklist / waves

One unit; every wave holds one unit → **serial-solo** (A implements the plan itself, no workers).

### Wave 1 — U1: package.json wiring + verify-aliases test (owns `package.json`, `.claude/hooks/tests/verify-aliases.test.ts`)

1. Test commit first: the new wiring test above (commit carries the `Test-Change:` trailer — a case added to an existing test file).
2. `package.json`: add `test:wiring-checks` key (D1), add it to `framework:verify:cheap` (D2), add three `--path-ignore-patterns` flags to `hooks:selftest` (D3), add it to `hooks:verify:core` (D4).
3. Run C1 proof (the `checks.cheap` command) → green.
4. Run C2 plant verification (steps above) → red names the file, removal → green.
5. Run C3 proof `bun run hooks:verify` → green.

**Shared test resources:** none (no live fixtures, accounts or sites). **Dependencies:** none — disjoint from the other suite-regrowth leaves; suite-lanes consumes this leaf's package.json state afterward per design Q6.

## Doc impact (one line each)

- `.claude/hooks/AREA.md` — no change; the "full hook test suite" wording already tolerates ignored-out files (spine precedent).
- `docs/reference-index.md` — no change; the entry point is unchanged.
- `learnings/LESSONS.md` — no change warranted; nothing reusable beyond the recorded plant-location constraint in this plan.
- No other agent or human doc names these keys.

## Notes for review

- Brief/design agreement: design Q4 wording says "adds the alias to `hooks:verify:core`" while the brief lists owned keys including `hooks:verify:core`; consistent. The "each runs once per verify" phrasing means once inside `framework:verify` (alias reached once, files covered once) and once inside `hooks:verify` — `framework:verify:core` does not invoke `hooks:verify:core`, so there is no double run.
- `selftest-timings.json` keeps the moved files' stale keys, matching the existing `backlink-audit-spine` stale key.
- Operator blockers: none.

## Implementation notes

- 2026-11-21: Preserve the existing `hooks:selftest` 30-second Bun timeout in `test:wiring-checks`, as required by design Q5's rule against new ceilings. Cheap hit the new five-second default in `check-cheap-unwired-removed-1795288024444-646091.log`.
