# U2 return — recheck_command in record-residue-acceptance

Commit: 4cfa98d772 (on top of 24fd010d7c)
Message: feat: #680 record-residue-acceptance prints the attempt recheck command

## Changed files and reasons
- .claude/workflow/scripts/record-residue-acceptance.ts — added `recheck_command` as the last key of the single stdout JSON object; new `recheckCommand()` derives it after `mutateHookStateStrict` via one `readHookState()` read; header comment names the new key.

## Derivation implemented (brief section 4)
- `recorded` empty or recorded problems' phases differ → null.
- All recorded problems share one dispatch key that resolves to a live `skill_dispatches` record → `bun .claude/hooks/scripts/recheck-completion.ts --step <step> --session <rec.session_id> --window <rec.window_key> --opened_at <rec.opened_at>`; `<step>` is `rec.skill` when the shared phase is `direct-mode`, else the shared phase (matches `stepOf` in recheck-completion.ts).
- Shared non-direct-mode phase with no live dispatch (or several) → bare `--step <phase>`.
- `dispatch` values of null/absent do not resolve to a live record; direct-mode without a single live record → null.

## Tests run
- `akrogon run-check --name residue-acceptance-tests -- bun test --isolate ./.claude/workflow/scripts/check-residue-acceptance.test.ts`
  → `check residue-acceptance-tests: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/accepted-residue-close/accepted-residue-close/implementation/check-residue-acceptance-tests-1794995042791-4188106.log` — 11 pass, 0 fail.
- `bun run hooks:typecheck` → clean (no output).

## Known limitations
- None known. Note: `--window` uses `record.window_key` (the record's own field, matching `replayCommand` in hook-state-tracking.ts); under the repo invariant the map key equals `window_key`, so `resolveSelector` resolves it.

## Unverified criteria
- None. Both appended tests pass; selector and bare-step forms covered by the fixture contract.
