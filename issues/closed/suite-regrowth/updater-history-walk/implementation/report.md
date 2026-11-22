# Implementation report: updater-history-walk

Base `4884e34cb76ed56c8a84560a7ba3d958ba8fdd50`, head `860062413d76a7589254a3e3370039e54755d53f`. Serial-solo (plan's single unit); no workers, no grants, no paid launches. Refresh: `git fetch origin` — `origin/main` already equals base, no rebase movement.

## Changes

- `scripts/run-factory-update.ts` — `readShippedTuples` rewritten: shallow check/unshallow kept, `ls-tree -r -z <genesis>` seeds the tuple set, `rev-list --first-parent <incoming>` proves genesis on the first-parent chain, `log -m --first-parent --raw --no-renames --no-abbrev -z --format=%H genesis..incoming` folds post-genesis tuples (union semantics identical to the per-commit walk). New `gitStdoutToFile` runs git with stdout to a temp file; `readRecords` parses sep-terminated records in `HISTORY_CHUNK_BYTES` (512 KiB, exported for the parity fixture's chunk premise) chunks carrying partial records across boundaries. Four git processes per read regardless of history length (small=4, large=4 measured; base reader 8 vs 18). Messages: `Failed to read release history at genesis <sha>: <git stderr>` for all three read failures; `Genesis <sha> is not on the first-parent release chain of <incoming>` for the off-chain refusal; the literal word "genesis" is required by existing fixture assertions.
- `test/fixture-harness.ts` — `SPAWN_TIMEOUT_MS` exported (one line).
- `test/project-wrangler.fixtures.ts` — file-local `SPAWN_TIMEOUT_MS = 600000` removed; imports the harness's 120000 (criterion 6).
- New: `test/history-read-harness.ts`, `history-read-count/-parity/-refusals/-alone.fixtures.ts` (committed first at plan end, `eaee97a842`).

## Defects found and fixed in-pass

- Chunk-boundary corruption: `pending` aliased the reusable `chunk` buffer in `readRecords`, so the next `readSync` overwrote the carried tail and dropped the straddling record (observed as one missing tuple of 9002 vs base). Fixed by materializing the tail (`Buffer.from(buf)`).
- `noAssignInExpressions` lint error in `readRecords`'s `while` condition — the repo's only lint error after the change; loop refactored to separate statements.
- Refusal message shape: first version `Failed to read release history at <sha>` failed 11 markerless fixtures asserting output `includes("genesis")` on the unreachable-genesis red; message now `... at genesis <sha>: <stderr>`.
- Fixture construction bug (test commit): the "off-chain" genesis sha was itself a first-parent ancestor; moved onto the merged side branch. Amended into `8600624` with Test-Change trailers.

## Proofs

- C1 `bun .claude/skills/admin-factory-update/test/history-read-count.fixtures.ts` on `8600624`: `small=4 large=4 oldSmall=8 oldLarge=18` — green (`check-history-read-count` plan-era log; post-fix run via suite `factory-update-after`, plus direct green run).
- C2 `bun .claude/skills/admin-factory-update/test/history-read-parity.fixtures.ts` on `8600624`: merge-history and chunked tuple sets identical to the base reader materialized from `$AKROGON_BASE`. `check-history-read-parity-1795288043940-796951.log`, exit 0.
- C3 same file, chunked block: output ~2.7 MB over 512 KiB chunks, straddle guaranteed by construction (302-byte records, offset 42), full set returned. Same log.
- C4 `bun .claude/skills/admin-factory-update/test/history-read-refusals.fixtures.ts` on `8600624`: `check-history-read-refusals-1795288044353-797740.log`, exit 0; shallow refusal unchanged (suite's markerless-shallow fixture green).
- C5 `bun .claude/skills/admin-factory-update/test/history-read-alone.fixtures.ts` on `8600624`: `check-history-read-alone` run during suite, green.
- C6 `project-wrangler.fixtures.ts` inside `test:factory-update`: green under the harness 120000 ms bound (suite log `PASS project-wrangler.fixtures.ts`).
- C7 `bun run test:factory-update` solo, this worktree: before ~9 min 36 s (load 25/32/30, `check-factory-update-baseline-1795287851279-4069993.log`, 60 fixtures — predates the new files); after ~1 min 56 s (load 36/39/36 at start, `check-factory-update-after-1795288433339-1055523.log`, 64 fixtures). ~5x faster under equal-or-higher load.
- `akrogon verify` on `8600624`: `verify leaf 860062413d…: green` — `implementation/check-cheap-1795288467673-1129060.log`.

## Suite-run notes

- First after-run (head before the `noAssignInExpressions`/message fix): red — 11 markerless fixtures on the genesis-wording mismatch plus project-wrangler's scratch `bun run lint` on my assignment-in-expression error. Both traced to my diff, fixed, suite green on the next run. Kept log: `check-factory-update-after-1795288233664-799810.log`.

## check.fix repairs (review-B Fixes F1-F3)

- F1 (B repaired at `3f3dd7ca0`): path token's leading `\n` strip removed — raw pathname bytes preserved; B's reproduction `310fa994b` (`history-read-retired-path.fixtures.ts`) showed the retired-path apply deleting a consumer-owned file before and passing after (`check-repair-b-retired-path-{red,green}-*.log`).
- F2 (this pass, `3cb4364`): `history-read-harness.ts` `baseModule` pinned to `PRE_CHANGE_READER = 4884e34cb76ed56c8a84560a7ba3d958ba8fdd50` — the commit before the one-pass read. The `AKROGON_BASE`/merge-base selection is gone, so post-merge `main` (which contains the new reader) still materializes the per-commit reader. Post-landing reproduction: scratch `--shared` clone at this head, `main` checked out, `AKROGON_BASE` unset — before the fix it reproduced F2 (`fixture premise wrong: the base per-commit reader already has a fixed process count`); after `3cb4364` all four fixtures pass: `history-read-count` `small=4 large=4 oldSmall=8 oldLarge=18`, parity/refusals/alone green.
- F3 (this pass, `3cb4364`): `history-read-parity.fixtures.ts` gains a two-published-releases block using `cloneSharedFramework` + `publishFixtureRelease` (real two-parent release commits; `rev-list --first-parent --min-parents=2 --count` asserted >= 2 over `r1..r3`), comparing both readers on wanted paths including an added-and-changed marker. `check-history-read-parity-two-release-1795289181838-1583646.log`, exit 0; `check-history-read-count-1795289184454-1588224.log`, exit 0.
- Refresh: none needed; `origin/main` still equals base `4884e34`.

## check.fix after red merge (attempt 3cdf513d, head `1cb1df4b83157761e984de4775d14717f72e0aed`)

Rejected run: `bun run framework:verify` exit 1 — first `test:factory-update` `wrangler-removed.fixtures.ts:97` (`dep.wrangler` line empty; load-side flake, green on retry), retry `test:factory-update` 65/65 green then `hooks:selftest` `capture-review.test.ts:76` timed out at its 120 s bound (load flake named in design; same test passed in 113,976 ms at base). `--known-red` judged `fail`: base did not cover.

Reproducing command (narrowest, per `review-B.md`): `bun test --timeout=30000 --isolate ./.claude/hooks/tests/capture-review.test.ts` on rebased head `1cb1df4b` — exit 0 in 14.93 s (`check-capture-review-repro-1795294011215-2195821.log`). Green → no repair needed; no code changed. Refresh: `origin/main` still `6d1f33ab`, already the rebase target; `AKROGON_BASE` now `6d1f33ab`.

Post-refresh proofs on `1cb1df4b`: `bun run test:factory-update` solo 65/65 green (`check-factory-update-rebased-1795294452135-2281147.log`, load 22/27/30 at start); `akrogon verify` green — `check-cheap-1795294511854-3090369.log`.

## check.fix after red merge attempt 94ac9648 (same head `1cb1df4b`)

Rejected run: `bun run framework:verify` exit 1 — same `capture-review.test.ts:76` 120 s timeout under full-verify load (run `224ac53f`); factory suite passed all 65 in the same run. `--known-red`: base green receipt exists, judged `fail`. Reproducing command `bun test --timeout=30000 --isolate ./.claude/hooks/tests/capture-review.test.ts`: exit 0 in 18.42 s (`check-capture-review-repro-2-1795299144335-1905565.log`). Tree and head unchanged since the previous green receipts, so earlier proof carries: suite `check-factory-update-rebased-1795294452135-2281147.log` (65/65), `akrogon verify` `check-cheap-1795294511854-3090369.log` green on this head. No code changed; the flake is outside the leaf's owned paths (design's recorded capture-review load flake).

## check.fix after red merge attempt 9bc3c0e0 (head `9ae652282e13dfbc955515b8983f75d388a3bef6`, base `dfc0e1251368cc91816ab46d9a947900e90fee1d`)

Rejected run: `bun run framework:verify` exit 1 — all 65 factory fixtures passed; two unowned failures: `capture-review.test.ts:76` 120 s timeout (third full-verify flake) and `chain-recorded-audit.test.ts:138` worker bound 8,015 > 8,000 ms. Retry exited 1 in 17 s on the cheap stage: `test:backlink-disavow-build` (nested `test:backlink-audit-spine` red inside the outer check while the sibling invocation passed) and `test:satellite-fixture-network` (ENOENT on a swept scratch run dir). `--known-red`: `fail` (base green receipt exists; neither head cause attributable to the leaf).

Reproducing commands on `9ae65228`, all green — `bun run test:backlink-disavow-build` exit 0 in 8.84 s (`check-repro-backlink-disavow-1795303912786-96971.log`); `bun run test:satellite-fixture-network` exit 0 (`check-repro-satellite-fixture-1795303951467-111369.log`); preserved earlier entry points: `bun test --timeout=30000 --isolate ./.claude/hooks/tests/capture-review.test.ts` exit 0 in 13.33 s (`check-capture-review-repro-3-1795303967578-164581.log`); `bun test --timeout=30000 --isolate ./.claude/workspaces/seo/satellite-network/test/chain-recorded-audit.test.ts` exit 0 in 75.20 s (`check-repro-chain-audit-1795304043127-181747.log`). All four are load/concurrency flakes outside the leaf's owned paths; no code changed. Refresh: `origin/main` = `dfc0e125`, already the rebase target. `akrogon verify` on `9ae65228`: green — `check-cheap-1795304102283-275817.log`.

## Post-repair proofs (head `3cb43643c2bf8e5999666c8679385e236f96b594`)

- `bun run test:factory-update` solo: 65/65 green, ~2 min 23 s (20:27:34-20:29:57, load 15/25/28 at start) — `check-factory-update-final-1795289397595-1618157.log`. Still ~4x under the 9 min 36 s baseline.
- `akrogon verify`: `verify leaf 3cb43643c2…: green` — `implementation/check-cheap-*.log` newest receipt.

## Limitations

- Tuple-set equivalence is proven against the pre-change reader on synthetic two-release merge chains, a 9000-path chunked chain, and a real published two-release chain, plus unchanged outcomes across all 65 suite fixtures. No exhaustive equivalence proof on arbitrary histories.
- `rev-list --first-parent` scans the whole first-parent chain below incoming (output only sha lines; ~10 ms measured shape); a genesis far below still one process.
- B's chunk measurement corrected the plan's estimate: the chunked fixture's pass output is 1,799,082 bytes across all three 524,288-byte boundaries (records cross every boundary); the parity run returned the full comparison set.
