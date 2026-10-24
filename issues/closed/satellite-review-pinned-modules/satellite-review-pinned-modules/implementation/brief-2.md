# Brief U2: verify gate halts off-table assignment proposals

Worktree: /home/ivan/.akrogon/worktrees/framework/satellite-review-pinned-modules-u2

## 1. Goal

Implement plan decisions D2 (gate half), D4, D5 and D6 for leaf `satellite-review-pinned-modules`: `verify-rendered-review.ts` resolves each failed review's site through `resolveRendererVersion({ siteRoot, siteId })` and `loadVariantModuleTable(version)` — the same pair `apply-review-repair.ts` uses — and `mergeReviewFindings` halts `REVIEW_MODULE_NOT_PINNED` on any proposed slot module absent from that site's pinned table, before the `ASSIGNMENT_CONFLICT` scan, writing no repairs entry.

## 2. Acceptance criteria

1. `mergeReviewFindings(networkId, siteIds, reviews, pinned)` — new fourth parameter `pinned: ReadonlyMap<string, { version: string; table: VariantModuleTable }>`, function stays synchronous — throws `GateHalt` with code `REVIEW_MODULE_NOT_PINNED` for a failed review whose assignment finding proposes a module outside the site's resolved table. Message shape: `site=<siteId> slot=<slot> module=<module>: not in renderer <version> modules.json; module unavailable under the site's pinned renderer requires renderer_upgrade` (the committed fixture asserts the substrings `REVIEW_MODULE_NOT_PINNED`, `site-1`, `hero`, `hero-band`, `1.8.7`, `renderer_upgrade`).
2. The check sits inside the existing `assignments.length > 0` merge branch, before the `bySlot`/`ASSIGNMENT_CONFLICT` loop; `repairs.push` is unreachable after it, so no repairs entry is written (the helper asserts `repairs.json` absent).
3. `verifyRenderedReview` builds the pinned map lazily: resolve `{ version, table }` only for reviews with `result === 'fail'` (peers' failed reviews already halt `PEER_REVIEW_STALE` upstream; only affected failures reach merge) and passes it as the fourth argument.
4. A proposal inside the pinned table merges exactly as before (guard case 'gate merges an assignment proposal inside the pinned table' stays green).
5. `bun run skills:typecheck` passes on the edited file's surface.

## 3. Read-first list

- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts` — the file you own; `mergeReviewFindings` (~line 511) and the review loop calling it (~line 792).
- `.claude/skills/dev-render-satellite/scripts/variant-assignment.ts` — `loadVariantModuleTable`, `VariantModuleTable`, `VariantSlot`; the `VARIANT_ASSIGNMENT_INVALID` wording your message mirrors.
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts:153` — `resolveRendererVersion({ siteRoot, siteId })`, async.
- `.claude/skills/dev-render-satellite/scripts/apply-review-repair.ts:200` — the call shape being mirrored.
- `.claude/skills/_shared/libraries/satellite-review-records.ts` — `parseFinding` already validates slot names against `VARIANT_SLOTS` and rejects empty module ids, so membership is the only check needed.
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — the committed gate cases (read only, never edit).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — required reading.

## 4. Change list and needed interfaces

Owns: `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts` only. No shared test resource; nothing must land first.

Changes:

- Import `resolveRendererVersion` from `../../dev-render-satellite/scripts/render-sites` and `loadVariantModuleTable`, `type VariantModuleTable` from `../../dev-render-satellite/scripts/variant-assignment` (matching `apply-review-repair.ts`'s import layout; `loadProfilePool` is already imported from `./profiles`).
- In `verifyRenderedReview`, in the site loop after the freshness/branch checks (or collected during it), populate `const pinned = new Map<string, { version: string; table: VariantModuleTable }>()` for entries whose `review.result === 'fail'`: `const version = await resolveRendererVersion({ siteRoot, siteId }); pinned.set(siteId, { version, table: loadVariantModuleTable(version) })`.
- `mergeReviewFindings` signature: add `pinned: ReadonlyMap<string, { version: string; table: VariantModuleTable }>` as the fourth parameter.
- Inside the `assignments.length > 0` branch (before the `bySlot` scan): for every `finding` in `assignments`, for every `[slot, module]` of `Object.entries(finding.slots)`, halt `new GateHalt('REVIEW_MODULE_NOT_PINNED', `site=${siteId} slot=${slot} module=${module}: not in renderer ${entry.version} modules.json; module unavailable under the site's pinned renderer requires renderer_upgrade`)` when `!entry.table[slot].includes(module)`, where `entry = pinned.get(siteId)` — assert non-null like the existing `reviews.get(siteId)!` style.

## 5. Do-not, reasons and exceptions

- Do not edit any test file — the planned tests are committed; a red planned test after correct code is a mismatch. Exception: none.
- Do not edit `prepare-rendered-review.ts`, the doc, `variant-assignment.ts` or `apply-review-repair.ts` — out of scope or other units' surfaces. Exception: none.
- Do not make `mergeReviewFindings` async — D6 pins sync; resolution belongs at the call site. Exception: none.
- Do not reuse `parseVariantAssignment` for the check — D4: it needs a written file's full record; direct table membership is the exact check. Exception: none.
- Do not resolve pinned tables for passing or peer reviews — peers' failed reviews never reach merge and resolution reads disk. Exception: none.
- Do not write `pinned` into the envelope or `review_results` — the criterion is the halt, not new envelope state. Exception: none.

Restating: any deviation above returns a mismatch with evidence; a revised brief from A is the only authorization.

## 6. Ordered steps

1. Install deps in your worktree: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.
2. Edit `verify-rendered-review.ts` per section 4 (criteria 1–3).
3. Run the targeted commands in section 7 until green (criteria 1–5).
4. Commit only that file.

Advisory size: 1 file, under 8 turns.

## 7. Commands

Run each through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` lines in your report:

- `akrogon run-check --name 'u2-gate-pinned' -- bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only 'pinned'`
- `akrogon run-check --name 'u2-gate-suite' -- bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only 'gate'`
- `akrogon run-check --name 'u2-merge-tests' -- bun test ./.claude/skills/test-audit-satellite-network/test/verify-rendered-review.test.ts`
- `akrogon run-check --name 'u2-typecheck' -- bun run skills:typecheck`

Note: `--only 'pinned'` also runs the prep cases that belong to U1's unit — they stay red until U1 lands; your success criterion is the two gate cases green (the run exits non-zero while U1's cases are red; read the FAIL/PASS lines, do not chase the exit code). The `u2-merge-tests` run's 'enumerates no module ids' test belongs to U3 and stays red; all other tests must pass. `u2-gate-suite` must show every `gate`-named case pass.

## 8. Done-when, evidence and report

Done when: both gate pinned cases pass, the `gate` subset shows no FAIL, all merge tests except the doc-enumeration one pass, typecheck is clean, and the file is committed on the detached HEAD (`git -c commit.gpgsign=false commit`). This commit touches no test file, so no `Test-Change` trailer is needed.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
