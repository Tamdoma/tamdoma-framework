# Brief U1: prep hands each site its pinned module table

Worktree: /home/ivan/.akrogon/worktrees/framework/satellite-review-pinned-modules-u1

## 1. Goal

Implement plan decisions D1, D2 (prep half) and D3 for leaf `satellite-review-pinned-modules`: `prepare-rendered-review.ts` resolves every planned site's pinned renderer version through `resolveRendererVersion({ siteRoot, siteId })` — the same call `apply-review-repair.ts` makes — loads `loadVariantModuleTable(version)`, and emits a `pinned_modules` field on every review-manifest unit carrying `{ renderer_version, modules: { header_nav, hero, columns, footer } }` (the four proposal slots, ids in frozen-table order). `CAPTURE_CONTRACT_VERSION` bumps to `"4"` so a request stored under the pre-pin contract recaptures and re-dispatches instead of resuming.

## 2. Acceptance criteria

1. `prepareRenderedReview` writes manifest units carrying `pinned_modules` equal to `{ renderer_version: <site's resolved version>, modules: <four slots from that version's frozen table> }`, and the emitted batch handoff `work.items` carry it verbatim (proven by the already-committed fixture case 'rendered-review prep hands each site its pinned module table').
2. `CAPTURE_CONTRACT_VERSION` is `"4"` and its comment records that 4 adds the pinned module handoff; a stored '3'-fingerprint request never resumes (proven by 'rendered-review prep re-dispatches a completed request written before pinned_modules').
3. The resumed-dispatch path re-derives `pinned_modules` from the current manifest units (proven by the extended 'rendered-review prep resumes on a matching fingerprint' case asserting `renderer_version === '1.0.0'` on the r2 item).
4. `bun run skills:typecheck` passes on the edited file's surface (it is listed in that script).

## 3. Read-first list

- `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts` — the file you own. Pattern to copy: `requireProfileMeasured` in `verify-rendered-review.ts` for sync fs reads inside an async flow.
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts:153` — `resolveRendererVersion` signature `{ siteRoot, siteId, upgrade? }`, returns `Promise<string>`.
- `.claude/skills/dev-render-satellite/scripts/variant-assignment.ts` — `loadVariantModuleTable(version)`, `VARIANT_SLOTS`, `VariantModuleTable` type.
- `.claude/skills/dev-render-satellite/scripts/apply-review-repair.ts:200` — the exact call shape to mirror.
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — the committed cases named in section 7 (read only, never edit).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — required reading.

## 4. Change list and needed interfaces

Owns: `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts` only. No shared test resource; nothing must land first.

Changes:

- Import `resolveRendererVersion` from `../../dev-render-satellite/scripts/render-sites` and `loadVariantModuleTable`, `type VariantModuleTable` from `../../dev-render-satellite/scripts/variant-assignment` (path style matches the existing `../../dev-render-satellite/...` imports in `verify-rendered-review.ts`).
- In `prepareRenderedReview`, after `planned` is built, resolve once per site: `pinnedBySite = new Map(siteId → { version, table })` via `await Promise.all`. This runs on both fresh and resume paths — the resume path's `emitUnits` re-derivation needs it.
- `unitFor` gains the site's entry and returns the unit with `pinned_modules: { renderer_version, modules: { header_nav: [...], hero: [...], columns: [...], footer: [...] } }` — exactly the four slots, in `VARIANT_SLOTS`-independent fixed order; do not include `hierarchy` (it is never a proposal slot).
- `CAPTURE_CONTRACT_VERSION = "4"`; extend the comment: `; satellite-review-pinned-modules: 4 adds the per-site pinned module handoff`.
- `ReviewUnit` interface gains `pinned_modules` with a strict type: `{ renderer_version: string; modules: { header_nav: string[]; hero: string[]; columns: string[]; footer: string[] } }`. The table's `readonly string[]` arrays need `...` spread or the field type `readonly string[]` — pick one and keep it.

## 5. Do-not, reasons and exceptions

- Do not edit any test file — the planned tests are committed and red; a red planned test after your code is correct is a mismatch, not a test fix. Exception: none.
- Do not edit `verify-rendered-review.ts`, the doc, or `variant-assignment.ts` — other units own those. Exception: none.
- Do not change `requirementsFingerprint`'s inputs — D3 pins the bump as the invalidation; the build-record hash already covers repins. Exception: none.
- Do not resolve versions lazily or only for unfinished units — every unit needs the field on every path, including resume. Exception: none.
- Do not add fallbacks, defaults, or try/catch around table loading — `loadVariantModuleTable` halts `RENDERER_VERSION_UNAVAILABLE` itself, matching `applyReviewRepair`. Exception: none.

Restating: any deviation above returns a mismatch with evidence; a revised brief from A is the only authorization.

## 6. Ordered steps

1. Install deps in your worktree: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` (criterion 1 runs need it).
2. Edit `prepare-rendered-review.ts` per section 4 (criteria 1–3).
3. Run the targeted commands in section 7 until green (criteria 1–3).
4. Commit only that file.

Advisory size: 1 file, under 8 turns.

## 7. Commands

Run each through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` lines in your report:

- `akrogon run-check --name 'u1-prep-pinned' -- bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only 'pinned'`
- `akrogon run-check --name 'u1-resume' -- bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only 'resumes on a matching fingerprint'`
- `akrogon run-check --name 'u1-prep-suite' -- bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only 'prep'`
- `akrogon run-check --name 'u1-typecheck' -- bun run skills:typecheck`

Note: `--only 'pinned'` also runs the gate cases that belong to U2's unit — they stay red until U2 lands; your success criterion is the two prep cases green (the run exits non-zero while U2's case is red; read the FAIL/PASS lines, do not chase the exit code). `u1-resume` and `u1-prep-suite` must exit 0.

## 8. Done-when, evidence and report

Done when: both prep pinned cases and the resume and `prep` subsets pass, typecheck is clean, and the file is committed on the detached HEAD (`git -c commit.gpgsign=false commit`). This commit touches no test file, so no `Test-Change` trailer is needed.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
