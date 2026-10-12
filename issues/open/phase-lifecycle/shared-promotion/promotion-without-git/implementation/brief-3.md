# Unit 3: recheck-completion.ts script + docs

Worktree: /home/ivan/.akrogon/worktrees/framework/promotion-without-git-u3
AKROGON_BASE: 1b8d3a4373f3a6b898d1634b330a83ac5465a056

## 1. Goal

Implement the per-step recheck command (plan D9, D11 tail) and the two doc
lines. `bun .claude/hooks/scripts/recheck-completion.ts --step <name>`
finishes a failed or cut-off completion through the shared completer —
never re-running the worker, never manual advance.

Units 1–2 already landed: `completeDispatch` honors `ctx.recheck: true`
(claim bypass, no new effort-evidence record, `leaseScoped: false`
progression under the caller's `withLeaseLock`), `SkillDispatch` carries
`completion_outcome`, and promotion already repairs and refuses per the
record rule.

## 2. Numbered acceptance criteria

1. `--step <name>` resolves the eligible dispatch record: scan
   `readHookState(true).skill_dispatches`, parse each record's
   `handoff_path`, match blueprint records on `handoff.phase === <name>`
   (direct-mode records match on `dispatch.skill === <name>`).
2. Eligibility, refusing with exit 1 and a printed reason, state unchanged:
   - no matching record or `claimed_at` absent → `unknown step` naming
     `<name>`;
   - `completion_outcome === 'passed'` → `completion already passed`;
   - `claimed_at` present and `completed_at` absent with
     `Date.now() - claimed_at < RECHECK_CLAIM_LIVE_MS` → `completion still
     running` (`RECHECK_CLAIM_LIVE_MS = 5 * 60 * 1000`, a const in the
     script);
   - blueprint record whose state.md snapshot `phase` is no longer the
     record's phase and no `completion_outcome` stamp says `blocked` →
     `completion already passed`;
   - a record eligible otherwise (`claimed_at` set, `completed_at` set and
     outcome `blocked`, or `completed_at` absent with a stale claim, or
     `completed_at` set with no stamp and the phase never left — the
     old-writer shape) → replay.
3. Replay: under `withLeaseLock(null, (held) => ...)`, call
   `completeDispatch(dispatch, { skillName: dispatch.skill, argsPath:
   dispatch.window_key, handoff: parsed handoff, opened_at:
   dispatch.opened_at, recheck: true }, held)`. After it returns, re-read
   the workspace `state.md` phase: still the record's phase → print the
   remaining blocker and exit 1; moved on → exit 0. Usage errors exit 2
   with `usage: recheck-completion.ts --step <name>`.
4. Docs: `.claude/workflow/orchestrator/verification.md` — promotion is a
   filesystem rename (remove nothing else; adjust the "shared outputs
   promote" wording to say no git staging happens) and add one line naming
   the recheck command for a `shared-promotion-failed` step;
   `.claude/workflow/orchestrator/invoke-contract.md` — the posttool-skill
   bullet gains one clause naming
   `bun .claude/hooks/scripts/recheck-completion.ts --step <phase>` as the
   recovery for a promotion-blocked completion.

Planned tests (already committed, do not edit):
`bun test ./.claude/hooks/tests/promotion-recheck.test.ts` — all 13 pass:
repair cases exit 0 and advance the phase; refusal cases exit 1 with the
right output; no worker is started (the original `claimed_at` stands).

## 3. Read-first list

- `.claude/hooks/scripts/effort-evidence-reconcile.ts` — the CLI script
  shape to copy (shebang, imports, `main()`, `import.meta.main`, exit
  codes).
- `.claude/hooks/posttool/skill-completion.ts` — `completeDispatch` and
  `CompleteDispatchContext`.
- `.claude/hooks/infrastructure/hook-state.ts` — `readHookState`,
  `SkillDispatch`.
- `.claude/hooks/infrastructure/session-lease.ts` — `withLeaseLock`.
- `.claude/hooks/infrastructure/handoff.ts` — `parseHandoffFile`.
- `.claude/hooks/infrastructure/phase-actor.ts` —
  `readEffectivePhaseSnapshot`.
- `.claude/hooks/tests/promotion-recheck.test.ts` — the exact fixture and
  expectations.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns (edit/create only these):
- `.claude/hooks/scripts/recheck-completion.ts` (new)
- `.claude/workflow/orchestrator/verification.md`
- `.claude/workflow/orchestrator/invoke-contract.md`

Interfaces you consume (already on your base):
- `completeDispatch(dispatch, ctx, held)` with `ctx.recheck: true`.
- `SkillDispatch.completion_outcome?: 'passed' | 'blocked'`.
- `readHookState(true)` for the record scan; `parseHandoffFile(path)` for
  `handoff.phase`; `readEffectivePhaseSnapshot()` for the phase-left check.
- `withLeaseLock(null, fn)` supplies the `held` lease `completeDispatch`
  needs.

## 5. Do-not, reasons and exceptions

- Do not edit `posttool/`, `infrastructure/`, or any other hook file —
  units 1–2 own them; a missing interface is a mismatch.
- Do not start or simulate a worker — the recheck replays the existing
  record only; admission paths (`openDeclaredOutputWindow`, pretool) are
  forbidden.
- Do not use `advance-phase.ts` — manual advance is foreclosed as recovery.
- Do not edit tests — a red planned test after your code is a mismatch.
- Do not widen eligibility beyond section 2 — the refusal rules are the
  criterion.
- Reasons restated: ownership is partitioned; the recheck is a bounded
  re-entry through the shared completer, not a new admission or a phase
  bypass; refusal rules protect a running or passed completion. Exception:
  return a mismatch with evidence and the smallest brief correction.

## 6. Ordered steps

1. Write `recheck-completion.ts` modeled on `effort-evidence-reconcile.ts`:
   usage parse, record scan, eligibility, `withLeaseLock` replay, phase
   re-read, exit codes.
2. Update the two doc files (one clause each).
3. `bun install --frozen-lockfile --backend=copyfile`, then
   `bun test ./.claude/hooks/tests/promotion-recheck.test.ts` — 13 pass.

Advisory size: 1 new file + 2 doc lines, under ~20 turns.

## 7. Commands

Changed-tests command (run at least once before returning):
`AKROGON_BASE=1b8d3a4373f3a6b898d1634b330a83ac5465a056 bun run test:changed`

Plus `bun test ./.claude/hooks/tests/promotion-recheck.test.ts` and
`bun test ./.claude/hooks/tests/shared-promotion.test.ts`.

## 8. Done-when, evidence and report

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
