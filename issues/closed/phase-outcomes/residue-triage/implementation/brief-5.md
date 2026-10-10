# Brief 5: acceptance CLI (U5)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/residue-triage-u5`
Wave record: lands first: U1 (imports `recordAnswer`, `residueDisposition`); reads U2 mapping rules as text. Owns the paths in section 4. Shared test resource: none.

## 1. Goal

Plan D8. New `.claude/workflow/scripts/record-residue-acceptance.ts`: the one checked operation that records operator answers plus the allowed transition under the state boundary.

## 2. Numbered acceptance criteria

1. `good enough` to one problem and `fix` to another in one answers file records one acceptance (operator words verbatim, recommendation at answer time, problem identity, evidence revision, operator, date) and marks the other routed to repair/rerun.
2. An ambiguous batched line (unknown problem id, unparseable) leaves its problems open and appears in `open[]`; matched answers still record.
3. An answer accepting a hard-break id lands in `refused[]` naming the id and writes nothing for it; valid answers in the same run still record.
4. Recording an acceptance for a checker/unknown problem deletes that finding's gate entries in the same state-boundary mutation (the allowed transition).
5. Exit contract: exit 0 with JSON `{recorded[], routed[], open[], refused[]}` to stdout on a successful run; exit 1 only on usage, bad report schema, or state-write failure.
6. The CLI test never touches the real `.spec` (temp spec root); run it twice to prove no residue.
7. One deliberate break of new behavior (e.g. accept a hard break) turns its test red.

## 3. Read-first list

- `.claude/workflow/scripts/advance-phase.ts` `main` (:530–560, `withLeaseLock` + `withProgression` pattern to copy).
- `.claude/hooks/infrastructure/residue-triage.ts` (landed U1: `recordAnswer`, `residueDisposition`, state keys).
- `.claude/workflow/orchestrator/residue-triage.md` (landed U2 mapping rules).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- Open the index only for a gap in this list.

## 4. Change list and needed interfaces

Owned paths: `.claude/workflow/scripts/record-residue-acceptance.ts` (new), `.claude/workflow/scripts/check-residue-acceptance.test.ts` (new, pinned path).

CLI: `record-residue-acceptance.ts --report <triage-report-json> --answers <operator-answers-text> [--operator <id>]`. Answers file: one `problem_id: good enough|fix` per line (case-insensitive answer, `#` comments, blank lines skipped); anything else is ambiguous. Report: JSON array of `TriageProblem`. All writes happen inside one `withLeaseLock` + `mutateHookStateStrict` op. Consumed U1 output: `recordAnswer` semantics, state key names, findingKey mapping for criterion 4.

## 5. Do-not, reasons and exceptions

- Do not touch state writers, the runner, rules, close, reconcile or instructions. Reason: other units own them. Exception: none.
- Do not accept hard breaks, guess at ambiguous lines, or print secret values. Reason: criteria 2–3 and the `.env` ban. Exception: return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Do not write to the real `.spec` from tests. Reason: sandbox rule. Exception: same mismatch rule.
- Restated: two CLI files only because waves share the lane; strict mapping because the operator's words are the acceptance; return a mismatch with evidence rather than widening scope, unless a revised brief from A authorizes it.

## 6. Ordered steps

1. Write `check-residue-acceptance.test.ts` first (criteria 1–7, spawning the CLI against a temp spec root); run red.
2. Write the CLI per section 4.
3. Run the new test green twice (criterion 6), then section 7. No checksums: workflow scripts are outside the hook checksum tree.

Advisory size: about 2 files and under 12 turns; work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

```sh
export AKROGON_BASE=af72f4f4e746dfa52c9b81c1da2358737ad86911
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
bun test ./.claude/workflow/scripts/check-residue-acceptance.test.ts
```

## 8. Done-when, evidence and report

Done when criteria 1–7 pass and section 7 is green. Report links each criterion to its test. New files only, so no trailer.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
