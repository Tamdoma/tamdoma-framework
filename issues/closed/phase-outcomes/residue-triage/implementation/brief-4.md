# Brief 4: disposition branches in admission, close, reconciliation (U4)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/residue-triage-u4`
Wave record: lands first: U1 (imports `residueDisposition`, `listPendingVerificationGates`). Owns the paths in section 4. Shared test resource: none.

## 1. Goal

Plan D6 readers and D7. The `verification-gate-failure` rule, the `pending-halt` rule, `advance-phase.ts` close and `effort-evidence-reconcile.ts` all read the one `residueDisposition` function; close additionally enforces required-gate coverage against the accepted revision.

## 2. Numbered acceptance criteria

1. Admission: a Skill spawn blocked by a gate finding proceeds once that finding's problem is accepted-current; a second finding from the same gate still blocks.
2. Close: `advance-phase` refuses while a problem for the phase is open, advances when all are accepted-current, and refuses naming the gate when a required gate has no run record against the accepted revision (the rerun path executes it; close never executes gate scripts).
3. Reconcile: a deferred progression whose dispatch problems are accepted-current applies with the acceptance ref recorded (never `verified`); open or hard-break problems refuse.
4. Halt: a pending halt without a current acceptance still blocks; with one, the rule defers to the disposition.
5. One fixture state (one accepted, one fix-routed, one open problem) fed to all three readers yields the same verdict per problem.
6. No acceptance writes a retirement record; grep the diff for retirement writes.
7. One deliberate break of new behavior (e.g. drop the coverage check) turns its test red.

## 3. Read-first list

- `.claude/hooks/infrastructure/enforcement/rules/verification-gate-failure.ts` (branch site :26–46, rule shape to copy).
- `.claude/hooks/infrastructure/enforcement/rules/pending-halt.ts`.
- `.claude/workflow/scripts/advance-phase.ts` (`pendingRefusals` :346–369, `decide`).
- `.claude/hooks/scripts/effort-evidence-reconcile.ts` (`writeFailure` ~134–143, `main`).
- `.claude/hooks/infrastructure/residue-triage.ts` (landed U1: `residueDisposition`).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- Open the index only for a gap in this list.

## 4. Change list and needed interfaces

Owned paths: the two rule files, `advance-phase.ts`, `effort-evidence-reconcile.ts`, `.claude/hooks/tests/residue-disposition-branches.test.ts` (new).

Changes: each reader maps its pending items to problem ids (findingKey for gate findings, dispatch problems for halt/effort) and calls `residueDisposition(state, id)`: accepted-current proceeds, everything else keeps the existing block/refuse wording with the disposition appended. Close coverage: required gates = blocking gates from the phase skill's `verification-gates.json`; a gate counts as run when a finding entry or pass record names the accepted `evidence_revision`. Reconcile records the acceptance ref in the appended evidence note. Consumed U1 output: `residueDisposition`, `listPendingVerificationGates`, state key names.

## 5. Do-not, reasons and exceptions

- Do not touch the runner, state writers, the handoff-schema rule, the CLI or instructions. Reason: other units own them. Exception: none.
- Do not execute gate scripts from close and do not write retirement records. Reason: D7. Exception: return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Do not duplicate the disposition rule in any reader; import the one function. Reason: criterion 7. Exception: same mismatch rule.
- Restated: four reader files only because waves share the lane; one function because readers must agree; return a mismatch with evidence rather than widening scope, unless a revised brief from A authorizes it.

## 6. Ordered steps

1. Write `.claude/hooks/tests/residue-disposition-branches.test.ts` first (criteria 1–5, 7) against sandbox hook state; run red.
2. Branch the two rules, `pendingRefusals` + coverage check, and reconcile per section 4.
3. Run the new test green, criterion 6 grep, section 7.
4. Update only your own `checksums.json` entries via the snippet, never full regen.

Advisory size: about 5 files and under 20 turns; work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

```sh
export AKROGON_BASE=af72f4f4e746dfa52c9b81c1da2358737ad86911
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
bun test ./.claude/hooks/tests/residue-disposition-branches.test.ts
bun run hooks:typecheck
```

Checksum snippet (repo root, paths relative to `.claude/hooks/`):

```sh
bun -e "import {createHash} from 'node:crypto'; import * as fs from 'fs'; const p='.claude/hooks/checksums.json'; const d=JSON.parse(fs.readFileSync(p,'utf8')); for (const f of process.argv.slice(2)) { d.files[f]=createHash('sha256').update(fs.readFileSync('.claude/hooks/'+f)).digest('hex'); } d._generated=new Date().toISOString(); fs.writeFileSync(p, JSON.stringify(d,null,2));" <rel-paths...>
```

## 8. Done-when, evidence and report

Done when criteria 1–7 pass and section 7 is green. Report links each criterion to its test. Commits changing existing test files carry `Test-Change:` trailers.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
