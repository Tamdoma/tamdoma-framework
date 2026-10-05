# Sub-brief 1: lane-orphan-check — scanner orphan rule + `crossSkillCalls` export

## 1. Goal

Close the lane-verb gap in `.claude/hooks/scripts/scan-skill-shape.ts`: a lane sentence outside every recognised directive's checked span becomes a blocking `cross_skill_lane_orphan` finding, and a new export `crossSkillCalls(skill, root)` returns per-skill cross-skill call rows. Plan decisions D1–D8, D10.

## 2. Acceptance criteria

From the leaf brief; every criterion gets fail-first or deliberate-break evidence:

1. An unfenced `CROSS_SKILL_LANE_SENTENCE` occurrence inside no recognised directive's checked span produces a `cross_skill_lane_orphan` finding and scanner exit 1. The new orphan tests fail on the pre-change scanner — run the test file before editing the script and record the red output.
2. Rewriting the test file's existing T34 is required: it currently builds a fenced directive PLUS a standalone unfenced sentence and asserts exit 0 — the sentence is now an orphan. Split it so the fenced-directive case stays clean and the standalone sentence becomes an orphan case. Cited reason: leaf brief criterion 1 makes the unfenced sentence a blocking finding.
3. `crossSkillCalls(skill: string, root: string)` returns `{ source, target, file, verb, args }[]` sorted by file position: recognised directive rows (verb = matched word), orphan rows (verb `'orphan'`, `target:''` when no known name covers it), `file` = `.claude/skills/<skill>/SKILL.md`, `args` = text between the target's closing backtick and the lane-sentence start with only ends trimmed (interior whitespace, punctuation, backticks preserved). A recognised directive with no sentence in its span still emits a row, `args` = trimmed remainder of the checked span after the target. Deliberate-break evidence: after implementation, temporarily neuter one path (e.g. return `[]` for orphan rows or mangle `args`) and show the matching test goes red; restore.
4. No regressions: every previously-green test in the file stays green except rewritten T34; `bun run hooks:parity && bun run contracts:verify` with AKROGON_BASE set exits 0.

## 3. Read-first list

- `/.claude/hooks/scripts/scan-skill-shape.ts` — `FindingKind` ~:28, `FINDING_CLASSIFICATION` ~:142, verb list + `CROSS_SKILL_LANE_SENTENCE` ~:156, `fencedLineIndices` ~:544, `crossSkillAdjacentText` ~:563, `checkCrossSkillLane` ~:585, `findSkillDirs` ~:170, `readText`/`normalizePathForReport` ~:165.
- `/.claude/hooks/tests/scan-skill-shape.test.ts` — reuse `setupFixture`, `skillMd`, `compliantTree`, `laneSentence`, `run`, `toExitCode`, `firstViolationKind`. T29–T43 show the adjacency expectations; T34 is the fixture to rewrite.
- `/<skill-dir>/ponytail.md` — read it.
- Copy pattern: adjacent span computation already in `checkCrossSkillLane`; do not write a second parser.

## 4. Change list and needed interfaces

Owns only: `.claude/hooks/scripts/scan-skill-shape.ts` and `.claude/hooks/tests/scan-skill-shape.test.ts`. No prerequisites, no shared test resource.

- New `FindingKind` member `cross_skill_lane_orphan`; `FINDING_CLASSIFICATION` entry `blocking`.
- Give `crossSkillAdjacentText` (or a wrapper) segment metadata: same joined text plus ordered `[{fromLine, toLine}]` segments so an offset in the joined text maps to a file line:col. Paragraph form keeps the two-segment join.
- Span record `{ line, form: 'list'|'table'|'paragraph', segments, startOffset, endOffset }`. Directive spans: `start` = match start, `end` = next known directive or cell end, exactly as :598-607 computes today. Recovery spans (below): `start` = closing-backtick end of the candidate name, `end` = form end with NO next-directive bound.
- Claim pass inside `checkCrossSkillLane`: for each directive span, claim every `indexOf` occurrence of the sentence whose mapped file position is inside `[start, end)`; then any unfenced unclaimed occurrence -> `cross_skill_lane_orphan` at its line. Sentences before the directive or before `start` never claim.
- Orphan target recovery (binding wording, corrects earlier versions): candidates are unfenced backticked names resolving in `skillNames`, at positions before the sentence, scanned in reverse. A candidate covers the sentence iff the sentence's position lies inside the candidate's OWN forward span: table row -> same cell only (unescaped `|` bound; `\|` stays inside); list item -> item plus indented continuations; paragraph -> its block plus following non-empty block. No next-directive bound. First covering candidate wins; none -> `target:''`, `args:''`.
- Export:

