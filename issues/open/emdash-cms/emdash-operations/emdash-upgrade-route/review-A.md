# Review A: emdash-upgrade-route

Base: f8668fbccf057d8eedbd9147899ced04150b92ab
Reviewed head: 76b3d6a26 fix(dev-build-emdash): parse migrate JSON payload past the human banner and count array fields

## Diff scope

6 commits over base, ~3063 insertions, 25 files, all inside the leaf's owned surface:

- `.claude/skills/dev-build-emdash/scripts/run-upgrade.ts` (~1500 lines): four subcommands, deps-injected `cliMain`, checkpoint polling on the record file.
- `scripts/libraries/upgrade-plan.ts`: `freezePlan`, `dueScheduled`, `assertExactPair`, `assertAwaiting`/`applyDecision`, `assertCanaryRecord`, record types.
- `scripts/freeze-check.spec.ts`: anonymous Playwright check, trace on, no video.
- `data/upgrade-record.schema.json`: on-disk record contract.
- `subroutines/upgrade.md` + `SKILL.md`: `upgrade` route, inputs, catalog row.
- `test/upgrade.test.ts` + 16 fixtures: 23 tests covering every criterion-1 bullet.
- `access-gate.ts`: one-line `proveGate` fix — retries non-`gated` expectations within the prove budget.
- `package.json`: `skills:typecheck` gains the three design-named files; `test:emdash-upgrade` added.

## Verification evidence

Rerun from the worktree root at head 76b3d6a26:

- `bun test ./.claude/skills/dev-build-emdash/test/upgrade.test.ts`: 23 pass, 0 fail.
- Implementation report records live green: `skills:typecheck`, `hooks:selftest` (2059), `hooks:parity` (17), `contracts:verify`, `hooks:verify`.
- Live criteria 2–5 passed on fixture `emdash-upgrade-v2` (rollback run, canary run, scheduled-due negative + unfreeze, full teardown). Records under the report's evidence paths.

## Acceptance criteria

1. Freeze plan exact values and `keep_enabled` halt — holds (`FREEZE_ALLOW_PATHS`/`FREEZE_BYPASS_PATHS` constants; `pathFreezePlan` receives the parsed config).
2. `dueScheduled` due/past/published-with-schedule/window-pass — holds (5 tests).
3. Bump refusals (mismatch, range, `UPGRADE_BUMP_NO_CHANGE`), no-op path — holds.
4. `UPGRADE_CANARY_MISSING`, `decide` refusal, `unfreeze` closes open record after `UPGRADE_SCHEDULED_DUE`, `UPGRADE_DRILL_COMMIT_MISMATCH` — holds.
5. Secret-free record/log assertion and no `time-travel restore` scan — holds (credentials `registerSecret`ed, never serialized).
6. Live runs on the real TAMDOMA account — holds; three live-found bugs (proveGate retry, raw-runner classification, `origin/<branch>` stale-ref) were fixed on the lane with tests passing, plus the migrate-JSON parse fix.

Design conformance notes verified in code: push-step failures recorded not thrown; `awaiting` cleared on halt except `UPGRADE_DECISION_TIMEOUT`; rollback refuses without a differing `bump_commit`; mirror + canary keys `_runner/upgrades/<target>/...` match.

## Findings

### F1 (Fix): `subroutines/upgrade.md` `unfreeze` command omits `--registry`; as documented it always fails

`cmdUnfreeze` builds the CfRestClient eagerly — before the `wasOpen` check — and requires `--registry <path>` whenever no client is injected (real path always): `unfreeze needs --registry <path> to build the Cloudflare client`. The doc's copy-paste command passes only `--project-path --workspace --deploy-config`, so it exits USAGE 100% of the time, including for already-closed records where no client is needed. Fix: add `--registry <registry_path>` to the doc command; optionally defer client construction until `wasOpen` is known so a closed record unfreezes with no credentials at all.

### Nits

- **N1**: `goSequence`'s `update_remote_ref` pins `refs/remotes/<remote>/<branch>` to `expectedCommit` unconditionally (necessary for the `inferred` fallback since `git push` doesn't move tracking refs). Between `verify_remote` and this write, a concurrent commit on the production branch would be masked — the drill check becomes tautological. A `git fetch` of the ref would be strictly more honest; the race window is tiny and the live check passed. Promotes to Fix if the inference path must prove remote truth rather than the pushed commit.
- **N2**: `resumeRun` continues the push path with `credentials: null`; `admin_redirect` smokes run anonymous (`ok:false`) and `manifest` is recorded `skipped`. Deliberate (credentials can't be re-derived after process death), but a resumed run's smoke evidence is permanently degraded. Promotes to Fix if a done-criterion ever demands smoke parity on resumed runs.
- **N3**: `record.rollback.time_travel_instructions` is written into the record but never printed; the design says "printed, never run". The operator-facing surface is the record; subprocess stdout shows only the halt code. Promotes to Fix if an operator workflow reads stdout rather than the record.
- **N4**: `cmdRecordDbRestore` writes `db_restore: {ran: true, undo_bookmark, recorded_at}` while `UpgradeRecord.db_restore` is typed `"not_run" | {undo_bookmark, recorded_at}`. Schema-valid (any object allowed); type drift only.
- **N5**: `subroutines/upgrade.md` manifest declares `registry_path` optional with a default while `SKILL.md` inputs mark it `required` (needed by launch/launch-preflight). The subroutine-level default is dead metadata under the required declaration. Harmless today; tighten if the inputs contract diverges per-route.
- **N6**: `assertCanaryRecord` accepts `status: "ok"` or `"success"`; `finalizeRun` only ever writes `"success"`. Widened acceptance is harmless but undocumented.

## Verdict

`fix` — F1 blocks: the documented `unfreeze` command cannot run as written, and `unfreeze` is the operator-recovery path for every mid-flight halt (live criterion 3 exercised it). N1–N6 ride only if touched incidentally by the repair.
