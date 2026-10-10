# Brief 2: orchestrator triage instructions (U2)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/residue-triage-u2`
Wave record: lands first: none. Owns the paths in section 4. Shared test resource: none.

## 1. Goal

Plan D9 instructions (text half): the orchestrator triage runbook the criterion-9 recording proves. No code.

## 2. Numbered acceptance criteria

1. New `.claude/workflow/orchestrator/residue-triage.md` tells the orchestrator: when a step ends with problems, report every problem in plain words with what failed, where (artifact path, checker id or residue line), downstream effect, and a recommendation of `fix` or `harmless` with the evidence and uncertainty behind it; unproven harmlessness means recommending `fix`.
2. The runbook states only the operator's per-problem answer (`good enough` or `fix`) creates acceptance; batched replies map onto listed problems and ambiguous ones stay open; a `fix` answer routes to the normal repair or rerun path.
3. The runbook states hard breaks (invalid contract/input, failed context delivery, execution failure, effort veto) are reported but never offered as acceptable.
4. `orchestrator.md` runbook trigger map gains one row pointing at the new runbook; `orchestrator/verification.md` gains one pointer line.
5. `contracts:verify` stays green (no contract surface changed).

## 3. Read-first list

- `.claude/workflow/orchestrator.md` (trigger map format to copy).
- `.claude/workflow/orchestrator/verification.md` (pointer site).
- `.claude/workflow/orchestrator/interaction-checkpoints.md` (operator-answer conventions).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- Open the index only for a gap in this list.

## 4. Change list and needed interfaces

Owned paths: `.claude/workflow/orchestrator/residue-triage.md` (new), `.claude/workflow/orchestrator.md` (one row), `.claude/workflow/orchestrator/verification.md` (one line).

Binding facts copied from the design (do not reword into new rules): accepted residue is its own terminal outcome scoped to named obligations, artifact revision and accepting operator; it never impersonates `Coverage: complete`; an accepted checker complaint is recorded as operator-accepted, never as passed; skipped required checks run against the accepted revision before close; acceptance is never recorded as retirement.

## 5. Do-not, reasons and exceptions

- Do not touch code, skills, schemas or any other doc. Reason: text-only unit. Exception: none.
- Do not invent new triage rules beyond section 4 (no per-checker flags, no orchestrator-created acceptance). Reason: foreclosed by the design. Exception: return a mismatch with evidence instead of changing scope; the exception is a revised brief from A authorizing that change.
- Restated: docs only because later units prove this wording live; no new rules because the design forecloses them; return a mismatch with evidence rather than widening scope, unless a revised brief from A authorizes it.

## 6. Ordered steps

1. Write `residue-triage.md` covering criteria 1–3 plus the section 4 binding facts, in runbook style (Scope header, plain imperative).
2. Add the trigger-map row and the verification.md pointer (criterion 4).
3. Run section 7 (criterion 5).

Advisory size: about 3 files and under 12 turns; work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

```sh
export AKROGON_BASE=af72f4f4e746dfa52c9b81c1da2358737ad86911
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

## 8. Done-when, evidence and report

Done when criteria 1–5 hold with pasted command results. No test files change, so no trailer.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
