# check.review — slot A

base: 6b835b104260d839fb762d6ccf6998a56e59a1f5
reviewed head: 48e2a92fb208004ca0d0b58f8f6cb7980f0bb424

## Diff reviewed

`git diff 6b835b104...HEAD`: `promote-deliverable.ts` (new, 160 lines), `verify-promotion-map.ts` (new, exports `PROMOTION_MAP`), `smoke-promotion.ts` deleted, `promote-deliverable.md` rewritten to a script invocation + map table, `whole-skill-review.md` step 3 names the script, `ahrefs-spam-signals.md` `outputs_written` gains the full bound run prefix, blueprint handoff + constraint 13 updated, `test:backlink-promotion-map` replaces `test:backlink-promotion-smoke` in scripts and `framework:verify:rest-b`, spine test gains a 4-case `promotion stage` describe, map test + two fixture trees.

## Verification evidence

- `akrogon run-check --name verify` run 81cc8da8 green: log `implementation/check-verify-1791997590756-2603451.log` shows `test:backlink-promotion-map` under `framework:verify:rest-b` (line 2092) and the spine file under `hooks:selftest` (lines 3490+); the 4 promotion cases pass there.
- Two earlier verify runs failed on `size-fit` / `emdash-kit cold-install` timeouts; A's base run 9cff026e was green and the comparison record attributes those reds to host load. No cause in this diff (touched files: skill scripts/docs, package.json lanes, one test file).
- Identity: `resolve-run-identity.ts --manifest` enforces the `seo/<slug>/backlink-pulls/<run_id>/manifest.json` tail and `MANIFEST_IDENTITY_MISMATCH` on disagreement, so `dirname(resolve(manifest))` and the four-level walk to `workspaceRoot` in `promote-deliverable.ts` are anchored. No `run_root` read or write — grep confirms the key is absent from the touched surfaces; remaining `run_root` hits are unchanged subroutine `inputs` keys.
- Rollback: `rollback()` drops non-staging target entries, restores `.staging-prior/`, removes both staging dirs; the spine test proves byte/layout restoration after a mid-flip rename failure and asserts both staging dirs are gone.
- `target-locked`: `.staging`/`.staging-prior` existence checked before staging begins.
- Exclusions: `EXCLUDED`/`EXCLUDED_PREFIXES` in the verifier (before-merge) and the post-flip `leaked` filter in the promote script; `pass-2-note-*` caught by prefix.
- Stale references: no live `smoke-promotion`, `unknown-top-level-artifact`, or `site-slug-mismatch` pointers remain (journey-strategy hits are its own subroutine).
- AREA.md rule: no AREA/index file names a changed path.
- Report/plan: `implementation/report.md` matches commits; plan's criterion→proof table maps to the two green lanes above; the two mid-implement test fixes carry `Test-Change:` trailers.

## Fixes

None found.

## Nits

1. **Pre-flip staging failure leaves `.staging*` residue.** A raw throw from `cpSync`/`copyFileSync`/`mkdirSync` during snapshot or staging-copy (outside the flip `try`) exits 1 without `rollback()`, and the leftover `.staging` then makes every subsequent promotion `target-locked` until manual cleanup. Consequence today: a transient fs error converts into a persistent lock requiring manual intervention. Deferred: the only demonstrated sources are filesystem faults (ENOSPC/EACCES-class), not exercised by a real caller output. Promotion: a real promotion attempt hit by such an error, or a fault-injection case reproducing the residue.
2. **Two exclusion lists can drift.** The verifier's `EXCLUDED`/`EXCLUDED_PREFIXES` and the promote script's post-flip `leaked` list encode the same exclusions separately; a future added exclusion updated in one place only would leave the runtime post-check weaker than the before-merge check (fail-open). Consequence today: none — lists agree. Promotion: an exclusion added in one list produces a wrong runtime outcome.
3. **`target-locked` branch untested.** A `.staging`-left-behind re-promotion would exercise an uncaught path only through the N1 residue. Coverage gap alone, no demonstrated wrong behavior.
4. **`outputs_written` regex sees only quoted `path:` values.** `verify-promotion-map.ts` collects `/path:\s*"([^"]+)"/`; a future unquoted YAML scalar would be silently unpaired by both failure directions. Live tree parses green today; promotion trigger is a declared unquoted path producing a missed drift.

## Verdict

nits

## 2026-10-14 re-check (repair diff 48e2a92fb..59a4b9d6a)

Scope: repair commits `af3014c55` (F1 reproduction, red-first), `5c072f824` (F1 fix), `a3a776677` (review capture driver + replay assertions), `0cee0fdec` (driver deliverable_dir fix), `2ade7076e` (review-promote recording), `59a4b9d6a` (trailer cites).

### B's findings, confirmed

- **F1 repaired.** Post-flip check now computes `present` (excluding staging dirs) and halts `unexpected-destination-artifact` on any unmapped entry, then rolls back. Reproduction test was red on `af3014c55` (`expect(0).toBe(1)`) and green on the fix; it also asserts the pre-promotion tree (including the planted extra file) is byte-restored and staging dirs are gone. B's real-CLI probe scenario now refuses instead of exiting 0 with ten entries.
- **F2 resolved by design D12** (operator, 2026-10-14): second-audit pack consumption moved to `prior-pack-diff` criterion 1; this leaf proves the four prior-read files at mapped paths, already asserted in the happy case.
- **F3 resolved by recording.** `recordings/review-promote/` is a real `claude -p` session (`ca4c0c55`, wall 39s, revision `a3a776677`) dispatching route `review`; transcript invokes `promote-deliverable.ts`; recorded `pack/` holds exactly the mapped nine; `review-log.md` is a DONE entry listing all nine promoted paths. Spine replay asserts provenance, the dispatch, the script token, the pack file set, and byte-for-byte reproduction of the recorded pack from the same run shape — including file-set equality between the recorded input tree and the spine-produced run.

### New repair-diff defects

None found. The driver's seed (recorded input+output materialized under the consumer), approval marker (handoff `user_confirmation.proceed` + `checkpoint-backlink-review.md`), tokenized recording, trust-key cleanup, and `deliverable_dir` fix (covers the route's `outputs_written`, fixing the handoff-schema `output-parity-mismatch` block observed in the probe transcript) all match the `capture-audit.ts` precedent.

### Nits carried from initial review

N1 (pre-flip staging failure leaves `.staging*` residue → subsequent `target-locked`), N2 (two exclusion lists can drift), N3 (`target-locked` untested), N4 (unquoted `path:` blind spot in the map verifier) — unchanged, still lack a demonstrated real source.

### Evidence

- `bun test ./.claude/hooks/tests/backlink-audit-spine.test.ts` — 18 pass, 0 fail on head `59a4b9d6a` (run on 2ade7076e tree; trailer commit changes no files).
- `akrogon run-check --name verify` — green on `checks.cheap` (upstream `a6611b6e8` re-scoped leaf checks; merge runs full verify). Log `implementation/check-verify-1792002223416-684649.log`.
- `bun run test:backlink-promotion-map` — 4 pass (inputs unchanged).

### Verdict

nits
