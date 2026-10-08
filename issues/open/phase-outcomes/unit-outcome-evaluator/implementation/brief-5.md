# Brief U5: rendered-review prep resume + peer freshness

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/unit-outcome-evaluator-u5`

## 1. Goal

Plan.md D3 for the rendered-review lane: `prepare-rendered-review.ts` resumes an existing request without recapture, and `satellite-review-records.ts` freshness includes compared-peer capture hashes.

## 2. Numbered acceptance criteria

1. Peer freshness (criterion 6): `reviewFreshness` and `reviewFreshnessSync` in `.claude/skills/_shared/libraries/satellite-review-records.ts` (`729-785`) additionally compare every `p2[].compared_with[].capture_manifest_hash` in the stored `site-review.json` against the live hash of `<peer_site_root>/08-review/capture/manifest.json` (peers are siblings under `network_root`). Any drift → `"stale"`. A peer manifest missing on disk → `"stale"` (its hash differs from any real sha256; do not special-case as fresh).
   - Where `siteRoot` is `…/<network>/<site>/`, peers resolve from `dirname(siteRoot)`.
   - The site's own `capture_manifest_hash` term stays.
2. Resume (criterion 5, review lane): `prepareRenderedReview` (`prepare-rendered-review.ts:123-267`) writes `<network_root>/08-review/handoffs/request.json` `{request_id, requirements_fingerprint}` where fingerprint = sha256 over canonical JSON `{networkId, siteIds, per-site {build_record_hash, dist_tree_hash, sitemap bytes hash}}` and `request_id = requestIdFor(manifest-object)`.
   - On rerun with matching fingerprint: skip `captureSite` for every site (browser never launched — move the `launchIsolatedBrowser` inside the recapture branch), rebuild units with `review_only` flags as now, emit handoffs only for `unfinishedUnits(reviewDir, manifest)` under the next free round (scan `08-review/handoffs/rendered-review-r<N>-b*.json` for max N; replaces the hardcoded `"1"` at `:214` and the `"1"` arg to `create`). Empty unfinished set → no `create` call, print `units=0`.
   - Mismatch/absent → full recapture, round continues from next free N, new `request.json`.
3. `review_only` flag (`:158`) and unit list stay unchanged; `units` reprinted reflects only unfinished units? NO — manifest keeps ALL affected units (the request), only the emitted handoff batches carry unfinished ones. Pass a filtered `batches`/assignments to `fit`/`create` as `createBatchItems` already intersects with `unfinishedUnits` (U2 landed — verify on this worktree after cherry-pick; if absent, filter `units` for `create` the same way).
4. Tests: extend `.claude/hooks/tests/` satellite-review tests (find existing: `grep -rln "reviewFreshness\|prepare-rendered-review" .claude/hooks/tests/ .claude/skills/test-audit-satellite-network/test/`) — (a) peer hash change flips a fresh review to `stale`; (b) resume path skips `captureSite` (assert no browser launch — stub `SATELLITE_REVIEW_CAPTURE_STUB=1` + spy or assert `08-review/capture` mtimes unchanged) and emits `r2` handoffs only for unfinished units.
5. Doc: `rendered-review-prep.md` — update the two spots that say round `1`/recapture to describe resume (one line each).

## 3. Read-first list

- `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts` whole file.
- `.claude/skills/_shared/libraries/satellite-review-records.ts` `95-130` (`ReviewResult`), `561+` (parse), `700-790` (freshness), plus `writeSiteReview`/`parseSiteReview` signatures.
- `.claude/skills/_shared/scripts/unit-outcomes.ts` — `requestIdFor`, `unfinishedUnits`.
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md` `46-56,98,129` — peer-hash contract.
- Existing freshness tests (find them).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned: `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts`, `.claude/skills/_shared/libraries/satellite-review-records.ts`, `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-prep.md`, plus test file(s).

Interfaces: `hashFileBytes`/`treeHashOrEmpty` already exist in `satellite-review-records.ts` — reuse. `freshnessFromHashes` gains a `peerHashes` param or the peer check composes before it (smallest diff wins; keep exported signatures `reviewFreshness(siteRoot, result)` / `reviewFreshnessSync(siteRoot, result)` unchanged).

## 5. Do-not, reasons and exceptions

- Do not change `ReviewResult` schema or `rendered-satellite-review.md` — the writer contract already records peer hashes.
- Do not launch a browser in tests; `SATELLITE_REVIEW_CAPTURE_STUB=1` exists for that.
- Do not alter `captureSite`/`apply-review-repair`.
- A conflicting requirement returns a mismatch with evidence; exception: revised brief from A.

