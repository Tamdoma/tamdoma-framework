# Brief 4: status-report freshness union and schema enum

Worktree: /home/ivan/.akrogon/worktrees/framework/hash-only-freshness-u4

## 1. Goal

Plan decision D4 (status-report half). The two places that redeclare the review freshness set drop `failed`: `SiteReviewBlock.freshness` in `scripts/lib/state-types.ts` and the `review.freshness` enum in `data/network-state.schema.json`.

## 2. Acceptance criteria

- `scripts/lib/state-types.ts` `SiteReviewBlock.freshness` is `'fresh' | 'missing' | 'stale'`.
- `data/network-state.schema.json` `review.freshness` enum is `["fresh", "missing", "stale"]`.
- `bun run test:cast-satellite-status-report` passes, including the `REVIEW_STALE_MARKING` fail+stale case.
- No other file in `cast-satellite-status-report` carries the `failed` freshness value (grep and verify).

## 3. Read-first list

- `.claude/skills/cast-satellite-status-report/scripts/lib/state-types.ts` — `SiteReviewBlock.freshness` (~line 72).
- `.claude/skills/cast-satellite-status-report/data/network-state.schema.json` — `review.freshness` enum.
- `.claude/skills/cast-satellite-status-report/scripts/gather-network-state.ts` — `gatherSiteReview` calls `reviewFreshnessSync`, no change needed.
- `.claude/skills/cast-satellite-status-report/scripts/render-per-site-card.ts` — prints freshness verbatim, no change needed.
- `.claude/skills/cast-satellite-status-report/test/run-fixtures.ts` — planned `REVIEW_STALE_MARKING` case (committed; do not edit).
- ponytail.md in the implement-issue skill folder.

## 4. Change list and needed interfaces

- Narrow the two redeclarations to the wave-1 union `fresh | missing | stale`; nothing else changes — gather and render already carry `review.result` and `review.freshness` separately.
- Owns: `state-types.ts`, `network-state.schema.json`. Must land after wave 1's `satellite-review-records.ts` (done). No shared test resource.

## 5. Do-not, reasons and exceptions

- Do not edit `run-fixtures.ts` or any test: planned; a wrong or red test returns a mismatch with evidence.
- Do not touch `gather-network-state.ts`, `render-per-site-card.ts` or any SKILL.md: no behavioral change needed.
- Do not change `SiteLifecycleState` or other `failed`/`halted` strings: only the freshness enum.
- Any conflict returns a mismatch with evidence; the exception is a revised brief from A.

## 6. Ordered steps

1. Install deps: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` in the worktree.
2. Edit `state-types.ts` and `network-state.schema.json` per section 4.
3. Grep the skill folder for `failed` to confirm only unrelated lifecycle/status strings remain.
4. Run the section-7 command. About 2 files, under 10 turns.
5. Commit both files; return the commit id.

## 7. Commands

`bun run test:cast-satellite-status-report`

## 8. Done-when, evidence and report

All criteria green and committed. Keep command output via `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>: <exit> <path>` line; cite only a short excerpt in the report.

Changed files and reasons: .claude/skills/cast-satellite-status-report/scripts/lib/state-types.ts (SiteReviewBlock.freshness narrowed to 'fresh' | 'missing' | 'stale'), .claude/skills/cast-satellite-status-report/data/network-state.schema.json (review.freshness enum narrowed to ["fresh", "missing", "stale"]) — commit 04f583ce7b4d2ec83f6eac3298cace57b1353b65
Tests run: bun run test:cast-satellite-status-report — all fixtures PASS including REVIEW_STALE_MARKING and LATEST_AUDIT_FAILED_SHOWS_CODE; check test:cast-satellite-status-report: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/review-freshness/hash-only-freshness/implementation/check-test%3Acast-satellite-status-report-1792604283054-3915438.log. Grep for 'failed' in skill folder: only unrelated phase_log/teardown/error strings and test harness remain.
Known limitations: none known
Unverified criteria: none
