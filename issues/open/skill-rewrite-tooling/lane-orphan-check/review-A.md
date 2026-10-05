# Review A: lane-orphan-check

Base: `852bf22ef1aa098c56bb8cb4c19f2c962e9ff21c` · Reviewed head: `d87137bd2`

Diff inspected in full: `.claude/hooks/scripts/scan-skill-shape.ts` (+237/-27), `.claude/hooks/tests/scan-skill-shape.test.ts` (+102/-5). One commit with `Test-Change:` trailer naming the added cases and the T34 rewrite reason.

## Verified against plan and criteria

- D1 kind/classification: `cross_skill_lane_orphan` added to the union and `FINDING_CLASSIFICATION` as blocking; `toExitCode` needs no change (violations path). ✓
- D2 segments: `crossSkillAdjacentText` returns identical joined text plus ordered segments; list/table/paragraph forms preserved (T29–T43 all green). ✓
- D4 claims: per-occurrence containment `column <= offset < end`; iterated over every occurrence, claimed by mapped file position; fenced occurrences never enter `sentences`/`candidates`. ✓
- D5 recovery (B's corrections): candidates = unfenced backticked names in `skillNames` before the sentence; coverage = candidate's own form span, unescaped-`|` bound for table rows, no next-directive bound. T58 proves cell isolation. ✓
- D6/D7 export: `crossSkillCalls` reads only the named SKILL.md (`ENOENT` propagates), names from `findSkillDirs` basenames, rows in file order, `file` literal `.claude/skills/<skill>/SKILL.md`; `args` trims ends only, ends at claimed sentence or span end; `T57` asserts `with action \`stage_1\`.` verbatim and isolates action-change vs verb-change. ✓
- Criterion 1 fail-first: recorded 8 red on pre-change scanner (T34, T52–T54, T57–T60) → 68/0 after. ✓
- Criterion 2: `implementation/scan-before.json` vs `scan-after.json`, exit 0 both, identical except `elapsed_ms`. ✓
- Criterion 3 deliberate break: orphan rows suppressed → T57 red → restored → green. ✓
- Checks rerun on this head: test file 68/0; `hooks:parity` 17/0; `contracts:verify` ok; `hooks:selftest` 2181/0; `hooks:typecheck` clean. No rerun needed — no code changed since.

## Adversarial trace (no defects found)

- Directive-after-sentence on one line: sentence stays unclaimed → orphan + `cross_skill_lane` (T41 shapes preserved).
- Sentence starting inside a span but running past `end`: claimed by start offset, directive's `.includes` still fails → `cross_skill_lane` only; consistent contract reading.
- Following-block satisfaction via a fenced lane sentence: `.includes` sees it, fenced occurrence never claims/orphans — pre-existing behavior, unchanged.
- Multiple directives, next-directive bound, escaped `\|`, table last-cell bound: traced correct through `laneCandidateCovers` and the claim loop.
- `crossSkillCalls('..')` traversal: internal harness API with operator-controlled unit names; no attacker-reachable path. Not a defect.

## Nits

- N1: `laneCandidateCovers` applies the unescaped-`|` bound to every form, not just table rows, so a bare pipe in prose truncates a list/paragraph candidate's coverage and the orphan row loses its target (the blocking finding still fires). Deferred: no live SKILL.md has a bare `|` in prose before a lane sentence; promote when one does.
- N2: `crossSkillAdjacentText` is recomputed per directive in three places plus once per claim candidate — O(directives × sentences) on files under 500 lines; negligible today. Deferred: promote if scan `elapsed_ms` regresses.
- N3: a lane sentence inside YAML frontmatter (`---` block) is an unfenced occurrence and would flag a false-positive orphan. Deferred: no live file does this and `description:` quoting the sentence is hypothetical; promote when a frontmatter carries it.

## Docs

No `AREA.md` in the diff. `skill-shape-contract.md#cross-skill-lane-annotation` still describes only the directive rule — recorded as a known limitation in plan.md and report.md per the locked not-owned list. No documented behavior otherwise changed.

## Verdict: nits

## Re-review after check.fix, 2026-10-05

Repair diff: none on the branch — the merge-check failure was a missing `node_modules` in the lane worktree; fix was `bun install --frozen-lockfile` plus a `framework:verify` rerun (fast + core, exit 0, ~32 min, zero nonzero child exits; log `$TMPDIR/lane-orphan-verify/framework-verify.log`). Reviewed head unchanged at `d87137bd2`; all prior findings and nits stand. Verdict: nits.
