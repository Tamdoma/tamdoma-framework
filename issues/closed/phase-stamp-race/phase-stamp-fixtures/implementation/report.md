# Report: phase-stamp-fixtures

The run was serial-solo, with A implementing directly and no workers. Logs are relative to the leaf folder.

## Refresh

| | Base | Branch head |
|---|---|---|
| Prior | `bcdf5f099` | `5b371d88c` (test commit) |
| After rebase onto `origin/main` | `b68bc3273` | `abbf99e51` (test commit) |

The rebase had no conflicts. The new base adds one back-dated stamp site (`reviewed-pages-stay-complete.test.ts:360`) and moves `run-fixture-network.ts:1574` to `:1577`. Both were forced at the new base (`base2` rows below).

Final committed head: `3e5b444c8`.

## Changed files

- `.claude/hooks/tests/foundation-split-acceptance.test.ts`
  - `abbf99e51` (test, from planning): forces the data handoff's mtime to its write time minus 10 ms.
  - `3e5b444c8` (fix, D1): `blueprintState` stamps `(Date.now() - 1000)`.
  - Both commits carry `Test-Change:` trailers.

No doc is affected. No test expectation changed, and nothing was removed.

## Criterion 1

| Run | Commit | Result | Log |
|---|---|---|---|
| Base red | test commit file (`abbf99e51`) on the rebased tree | exit 1, 3 pass 1 fail | `check c1-base-red: 1 implementation/check-c1-base-red-1795162310002-820153.log` |
| Head green | `3e5b444c8` | exit 0, 4 pass 0 fail | `check c1-head: 0 implementation/check-c1-head-1795162311561-820752.log` |

Both runs used `bun test --isolate ./.claude/hooks/tests/foundation-split-acceptance.test.ts`.

The failing test in the base run is "each split check is accepted only by its own empty-envelope run, in sequence", with `[tamdoma][BLOCK][phase-sequence] Skipped phases in blueprint sequence blueprint=test-foundation-split attempted=development-foundation-component-verify expected=development-foundation-data-verify skipped=1 uncovered=development-foundation-data-verify`.

In the head run, the stale pre-advance dispatch is still refused inside the same flow. That is the plan's condition 2.

## Criterion 2

Method (scratch, never committed):

- The `force.sh` scratch script replaces `Date.now()` with `(Date.now() + 10)` on each listed line, runs `akrogon run-check --name force-<tag>-<key> -- <cmd>`, and restores the file.
- At head, D1's line becomes `((Date.now() + 10) - 1000)`.
- `git status` was clean after each sweep.

Changed files: only `foundation-split-acceptance.test.ts`. That file's head runs:

- forced: `check force-head-fsa: 0 implementation/check-force-head-fsa-1795162313005-821454.log`
- unforced: `check c1-head: 0` (above)

The base inventory and file paths are in `plan.md`. The `fsa` and `fsa295` base runs reproduced the #740 block. Each other recorded base run passed once. See the mixed `pad` results below and the outstanding proof runs in `review-B.md`.

Rows added at the new base `b68bc3273`:

| Key | Site | Command | Forced at base | Log |
|---|---|---|---|---|
| rfn | `workspaces/seo/satellite-network/test/run-fixture-network.ts:1577` | `bun ./.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` | green, exit 0 | `implementation/check-force-base2-rfn-1795162287021-815714.log` |
| rpsc | `hooks/tests/reviewed-pages-stay-complete.test.ts:360` (`-10_000`) | `bun test --isolate ./…` | green | `implementation/check-force-base2-rpsc-1795162287324-818421.log` |

Forced results for unchanged files on `3e5b444c8`. Slot A ran the planned per-file commands with the `+10` shift on the inventoried lines. Each log path is relative to `implementation/`.

| Key | Outcome | Log |
|---|---|---|
| gra | 33 pass | `check-force-headA-gra-1795162406152-837112.log` |
| par | 50 pass | `check-force-headA-par-1795162423531-838377.log` |
| cas | 5 pass | `check-force-headA-cas-1795162423803-842506.log` |
| cks | 17 pass | `check-force-headA-cks-1795162426457-842664.log` |
| lrr | 27 pass | `check-force-headA-lrr-1795162433896-843717.log` |
| pad | 1 green run, 3 red runs | See below |
| udg | 8 pass | `check-force-headA-udg-1795162434750-846042.log` |
| rsa | 5 pass | `check-force-headA-rsa-1795162435746-846392.log` |
| dln | 7 pass | `check-force-headA-dln-1795162435990-846685.log` |
| par2 | 13 pass | `check-force-headA-par2-1795162436494-846795.log` |
| pco | 12 pass | `check-force-headA-pco-1795162438099-847117.log` |
| udsc | 4 pass | `check-force-headA-udsc-1795162438564-847603.log` |
| fpc | 15 pass | `check-force-headA-fpc-1795162438839-847784.log` |
| slr | 9 pass | `check-force-headA-slr-1795162440081-847939.log` |
| rdst | 4 pass | `check-force-headA-rdst-1795162440876-848463.log` |
| upa | 6 pass | `check-force-headA-upa-1795162441557-848696.log` |
| dpt | 81 pass | `check-force-headA-dpt-1795162474708-848881.log` |
| wpc | 5 pass | `check-force-headA-wpc-1795162476707-854897.log` |
| asd | 16 pass | `check-force-headA-asd-1795162480763-855512.log` |
| cgr | exit 0 | `check-force-headA-cgr-1795162481404-856512.log` |
| cdc | 1 pass | `check-force-headA-cdc-1795162481723-856746.log` |
| rfn | exit 0 | `check-force-headA-rfn-1795162508395-856873.log` |
| rpsc | 12 pass | `check-force-headA-rpsc-1795162508778-864524.log` |

