# Position A: lane-orphan-check

## Read first

- `.claude/hooks/scripts/scan-skill-shape.ts` — `FindingKind` :28-39, `FINDING_CLASSIFICATION` :142-155, verb list + `CROSS_SKILL_LANE_SENTENCE` :156-158, `crossSkillAdjacentText` :561-583, `checkCrossSkillLane` :585-612, `scanRepo` :697, `toExitCode` :789.
- `.claude/hooks/tests/scan-skill-shape.test.ts` — fixture helpers (`setupFixture`, `skillMd`, `compliantTree`, `laneSentence`, `run`) and the T29-T43 adjacency suite.
- `.claude/workflow/skill-shape-contract.md` `#cross-skill-lane-annotation` — states the five-verb directive rule and "New scanner finding kinds default to blocking unless the contract explicitly classifies them as report-only."
- Live lane carriers: `admin-satellite-decommission/SKILL.md:38`, `admin-satellite-decommission-abort/SKILL.md:36`, `admin-satellite-decommission-stage2/SKILL.md:33`, `admin-satellite-status/SKILL.md:38` (all list-form `Invoke \`x\` with action ...`).
- Consumer contract: `issues/open/skill-rewrite-tooling/rewrite-proof-harness/design.md:56` consumes `crossSkillCalls(skill, root)` for the lane register rows.

## Recommendation

One checked-span definition drives all three outputs: the missing-annotation finding, the orphan finding, and `crossSkillCalls`. Refactor `checkCrossSkillLane` into a private span iterator that yields, per recognised directive, its line, verb, target, the `adjacentText` string and its segment-to-file-line mapping, and the `[start, end)` bounds the existing code computes. `checkCrossSkillLane`, the new orphan pass, and `crossSkillCalls` all consume it.

Finding kind: new `cross_skill_lane_orphan` added to the `FindingKind` union and `FINDING_CLASSIFICATION` as `blocking` (exit 1 through the existing table; the contract defaults new kinds to blocking). It is a different failure mode from `cross_skill_lane` (sentence without directive vs directive without sentence); conflating them into one kind makes every report and test message do the disambiguation the kind field already does for free.

## Concrete changes

All changes in `scan-skill-shape.ts` plus tests in `scan-skill-shape.test.ts` (reuse its helpers; no new test file).

### 1. Segment-mapped adjacency (private refactor)

`crossSkillAdjacentText` currently returns one joined string where paragraph form concatenates two disjoint blocks. For claim bookkeeping the iterator needs the same text plus a segment list `[{fromLine, toLine}, ...]` in join order, so an `adjacentText` offset maps back to a file `line:col`. Implement as one function returning `{ text, segments }`; the existing call sites keep using `text`.

### 2. Claims + orphan pass inside the lane check

Before or interleaved with the directive loop, for each directive whose slice `adjacentText[start, end)` contains the sentence: claim every contained occurrence by mapping each `indexOf` hit to its file position (iterate matches, not just the first, so two sentences in one window both claim). Then scan all non-fenced lines: any `CROSS_SKILL_LANE_SENTENCE` occurrence whose position is unclaimed emits `cross_skill_lane_orphan` with `path: skillPath`, `line` set. The existing per-directive missing-annotation finding is unchanged.

### 3. `crossSkillCalls(skill, root)` export

```ts
export interface CrossSkillCall { source: string; target: string; file: string; verb: string; args: string }
export function crossSkillCalls(skill: string, root: string): CrossSkillCall[]
```

- Skill names via `findSkillDirs(root)` basenames — `discoverSkills` would read every subroutine needlessly; only names are needed to resolve backticked targets.
- Reads `<root>/.claude/skills/<skill>/SKILL.md` with `readText`; a missing file throws ENOENT, no fallback (repo convention).
- Directive rows: `verb` is the matched word, `target` is the backticked name, `file` is `normalizePathForReport(root, skillPath)` (= `.claude/skills/<skill>/SKILL.md`, stable for both fixture and live roots). `args` is the trimmed text of the checked span between the target's closing backtick and the sentence start; when no sentence is in the span, the trimmed remainder of the span after the target. Emitted even when the directive violates, since the register records the call, not its compliance.
- Orphan rows: for every unclaimed sentence occurrence, `verb: 'orphan'`; `target`/`args` come from the last backticked known skill name inside a mirrored preceding-adjacency window — the sentence's own block plus the previous non-empty block for paragraph form, same list-item continuation for list form, same line for table rows. That mirror covers the two real rewrites: same-line verb rewording and a dropped-verb preceding paragraph. No known name in the window gives `target: ''`, `args: ''`, exactly as the design specifies.
- Rows sorted by file position (line, then column); directive rows and orphan rows merge in source order so the list is stable for register hashing.

