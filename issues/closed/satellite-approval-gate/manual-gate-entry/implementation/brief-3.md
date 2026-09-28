# Brief-3: replay plus consecutive plus negatives test (U3)

## 1. Goal

Implement plan D7: one new test file proving the replay, two consecutive manual checkpoints, and the negatives. Covers AC5.

Binding facts: v2 `network-review-verify` is index 10, `network-human-gate` is index 11. Approval needs passing fresh `network-deploy-readiness.json`, fresh passing `review_results`, and a ledger domain name per site. Brief AC5 names the start `network-preapproval-status`; that is the fixture step writing `STATUS-preapproval.html`, so the replay seeds `network-review-verify` and asserts the gate plus approval. No vanity tests: run the real advance and the real approve script.

## 2. Numbered acceptance criteria

U3-1: Replay seeds a v2 workspace at `network-review-verify`, advances into `network-human-gate` through `withProgression` plus `advanceFromChecked` plus `armManualCheckpointGate`, and asserts the armed gate field by field.
U3-2: The same test stages 2-site renderer evidence, runs the real `approveSatelliteGate` with spend caps, and asserts approval is recorded (`gate_opened_at` set, gate cleared, state past the gate).
U3-3: A synthetic blueprint with two consecutive manual checkpoints arms the first on entry and arms the second with pending state on approval of the first.
U3-4: Negatives: stale evidence halts approval with the gate still pending; a manual non-checkpoint phase arms nothing; calling the arming function twice for one entry returns null the second time with `createdAt` unchanged.
U3-5: Red evidence: the new file fails on base core files and passes on landed code. Section 7 commands pass.

## 3. Read-first list

- `.claude/hooks/tests/resolve-gate.test.ts` (pattern to copy: temp project root, workspace `state.md` seeding, 2-site renderer staging helpers, caps usage)
- `.claude/hooks/tests/phase-advance-replays.test.ts` (pattern to copy: synthetic blueprint files under `.claude/workspaces/global/blueprints`)
- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` (landed arming API, `enterBlueprintChecked`, `approveCheckpoint` via `resolveCheckpointGate`)
- `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts` (`approveSatelliteGate` halts and caps contract)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Open `docs/reference-index.md` only for a gap in this list.

## 4. Change list and needed interfaces

One new file: `.claude/hooks/tests/manual-gate-entry.test.ts`.

Contents, following the `resolve-gate.test.ts` staging shape with two sites (`site-1`, `site-2`), ledger `_schema_version 0.4.0`, config TTL 30 days, readiness `overall_status pass` with fresh `network_audit_completed_at`, per-site build record plus audited payload plus capture manifest plus site review, and an envelope with empty `repairs` and `p2_coverage` for regions `chrome` and `main`:

1. Replay: copy the root plus workspace `state.md` seeding, set the workspace tuple to `satellite-network-v2` at `network-review-verify` index 10 with finite `phase_entered_at`, advance inside `withProgression`, assert gate fields, then `await approveSatelliteGate(networkId, nowIso, { max_network_spend: 500, max_account_spend: 200 })` and assert the ledger and cleared gate.
2. Consecutive: write a synthetic blueprint `test-manual-chain` with phases `gate-a` (manual checkpoint), `gate-b` (manual checkpoint), `done` (a real worker skill the sandbox provides); enter with `enterBlueprintChecked` inside `withProgression`; assert first gate; `resolveCheckpointGate({ action: 'approve' })`; assert second gate armed with `status awaiting_user` and phase `gate-b`.
3. Negatives: stale readiness (`network_audit_completed_at` beyond TTL) rejects with `SATELLITE_APPROVAL_STALE_AUDIT` and keeps the gate; synthetic manual non-checkpoint entry leaves `getCheckpointGate()` null; double arming call returns null second with equal `createdAt`.

Run every test from the repo root so the spec-sandbox preload applies. Never spawn real hooks against the checkout cwd; use the temp-root harness in-process.

Chunks that must land first: U1 core arming. Paths this unit owns: the new test file only. Shared test resource: none. Consumed output: U1 arming API and call-site behavior.

## 5. Do-not, reasons and exceptions

- Do not run the full fixture network inside this test; the minimal renderer staging is the agreed evidence. Exception: none.
- Do not touch hook runtime files, `checksums.json`, or the fixture runner; other units own them. Exception: none.
- Do not weaken assertions to fit behavior; a failing assertion is a mismatch with evidence. Exception: a revised brief from B authorizing that change.
- Do not mock the advance or the approval; both run for real. Exception: none.
- Do not open or write `.env` files. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface. Exception: a revised brief from B authorizing that change.

Reasons restated: fast hermetic evidence, clean unit boundaries, real-path proof, no secrets in worktrees. Exceptions restated: only a revised brief from B changes scope or an interface.

## 6. Ordered steps

Step 0 names no criterion: run `bun install` in the worktree.
Step 1 (manual-gate-entry.test.ts, U3-1, U3-2): write the replay test first, run it for green on landed code, then show red by checking out base core files (`git checkout AKROGON_BASE -- .claude/hooks/infrastructure/hook-state-checkpoint.ts .claude/hooks/infrastructure/hook-state.ts .claude/hooks/posttool/posttool-core.ts .claude/workflow/scripts/advance-phase.ts`), rerunning to see it fail, and restoring with `git checkout HEAD --` on those paths.
Step 2 (manual-gate-entry.test.ts, U3-3): add the consecutive case.
Step 3 (manual-gate-entry.test.ts, U3-4): add the three negatives.
Step 4: run section 7 commands, fix within this brief, then commit only the new test file.

Advisory size: about 1 file and under 10 turns. Work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

From the worktree root with the `./` prefix and a 600s timeout:

```text
bun test --isolate ./.claude/hooks/tests/manual-gate-entry.test.ts
```

Then the changed-test command with the supplied base:

```text
export AKROGON_BASE=172cdc14cff486b9c2025d1d3c31dfb508b5d625
bun run hooks:parity && bun run contracts:verify
```

Do not run the full selftest; B runs it.

## 8. Done-when, evidence and report

Done when U3-1 through U3-5 hold with pasted red plus green results and one commit on the worker worktree containing only the new test file. Report the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
