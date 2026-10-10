# Implementation report: business-output-authority

- Base: `b2a54c47402d645c0d639b1ea7a152385af49ea2`
- Head: `5c5d8f472dab59341402b621ad171ea58af2154f` (branch `business-output-authority`)
- Mode: delegated. Five units in four waves, each worker in its own detached worktree. Commits were cherry-picked onto the lane and every worker worktree was removed.
- Logs: `$TMPDIR/boa-checks/` (`/tmp/akrogon-1000/business-output-auth-e13504a2fd6d/boa-checks/`), files `proofs.log`, `typecheck.log`, `parity.log`, `contracts.log`, `test.log`, `selftest.log`.

## Commits

| Unit | Lane commit | Worker commit | Subject |
|---|---|---|---|
| U1 | `deaaa6606` | `6d9e11796` | feat: add business_paths handoff output and window matcher |
| U2 | `fb98b559e` | `1f43d2917` | feat: allow declared business outputs in the business write gate |
| U4 | `866cf01ed` | `9acebfa6a` | fix: reject undeclared business produces in the write-lane reachability scan |
| U3 | `35d97b3a4` | `43d05fdfd` | feat: refuse undeclared business_paths at handoff admission |
| U5 | `5c5d8f472` | `b71cb270f` | test: add client-voice spine stage 1 and document business_paths authority |

U2's worker trailer had a `./` path prefix. A amended the lane commit message to the exact path `.claude/hooks/tests/business-write-process.test.ts`, so the lane SHA differs. The content is the same. Every commit that changes an existing test-matched file carries a `Test-Change:` trailer. No commit has a co-author line.

## Changed files and reasons

- `.claude/hooks/types/index.ts`, `.claude/hooks/types/contracts.ts`: add `outputs.business_paths?: string[]` (D1).
- `.claude/hooks/infrastructure/hook-state-core.ts`: add optional `business_paths` on `DeclaredOutputWindow`. A window persisted before this change still loads and grants nothing (D7).
- `.claude/hooks/infrastructure/hook-state-tracking.ts`: add a private `anyLiveDeclaredOutputWindow` loop shared by `matchDeclaredOutputWindow` and the new `matchDeclaredBusinessOutput` (exact match, same expiry pruning) (D8).
- `.claude/hooks/infrastructure/hook-state.ts`: re-export the matcher.
- `.claude/hooks/pretool/declared-output-window.ts`: the builder copies normalized `business_paths` into its own window field. It never merges them into `exact_paths` or `directory_roots` (D1).
- `.claude/hooks/validation/business-write-gate.ts`:
  - `classifyDeclaredBusinessPath` returns `declared`, `invalid` or `undeclared` (D4).
  - `DecideBusinessWriteInput.agentId` is now required.
  - Allowance `declared-business-output` sits after the `rejected` and from-client refusals and before the info-gathering branch. It needs a non-empty agent id and uses no phase name (D3).
- `.claude/hooks/validation/validate-orchestrator-work.ts`: pass `caller.agentId` into `decideBusinessWrite`.
- `.claude/hooks/validation/validate-handoff-schema.ts`: `validateBusinessPaths` returns `handoff-business-path-invalid` or `handoff-business-path-undeclared` at admission, using the shared helper (D2).
- `.claude/hooks/validation/validate-write-lane-reachability.ts`: a business-path `declared-output` probe is reachable only when the helper says `declared` (D5). `validate-spec-path.ts` is unchanged (D6).
- `.claude/hooks/tests/client-voice-spine.test.ts` (new): stage 1 runs the real hooks. Stages 2-6 are `test.todo` entries naming their owner leaves (D9).
- Tests extended: `declared-output-window.test.ts`, `business-write-process.test.ts`, `validate-handoff-schema.test.ts`, `write-lane-reachability.test.ts`, `validate-spec-path.test.ts`. No existing assertion changed.
- Docs: `.claude/docs/validation.md` (Write-Lane Enforcement authority sentence and reachability sentence) and `.claude/workflow/orchestrator/handoff-schema.md` (Outputs row and the exact-file authority sentence).
- `.claude/hooks/checksums.json`: regenerated once with `bun .claude/hooks/scripts/generate-checksums.ts` (D10).
  - 25 entries changed. 16 are lane files and the new spine file. The other 9 were already stale at base and the generator refreshed them: `tests/batch-lane-fixtures`, `batch-scripts`, `gate-repairs-adapter`, `phase-advance-replays`, `composition-authority-spine`, `batch-size-fit`, `reader-consistency`, `gate-findings-write`, `gate-receipts-live-replay`.
  - The rest of the 203-line diff is key reordering by the generator.
  - Hand-reverting the 9 entries would record wrong hashes, so they stay as generated.