```ts
export interface CrossSkillCall { source: string; target: string; file: string; verb: string; args: string }
export function crossSkillCalls(skill: string, root: string): CrossSkillCall[]
```

Reads only `<root>/.claude/skills/<skill>/SKILL.md` via `readText` (ENOENT propagates); known names via `findSkillDirs(root)` basenames.

- Tests to add (continue the file's T-numbering/descriptive style): same-line `Call` verb orphan; verb-less paragraph + sentence in following block orphan; targetless orphan; `Call` verb with NO sentence -> clean; sentence inside fence -> clean; export rows for recognised `stage_1`, recognised `stage_2`, `Call`-verb `stage_1` orphan, verb-less preceding-block orphan, table-cell-boundary orphan (`| Call \`t\` ... | <sentence> |` -> `target:''`), fenced sentence gives no row, skill with no calls -> `[]`.

## 5. Do-not, reasons and exceptions

- Do not edit skill markdown, kit templates, the five-verb list, `skill-shape-contract.md`, or register/harness formats — the design's not-owned list; exception: none.
- Do not widen the verb list or add a markdown parser — one span definition serves everything; exception: none.
- Do not swallow ENOENT or return `[]` on a missing SKILL.md — propagating the throw is the repo convention; exception: none.
- Do not weaken or delete existing tests except T34, and only under criterion 2's cited reason; other red tests mean your implementation is wrong.
- Do not collapse whitespace inside `args` — the register hashes it; exception: none.
- A conflicting requirement, interface mismatch, or scale problem is a return-with-evidence, not a scope change — exception: a revised brief from A.
- Reasons restated: locked scope (no doc/kit/harness edits), single span definition (no second parser), repo error-handling convention (no fallback), register fidelity (byte-stable args), criterion protection (only T34 may change).

## 6. Ordered steps

1. Read the script and test file sections listed. Add the new tests INCLUDING the T34 rewrite to `scan-skill-shape.test.ts` (criterion 2). Run `bun test --isolate ./.claude/hooks/tests/scan-skill-shape.test.ts`; record red output naming the new orphan tests (criterion 1). Existing tests must stay green at this step.
2. Implement the script changes: kind + classification, segment-mapped adjacency, claim pass + orphan finding, recovery rule, `crossSkillCalls` export (criteria 1, 3).
3. Re-run the test file until green (criteria 1–3).
4. Deliberate-break evidence (criterion 3): break one export path, show its test red, restore, re-run green.
5. Run `AKROGON_BASE=852bf22ef1aa098c56bb8cb4c19f2c962e9ff21c bun run hooks:parity && bun run contracts:verify` (criterion 4).
6. Commit scanner + test in one commit; the message ends with a `Test-Change: .claude/hooks/tests/scan-skill-shape.test.ts <source and reason>` trailer naming what was added and that T34 was rewritten under leaf-brief criterion 1, other expectations unchanged.

Advisory size: 2 files, ~10–15 turns.

## 7. Commands

- Changed-test command: `AKROGON_BASE=852bf22ef1aa098c56bb8cb4c19f2c962e9ff21c bun run hooks:parity && bun run contracts:verify`
- Targeted file for red/green: `bun test --isolate ./.claude/hooks/tests/scan-skill-shape.test.ts`

## 8. Done-when, evidence and report

- All acceptance criteria green with the recorded red-first output and deliberate-break evidence; the changed-test command exits 0.
- Commit landed on the worktree HEAD with the `Test-Change:` trailer; report the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
