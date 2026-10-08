# Brief-3: dispatch refusal (U3, wave 2)

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/foundation-check-split-u3

## 1. Goal

Implement plan D6 in context-build.ts: one `cross-owner-write` error shape at
dispatch time for both the batch lane and the apply-change lane, sharing the
REPAIR_OWNERS table from U1. Prerequisite: U1 has landed.

## 2. Numbered acceptance criteria

1. Batch branch: a repair unit whose kind is in REPAIR_OWNERS but owned by a
   different skill fails with `cross-owner-write: kind <k> is owned by
   <skill>[/<route>], not <skill>[/<route>]`.
2. Batch branch: a repair unit whose kind is in neither REPAIR_OWNERS nor the
   skill's `batch.repairs` still fails with `batch-unmapped-repair-kind`
   (the existing pin at inject-context.test.ts:474 stays green; check its
   fixture kind before editing).
3. New apply-change branch: a handoff for route `apply-change` carrying the
   `repair` input whose kind is not owned by (skill, route) per REPAIR_OWNERS
   fails with the criterion 1 error shape, including unknown kinds
   (fail closed).
4. A repair-less apply-change handoff passes through unchanged (all existing
   apply-change fixtures stay green).
5. `missing_fields` repair units for dev-extract-batch and `component` repair
   inputs for dev-build-astro apply-change are accepted.
6. `bun test ./.claude/hooks/tests/inject-context.test.ts` is green and the
   section 7 command is green.

## 3. Read-first list

- This skill folder's `ponytail.md` (at
  /home/ivan/.pi/agent/skills/implement-issue/ponytail.md).
- `.claude/skills/_shared/scripts/context-build.ts` around the batch repair
  branch (`batch-unmapped-repair-kind`) and `resolveRouteName`.
- `.claude/skills/_shared/scripts/gate-repairs.ts` REPAIR_OWNERS export (landed
  by U1; import it, do not redefine it).
- `.claude/hooks/tests/inject-context.test.ts` near line 474 (existing pin to
  preserve) plus one passing batch-repair case to copy.
- Plan D5/D6/D7 in
  /home/ivan/Work/infra/tamdoma/framework/issues/open/repair-owners/foundation-check-split/plan.md.
- Open the repo index only for a gap in this list.

## 4. Change list and needed interfaces

- `.claude/skills/_shared/scripts/context-build.ts`: import REPAIR_OWNERS;
  batch-branch error split (criteria 1-2); apply-change branch reading
  `handoff.inputs.repair.kind` with the resolved route name (criteria 3-4).
  Owner match for apply-change: `REPAIR_OWNERS[kind].skill === skillName &&
  REPAIR_OWNERS[kind].route === routeName`. No other behavior change.
- `.claude/hooks/tests/inject-context.test.ts`: add cases for criteria 1, 3,
  5 (extend the file; change no existing case).
- Chunks that must land first: U1 (REPAIR_OWNERS). Paths owned: the two files
  above. Shared test resource: none. Consumed output: U1's REPAIR_OWNERS.

## 5. Do-not, reasons and exceptions

- Do not edit gate-repairs.ts: U1 owns it and the table it landed is the
  contract. Exception: a revised brief from A.
- Do not touch batch-lane.ts, advance-phase.ts, blueprints or
  `.claude/hooks/checksums.json`: out of scope or owned by others. Exception:
  a revised brief from A.
- Do not change or delete any existing assertion. Reason: existing pins guard
  live dispatch. Exception: a revised brief from A citing the contradicting
  source.
- Do not change scope or an interface on a conflict; return a mismatch with
  evidence to the plan author. Exception: a revised brief from A authorizing
  that change.
- Restated: sibling files, checksums and existing assertions stay untouched
  because parallel units and live dispatch depend on them; conflicts come back
  as mismatches unless A revises this brief.

## 6. Ordered steps

1. Read context-build.ts, the REPAIR_OWNERS export, and the test pin
   (criteria 1-2).
2. Add the new test cases first and show them red (criteria 1, 3, 5).
3. Make the context-build.ts edit, rerun until green.
4. Run section 7 commands (criterion 6).
5. Commit only the two owned files with the Test-Change trailer from section 8.
6. Fill the section 8 report and return the commit ID.

Advisory size: 2 files, under 8 turns.

## 7. Commands

Scoped suite (run after installing deps):

```bash
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'
bun test ./.claude/hooks/tests/inject-context.test.ts
```

Resolved changed-tests command:

```bash
export AKROGON_BASE=9d839dc0bb0b022437788e26c9576845851eb1f7
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

Run nothing else: no criterion proofs, no other checks.

## 8. Done-when, evidence and report

Done when criteria 1-6 hold, both commands in section 7 are green, and one
commit with the trailer below is returned. End the commit message with:

```text
Test-Change: .claude/hooks/tests/inject-context.test.ts added cross-owner-write refusal and acceptance cases; no existing expectation changed
```

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
