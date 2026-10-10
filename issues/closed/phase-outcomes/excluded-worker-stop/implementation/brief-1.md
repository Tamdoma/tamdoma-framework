# Brief-1: retirement record and excluded-dispatch block (U1)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/excluded-worker-stop-u1`

## 1. Goal

Selection records retirement and new dispatches for retired designs refuse
with a message naming the retirement. Binding: D1 (recorded
`retired_designs` list in the same `withProgression` write), D2
(`runAdmission` refuses after resume check, before window opening), D7
(retired reads as retired, never accepted or passed). Proves criterion 1.

## 2. Numbered acceptance criteria

1. Given a three-design plan (A, B, C) and a selection of B through the
   real `admitSelected` tail, state.md carries a `retired_designs` list
   naming A and C with `retired_at`, alongside the unchanged three
   selection fields.
2. A new Skill dispatch whose handoff writes a retired design (unit
   artifact path or `deliverable_dir` matching the retired set) is refused
   by `runAdmission` with a message containing the design path and the
   word "retir"; no window or dispatch record is left behind.
3. A dispatch for the selected design B passes admission as before.
4. Retired rows read as retired in state output, never as accepted
   residue or a pass.
5. One deliberate break (e.g. drop the retired-set match) turns the
   criterion-1 test red.

New tests need no cited source. Do not change any existing assertion or
fixture; if one contradicts these outcomes, return a mismatch, do not
edit it.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/workflow/scripts/select-mockup.ts` (`admitSelected`, `upsertField`)
- `.claude/skills/_shared/scripts/active-set.ts` (selection + plan read)
- `.claude/hooks/pretool/pretool-skill.ts` (`runAdmission` order)
- `.claude/hooks/pretool/declared-output-window.ts` (what refusal must precede)
- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` (`withProgression`)
- Pattern to copy: `validateResumeDispatch` block inside `runAdmission`
  (block shape, no-side-effect refusal).

## 4. Change list and needed interfaces

- `select-mockup.ts`: `admitSelected` computes excluded designs as plan
  entries minus the selected artifact (same plan resolution as
  `artifactNamesPlanEntry`; operator/imported sources retire the whole
  declared plan) and upserts `retired_designs` in the same locked write.
- `active-set.ts`: add a retired-set reader over state.md frontmatter
  plus the declared plan; keep the active-set result shape unchanged.
- `pretool-skill.ts`: in `runAdmission`, after the resume-dispatch
  check, resolve the handoff's written design paths and refuse retired
  ones with `[tamdoma][BLOCK][retired-dispatch] ...` naming path and
  retirement.
- New `.claude/hooks/tests/retirement-dispatch.test.ts` + fixtures under
  `.claude/hooks/tests/fixtures/retirement/` (three-design plan, state.md
  seed, handoffs for A and B).
- Chunks landing first: none. Owned paths: the four files above plus the
  new test and fixtures. Shared test resource: none.

## 5. Do-not, reasons and exceptions

- Do not touch stop, termination, signal, retry, spine, or advance-phase
  paths; sibling units own them, and shared-file edits collide at
  cherry-pick. Exception: none.
- Do not change the three selection fields or their guard; the merged
  selection leaf owns them. Exception: none.
- Do not derive retirement without recording it; D1 requires the written
  list. Exception: none.
- Do not widen scope or change an interface on conflict; return a
  mismatch with evidence instead. Exception: a revised brief from A.
- Restated: no sibling paths, no selection-field changes, record the
  list, mismatch on conflict unless A revises the brief.

## 6. Ordered steps

1. Read the read-first files; confirm plan-entry resolution and the
   `runAdmission` order (criteria 1-3).
2. Write the new test file and fixtures first; watch them fail (all
   criteria).
3. Implement the `select-mockup.ts` retirement write (criterion 1).
4. Implement the retired-set reader and the `runAdmission` refusal
   (criteria 2-4).
5. Run the deliberate-break check, then the section 7 commands (all).
6. Commit only owned paths.

Advisory size: about 5 files, under 20 turns.

## 7. Commands

Gate before returning (run from the worktree):

```sh
export AKROGON_BASE=af72f4f4e746dfa52c9b81c1da2358737ad86911
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

Iterate with:

```sh
bun test --isolate ./.claude/hooks/tests/retirement-dispatch.test.ts
```

## 8. Done-when, evidence and report

Done when criteria 1-5 hold, the gate passes, and only owned paths are
committed. Paste command results. Link criterion 1 to the test. End with:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