### 4. Tests (in `scan-skill-shape.test.ts`, written red first)

- C: same-line `Call \`admin-target-skill\` with action \`stage_1\`. <sentence>` -> exit 1, `cross_skill_lane_orphan` present.
- C: bare `<sentence>` with no backticked names -> orphan, exit 1.
- C: lane sentence in a following block after a verb-less `\`admin-target-skill\`` paragraph -> orphan (proves the preceding-block window, the paragraph rewrite shape).
- C negative: verb-less `Call \`admin-target-skill\`` with NO sentence -> exit 0 (no directive, no orphan; the escape that stays legal).
- C negative: fenced `<sentence>` alone -> exit 0 (fences already exempt; prevents fence regressions).
- C live-carrier shape: the T30 `Run \`x\` now.` + following-block sentence and T31 list forms keep exit 0 with zero orphan findings (sentence claimed).
- B: `crossSkillCalls('admin-source-skill', root)` returns `[{verb:'Invoke', target:'admin-target-skill', args:'with action \`stage_1\`.'}]` for the recognised call; a second variant body where the same sentence follows `Call \`admin-target-skill\` with action \`stage_2\`.` returns `verb:'orphan'`, same target, `args:'with action \`stage_2\`.'` — one recognised call, one reworded call, and the action-change assertion in one fixture pair.
- B edge: `crossSkillCalls` on a skill with no calls returns `[]`.

### 5. Live-tree check

Run `bun .claude/hooks/scripts/scan-skill-shape.ts --json` before and after; diff the five findings arrays. Expected: identical (T-LIVE already asserts exit 0, but the criterion names the JSON compare explicitly).

## Risks

- R1: Orphan false positive on live tree blocks every merge. Verified by grep: the only SKILL.md occurrences are the four `Invoke` carriers plus `_template/SKILL.md`, which `findSkillDirs` excludes (its sentence is a wrapped HTML comment — a second reason exclusion matters). T-LIVE catches any miss.
- R2: Two-segment paragraph windows make offset mapping buggy — a claimed sentence could map to the wrong file position, producing a false orphan or a missed claim. Mitigated by tests covering sentence in own block (same line), following block, and list-continuation positions.
- R3: `skill-shape-contract.md` documents only the directive rule. The orphan rule is scanner behavior the contract never describes. Minimal scope says add nothing; a one-sentence addition to `#cross-skill-lane-annotation` keeps the doc honest. I flag it as an implementer decision, not a requirement.
- R4: `args` boundary is loosely specified ("text between the backticked target and the lane sentence"). My pinning (span remainder, trailing period kept — matching the design's own example `with action \`stage_1\``) is a judgment call the peer may contest; worth one rebuttal look.

## Simpler alternative

Flag any lane sentence on a line containing no recognised directive — no spans, no claiming, ~10 lines. Rejected: it misses the paragraph-form rewrite (verb-less name in block one, orphaned sentence in block two), which is exactly the shape this leaf exists to catch, and it produces a different span definition than the one the design mandates for both rules. The mirrored-window machinery is the same adjacency code already written; the saving is not real.

## Acceptance evidence

- C: the four orphan/negative tests above are red before the fix, green after; `toExitCode` 1 on orphan fixtures.
- B: `crossSkillCalls` test asserts source, target, file, verb and args fields on both fixture bodies.
- No-regression: `bun test --isolate ./.claude/hooks/tests/scan-skill-shape.test.ts` green, live `--json` diff identical, `bun run hooks:selftest` and `bun run hooks:typecheck` clean.
