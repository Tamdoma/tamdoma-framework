# Brief-2: convert pipeline-order unit-spec fixture to bare YAML

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/unit-spec-yaml-u2`
Base: `172cdc14cff486b9c2025d1d3c31dfb508b5d625`
All paths below are relative to the worktree root unless absolute.
Prerequisite landed: brief-1 commit (bare-YAML `readUnitSpec`) is on the lane HEAD this worktree was cut from.

## 1. Goal

Repair the one red full-suite test caused by the brief-1 rule change: `engine exposes schema/contract rule order as 22 -> 23 -> 24` in `rule-pipeline-order.test.ts` writes its unit-spec fixture as fenced-frontmatter `.md`, which the fixed rule now correctly rejects as `context-embed-spec-unreadable`. Convert that fixture to the bare-`.yaml` convention (plan D4). No rule change.

## 2. Numbered acceptance criteria

- B2-AC1: `bun test --isolate ./.claude/hooks/tests/rule-pipeline-order.test.ts` exits 0 with the `22 -> 23 -> 24` test passing and zero blocks in its enforcement run.
- B2-AC2: The fixture unit spec is bare YAML on a `.yaml` path with `inputs.voice` populated; no `---` fences remain in the written spec content. Demonstrate fail-before: the test fails on the current worktree HEAD (red) and passes after the edit (green).
- B2-AC3: Section 7 landing gate exits 0.

## 3. Read-first list

- `.claude/hooks/tests/rule-pipeline-order.test.ts` (failing test; fixture writer ~66-84, failing assertion ~224-230)
- `.claude/hooks/tests/context-embed.test.ts` (`unitSpecYaml` builder: the shape and style to mirror, minimal local copy — do not import across test files)
- `.claude/hooks/infrastructure/enforcement/rules/context-embed.ts` (`readUnitSpec`: bare-YAML parse, context only, do not edit)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` (follow it)
- Open the repo index only for a gap in this list.

## 4. Change list and needed interfaces

Owns exactly one file; chunks landing first: brief-1 (landed); shared test resources: none; consumed output: brief-1's `readUnitSpec` behavior (bare-YAML parse, null on missing or malformed).

- `.claude/hooks/tests/rule-pipeline-order.test.ts`: rename the `unitSpecPath` fixture to `unit-spec.yaml` and write bare YAML (`unit_id`, `unit_type`, `inputs.voice` populated, `source`, `status: pending`) instead of the fenced block. Touch nothing else: skill scaffold, handoff, manifest, and assertions stay as they are.
- Failing output pasted from B's full-suite run: `(fail) engine exposes schema/contract rule order as 22 -> 23 -> 24` with `Expected no blocks` violated because the fenced fixture now blocks `context-embed-spec-unreadable`; suite totals were 1879 pass, 1 fail across 122 files.

## 5. Do-not, reasons and exceptions

- Do not touch the rule, `checksums.json`, or any other file. Reason: B owns checksums surgically last; the rule is already correct. Exception: none.
- Do not weaken the test's assertions or the suite. Reason: repair must keep criteria green, not lower them. Exception: a revised brief from B.
- Do not edit docs or AREA files. Reason: plan names no affected doc. Exception: a revised brief from B.
- Do not run the full suite. Reason: full-suite ownership belongs to B after the final worker. Exception: none.
- Do not change scope or an interface; return a mismatch naming the conflicting requirement, the actual code evidence, and the smallest brief correction. Reason: the plan is the contract. Exception: a revised brief from B authorizing that change.
- Restated: only the one owned test file changes, assertions stay strict, full suite never; anything wider needs a revised brief from B.

## 6. Ordered steps

1. In the worktree, run `bun install` once, then run section 7 command (a) to confirm the red `22 -> 23 -> 24` failure on unmodified HEAD. (B2-AC1, B2-AC2)
2. In `.claude/hooks/tests/rule-pipeline-order.test.ts`, convert the unit-spec fixture to bare `.yaml` per section 4. (B2-AC2)
3. Run command (a) to green, then command (b) as the landing gate. (B2-AC1, B2-AC3)
4. Commit only the owned file on the detached worktree and return the commit ID with the section 8 report.
- Advisory size: about 1 file and under 4 turns. Work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Run from the worktree root. Full suite stays with B.

- (a) Owned-file check, for red/green iteration: `bun test --isolate ./.claude/hooks/tests/rule-pipeline-order.test.ts`
- (b) Landing gate, run as work lands: `AKROGON_BASE=172cdc14cff486b9c2025d1d3c31dfb508b5d625 bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

Done when B2-AC1..AC3 hold, only the owned file is committed, and the return pastes both commands' results with the red-before evidence. Limitations and unverified criteria stay explicit; no end-to-end artifact beyond the test file is required.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
