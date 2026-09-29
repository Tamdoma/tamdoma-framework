# Brief U1: static two-group contract (sonnet-slot-group)

## 1. Goal

Build the static surface of the two-group slot pool: pool definition, 10 generated slots, 3 worker pin flips, per-skill oracle entries, group-aware static check, regenerated skill deps, and doc wording. Plan decisions D1, D2, D5, D6, D11 plus the doc half of D7. No runtime behavior changes.

## 2. Numbered acceptance criteria

1. `.claude/skills/_shared/constants/batch-slot-pool.json` matches the D1 shape in section 4 (2 groups, capacity 5 each, `session_max_claims: 5`).
2. `make-batch-slots.sh` renders all 10 slots from the pool; running it twice leaves `git diff` empty; slots 1-5 are Opus/medium and 6-10 are Sonnet/high.
3. `write-batch`, `write-satellite-batch`, `test-meta-tag-batch` pin `claude-sonnet-5-5`/`high`; model/effort line changes touch only those 3 `SKILL.md` files (slots 6-10 are new files, slots 1-5 byte-identical apart from regeneration).
4. `contracts:verify` passes with 8 new `operator-2026-09-29` oracle entries (3 workers `S1-A/E1`, slots 6-10 `X2-A/E1`), `OPERATOR_2026_09_29` extended with the same 8, and `X2-A/E1` added to the `AssignmentBasis` decision union.
5. Group check fires `slot-worker-pin-mismatch` for worker-vs-own-group mismatch, `slot-group-pin-divergent:<group>` for a divergent group pin, and `worker-pin-matches-no-group:<skill>` for a worker pin matching no group. Each has a fixture test.
6. `skill-effort-pins.test.ts` live test expects 91 skills (high 19, low 4, medium 60), SONNET set plus the 3 workers, slots 6-10 Sonnet/high assertions, and the regen test covers 10 slots with per-group pins.
7. `skill-dependencies.yaml` regenerated with `bun run generate:deps`; the deps-sync leg of `contracts:verify` passes.
8. The 4 docs in section 4 carry group-capacity wording.

## 3. Read-first list

- `.claude/skills/_shared/constants/batch-slot-pool.json`, `.claude/skills/_shared/scripts/make-batch-slots.sh`, `.claude/skills/meta-batch-slot-1/SKILL.md`
- Frontmatter of `.claude/skills/write-batch/SKILL.md`
- `.claude/workflow/scripts/contracts-verify.ts` oracle block (~340-490), `effortFixture`/`skillFile`/`operatorEntry` in `.claude/hooks/tests/contracts-verify.test.ts`
- `.claude/hooks/tests/skill-effort-pins.test.ts`
- The 4 docs: `.claude/workflow/orchestrator/parallel.md` (:65, :88, :103), `.claude/workflow/orchestrator/handoff-schema.md` (:304), `.claude/skills/write-content/SKILL.md` (:183), `.claude/skills/write-content/kit/contracts.md` (:365)
- ` /home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Pattern to copy: the existing `OPERATOR_2026_09_29` entries and their validation block in `collectEffortOracleFindings`.

## 4. Change list and needed interfaces

Files: pool JSON, generator script, 5 new slot dirs, 3 worker `SKILL.md`, `contracts-verify.ts`, `contracts-verify.test.ts`, `skill-effort-pins.test.ts`, `skill-dependencies.yaml` (generated), 4 docs.

Pool shape (D1):

```json
{
  "session_max_claims": 5,
  "groups": [
    {"name": "opus", "model": "claude-opus-5-5", "effort": "medium", "members": ["meta-batch-slot-1", "meta-batch-slot-2", "meta-batch-slot-3", "meta-batch-slot-4", "meta-batch-slot-5"], "capacity": 5},
    {"name": "sonnet", "model": "claude-sonnet-5-5", "effort": "high", "members": ["meta-batch-slot-6", "meta-batch-slot-7", "meta-batch-slot-8", "meta-batch-slot-9", "meta-batch-slot-10"], "capacity": 5}
  ]
}
```

Group check (D6): group slots by pool membership; each worker must match every slot of its own group; one shared pin per group; worker pin matching no group is a finding. Live pins come from `SKILL.md` frontmatter. Missing/unreadable pool file: treat all slots as one group (keeps fixture trees without a pool file on current semantics). New group fixture tests must write a D1 pool file into the fixture tree. Extend the `operatorEntry` helper for `operator-2026-09-29` decisions.

Doc edits: `parallel.md` :65/:88 pool wording to worker's group capacity, :103 dispatch to lowest free slot in the worker's group with wait/never-borrow rules; `handoff-schema.md:304` bound to worker's own group capacity; `write-content/SKILL.md:183` and `kit/contracts.md:365` to group-capacity wording.

Prerequisites: none, this unit lands first. Owned paths: the files above. Consumed output: none. U2/U3 consume the D1 pool shape and pins from this unit's commit.

## 5. Do-not, reasons and exceptions

- Do not touch runtime files (`batch-lane.ts`, `validate-handoff-schema.ts`, `hook-state-tracking.ts`, live scripts): U2/U3 own them and parallel edits conflict. Exception: none.
- Do not change `effort-guard.ts`, `effort-evidence.ts`, or any other skill's pins: locked by D11 and the brief scope. Exception: none.
- Do not invent new finding names beyond section 2: checkers and tests key on the plan's names. Exception: a revised brief from B.
- Do not hand-edit `skill-dependencies.yaml`: it is generated, hand edits go stale. Exception: none, run `generate:deps`.
- Return a mismatch with evidence to B instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.
- Reasons restated: parallel-unit conflicts, locked scope, stable checker names, generated-file freshness. Exceptions restated: only a revised brief from B lifts one.

## 6. Ordered steps

1. Pool JSON to D1 shape (criterion 1).
2. Generator to read groups via jq and render per-group pins; run it; run again and show empty diff (criterion 2).
3. Flip the 3 worker pins; show the `git diff` file list (criterion 3).
4. Oracle entries + `X2-A/E1` decision + frozen map extension (criterion 4).
5. Group check in `collectEffortOracleFindings` with missing-pool fallback; write new fixture tests first (red), then implement (green), keeping T35/T36 green (criterion 5).
6. `skill-effort-pins.test.ts` counts, sets, regen test (criterion 6).
7. `bun run generate:deps` (criterion 7).
8. The 4 doc edits; grep each doc for remaining stale pool-size claims (criterion 8).
9. Section 7 commands (all criteria).

Advisory size: about 17 files and under 40 turns; 5 slots are generated and 7 edits are one-liners, substantive work is the pool, generator, `contracts-verify.ts`, and 2 test files. Work clearly beyond this returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Run `bun install` once in the worktree first. Then the changed-test gate only:

```bash
export AKROGON_BASE=6a6903505f92c0dfa7490b336d9ceeae70b6a018 && bun run hooks:parity && bun run contracts:verify
```

Targeted red/green runs for this unit's tests:

```bash
bun test ./.claude/hooks/tests/skill-effort-pins.test.ts
bun test ./.claude/hooks/tests/contracts-verify.test.ts
```

Do not run the full suite; B runs it.

## 8. Done-when, evidence and report

Done when criteria 1-8 hold with pasted command results: generator double-run diff, worker diff file list, `contracts:verify` output, both targeted test outputs, and the stale-claim grep output. Report the commit ID on the worker worktree.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
