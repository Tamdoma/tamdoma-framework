# Brief-5: composition and acceptance (U5, wave 3)

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/foundation-check-split-u5

## 1. Goal

Prove plan criteria 1 and 3 end to end at the real CLI boundary with one new
test file, then regenerate checksums.json as the last step. Prerequisites: U1,
U3 and U4 have landed.

## 2. Numbered acceptance criteria

1. Two gate runs (data and component handoffs) in one logs folder resolve to
   distinct run dirs via the real `gate-repairs.ts run-dir`.
2. From crafted per-check findings through real emit: the data envelope drives
   a real `batch-lane.ts repair` handoff asserting `repair`/`spec_path`/`path`
   passthrough for dev-extract-batch; the component envelope's fields build an
   apply-change handoff carrying `repair` plus output_path/project_name that
   real inject-context accepts.
3. Cross-receipt repair is refused: data repair reading the component run's
   receipt (or vice versa) fails with `GATE_RECEIPT_UNBOUND` or
   `GATE_HANDOFF_ID_MISMATCH`.
4. Real `advance-phase.ts --from` on each split phase succeeds with its own
   empty-envelope handoff, and refuses a cross-handoff and a non-empty
   envelope; the data, component, prep sequence is enforced (both gates must
   accept before page-assembly-prep is reachable).
5. `bun test
   ./.claude/hooks/tests/foundation-split-acceptance.test.ts` is green, all
   four earlier scoped suites are green, and checksums.json is regenerated
   last with the checksum test green.

## 3. Read-first list

- This skill folder's `ponytail.md` (at
  /home/ivan/.pi/agent/skills/implement-issue/ponytail.md).
- `.claude/hooks/tests/gate-repairs-adapter.test.ts` (copy the emit/repair
  CLI-driver and fixture-writing pattern).
- `.claude/hooks/tests/phase-advance-replays.test.ts` harness pattern
  (TEMP_ROOT, childEnv); reuse the pattern, do not edit that file.
- `.claude/workflow/scripts/advance-phase.ts` gate rule (~L283-345) and
  `.claude/skills/_shared/scripts/batch-lane.ts repair` usage.
- Plan D6/D7/D9 and the proof map in
  /home/ivan/Work/infra/tamdoma/framework/issues/open/repair-owners/foundation-check-split/plan.md.
- Open the repo index only for a gap in this list.

## 4. Change list and needed interfaces

- `.claude/hooks/tests/foundation-split-acceptance.test.ts` (new): criteria
  1-4. Crafted findings per check; per D12 no model run, tests start at the
  findings record. Scratch under `.temp/foundation-split-acceptance/`.
- `.claude/hooks/tests/fixtures/foundation-split/` (new): committed fixtures
  only if the test needs them.
- `.claude/hooks/checksums.json`: regenerate only, last step, via `bun
  .claude/hooks/scripts/generate-checksums.ts`.
- Chunks that must land first: U1 (adapter), U3 (refusal), U4 (blueprint
  phases). Paths owned: the files above. Shared test resource: none (own
  `.temp` subdir). Consumed output: U1/U3/U4 behavior.

## 5. Do-not, reasons and exceptions

- Do not edit any existing source or test file: this unit adds proof only.
  Exception: a revised brief from A.
- Do not edit phase-advance-replays.test.ts: reuse its harness pattern.
  Exception: a revised brief from A.
- Do not regenerate checksums until every other edit in this unit is final:
  regen must follow the last hook-tree edit. No exception.
- Do not change scope or an interface on a conflict; return a mismatch with
  evidence to the plan author. Exception: a revised brief from A authorizing
  that change.
- Restated: existing files stay untouched and checksums regenerate last
  because this unit is additive proof; conflicts come back as mismatches
  unless A revises this brief.

## 6. Ordered steps

1. Read the adapter test pattern and the advance-phase gate rule (criteria
   1-4).
2. Write the composition cases (criteria 1-3) against the real CLIs; show one
   deliberate break red first (for example, point a repair at the wrong run
   receipt and watch it refuse).
3. Write the acceptance cases (criterion 4) against the real advance-phase
   CLI with fixture hook state.
4. Run the new suite green.
5. Regenerate checksums, then run all five scoped suites plus the checksum
   test green (criterion 5).
6. Run the section 7 command.
7. Commit only owned files (no Test-Change trailer: new files only).
8. Fill the section 8 report and return the commit ID.

Advisory size: 2-3 files, under 12 turns.

## 7. Commands

Scoped suites (run after installing deps):

```bash
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'
bun test ./.claude/hooks/tests/foundation-split-acceptance.test.ts ./.claude/hooks/tests/gate-repairs-adapter.test.ts ./.claude/hooks/tests/inject-context.test.ts ./.claude/hooks/tests/blueprint-phase-split.test.ts ./.claude/hooks/tests/checksum-utils.test.ts
```

Resolved changed-tests command:

```bash
export AKROGON_BASE=9d839dc0bb0b022437788e26c9576845851eb1f7
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

Run nothing else: no other checks.

## 8. Done-when, evidence and report

Done when criteria 1-5 hold, both commands in section 7 are green, and one
commit is returned. No trailer (new files only).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
