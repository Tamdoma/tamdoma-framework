# Sub-brief 1: update-cycle lib + ledger schema (plan W1.U1)

Worktree: /home/ivan/.akrogon/worktrees/framework/satellite-predeploy-dilutor-swap-u1

## 1. Goal

Implement plan decisions D1 (baseline union) and the cycle-lib mutators D4 needs: `CycleSite` becomes a byte-compatible discriminated pair, `cycleBaseline` is the single reader, and `appendCycleIdeas`/`addOpenCycleSite` let the pre-deploy opener append into an open cycle. `ledger.schema.json` gains the never-deployed `cycle_site` variant. This unit unblocks every other unit; nothing lands before it.

## 2. Numbered acceptance criteria

1. `bun test ./.claude/workspaces/seo/satellite-network/test/update-cycle.test.ts` passes, including the new red tests: `cycleBaseline` returns `{revision, dist_tree_hash}` for flat entries and `null` for `baseline:'none'`; `openUpdateCycle` accepts never-deployed entries; `addOpenCycleSite` appends an entry without touching existing ideas; `appendCycleIdeas` appends to an open entry and throws on a non-open one; `affectedSites` gates every never-deployed entry.
2. `bun test ./.claude/workspaces/seo/satellite-network/test/ledger-schema.test.ts` passes: the never-deployed `cycle_site` form validates, and `baseline:'none'` mixed with flat fields fails.
3. Every previously green assertion in both files still passes (flat entries keep validating and behaving exactly as before).

The planned tests already exist and are committed; you write and edit no test. A red or wrong planned test is a mismatch, not a fix.

## 3. Read-first list

- `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts` — the file you change; follow its halt/lastCycle/updateCycle/updateOpenSite/updateIdea style.
- `.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json` — `cycle_site` def around line 814.
- `.claude/workspaces/seo/satellite-network/test/update-cycle.test.ts` — `cycleSite`, `noBaselineSite`, `ledgerWithCycles` helpers and the new tests at the bottom.
- `.claude/workspaces/seo/satellite-network/test/ledger-schema.test.ts` — `updateCycleFixture`, `fixtureLedger`, `validate`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `lib/update-cycle.ts`:
  - `CycleSite` becomes a union of the deployed variant (exactly today's fields: `baseline_revision: string`, `baseline_dist_tree_hash: string`) and the never-deployed variant (same shape minus those two fields, plus `baseline: 'none'`). Shared fields (`site_id`, `suggestions_sha256`, `ideas`, `state`) stay identical in both variants so stored ledgers read unchanged.
  - `export function cycleBaseline(site: CycleSite): { revision: string; dist_tree_hash: string } | null` — the pair for the deployed variant, `null` for `baseline:'none'`.
  - `export function appendCycleIdeas(ledger: NetworkLedger, cycleId: string, siteId: string, ideas: UpdateIdea[]): NetworkLedger` — appends `{idea, outcome: {status:'pending'}, planned_slug: null}` entries to the site's ideas, only while the entry is `open` (route through the existing `updateOpenSite`, which already halts `UPDATE_CYCLE_NOT_FOUND` on missing/non-open entries).
  - `export function addOpenCycleSite(ledger: NetworkLedger, cycleId: string, site: CycleSite): NetworkLedger` — appends the site entry to the named cycle; halts `UPDATE_CYCLE_NOT_FOUND` when the cycle is absent and `UPDATE_CYCLE_SITE_EXISTS` (invent nothing else; match the existing `halt(code, detail)` style) when the site already has an entry in that cycle.
- `schemas/ledger.schema.json` `cycle_site`: keep the current definition as the deployed variant and add a second variant — wrap in `oneOf`; the none variant drops the two baseline required/properties entries, adds `baseline` const `'none'` to required+properties, and forbids `baseline_revision`/`baseline_dist_tree_hash` (e.g. `not: {required: [...]}` or `additionalProperties: false` with the property list adjusted — whichever keeps both variants strict). Both variants must keep rejecting unknown properties and unknown `state` values.
- No `_schema_version` change; no other defs touched.

Owned paths: the two files above and nothing else. Later units consume `cycleBaseline`, `appendCycleIdeas`, `addOpenCycleSite` and the `baseline:'none'` variant — keep the names exact.

## 5. Do-not, reasons and exceptions

- Do not touch `run-drip-cadence.ts` `baselineFor` — it writes the deployed variant and stays byte-identical.
- Do not touch `discard-update.ts`, `deploy-core.ts` or any consumer — they are later units; the union is what they compile against.
- Do not bump `_schema_version`, change `suggestions_sha256` requirements, or add drip bookkeeping — out of scope per plan D1/D4.
- Do not write or edit tests — planned tests are committed and locked; a red or wrong one is a mismatch.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change. These exclusions stand because the union shape and mutator names are the contract three later units compile against.

## 6. Ordered steps

1. Read `update-cycle.ts` fully; refactor `CycleSite` into the union (shared base fields + two variants). Export `cycleBaseline`. (criteria 1)
2. Add `appendCycleIdeas` and `addOpenCycleSite` next to the other mutators. (criterion 1)
3. Edit `cycle_site` in `ledger.schema.json` into a `oneOf` of both variants. (criterion 2)
4. `bun install` in the worktree, then run both test files; repair until green. (criteria 1-3)

Advisory size: 2 files, under 25 turns.

## 7. Commands

- `bun test ./.claude/workspaces/seo/satellite-network/test/update-cycle.test.ts`
- `bun test ./.claude/workspaces/seo/satellite-network/test/ledger-schema.test.ts`

Keep output through `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>: <exit> <path>` line; read logs back with `akrogon log <path>`.

## 8. Done-when, evidence and report

Done when both test files pass on your committed head in the worker worktree. Commit only these two files with a `fix:` or `feat:` message matching repo style; report the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
