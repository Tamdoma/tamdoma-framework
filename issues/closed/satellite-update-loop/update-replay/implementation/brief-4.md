# Brief U4: update-replay cycle stages (AC4-AC8)

## 1. Goal

Extend the landed `.claude/workflow/scripts/run-satellite-update-replay.ts` (U3's stage pattern) with cycle 1, cycle 2, renderer stability, reject/re-enter, and offline reconciliation stages (plan D5-D7, D9; AC4-AC8). Only that file plus its test file.

## 2. Numbered acceptance criteria

- C1 (AC4): Cycle-1 stage seeds U1's canned set into the consumer (`<networkRoot>/../canned-llm-output/`), runs the admin cadence command through `enter-blueprint.ts` as its receipt says, and asserts the receipt rows: new page at sitemap tail; one unit for the shared page; one choice unit whose URL is in all three page bodies and both plan files; `SOURCE_MISSING` for the placeholder; approve accepted; redeploy `live -> deploying -> live` through `versions upload` + `versions deploy`; cycle entry `deployed`. Checkpoints before/after each operation with AC3 peer checks.
- C2 (AC5): Cycle-2 stage (sites site-1 + site-2, same positional idea ids under the new cycle id): before prep, edits one source page body of U1's recorded refresh target page keeping slug/url_path/manifest entry; asserts that idea rejects `SOURCE_CHANGED` while the page's other ideas apply.
- C3 (AC6): Renderer-stability stage: copies site-2 inputs to a `mkdtempSync` temp root extended with one appended page + one image slot; renders with site-2's recorded version, keeps dist hash; freezes running version, bumps it, changes one current template + token generator + image bootstrap (consumer checkout only); re-renders the same copy with the same recorded version; asserts equal dist hashes and cycle-2 build records keep recorded `renderer_version` for site-1/site-2.
- C4 (AC7): Reject stage at cycle-2 gate: rejects site-2 via the real reject script; asserts site-2 tree (excl `09-maintenance/`) equals its cycle-1 snapshot `tree_hash`, maintenance equals pre-reject checkpoint, ledger `live`, cycle entry `discarded`, receipt `reenter: review-prep`; re-enters as the receipt says; asserts the new envelope's `p2_coverage` names site-2's restored capture hash; passes the re-entered gate via approve `--from-recorded-intent`; site-1 deploys and closes.
- C5 (AC8): Reconciliation stage on the installed seam, controls changed only via `setOfflineControls`: `kill_parent_after: 'versions deploy'` leaves the site `deploying` with `deploy_pending.json`; rerun finds the tagged version active and completes with no second upload/deploy (`readOfflineWorkers` same tagged version/history before/after); then a 503-liveness-after-activation case rerun with 200 completes.
- C6: Every new stage registers in `STAGES` with the U3 pattern, appends receipt rows, checkpoints with peer checks, and fails via `fail(criterion, detail)`. `bun run hooks:typecheck` passes. Full-run proof is B's post-merge job; each stage's assertions are concrete and wired.

## 3. Read-first list

- The landed `.claude/workflow/scripts/run-satellite-update-replay.ts` in this worktree (U3's pattern; conform to it)
- `issues/open/satellite-update-loop/update-replay/plan.md` (AC4-AC8, N1) and `design.md` (renderer stability, offline seam, live step exclusions)
- U1's landed fixtures + B's spawn note (refresh target page id, replace_url pages, idea ids)
- `.claude/skills/admin-satellite-reject/scripts/resolve-gate.ts` (CLI `network_id reason siteIds...`, `RejectReceipt.reenter`), approve `resolve-gate.ts` (`--from-recorded-intent network_id`)
- `.claude/skills/dev-render-satellite/renderers/<version>/render.js` invocation + build-record path/readers; deploy-core resume (`deploy_pending.json`, active-version-first rerun)
- This skill folder's `ponytail.md`

## 4. Change list and needed interfaces

- Edit: `.claude/workflow/scripts/run-satellite-update-replay.ts` (append 5+ stages + helpers) -> C1-C6
- Edit: `.claude/workflow/scripts/run-satellite-update-replay.test.ts` (extend: renderer-version-keep + reenter-shape unit coverage where pure) -> C6
- Chunks that must land first: U3 (stage pattern, ctx, helpers). Paths owned: these two files only (shared with U3/U5 across waves; this wave is serial after U3).
- Binding facts: cadence entry is `/admin-satellite-publish-cadence` (skill session) then `enter-blueprint.ts satellite-network-v2 --bind network_id=<id>` as the receipt's parent-entry block says; gates only via the real resolve-gate scripts; renderer invoked as `renderers/<version>/render.js` on a temp copy; seam controls only via `setOfflineControls`; the consumer module `./lib/satellite-replay-consumer` is MERGED (live-replay) — import and typecheck directly, no temp copy.

## 5. Do-not, reasons and exceptions

- Do not change U3's stage pattern, ctx shape, or helper semantics: U5 extends the same pattern. Exception: return a mismatch (pattern gap + smallest correction) and B revises; never fork the pattern silently.
- Do not write producer artifacts from the script (AC2): all state changes via sessions/scripts. Exception: temp-copy render inputs under `mkdtempSync` and consumer-checkout current-code edits for C3 only.
- Do not mutate the committed tree's current renderer/templates: C3 edits live only in the consumer checkout. Exception: none.
- Do not implement the live step or final receipt: U5 owns them. Exception: none.
- Do not touch fixtures/spec/package/runbook: U1/U2 own them. Exception: none.
- Restated: U3's pattern is fixed (gap = mismatch, not a fork); no producer writes from the script; renderer mutation is consumer-checkout-only; live step and receipt finalization belong to U5; sibling units' paths are out.

## 6. Ordered steps

1. Read the landed script + U1 fixtures + B's spawn note; map each C1-C5 assertion to its evidence read (C1-C5). Advisory size: ~2 files, under 24 turns; beyond that return a mismatch with evidence.
2. Implement the five stages + receipt rows + checkpoints (C1-C5). Run `bun install` in the worktree before any test.
3. Extend the test file for pure helpers (red then green) (C6). Targeted check: `bun test ./<relative path>`.
4. Run `bun run hooks:typecheck` directly (module merged; no temp copy) and verify `git status` shows only owned files (C6).
5. Run the section-7 command.

## 7. Commands

```bash
export AKROGON_BASE=b88dbad71ecea9f5b21dfd529c323e55f705cb30
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when C1-C6 hold with pasted test/typecheck/section-7 results and `git status` proving no temp copy remains. The full replay run is B's post-merge job; record it as unverified with the reason.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