The `pad` run on planning base `bcdf5f099` passed 128 tests once (`check-force-base-pad-1795120073190-358183.log`). At head, the forced run and two retries each had 127 passes and one failure (`check-force-headA-pad-1795162434346-845875.log`, `check-force-headA-retry1-pad-1795162532228-869551.log`, `check-force-headA-retry3-pad-1795162533330-869934.log`). One forced retry and the unforced run passed all 128 (`check-force-headA-retry2-pad-1795162532774-869751.log`, `check-pad-unforced-head-1795162533886-870091.log`).

The red runs each failed the same leftover triage assertion at `phase-advance-decisions.test.ts:989`. The `+10` shift also advances the clean dispatch's `opened_at`, derived from the phase stamp, relative to the hard break's independent `Date.now() + 10` at line 982. The result can change which dispatch replaces the break. The case calls the phase-close decision directly and is outside the DONE-log next-slot timing scope. No fixture change was needed for `pad`.

Not run (live runners, design signpost 4a): `.claude/workflow/scripts/run-gate-receipts-live.ts` and `.claude/workflow/scripts/run-execute-branch-live.ts`.

## Verify

`akrogon verify` on `3e5b444c8` was green. Wall time was 22 s.

- `verify setup: 0 implementation/check-setup-1795162320838-822463.log`
- `verify cheap: 0 implementation/check-cheap-1795162340824-822463.log`

## Limitations

- Design dissent C (2b) stands. A future fixture that stamps `Date.now()` before a same-instant handoff must back-date, and nothing enforces that.
- The forced inventory proves exposure to a 10 ms lag only. A host whose mtime lags by more than one tick is not covered.

## check.fix (2026-11-20)

The prior reviewed base and head were `b68bc3273` and `3e5b444c8`. A refresh onto `origin/main` found the branch already current, so the handed-off base and head are the same: `b68bc3273` and `3e5b444c8`. No code changed and there is no new commit.

### Slot B F1: three stamp sites were missing from the inventory

These sites pass `Date.now()` through a helper argument, and the line-targeted sweep had missed them:

- `.claude/hooks/tests/deliverable-notice.test.ts:206`: `writeBlueprintState(1, Date.now())`, written at :148. Added to the `dln` row, now lines 160, 184 and 206.
- `.claude/hooks/tests/phase-close-obligations.test.ts:490`: `const enteredAt = Date.now()` passed to `setState`, written at :81. Added to the `pco` row, now lines 124, 156, 198, 221, 250, 301, 330, 374, 383, 402 (`-1000`), 455 and 490.
- `.claude/skills/admin-satellite-discard/test/intent-approve.test.ts:173`: `enteredAtMs: Date.now()`, written through `fixture.ts:474,350`. Added as its own row `ipa`, using the `asd` command.

To make sure nothing else was missed, I searched again:

- every call to a stamp-writing helper (`writeBlueprintState`, `setState`, `inlineBpPhase`, `blueprintState`, `writeState`, `standardState`, `seedWorkspaceAt`, `writeGatePhase`, `seedPhaseEntry`, `bumpEnteredAt`, `writeWorkspaceState`, `setStateField`) with a `Date.now()` argument
- every `*entered* = Date.now()` assignment under `.claude/`

The search found no other site. `chain-design-close.test.ts:108` is a `Date.now()` value that feeds `opened_at`/`updated`, not `phase_entered_at`, so it is not a stamp site.

### Slot B F2: phase-close-obligations rerun on the current tree

`pco` and the F1 sites were forced on the current base tree and on head. For the base runs, the only file differing from head (the foundation-split test) was checked out at `b68bc3273`, and `git diff --stat b68bc3273` was empty during them.

Command per row: the planned `bun test --isolate ./<path>`. For `asd` and `ipa` it is `bun test --isolate ./.claude/skills/admin-satellite-discard/test/body-binding-gate.test.ts ./.claude/skills/admin-satellite-discard/test/intent-approve.test.ts`.

| Key | Forced at base `b68bc3273` | Forced at head `3e5b444c8` |
|---|---|---|
| dln (160, 184, 206) | 7 pass, `check force-base3-dln: 0 implementation/check-force-base3-dln-1795162742695-1028604.log` | 7 pass, `check force-head3-dln: 0 implementation/check-force-head3-dln-1795162754787-1030867.log` |
| pco (… 455, 490) | 12 pass, `check force-base3-pco: 0 implementation/check-force-base3-pco-1795162744682-1028734.log` | 12 pass, `check force-head3-pco: 0 implementation/check-force-head3-pco-1795162756743-1030996.log` |
| asd (fixture.ts:474) | 16 pass, `check force-base3-asd: 0 implementation/check-force-base3-asd-1795162749421-1029285.log` | 16 pass, `check force-head3-asd: 0 implementation/check-force-head3-asd-1795162761716-1031555.log` |
| ipa (intent-approve.test.ts:173) | 16 pass, `check force-base3-ipa: 0 implementation/check-force-base3-ipa-1795162754371-1030044.log` | 16 pass, `check force-head3-ipa: 0 implementation/check-force-head3-ipa-1795162766713-1032331.log` |

None of these sites is exposed, so the changed-file list is still only `foundation-split-acceptance.test.ts`. `git status` was clean after the sweeps.

`akrogon verify` on `3e5b444c8` reused green receipt `71972b80-d761-4194-85b4-d22135885414` (tree `f4171186b`), exit 0.
