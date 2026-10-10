# Brief-2: U3 write-gate entry (wave 1)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/photo-intake-optimizer-u3`
Leaf plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/mockup-delivery/media-intake/photo-intake-optimizer/plan.md`

## 1. Goal

Add the optimizer's narrow write entry to the business write gate. Binding
decision: D10. Proves C7.

## 2. Numbered acceptance criteria

- AC1: optimizer-attributed writes under
  `.spec/shared/business/media/web/photos/` and to `photo-map.json` are allowed.
- AC2: optimizer-attributed writes anywhere else under business paths are refused.
- AC3: non-optimizer behavior is unchanged (info-gathering blanket allow and all
  existing cases still pass; extend the existing test file, do not fork it).
- AC4: one deliberate break (e.g. widen the allow prefix by one segment) turns
  the new test red, then revert; no mutation score.

## 3. Read-first list

- Leaf `plan.md` decision D10.
- `.claude/hooks/validation/business-write-gate.ts` (the `decideBusinessWrite`
  function; the new entry goes before the info-gathering blanket allow).
- `.claude/hooks/tests/business-write-process.test.ts` (pattern to copy for new cases).
- `.claude/hooks/infrastructure/hook-state-tracking.ts` (`matchDeclaredBusinessOutput`,
  how attributed writes are recognized; reuse it).
- This skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

Owned paths (this unit only):
- `.claude/hooks/validation/business-write-gate.ts` (D10 hunk only).
- `.claude/hooks/tests/business-write-process.test.ts` (new cases only; no existing
  expectation changes).

Needed interface: `decideBusinessWrite({filePath, operation, agentId})`.
Optimizer attribution: reuse the existing declared-output/attribution mechanism
(`matchDeclaredBusinessOutput` or the agent-id convention it keys on); if that
mechanism cannot express "optimizer-attributed", return a mismatch with evidence
rather than inventing a parallel identity scheme.

Chunks landing first: none (wave 1). Shared test resource: none.

## 5. Do-not, reasons and exceptions

- Do not touch the optimizer, validator, checkpoint, blueprints, consumers, or
  spine: sibling units own those paths. Exception: none.
- Do not change any existing gate behavior or expectation: the gate guards live
  business writes. Exception: return a mismatch with evidence instead.
- Do not invent a new attribution scheme when the existing one fits: two identity
  paths double the bypass surface. Exception: a revised brief from A.
- Restated: stay inside the two owned paths because parallel units share the lane;
  return a mismatch with evidence rather than changing scope or gate semantics;
  only a revised brief from A authorizes such a change.

## 6. Ordered steps

1. Test file: add AC1-AC3 cases first, watch AC1-AC2 fail (AC3 passes at baseline).
2. Gate file: add the D10 entry before the info-gathering allow (AC1-AC3 green).
3. Deliberate-break check (AC4), then revert.
4. Run the section 7 command.

Advisory size: about 2 files, under 8 turns.

## 7. Commands

Run from the worktree root only:

```sh
export AKROGON_BASE=495ef81382c71efdce5e5c8152909bef77c7bf7b
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

Plus targeted proof during development:
`bun test --isolate ./.claude/hooks/tests/business-write-process.test.ts`.
A runs full criterion proof and every `checks` command separately; do not run them.

## 8. Done-when, evidence and report

Done when AC1-AC4 pass and the section 7 command is green. Commit only the owned
paths. The commit message ends with a `Test-Change:` trailer naming the added
cases in `business-write-process.test.ts` and that no existing expectation
changed. Return the commit ID with pasted command results.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
