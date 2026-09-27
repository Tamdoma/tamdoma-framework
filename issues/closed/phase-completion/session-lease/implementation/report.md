# Report: session-lease (implement, slot B)

Base: `5202335b888f64b2f481ba7cead9dfc56327d0aa`
Head: `500ee4e321a14dae906f1ed933fdf76a10693bb2`
Branch: `session-lease`, worktree `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/session-lease`
Leaf: `/home/ivan/Work/infra/tamdoma/framework/issues/open/phase-completion/session-lease`

## Changed files and reasons

- `.claude/hooks/infrastructure/session-lease.ts` (new, brief-1): lease file, O_EXCL lock pair, `leaseNow`, `isLeaseScoped`, `HeldLease`, `withLeaseAdmission`, `withLeaseOwner`, `withLeaseLock`, `refreshLease`, INFO/WARN emitters, lock-order header. Exports `leasePath`/`readLeaseFile` added in brief-4 for the release script.
- `.claude/hooks/posttool/skill-completion.ts` (brief-2): `completeDispatch` gains optional `held`, computes scope from record, threads lease scope into progression, effort evidence before the gate.
- `.claude/hooks/posttool/posttool-core.ts` (brief-2): `processProgression`/`processBlueprintProgression` accept lease scope, wrap `withProgression` in `withLeaseOwner` when scoped, emits after return, direct signals ungated.
- `.claude/hooks/pretool/pretool-skill.ts` (brief-3): refresh after parse, `withLeaseAdmission` before reconcile through declared-output, body returns `AdmissionOutcome`, exit after release, `held` into reconcile, scope from invocation.
- `.claude/hooks/posttool/posttool-skill.ts` (brief-3): refresh after parse, forked-receipt scope from receipt, lease-scoped bind inside `withLeaseOwner` with no held-stop completion on refusal, direct bind otherwise.
- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` (brief-4): `approveCheckpoint` wraps `withProgression` in `withLeaseLock`, no owner check.
- `.claude/workflow/scripts/advance-phase.ts`, `enter-blueprint.ts` (brief-4): same `withLeaseLock` wrap, usage/exits unchanged.
- `.claude/workflow/scripts/release-session-lease.ts` (new, brief-4): no args, no session env, under lock deletes file, prints previous owner or `no lease held`, exit 0.
- Refresh fan-out (brief-5, one hunk each): `subagentstop-skill.ts`, `posttool-taskstop-skill.ts`, `posttool-failure-skill.ts`, `posttool-read.ts`, `pretool-read.ts`, `pretool-grep.ts`, `pretool-bash-astro-init.ts`, `pretool-web-surface.ts`, `index.ts`, `userprompt-controls.ts`. `posttool-git-executor.ts` untouched by design.
- `.claude/hooks/tests/fixtures/subagent-stop-completion/activate-pretool.json` (new, brief-6): genuine capture of `admin-activate-workspace` PreToolUse.
- `.claude/hooks/tests/session-lease-replay.test.ts` (new, brief-7): R5 replay, 10 tests covering criterion 12.
- `.claude/hooks/tests/session-lease-held.test.ts` (new, brief-8): barrier tests, 4 tests covering criterion 13 plus unowned/expired units.
- Harness isolation (B direct fix + brief-9): `.claude/hooks/tests/harness/run-hook.ts` `clearTestState` deletes lease file plus lock; `subagent-stop-completion.test.ts` and `slot-dispatch.test.ts` `clearStateArtifacts` same; `hook-state.test.ts` workspace case seeds lease for `test-session`; `phase-actor.test.ts` and `verification-gates.test.ts` literals updated to the new exact wrapped call shapes.
- `.claude/hooks/checksums.json` (B last): surgical update for the 19 touched/new hook `.ts` entries plus the 5 repaired test files, via exported `generateChecksum`.

No agent or human docs affected.

## Commands run with pasted results

Workers ran (each unit): `export AKROGON_BASE=5202335b888f64b2f481ba7cead9dfc56327d0aa; bun run hooks:parity && bun run contracts:verify` — all green after B's harness fix (17/17 parity, `contracts: ok` with pre-existing `test-audit-backlink-portfolio` warnings).

- Brief-1 smoke: temp script red on missing module, then 36/36 green, deleted.
- Brief-2: `bun run hooks:typecheck` clean; temp smoke 6/6 (scoped owner advances, foreign refused with no mutation, non-scoped and null ungated), deleted.
- Brief-3: temp-repo smoke 20/20 (A takes, B refused exit 2 with owner/ISO/script and byte-identical state, non-scoped allowed, owner re-admission refreshes, scoped bind refused/allowed, non-scoped binds under foreign lease), deleted. Initial parity 16/17 (`blocked_occupied_slot` lease interplay) fixed by B's `run-hook.ts` lease-delete; rerun 17/17.
- Brief-4: temp smoke (release prints owner+ISO and deletes, second prints no-lease, admission takes free, former owner unowned, stray arg exit 2), deleted; `hooks:typecheck` clean.
- Brief-5: temp smoke through `pretool-read.ts` (owner moves `last_seen`, non-owner/throttled/absent write nothing, missing session exit 0), deleted.
- Brief-6: `claude --version` → `2.1.280 (Claude Code)`; auth probe `claude --print` ok; genuine capture via `TAMDOMA_CAPTURE_HOOK_STDIN=1` in mkdtemp repo; field set same 10 keys as `run-a-pretool.json`.
- Brief-7: `bun test ./.claude/hooks/tests/session-lease-replay.test.ts` → 10 pass, 0 fail; sensitivity stash module → 0/10 red, pop → 10/10 green.
- Brief-8: `bun test ./.claude/hooks/tests/session-lease-held.test.ts` → 4 pass, 0 fail (x2); sensitivity forced nested acquire → 2 red with lock timeout, revert → green.
- Brief-9: five files `36/9/44/34/36` pass, 0 fail; `bun run hooks:verify` exit 0, selftest `1862 pass, 0 fail` across 121 files.

B final rerun (after repair, before commit):

- `bun run hooks:typecheck` → exit 0, no output.
- `bun run hooks:parity` → 17 pass, 0 fail.
- `bun run contracts:verify` → `contracts: ok` (pre-existing warnings only).
- `bun run hooks:verify` → exit 0 (typecheck, selftest, parity, libraries, mojibake, image-prop-wiring all pass).
- `bun run hooks:selftest` → `1862 pass, 0 fail, 10589 expect() calls, Ran 1862 tests across 121 files`.

Artifact paths: briefs `implementation/brief-1.md` through `brief-9.md` under the leaf folder; replay ` .claude/hooks/tests/session-lease-replay.test.ts`; held `.claude/hooks/tests/session-lease-held.test.ts`; fixture `.claude/hooks/tests/fixtures/subagent-stop-completion/activate-pretool.json`.

## Capture evidence

- Claude Code version: `2.1.280 (Claude Code)`.
- Fixture: `.claude/hooks/tests/fixtures/subagent-stop-completion/activate-pretool.json`, genuine `TAMDOMA_CAPTURE_HOOK_STDIN=1` PreToolUse Skill payload for `admin-activate-workspace`.
- Field-set match vs `run-a-pretool.json`: same top-level 10 keys, same `tool_input` keys (`skill`, `args`).

## Checksums

Diff touches only this leaf's hook entries: the 16 implementation `.ts` files, `session-lease.ts`, the 2 new test files, `run-hook.ts`, and the 5 repaired test files. No reorder noise (surgical update, existing key order preserved).

## Known limitations

- Crashed owner holds the lease until 31 idle minutes or manual release; no crash detection.
- Release is unauthenticated by design: any session can release any lease.
- Deferred progression with null dispatch carries no session identity, gated only by `opened_at > phase_entered_at`, not lease ownership.
- Direct-mode git signals not lease-gated; the gated section is blueprint `withProgression`.
- Race cases in R5 assert either interleaving's coherent end state (scheduler-dependent winner), plus one deterministic release-waits case via a 3s held lock.
- Unparsable lease file releases as `No session lease held` (file still deleted) per landed absent-treatment.

## Unverified criteria

None. All 14 acceptance criteria verified: 1-11 by module smoke plus replay/held, 12 by R5 (10/10), 13 by held tests (4/4), 14 by `hooks:typecheck` and `hooks:verify` green.