## 6. Ordered steps

1. `bun install`; locate existing freshness/prep tests.
2. Tests red for §2.1 and §2.2.
3. Edit the two code files + the doc.
4. Green + adjacent satellite tests.
5. Commit.

Advisory size: 4 files, under 80 turns.

## 7. Commands

`cd /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/unit-outcome-evaluator-u5 && AKROGON_BASE=90b1701f7b0f3c46e2dcb9b060424bf42c877716 bun run hooks:parity && bun run contracts:verify`

(plus targeted tests from §6.)

## 8. Done-when, evidence and report

Green output pasted; commit `feat: rendered-review resume + peer freshness (U5)`; report below.

Changed files and reasons:
- `.claude/skills/_shared/libraries/satellite-review-records.ts` — criterion 6: `reviewFreshness`/`reviewFreshnessSync` now compare every `p2[].compared_with[].capture_manifest_hash` in the stored site-review.json against the live hash of `<peer>/08-review/capture/manifest.json` (peers resolve via `dirname(siteRoot)`); drift, a missing peer manifest, or an unreadable/malformed review all yield `stale`. Exported `hashFileBytes`/`treeHashOrEmpty` for reuse by the prep fingerprint.
- `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts` — criterion 5: writes `08-review/handoffs/request.json` `{request_id, requirements_fingerprint}` (fingerprint = sha256 of canonical `{network_id, site_ids, per-site build_record_hash/dist_tree_hash/sitemap_hash}`; `request_id` = `requestIdFor(manifest)`). Matching fingerprint + request_id → skip captureSite (browser launch moved inside the recapture branch), keep `review-manifest.yaml` byte-frozen, emit only `unfinishedUnits` under the next free round; empty set → no create, `units=0`. Mismatch/absent → recapture, rewrite manifest + request.json, still next free round.
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — new resume case (r1 → evaluateAttempt with site-1 done + site-2 not_run → r2 emits only site-2 with `review_only`, capture manifest mtimes unchanged → r3 emits nothing); `reviewHandoffs` regex now excludes `request.json`; batch23 case scopes items to second-run handoffs; dispatch-passthrough rewrites site-2's review after the peer recapture (peer hash drift); the open-cycle peer-drift case now expects `SITE_REVIEW_STALE site=site-1` (the affected review's compared_with hash drifts before the peer's own review is checked).
- `.claude/skills/_shared/libraries/satellite-review-records.test.ts` — fixture `compared_with` emptied (freshness now consults it); new peer cases: matching peer hash stays `fresh` (sync + async), drifted peer manifest → `stale`, missing peer manifest → `stale`.
- `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-prep.md` — handoffs output and step 3 now describe resume/next-free-round instead of round 1.

Tests run: `bun test ./.claude/skills/_shared/libraries/satellite-review-records.test.ts` 28 pass / 0 fail; `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts` all PASS including the new resume case; `bun test ./.claude/skills/test-audit-satellite-network/test/` 14/0; `bun test ./.claude/hooks/tests/unit-outcomes.test.ts` 13/0; `AKROGON_BASE=90b1701f7b0f3c46e2dcb9b060424bf42c877716 bun run hooks:parity` 23/0; `bun run contracts:verify` ok (pre-existing warnings only); `bun run hooks:typecheck` clean. `skills:typecheck` fails only on pre-existing `.claude/skills/_shared/scripts/context-build.ts(215)` (untouched).

Known limitations: (1) U2's `createBatchItems` unfinished-intersection is absent on this worktree, so when the emit set differs from the request manifest the script writes a per-round `_dispatch-manifest.yaml` (unfinished units, live `review_only` flags) and hands that to fit/create — batch-lane's partition check requires the manifest to contain exactly the emitted units; outcome records file under the dispatch manifest's request id and the next resume reads the dispatch manifest first. (2) A unit completed under a round-1 manifest then narrowed out is invisible to later rounds' `unfinishedUnits` (records still exist under the old request); peer/artifact drift on such a unit is caught by verify's freshness, not by reprep. (3) `request.json` lives in `08-review/handoffs/` per the brief, but `runBatchPhase` in `run-satellite-{live,update}-replay.ts` globs `*.json` there — those replays will attempt to dispatch it as a handoff when they next run.

Unverified criteria: none — the browser-free resume path is exercised via `SATELLITE_REVIEW_CAPTURE_STUB=1` plus manifest-mtime assertions; real-browser resume relies on the same branch.