## Done-criteria evidence

| # | Criterion (plan proof table) | Test | Evidence |
|---|---|---|---|
| 1 | Declared exact business Write allowed for a forked caller | `business-write-process.test.ts` "live window allows the exact declared Write with agent_id"; spine stage 1 | Red at base: `[tamdoma][BLOCK][user-phase-write] Phase information-architecture does not allow business writes`, 4 pass / 1 fail. Green: 9 pass. |
| 2 | voice.md, no-agent and closed-window writes refused. Undeclared handoff refused at admission | `business-write-process.test.ts` criteria 2-4; `validate-handoff-schema.test.ts` `handoff-business-paths-admission` | U3 red: 309 pass / 7 fail. Green: 316 pass. Break (no undeclared push): 2 fail. |
| 3 | from-client and symlink refused before the allowance. info-gathering/project-init unchanged. log_path/deliverable_dir grant no business authority | `business-write-process.test.ts` criteria 5-7; `declared-output-window.test.ts` | Break (allowance above from-client): "from-client listed exits 2 got 0", 8 pass / 1 fail. Reverted: 9 pass. |
| 4 | Window holds exactly the declared paths, never the business root | `declared-output-window.test.ts` 2 new tests | Red: 30 pass / 2 fail (`business_paths` undefined). Green: 32 pass. Break (builder drops field): 1 fail. |
| 5 | Reachability rejects from-client, directory and undeclared business entries. spec-path accepts both research paths. Live scan clean | `write-lane-reachability.test.ts`, `validate-spec-path.test.ts` | Red: "Expected /.spec/shared/business/from-client/x.md to be unreachable", 32 pass / 1 fail. Green: 33 pass. |
| 6 | Spine stage 1 real, stages 2-6 todo, never passed | `client-voice-spine.test.ts` | 2 pass, 5 todo, 0 fail. Break (voice.md expected 0): "undeclared sibling exit Expected: 0 Received: 2". Also counted in the full selftest below. |

## Commands run at lane head `5c5d8f472`

| Command | Exit | Wall | Result |
|---|---|---|---|
| `bun test --isolate` on the 8 changed and consumer files (business-write-process, validate-handoff-schema, declared-output-window, write-lane-reachability, validate-spec-path, client-voice-spine, user-phase-gate, validate-orchestrator-work) | 0 | 10s | 416 pass, 5 todo, 0 fail, 1887 expect() |
| `bun run hooks:typecheck` | 0 | 1s | `tsc --noEmit -p tsconfig.hooks.json`, no errors |
| check `parity`: `bun run hooks:parity` | 0 | 1s | 23 pass, 0 fail |
| check `contracts`: `bun run contracts:verify` | 0 | 1s | `contracts: ok`. Warnings appear only for the untouched `test-audit-backlink-portfolio` `outputs_written` |
| check `test`: resolved test_changed (frozen install, parity, contracts) | 0 | 1s | `contracts: ok` |
| check `selftest`: `bun run hooks:selftest` | 0 | 101s | 2515 pass, 7 todo, 0 fail, 17306 expect(), 176 files |

`merge_checks` (`framework:verify`) was not run. It runs at merge, and no done-criterion needs a whole run.

## Known limitations

- N3: Bash has no business gate at the live revision. Bash business gating was removed in 79465165d. This leaf adds no Bash path. Business authority applies only to Write and Edit.
- N4: Authority is the window plus a non-empty agent id. It is not bound to the specific dispatched agent, because agent binding happens at PostToolUse, after the write decision. Any forked caller can write a declared path while its window is live.
- N2: `validate-spec-path.ts` is path-only and still accepts every business path. Undeclared-path refusal lives in admission, the gate and reachability, not in spec-path.

## Unverified criteria

None. The Bash clause of criterion 3 cannot be proven because no Bash gate exists (N3).
