# Sub-brief 6: assemble-page weave-manifest upsert (plan W2.U2 sibling)

Worktree: /home/ivan/.akrogon/worktrees/framework/satellite-predeploy-dilutor-swap-u6

## 1. Goal

Plan decision D9: `assemble-page.ts` writes the `manifestEntry` it already builds into `04-content/weave-manifest.json` (upsert by slug, `placed_dilutor_urls` rebuilt with preserved timestamps), and skips `dilutor_swap_count_mismatch` when the pre-repair source is already swapped. Depends on nothing from sibling units at edit time — sub-brief 5's `update.ideas` projection is only exercised together at test time.

## 2. Numbered acceptance criteria

1. In the criterion-4 test (`verify-network.test.ts` `-t "dilutor swap"`), the `ASSEMBLE` call exits 0, prints `ASSEMBLY_OK page-01`, and the on-disk `weave-manifest.json` page-01 row links `NEW_A` (never `OLD_URL`) with a `placed_dilutor_urls` row for it. This half only fully greens alongside unit 5's `update.ideas` projection — run it and report the furthest green point; if it fails earlier on a missing projection that is sibling-5 work, not yours.
2. `bun test ./.claude/skills/write-satellite-content/test/assemble-page.test.ts` (the file covering assemble — confirm name) green, plus `bun test` on any other file that exercises `assemble-page.ts` (`finalize-network.test.ts` calls `assembleMain`) — no behavior change for the non-swap path: same `ASSEMBLY_OK` output, same page/evidence bytes, manifest row equivalent to what finalize writes.
3. Existing `finalize-network.test.ts` green — finalize's whole-manifest rewrite must still agree with your upsert (it overwrites anyway).

Planned tests are committed; you write and edit no test. A red or wrong planned test is a mismatch.

## 3. Read-first list

- `.claude/skills/write-satellite-content/scripts/assemble-page.ts` — `manifestEntry` build (~620), swap checks (~460-475), `atomicWrite` (local helper), `swapContexts`/`finalBodyFor` (~214-250), the `placed_dilutor_urls` schema def (`data/weave-manifest.schema.json`).
- `.claude/skills/write-satellite-content/scripts/finalize-network.ts` — its whole-manifest write (~425-445) is the shape your upsert must match: `placed_dilutor_urls` rows carry `{site_id, page_slug, url, iso_timestamp}`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `assemble-page.ts`:
  - After `atomicWrite(pagePath, ...)`/`atomicWrite(evidencePath, ...)`, upsert `manifestEntry` into `weave-manifest.json` in the same `04-content` dir: read existing file; replace the row whose `slug` matches, else append; rebuild `placed_dilutor_urls` from all manifest rows' dilutor links — keep an existing row's `iso_timestamp` when `(site_id, page_slug, url)` matches, else mint `new Date().toISOString()`; keep `_schema_version`/`site_id`; validate against `weave-manifest.schema.json` (the file already loads it for `validateManifestPageSchema` — extend to the full doc or reuse the schema as `verify-network`/`finalize` do); atomic write. A missing manifest file: seed `{_schema_version:'1.0.0', site_id: brief.site_id, placed_dilutor_urls: [], pages: []}` before upsert.
  - Swap checks: skip the `dilutor_swap_count_mismatch` finding when `replaceCount === 0` (the pre-repair body already carries the swap — a second repair round would fail against its own clean state). Keep every other check.
- Owned path: `assemble-page.ts` only.

## 5. Do-not, reasons and exceptions

- Do not touch `verify-network.ts`, `update-units.ts`, or any finalize file — sibling unit 5 owns them.
- Do not change `ASSEMBLY_OK` output, page bytes, or evidence bytes — only the manifest file is new output.
- Do not relax any existing check besides the `replaceCount === 0` skip — everything else stays.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A. These exclusions stand because the manifest upsert is the locked plan's single new write and its shape is fixed by finalize's existing format.

## 6. Ordered steps

1. `bun install`; read `assemble-page.ts` fully and the finalize manifest write for the exact `placed_dilutor_urls` shape.
2. Implement the upsert + `replaceCount === 0` skip (criteria 1-2).
3. Run the commands in section 7.

Advisory size: 1 file, under 20 turns.

## 7. Commands

- `bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts -t "dilutor swap"` (report furthest green point)
- `bun test` on the assemble-page test file you identify
- `bun test ./.claude/skills/write-satellite-content/test/finalize-network.test.ts`

Keep output through `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

Done when your owned criteria hold; the criterion-4 test's earlier steps depend on sibling unit 5 — report its last passing assertion honestly. Commit `assemble-page.ts` alone; report the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
