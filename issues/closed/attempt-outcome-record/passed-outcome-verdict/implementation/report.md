# Implementation report: passed-outcome-verdict

Base: d2939bbfed10e02bfc49179aa38859a37b5456b9. Committed head: a6ec889b86.
Mode: delegated subagents (implement: subagents), W1 then W2 (2 workers).

## Changed files and reasons

- `0e126a9e62` (prior pass, tests) — three test files carrying the criterion proofs.
- `9b3f3528c8` (worker u1, `00a8cb682d`) — `.claude/hooks/infrastructure/residue-triage.ts`:
  `attemptEvidenceClear`'s empty-evidence branch returns `attempt.completion_outcome === 'passed'`
  (D1). All other rules byte-identical.
- `ec4fefaaa3` (worker u2, `51ffa5586d`) — `.claude/workflow/scripts/advance-phase.ts`:
  `unitsProvenComplete` own-record line gains `!recordExcusedByAcceptance(state, entry.record,
  entry.key, fresh)` verbatim from the design (D2).
- `a6ec889b86` (worker u3, `507e92ac0b`) — `.claude/hooks/scripts/recheck-completion.ts`:
  import of `attemptEvidenceClear`/`readResidueFreshness`; `stillWaiting` reads freshness once
  before the loop and drops finished records whose evidence is clear under the verdict (D3).

No empty commits; no `issues/` paths on the branch; working tree clean.

## Commands run

| Label | Command | Head | Result |
|---|---|---|---|
| pov-w1-smoke | `bun test --timeout=30000 residue-verdicts -t 'passed-outcome'` | 9b3f3528c8 | 5 pass / 0 fail. `check pov-w1-smoke: 0` |
| pov-w2a-smoke | `bun test --timeout=30000 phase-advance-decisions -t 'passed-outcome'` | ec4fefaaa3 | 6 pass / 0 fail. `check pov-w2a-smoke: 0` |
| pov-final-replays | `bun test --timeout=30000 phase-advance-replays -t 'passed-outcome'` | a6ec889b86 | 2 pass / 0 fail. `check pov-final-replays: 0` |
| pov-final-rv | `bun test --isolate residue-verdicts` | a6ec889b86 | 23 pass / 0 fail. `check pov-final-rv: 0` |
| pov-final-pa | `bun test --isolate phase-advance-decisions` | a6ec889b86 | 125 pass / 0 fail. `check pov-final-pa: 0` |
| pov-final-pr | `bun test --isolate phase-advance-replays` | a6ec889b86 | 49 pass / 0 fail. `check pov-final-pr: 0` |
| pov-final-tc | `bun run hooks:typecheck` | a6ec889b86 | clean. `check pov-final-tc: 0` |
| akrogon verify | all configured `checks` on fresh checkout | a6ec889b86 | `verify leaf a6ec889b86: green` |

Docs check (plan checklist): grep of `.claude/workflow/orchestrator/`, `docs/`,
`.claude/hooks/AREA.md`, `.claude/README.md`, `.claude/guides/` for
`attemptEvidenceClear`/`hardBreakReplaced`/`still waits` — no hits; no doc change.

## Criterion coverage

- C1: replay `recheck-passed attempt replaces` green — recheck exit 0, `passed`, manifest advance closes.
- C2: `stored passed outcome closes` green on plain `advance-phase` rerun.
- C3a: `counts toward close` green; C3b: `sibling recheck` no longer lists the passed record.
- C4a–d: blocked+unaccepted, post-open break, voided acceptance, timing/scope all still refuse.
- C5: no-outcome verdicts unchanged. C6: evidence text asserted verbatim; killed/replay green.

## Worker returns

- u1 (sa-1): done; flagged that the plain-rerun case already advanced on the hub change alone
  (brief expected both `advanced` cases red after W1). Judged accurate: D2 only covers the
  manifest-unit path; not a defect.
- u2 (sa-2): done, all criteria verified.
- u3 (sa-3): committed `507e92ac0b` on the pre-W1 base before its worktree reset; commit
  reachable and cherry-picked cleanly onto the lane; its tests were rerun green at final head
  (pov-final-*).

## Known limitations and unverified criteria

None. `merge_checks` run at merge per rule.

## check.fix (2026-11-05): review-B F1 repair

