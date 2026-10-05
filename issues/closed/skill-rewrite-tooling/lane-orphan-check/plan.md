# Plan: lane-orphan-check

Locked design stands: one checked-span definition serves the missing-annotation finding, the new orphan finding, and the `crossSkillCalls` export. Resolved from debate: new kind `cross_skill_lane_orphan` (B conceded), target recovery reuses the forward window from the candidate name (B's F1/F2 corrections, adopted), args is trim-only byte-stable, T34 rewritten (both rebuttals).

## Read first

- `.claude/hooks/scripts/scan-skill-shape.ts` — `FindingKind` :28-39, `FINDING_CLASSIFICATION` :142-155, verb list + `CROSS_SKILL_LANE_SENTENCE` + list marker :156-158, `fencedLineIndices` :544-556, `blockEndIndex` :558-561, `crossSkillAdjacentText` :563-583, `checkCrossSkillLane` :585-612, `scanRepo` :697-771, `toExitCode` :789.
- `.claude/hooks/tests/scan-skill-shape.test.ts` — `setupFixture`/`skillMd`/`compliantTree`/`laneSentence`/`run` helpers, T29-T43 adjacency suite, T34 (to rewrite).
- `.claude/workflow/skill-shape-contract.md` `#cross-skill-lane-annotation` — adjacency semantics this code mirrors; new kinds default blocking.
- Consumer: `issues/open/skill-rewrite-tooling/rewrite-proof-harness/design.md` :56 (`crossSkillCalls(skill, root)`), :62-66 (finding identity = skill, kind, file, message).
- Live carriers: `admin-satellite-decommission{,-abort,-stage2}/SKILL.md`, `admin-satellite-status/SKILL.md` — four `Invoke \`...\` with action \`...\`.` list items.

## Decisions

- **D1.** New `FindingKind` `cross_skill_lane_orphan`, classified `blocking`. One union member + one table entry; renderers are generic. Distinguishes sentence-without-directive from directive-without-sentence for both the harness's kind-based identity and human review.
- **D2.** `crossSkillAdjacentText` gains a segment-mapped variant: same joined text, plus ordered `[{fromLine, toLine}]` segments so any offset in the joined text maps to a file line:col. Paragraph form keeps its two-segment join (block + following non-empty block).
- **D3.** Internal span record per relevant occurrence: `{ line, form: 'list'|'table'|'paragraph', segments, startOffset, endOffset }`. For directives, `startOffset` = match start, `endOffset` = next known directive or cell end (existing bounds verbatim, :598-607). For orphan target recovery, `startOffset` = closing-backtick end of the candidate name, `endOffset` = form end without the next-directive bound.
- **D4.** Claims: for each directive span, every lane-sentence occurrence whose file position falls inside `[start, end)` of its joined text is claimed (full containment, iterated `indexOf`, not line-overlap). Sentences before the directive or starting before `start` never claim. Any unfenced unclaimed occurrence emits `cross_skill_lane_orphan` at its own line, one per occurrence.
- **D5.** Orphan target recovery (B's corrections, binding): candidates are unfenced backticked names resolving in `skillNames`, at file positions before the sentence, scanned in reverse order. A candidate covers the sentence iff the sentence's position lies inside the candidate's own D3 span — i.e. the existing form windows applied to the name's line: table row -> same cell (unescaped-`|` bound, escaped `\|` stays inside); list item -> item plus indented continuations; paragraph -> its block plus the following non-empty block. No next-directive bound for recovery. First covering candidate wins; none -> `target: ''`, `args: ''`. Fenced names excluded by construction.
- **D6.** `crossSkillCalls(skill, root)`: reads `<root>/.claude/skills/<skill>/SKILL.md` only (`readText`; missing file propagates ENOENT — no fallback). Known names via `findSkillDirs(root)` basenames (avoids `discoverSkills` reading all subroutines). Returns directive rows plus orphan rows, sorted by file position (line, col). Interface:

```ts
export interface CrossSkillCall { source: string; target: string; file: string; verb: string; args: string }
export function crossSkillCalls(skill: string, root: string): CrossSkillCall[]
```

`file` = `normalizePathForReport(root, skillPath)` -> `.claude/skills/<skill>/SKILL.md` (identical for fixture and live roots). `verb` = matched word or `'orphan'`.
- **D7.** `args` rule (both slots agreed): text between the target's closing backtick and the lane-sentence start, trim ends only — punctuation, backticks, interior whitespace and newlines preserved (live row: `with action \`stage_1\`.`). Recognised directive with no sentence in span: row still emitted, `args` = trimmed remainder of its checked span after the target; the `cross_skill_lane` violation still fires. For orphan rows `args` = text between the recovered target's closing backtick and the sentence start, same trim rule.
- **D8.** T34 rewrite: drop the "canonical sentence alone is clean" clause (now an orphan); keep fenced-directive coverage and add a fenced-sentence-alone clean case. New orphan tests fail on the old code — that is the required fail-first evidence; existing clean tests guard unchanged behavior throughout.
- **D9.** Not owned, per design: skill markdown, kit templates, the five-verb list, `skill-shape-contract.md` (known doc gap, see limitations), register/harness formats.
- **D10.** No credentials: design names no env vars. No grants, probes, or live calls; chain/live-run rules do not apply.

## Needed interfaces

- `crossSkillCalls` + `CrossSkillCall` (D6) — consumed by `rewrite-proof-harness`.
- Internal only: segment-mapped adjacency (D2), span record (D3), claim pass (D4). No other exports change; `scanRepo`, `toExitCode`, report shapes and CLI flags untouched.

## Implementation checklist

### Wave 1 (single unit — one file pair, agreed by both slots)

**U1: scanner + tests**
- Owns: `.claude/hooks/scripts/scan-skill-shape.ts`, `.claude/hooks/tests/scan-skill-shape.test.ts`
- No shared test resource; no dependencies.
- Steps:
  1. Write failing tests first (list below); run `bun test --isolate ./.claude/hooks/tests/scan-skill-shape.test.ts`, capture the red output.
  2. Implement D1-D7 in `scan-skill-shape.ts`.
  3. Re-run until green; run live `--json` compare (V2); run checks (V4).
- New/changed tests (names indicative, T-numbers continue the file's sequence):
  - Rewrite **T34**: fenced directive + fenced sentence -> exit 0; standalone unfenced sentence alone -> `cross_skill_lane_orphan`, exit 1.
  - Orphan, same line: `Call \`admin-target-skill\` with action \`stage_1\`. <sentence>` -> orphan, exit 1.
  - Orphan, following block: verb-less `` `admin-target-skill` `` paragraph, sentence in next block -> orphan.
  - Orphan, targetless: sentence with no backticked names -> orphan, exit 1.
  - Negative: `Call \`admin-target-skill\`` with NO sentence anywhere -> exit 0 (legal escape).
  - Negative: sentence inside a fence -> exit 0.
  - Claim still works: existing T30/T31 shapes remain green (no new test needed — they assert exit 0 and would catch a claim miss).
  - `crossSkillCalls`: fixture source `Invoke \`admin-target-skill\` with action \`stage_1\`. <sentence>` -> row `{source:'admin-source-skill', target:'admin-target-skill', file:'.claude/skills/admin-source-skill/SKILL.md', verb:'Invoke', args:'with action \`stage_1\`.'}`.
  - `crossSkillCalls`: same body, `stage_2` -> identical row except `args:'with action \`stage_2\`.'` (action-change isolation).
  - `crossSkillCalls`: same body, `Call` verb, `stage_1` held constant -> `{verb:'orphan', target:'admin-target-skill', args:'with action \`stage_1\`.'}` (verb-change isolation).
  - `crossSkillCalls`: verb-less preceding block `Call`-free paragraph case -> `{verb:'orphan', target:'admin-target-skill'}`.
  - `crossSkillCalls`: table fixture `| Call \`admin-target-skill\` with action \`stage_1\`. | <sentence> |` -> orphan row with `target:''` (cell boundary per D5).
  - `crossSkillCalls`: sentence inside a fence contributes no row.
  - `crossSkillCalls`: skill with no calls -> `[]`.
- Docs: none affected. `skill-shape-contract.md` records no orphan clause — recorded gap, no edit (D9).

## Acceptance mapping

| # | Criterion | Proof command | Failure caught | Size | Rerun trigger |
|---|-----------|---------------|----------------|------|---------------|
| V1 | C: orphan -> blocking finding, exit 1; fails before fix | `bun test --isolate ./.claude/hooks/tests/scan-skill-shape.test.ts` — new orphan tests red on old code, green after | Lane check dropped by verb rewording; over-broad flagging (clean/fence cases) | seconds | Any change to `checkCrossSkillLane`, adjacency, or the finding table |
| V2 | C: no new finding on today's skills | `bun .claude/hooks/scripts/scan-skill-shape.ts --json` before the change and after; diff all fields except `elapsed_ms`; record both exit codes and the diff in `implementation/` evidence under the leaf folder | False-positive orphan on the four live carriers or `_template` | seconds | Any change to span, claim or recovery logic |
| V3 | B: `crossSkillCalls` returns the call rows | same test file — the export cases above; deliberate-break evidence: temporarily neuter orphan recovery / args extraction, show the corresponding test goes red | Reworded call invisible to the register; action drift unread; rows duplicated or merged | seconds | Any change to the export or span machinery |
| V4 | Configured checks | `bun run hooks:parity && bun run contracts:verify` (the leaf's `checks.test`), plus `bun run hooks:selftest` (owns the new test file) and `bun run hooks:typecheck` | Type drift; suite-level regressions; contract drift | selftest: minutes; others: seconds | Final source/test changes |

Slow-run: none; nothing here runs long enough to need restart boundaries.

## Known limitations (preserved, not fixed)

- A reworded call with NO lane sentence is invisible — the contract protects lane sentences, not arbitrary prose (both slots agree; out of scope).
- `skill-shape-contract.md#cross-skill-lane-annotation` does not state the orphan obligation. Outside owned paths; seed for follow-up, no edit this leaf.
- Orphan `target` is best-effort recovery, not proof of a call: a lane sentence near unrelated backticked names may attribute the nearest covering one.
