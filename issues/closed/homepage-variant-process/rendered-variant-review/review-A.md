# Review A: rendered-variant-review

Base: `661df5789552efe4c667a80e4c3f3c1f42072e3c`
Reviewed head: `f0afb4905` ("rendered-variant-review: rendered P1/P2 variant review with repairs and publish evidence gate")
Slot: A, phase: check.review (initial, blind)

## Verification evidence

Rerun in the worktree, all exit 0:

- `bun run hooks:parity` → 17 pass, 0 fail
- `bun run contracts:verify` → `contracts: ok` (pre-existing test-audit-backlink-portfolio warns only)
- `bun test ./.claude/hooks/tests/audit-routes.test.ts` → 3 pass
- `bun .claude/skills/test-audit-design-impeccable/kit/scripts/check-review-summary.ts --self-test` → 8/8 PASS
- `bun run test:lens-connector` → 51/51 pass
- `bun run browser-core:test` → 184 pass, 0 fail, 2 skipped
- `bun run test:variant-review` → 10/10 PASS in real headless Chrome; artifacts under `.temp/homepage-variant-process/rendered-variant-review/` (per-case `variant-01.json` + 360/1440 PNG + `self-test.log`)
- `bun run test:audit-design-impeccable` → 25 cases PASS
- `bun run skills:scan` → compliant=82, failures=0
- `bun run hooks:selftest` → 1549 pass, 0 fail
- Literal criterion-18 `make-repair-handoffs.sh` command → 2 handoffs × 1 unit; `check-batch-reads.ts design-variant-batch` exit 0 on items, exit 1 with `path` removed

Spot-verified against criteria: ops in USAGE/`NEEDS_TARGET`/adapter table/connector doc (1, 2); `scroll` untouched (2); unit tests cover valid + bad args + missing target (3); `variant-NN.json` holds all criterion-5 fields, no verdict (5); `BROWSER_UNAVAILABLE` exits non-zero writing nothing (6); routes map + `Route: <resolved-route>` logging (9); summary state rules incl. repaired-then-converged→halted (12–15); repairs wiring + own-files-only sentence (16–18); blueprint `route`/`repairs_with` on `mockups-impeccable-audit` ×3 (19); assembler trims (20); staging + evidence gate + publish.md Steps 2.5/2.6/3/6 (21–23); e2e artifacts + exit code (25).

AREA.md files in diff: none.

## Findings

### Fix

**F1 — Canonical-op docs now describe a surface that no longer exists.**
Three pages enumerate the canonical browser ops and were not updated for the three new ops:

- `.claude/docs/browser-pack-authoring.md` (~line 66): claims the `op:` enum is "the canonical set (29 browser-core operations)" and lists 29 names. The schema enum (`.claude/schemas/browser-pack.schema.yaml`) now carries 32; `emulate_media`, `set_script_enabled`, `wheel` are valid pack ops the doc says don't exist.
- `.claude/docs/browser-default.md` (~lines 46–50): the "one canonical operation surface" list omits the three new ops.
- `.claude/browser-core/SKILL.md` (~lines 59–68): the operations table omits the three new ops.

Done-criterion 1 requires the ops to appear in the connector doc (done), but these pages make affirmative wrong claims about the same changed surface — a pack author following `browser-pack-authoring.md` would believe the new ops are schema-rejected. Add the three ops to each list/table and fix the count.

### Nits

None.

## Verdict

`fix` — one doc-parity defect (F1). All code, tests, fixtures, gates and the e2e path verified green.

---

## Re-check after check.fix r1

Repair head: `7a710e764` ("rendered-variant-review check.fix r1: working wheel gesture, per-variant failed_requests, evidence order, op docs"). Inspected only the diff `f0afb4905..7a710e764`.

### F1 confirmed resolved

- `browser-pack-authoring.md`: count corrected to 32, the three ops added to the enum list, and per-op `with:` sections added matching the file's existing pattern.
- `browser-default.md`: canonical surface list now includes `emulate_media`, `set_script_enabled`, `wheel`.
- `browser-core/SKILL.md`: ops table gains the three rows; count 30→33 matches the table (verified: 33 rows).

### Repair-introduced changes reviewed

- `wheel` sender changed from `Input.dispatchMouseEvent type:mouseWheel` to `Input.synthesizeScrollGesture` with negated distances. Criterion 2's literal text names `dispatchMouseEvent`; the repair documents that call hanging in headless Chromium 153 (cdp_timeout) and adds `tests/integration/wheel-scroll.test.mjs` proving `scrollY` changes. The criterion's intent — real wheel scrolling — is met; mechanism deviation is documented in code and both docs. Recorded as a deviation note, not a defect: reverting would restore a hanging op.
- `review-variants.mjs`: `failed_requests` now slices the shared request log per variant (`requestBase`) — fixes cross-variant leakage; new `two-variants` self-test case covers it.
- `check-review-evidence.ts`: no-variant-HTML check moved after the summary-existence check so a missing summary reports `REVIEW_EVIDENCE_MISSING` first; new fixture case `publish-evidence-missing-summary-empty-set` covers it.

### Re-check evidence (rerun)

- `node --test tests/integration/wheel-scroll.test.mjs` → 1 pass (real Chrome, scrollY 0→>0)
- `bun run browser-core:test` → 185 pass, 0 fail, 2 skipped
- `bun run test:variant-review` → 11/11 PASS (new two-variants case included)
- `bun run test:lens-connector` → 52/52 pass (new missing-summary-empty-set case included)
- `bun run hooks:parity` → 17 pass, 0 fail; `bun run contracts:verify` → `contracts: ok`

### Re-check verdict

`ready` — F1 resolved, no repair-introduced defects.

---

## Merge record (slot A)

- Rebase target: `origin/main` = `ea0fc355a8f533d682e388187ed081fd50b121b4` (AKROGON_BASE refreshed post-rebase)
- Prior reviewed head: `7a710e764`; resolved head: `15e2c8d16`
- Conflict: `publish.md` — upstream Step 2.9 (font gate, client-font-delivery) vs our Steps 2.5/2.6; resolved keeping both in numeric order (2.5, 2.6, 2.9).
- `git range-diff 661df5789..7a710e764 origin/main..HEAD`: commit 1 differs only in `context-loading-coverage.md` context (upstream regenerated the same file); commit 2 identical.
- Post-rebase checks (all exit 0): `hooks:parity` 17/0, `contracts:verify` ok (pre-existing warns), `hooks:selftest` 1581/0, plus `test_changed` equivalent run with `AKROGON_BASE=ea0fc355a`.
- Push: `git push origin HEAD:main` → `ea0fc355a..15e2c8d16`, fast-forward; `git merge-base --is-ancestor 15e2c8d16 origin/main` confirmed.