Merge attempt `dfc0978d-d03e-4ecd-97fb-c2cb53098d11` rejected: configured `bun run
framework:verify` → `hooks:selftest` red (4994 pass / 1 fail), log
`implementation/check-verify-1793890767011-3112458.log`. Failing case: `close branch >
failed window supersedes its break once its units prove complete` in
`residue-disposition-branches.test.ts` — TypeError `undefined is not an object
(evaluating 'filePath.replace')` at `normalizeRepoRelative` (paths.ts:86), reached
through `unitsProvenComplete` → `recordExcusedByAcceptance` → `attemptEvidenceClear` →
`attributedProblems` on `record.log_path`. The handcrafted `PhaseRecord` views (lines
297-298, cast `as never`) omitted `log_path`; the leaf's new excusal arm reaches the
field the type always required.

Repair (A, `215572e8d2`): add `log_path` to both fixture views — `'l.md'` for
`h/old.json` matching its stored dispatch, `/.spec/testing/logs/h-sup-new.md` for
`h/new.json` matching its handoff `outputs.log_path`. No behavioral assertion changed;
no verdict fallback added.

Evidence: red before — `check pov-fix-repro: 1`; green after — `check pov-fix-verify: 0`
and full file `check pov-fix-file: 0` (13 pass). Head moves `a6ec889b86` → `215572e8d2`.
Before commits reviewed: `a6ec889b86`; after: `215572e8d2`.

Other instance sweep: the only other `records` args into `triageRefusals` build views
from real `skill_dispatches` entries (`unit-outcome-spine.test.ts:754`,
`seedRecord` helpers) or pass `[]`; no other fixture omits the field.

## check.repair (2026-11-05): F2 proof invocation record

Base for rejected and repaired runs: `d2939bbfed10e02bfc49179aa38859a37b5456b9`.
Rejected merge head: `a6ec889b86d13dee635b301be6b379499e84e9bd`.
Repaired/current head: `215572e8d2d394392df8e82382f3f88000249254`.
Working directory: `/home/ivan/.akrogon/worktrees/framework/passed-outcome-verdict`.

The rejected operation was `akrogon verify --attempt dfc0978d-d03e-4ecd-97fb-c2cb53098d11`.
Its configured command `bun run framework:verify` exited 1 in merge receipt
`48d94569-ca03-48ce-ba0d-22b7285dfd63`. The failing output is retained in
`implementation/check-verify-1793890767011-3112458.log` and quoted in the F1 report
above. The narrow reproduction on the rejected head also remains recorded as
`check pov-fix-repro: 1` in `implementation/check-pov-fix-repro-1793890910942-3343552.log`:
one failing case, `close branch > failed window supersedes its break once its units
prove complete`, with `TypeError: undefined is not an object (evaluating 'filePath.replace')`.

The original exact argv for `pov-fix-repro`, `pov-fix-verify` and `pov-fix-file`
could not be recovered from the recorded A session. Their outputs and prior
results are preserved, but their invocation arguments remain unknown. The explicit
current runs below supply replayable proof as requested by F2. They do not alter a
planned proof command or weaken any assertion, and no product/test change occurred.

Setup, exit 0, completed before both test runs:

```sh
akrogon run-check --name pov-f2-setup -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c "bun install --frozen-lockfile --backend=copyfile"'
```

Exact narrow rerun and arguments on the repaired head, exit 0, 1 pass, 3 assertions:

```sh
akrogon run-check --name pov-f2-case -- bun test --isolate --timeout=30000 ./.claude/hooks/tests/residue-disposition-branches.test.ts -t 'failed window supersedes its break once its units prove complete'
```

Evidence: `check pov-f2-case: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/attempt-outcome-record/passed-outcome-verdict/implementation/check-pov-f2-case-1793891348785-3552797.log`.

Exact full-file rerun and arguments on the same base/head, exit 0, 13 pass,
0 fail, 42 assertions, with no case filter:

```sh
akrogon run-check --name pov-f2-file -- bun test --isolate --timeout=30000 ./.claude/hooks/tests/residue-disposition-branches.test.ts
```

Evidence: `check pov-f2-file: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/attempt-outcome-record/passed-outcome-verdict/implementation/check-pov-f2-file-1793891348791-3552798.log`.

Both outputs were read back with `akrogon log`. No merge suite was run in this
repair pass. The earlier brief proofs retain their unchanged inputs. F1 and F2
are resolved, with no remaining handoff or operator action.
