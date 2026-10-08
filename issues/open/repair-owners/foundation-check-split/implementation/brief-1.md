# Brief-1: gate adapter (U1, wave 1)

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/foundation-check-split-u1

## 1. Goal

Implement plan D3 plus D5 in gate-repairs.ts and prove them with adapter
tests. D3 adds two ROUTE_KINDS entries for the split foundation phases. D5
adds one exported owner table. Nothing else in that file changes.

## 2. Numbered acceptance criteria

1. `ROUTE_KINDS` contains `development-foundation-data-verify:
   ['missing_fields']` and `development-foundation-component-verify:
   ['component']`; the old `development-foundation-verify` entry is unchanged.
2. gate-repairs.ts exports `REPAIR_OWNERS` exactly as `{ missing_fields:
   {skill: 'dev-extract-batch', route: null}, component: {skill:
   'dev-build-astro', route: 'apply-change'} }`, typed `Record<string, {skill:
   string; route: string | null}>`.
3. Extended adapter tests cover both new routes (fail writes the exact
   envelope, pass writes `repairs: []`, halt writes nothing).
4. A `component` finding under the data route and a `missing_fields` finding
   under the component route each exit 1 with `UNMAPPABLE_FINDING` and write
   no file.
5. A D8 script-producer finding (kind `missing_fields`, unit_id
   `script:<family>/<page-id>`, `producer` naming
   `.claude/skills/dev-build-astro/scripts/extract-template-family.ts`) under
   the data route emits an envelope carrying that naming, with no `unmappable`.
6. `bun test ./.claude/hooks/tests/gate-repairs-adapter.test.ts` is green and
   the section 7 command is green.

## 3. Read-first list

- This skill folder's `ponytail.md` (at
  /home/ivan/.pi/agent/skills/implement-issue/ponytail.md).
- `.claude/skills/_shared/scripts/gate-repairs.ts` (ROUTE_KINDS, mapFindings,
  emit).
- `.claude/hooks/tests/gate-repairs-adapter.test.ts` (copy the ROUTES loop
  pattern for new entries; extend it, do not fork it).
- Plan D3/D5/D8/D11 in
  /home/ivan/Work/infra/tamdoma/framework/issues/open/repair-owners/foundation-check-split/plan.md.
- Open the repo index only for a gap in this list.

## 4. Change list and needed interfaces

- `.claude/skills/_shared/scripts/gate-repairs.ts`: add the two ROUTE_KINDS
  entries (criterion 1) and the exported REPAIR_OWNERS table (criterion 2).
  No other change: no per-kind field validation, no emit logic change.
- `.claude/hooks/tests/gate-repairs-adapter.test.ts`: extend the ROUTES array
  with both new phases; add cross-kind refusal cases (criterion 4) and the D8
  script-producer case (criterion 5).
- Chunks that must land first: none. Paths this unit owns: the two files
  above. Shared test resource: none. Consumed output: none.

## 5. Do-not, reasons and exceptions

- Do not touch batch-lane.ts, advance-phase.ts, context-build.ts or any
  blueprint: sibling units own them, and this unit's contract is the adapter
  only. Exception: a revised brief from A.
- Do not touch `.claude/hooks/checksums.json`: U5 regenerates it last; a
  parallel write would go stale. No exception.
- Do not change or delete any existing assertion: extend the ROUTES loop and
  add cases. Reason: existing pins guard live gates. Exception: a revised
  brief from A citing the contradicting source.
- Do not change scope or an interface on a conflict; return a mismatch with
  evidence to the plan author. Exception: a revised brief from A authorizing
  that change.
- Restated: sibling files, checksums and existing assertions stay untouched
  because parallel units and live gates depend on them; conflicts come back as
  mismatches unless A revises this brief.

## 6. Ordered steps

1. Read gate-repairs.ts and the adapter test (criteria 1-2).
2. Add the new adapter cases first and show them red (criteria 3-5).
3. Make the gate-repairs.ts edit (criteria 1-2), rerun until green.
4. Run section 7 commands (criterion 6).
5. Commit only the two owned files with the Test-Change trailer from section 8.
6. Fill the section 8 report and return the commit ID.

Advisory size: 2 files, under 8 turns.

## 7. Commands

Scoped suite (run after installing deps):

```bash
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'
bun test ./.claude/hooks/tests/gate-repairs-adapter.test.ts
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
Test-Change: .claude/hooks/tests/gate-repairs-adapter.test.ts added split-phase route, cross-kind refusal and script-producer cases; no existing expectation changed
```

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
