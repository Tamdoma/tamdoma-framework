# Brief U5: close docs (phase-close-obligations)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/phase-close-obligations-u5`. Do all work there, on its detached HEAD (U1+U2 landed; verify every rewritten claim against the landed `advance-phase.ts`). Commit only your chunk when done and return the commit SHA.

## 1. Goal

`parallel.md` states the new close rule truthfully. Plan D10, doc side of AC1/AC5/AC8.

## 2. Numbered acceptance criteria

1. The close rule (~:108, "refuses until every admitted record is finished") states the landed behavior: close against current obligations per unit via evaluator disposition, unfinished/failed records excused only when their units are proven and termination confirmed.
2. The file-presence-is-coverage lines (~:83 Finalize, ~:96 `sync`, ~:181 repair lane, ~:219 checklist) distinguish `batch-lane sync` status (still file-presence for its own display) from close coverage (evaluator disposition only). `sync` behavior itself is unchanged; only the doc's claim about what close reads changes.
3. The repair-lane close wording states the active-scope gate rule: a failed multi-design gate reruns against the narrowed scope; dropping excluded repairs without that rerun never passes.
4. A grep of the file for `coverage|close|complete|supersed` shows no remaining stale claim about what close reads. `contracts:verify` (via section 7) still passes.

## 3. Read-first list

- `.claude/workflow/orchestrator/parallel.md` (the file; keep its voice)
- `.claude/workflow/scripts/advance-phase.ts` as landed (ground truth for every rewritten claim; read-only)
- `issues/chart/phase-outcomes/forks/close-rule.md` (Taken Q1-1a wording)
- This skill folder's `ponytail.md`
- Open the index only for a gap in this list.

## 4. Change list and needed interfaces

- `parallel.md` only: minimal line edits for criteria 1-3. No new sections, no restructuring.

Chunks that must land first: U2 (wording follows landed behavior). Paths this unit owns: `parallel.md`. Shared test resource: none. Consumed output: U2's landed close behavior.

## 5. Do-not, reasons and exceptions

- Do not touch any other doc. Reason: plan D10 scopes docs to this file; `invoke-contract.md:172` stays true and untouched. Exception: none.
- Do not touch code or tests. Reason: owned by U2/U3/U4. Exception: none.
- Do not restate behavior you have not verified in the landed `advance-phase.ts`. Reason: unverified doc claims are the defect this unit removes. Exception: none.
- Do not change scope or an interface on conflict. Reason: the plan is the contract. Exception: return a mismatch naming the conflicting requirement, the actual code, and the smallest brief correction, then wait for a revised brief.

Restated: this file only, every claim verified against landed code, no code or test edits, and return a mismatch rather than reinterpreting the plan.

## 6. Ordered steps

1. Read the section 3 files; note the exact landed close behavior.
2. Rewrite the lines for criteria 1-3.
3. Grep the file for remaining stale claims (criterion 4).
4. Run the section 7 command green.
5. Commit only your chunk; return the SHA with the section 8 report.

Advisory size: about 1 file and under 6 turns.

## 7. Commands

Run from the worktree root:

```sh
export AKROGON_BASE=495ef81382c71efdce5e5c8152909bef77c7bf7b
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

## 8. Done-when, evidence and report

Done when criteria 1-4 hold with pasted grep and command results. No `Test-Change:` trailer (not a test file). Never commit anything under `issues/`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
