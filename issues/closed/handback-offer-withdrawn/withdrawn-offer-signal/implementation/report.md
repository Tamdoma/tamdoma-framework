# Implementation report: withdrawn-offer-signal

Mode: serial-solo (plan holds one wave of one unit). Implemented by A in the leaf worktree `/home/ivan/.akrogon/worktrees/framework/withdrawn-offer-signal`, branch `withdrawn-offer-signal`.

## Base and head

- Base `AKROGON_BASE`: `bdf91be0b4c964dd0c7f4898ad64e9e122c4e5d3`
- Head: `ff9c9a8ea9430bdcd39b21171804b97150d99f74`
- Refresh: `git fetch origin` ran; `origin/main` is `bdf91be0b` (equal to `AKROGON_BASE`), rebase was a no-op. No prior reds to rerun.

## Changed files and reasons

- `.claude/hooks/infrastructure/effort-evidence.ts` (ff9c9a8ea): `offerSignal`'s `deferred_tools_delta` branch returns `not-offered` when `removedNames` is an array containing `SubagentHandback` and `addedNames` does not contain it; `addedNames` containing it returns `offered` (both-names delta stays `offered`, D1/D2); a missing/non-array/other-only `removedNames` is no signal. Doc comments at the signal list, `offerSignal`, and `resolveHandbackOffer` name the withdrawal delta (D3). `resolveHandbackOffer`, `evaluateAgentStopBefore`, `recordAgentStop`, `handleSubagentStop`, `replaySuspended` are unchanged per D4.
- `.claude/hooks/tests/fork-terminal-stop.test.ts` (628bf00b6, `Test-Change:` trailer): `offerEntry` gains `remove`/`both` kinds with the recorded real delta field set; new `offerTranscript` helper (fingerprinted prompt + offer entries + matching-model text ending); three new tests proving criteria 1-3.

Commits: `628bf00b6` tests (red at base, committed first), `ff9c9a8ea` product fix.

## Commands run

| Label | Command | Head | Result | Log |
|---|---|---|---|---|
| c1 (criterion 1) | `bun test ./.claude/hooks/tests/fork-terminal-stop.test.ts -t "add-then-remove"` | test commit `628bf00b6` | **red at base**: `worker final stop is terminal without a handback` expected `completed`, got `suspended` — offer froze `offered` under add-only reading | check-c1-1792600008795-3151009.log |
| c2 (criterion 2) | `bun test ./.claude/hooks/tests/fork-terminal-stop.test.ts -t "signal order and attribution"` | `628bf00b6` | **red at base**: `own addition then own removal resolves not-offered` got `offered` | check-c2-1792600010143-3151087.log |
| c3 (criterion 3) | `bun test ./.claude/hooks/tests/fork-terminal-stop.test.ts -t "already-stuck run"` | `628bf00b6` | **red at base**: child's second stop judged `suspended` (expected `terminal`) so the run never closes; the pre-fix freeze assertions (both stops `suspended` with `offer 'offered'`, spawned recheck exit 1 `unresolved`, unchanged ledgers) already passed before the failing line | check-c3-1792600011653-3151203.log |
| c1 rerun | same | `ff9c9a8ea` | pass | check-c1-1792600026230-3151520.log |
| c2 rerun | same | `ff9c9a8ea` | pass | check-c2-1792600026371-3151591.log |
| c3 rerun | same | `ff9c9a8ea` | pass | check-c3-1792600027918-3151668.log |
| suite | `bun test ./.claude/hooks/tests/fork-terminal-stop.test.ts` | `ff9c9a8ea` | 25 pass, 0 fail | check-suite-1792600050557-3151872.log |
| typecheck | `bun run hooks:typecheck` | `ff9c9a8ea` | exit 0 | check-typecheck-1792600054541-3152514.log |
| verify | `akrogon verify` | `ff9c9a8ea` | **green** (cheap receipt) | check-cheap-1792600101549-3153208.log |

## Criterion → proof map (all green on head)

1. Add-then-remove resolves `not-offered`; terminal stop recorded; parent stop counts the child terminal → `withdrawn offer: add-then-remove resolves not-offered and the parent stop counts the child terminal` via `expectNotOfferedP11` (waits suspend on `child-not-terminal` only, final stop `completed`, `completed_at` set, frozen `offer.state 'not-offered'`).
2. Signal order and attribution → `withdrawn offer: signal order and attribution in resolveHandbackOffer` (9 expects: add/remove = `not-offered`, lone removal = `not-offered`, foreign removal = `unknown`, add/remove/add = `offered`, add/remove + verbatim refusal pair = `not-offered`, both-names = `offered`, missing/non-array/other-only `removedNames` changes nothing).
3. Stuck-run recovery → `withdrawn offer: an already-stuck run closes on new child-then-parent stops, never rewriting frozen events`: both `parentRecovery: 'removal'` (B) and `'handback'` (A) variants — frozen `offered` suspensions, spawned `recheck-completion.ts` exits 1 `unresolved` with byte-identical event summaries, child re-stop `terminal`/`not-offered`, parent re-stop `completed`, `completed_at` set, earlier stop events unmodified.

## Known limitations

- B's standing dissent is preserved in `plan.md`: both-names delta resolves `offered` per locked 1a; no real harness transcript of a SubagentHandback removal exists on the charting host, so fixtures carry the real delta field set with #342 values.
- Recovery of a run whose sessions cannot be resumed is outside this leaf (design exclusion).
- No criterion left unverified; no Nits; no env blockers (`env_names: []`, no `Missing:` lines).

## Docs

No agent or human doc affected (plan.md docs checklist; grep for `deferred_tools_delta`/`addedNames` across `.claude/**.md` and `docs/` has zero hits — the signal list lives only in `effort-evidence.ts` comments, updated).
