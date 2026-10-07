# Sub-brief U4: `context_paths` checker coverage in batch-lane-fixtures.test.ts

## 1. Goal

Extend `.claude/hooks/tests/batch-lane-fixtures.test.ts` so `dev-extract-batch` fixtures carry `context_paths`, positive cases assert it reaches `work.items`, and negative cases prove `check-batch-reads` refuses missing keys/elements naming the offender (plan U4).

## 2. Numbered acceptance criteria

1. Existing `dx` create fixture: units carry `context_paths` — `dx1` a custom composition path plus a meta-lookup path, `dx2` a second composition path plus the same meta-lookup path, `dx3` (review_only) a template composition path plus meta-lookup; every referenced file is written by `writeFixture`.
2. The dev-extract create test asserts the emitted `work.items` carry `context_paths` verbatim.
3. The dev-extract repair fixture's `dxr1` entry carries `context_paths` naming existing files.
4. New negative tests:
   - **(a)** a manifest unit without the `context_paths` key makes `create` exit 1 with stderr naming `missing required key context_paths` and the unit id
   - **(b)** a `review_only` unit whose `context_paths` element does not exist on disk fails `create` naming that path
   - **(c)** a repairs-envelope entry without `context_paths` makes `repair` exit 1 naming `mode repair` + `missing required key context_paths`
5. (a)-(c) fail at base `09f8b8047` where `dev-extract-batch` SKILL.md declares no `context_paths` in reads — prove red locally, then keep the cases.

## 3. Read-first list

- `.claude/hooks/tests/batch-lane-fixtures.test.ts` — the file you extend (336 lines)
- `.claude/skills/_shared/scripts/check-batch-reads.ts` — error text your tests match
- `.claude/skills/_shared/scripts/batch-lane.ts` — `emitHandoffs` calls `validateBatchReads` before emit
- `.claude/skills/dev-extract-batch/SKILL.md` — `batch.reads` (in your worktree still the base form; sibling unit U2 adds `context_paths`)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns: `.claude/hooks/tests/batch-lane-fixtures.test.ts` only.

Interfaces used: `runCreate`/`runRepair`/`writeFixture`/`firstItems`/`expectValid` helpers already in the file; `rootRef` for repo-rooted fixture paths. Negative-case stderr strings come from `check-batch-reads.ts` `fail()`: `check-batch-reads: unit <id> mode <mode> missing required key context_paths` and `check-batch-reads: unit <id> mode <mode> key context_paths path not found: <path>`.

Must land first: nothing to write. Shared test resource: `.temp/batch-lane-fixtures-test/` — this file alone owns it. Post-condition: after sibling U2's SKILL.md lands on the lane, every updated positive case and all negatives are green.

## 5. Do-not, reasons and exceptions

- Do not edit `dev-extract-batch/SKILL.md` or `check-batch-reads.ts` to make cases pass — the SKILL.md edit belongs to U2 and the checker needs none; exception: return a mismatch if live behavior contradicts.
- Do not weaken the existing `write-satellite-batch`/`design-variant-batch`/`write-batch` cases — they don't declare `context_paths` and stay untouched.
- Do not delete or rewrite existing expectations beyond adding `context_paths` to the `dx` fixtures — leaf requires the new declared read (brief #156), so old dx units without it would be invalid; the addition is the smallest update keeping them representative.
- Do not add a new test file — extend this one.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.

## 6. Ordered steps

1. Read the test file fully.
2. Add composition + meta-lookup fixture files and `context_paths` keys per criterion 1, assert passthrough per criterion 2, update `dxr1` per criterion 3.
3. Add negative tests (a), (b), (c).
4. Run `bun test ./.claude/hooks/tests/batch-lane-fixtures.test.ts` in your worktree: expect the three negatives red at base (reads lacks `context_paths` so the key isn't required — the refuse does not happen); confirm updated positive cases pass at base.
5. Commit the test file alone.

Advisory size: 1 file, under 10 turns.

## 7. Commands

`AKROGON_BASE=09f8b8047c826a5cc98d1d02b925427b3afcc062 && bun run hooks:parity && bun run contracts:verify`

Also run `bun test ./.claude/hooks/tests/batch-lane-fixtures.test.ts` (note: three new negatives red at base is expected — record their failing output).

## 8. Done-when, evidence and report

Test file extended; red/green evidence recorded: negative cases fail at base with the reads map not requiring `context_paths`, positive cases pass at base; both fully green after U2 on the lane. Commit carries a `Test-Change: .claude/hooks/tests/batch-lane-fixtures.test.ts <source and reason>` trailer.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
