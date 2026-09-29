# Implementation report: render-tight-lists

- Base: `58f3701efdbd29ea2381cf6e6d6c6d02b16350a9`
- Committed head: `ce0e1b6550c7b1f96a034209234c829cf349d4f5` (cherry-pick of worker commit `616cb6b1`, single unit, one wave)
- Brief: `implementation/brief-1.md` (includes B's mismatch resolution, no worker rerun)

## Changed files and reasons

- `.claude/skills/dev-render-satellite/scripts/render-page.ts` (1 line): `paragraph_open` now returns `''` when `tokens[idx].hidden`, matching markdown-it's default close rule. In tight lists `markTightParagraphs` hides both paragraph tokens; the custom open ignored the flag while the default close honored it, emitting `<p>` with no `</p>`.
- `.claude/skills/dev-render-satellite/test/render-page.test.ts` (+19): tight-list case (no `<p` inside `<li>`, balanced counts) and loose-list case (`<p class="text-role-body">` wraps, exactly 2 opens, balanced).

No pin/expectation files changed: the fix is byte-neutral on fixtures (below), so AC5 requires no action. No docs changed: grep of `dev-render-satellite/SKILL.md` and `kit/quickref.md` found no claims about list/paragraph HTML.

## D2 audit table (every custom open rule vs hidden setters)

Hidden is set only by markdown-it's `markTightParagraphs` (`paragraph_open`/`paragraph_close` in tight lists) and link-reference definitions (`reference_definition`, no custom rule here). Confirmed against installed markdown-it 15.0.2.

| Rule | Result |
|---|---|
| `paragraph_open` | Needed guard — fixed (D1) |
| `heading_open` | No guard needed, never hidden |
| `list_item_open` | No guard needed, never hidden |
| `blockquote_open` | No guard needed, never hidden |
| `table_open` / `th_open` / `td_open` | No guard needed, never hidden |
| `link_open` | No guard needed, delegates to default (inherits hidden handling) |
| `fence` / `code_block` | No guard needed, wrap default output, never hidden |

## Commands run with results

Worker (worktree `render-tight-lists-u1`, since removed):
- `bun test ./render-page.test.ts` — new tight case failed before the fix (fail-first), then 9/9 pass after.
- `bun run test:render-satellite` — 31/31 pass.
- `bun run test:renderer-expectations` — FAIL at `verifyVersion(1.0.0)` site-1 (pre-existing input drift, see below).
- `AKROGON_BASE=58f3701e… bun run hooks:parity` — 17/17 pass; `contracts:verify` — ok (pre-existing warnings only).

B on lane (head `ce0e1b655`):
- `git cherry-pick 616cb6b` — clean, no conflicts.
- `AKROGON_BASE=58f3701e… bun run hooks:parity` — 17/17 pass (`/tmp/lane-parity.log`); `contracts:verify` — ok (`/tmp/lane-contracts.log`).
- `bun test ././.claude/skills/dev-render-satellite/test/render-page.test.ts` — 9/9 pass (`/tmp/lane-targeted.log`).
- `bun run test:render-satellite` — 31/31 pass (`/tmp/lane-render.log`).
- `bun run test:renderer-expectations` — FAIL, byte-identical to worker run: got `dist_tree_hash 52700b96…` (recorded `e040b65…`), `tokens_sha256` matches recorded, `manifest_sha256 31a2c444…` vs recorded `5e21bff…` (`/tmp/lane-expectations.log`, `/tmp/u1-expectations.log`).
- `bun run skills:typecheck` — pass; `bun run hooks:typecheck` — pass.
- `bun run framework:verify` — FAIL at the `lint` leg: 10 biome errors in `.claude/hooks/infrastructure/…` files this leaf never touched (`/tmp/lane-verify.log`).
- `bun x biome lint` on the two touched files — exit 0, 30 info-level suggestions only, zero errors.

## Pre-existing failures (for review, both independent of this diff)

1. `verifyVersion(1.0.0)` input drift. The failing check reads only the frozen bundle (closure-verified, still carries pre-fix code at `render.js:17101`), fixture inputs, and the recorded JSON — zero files from this diff — so it fails identically at base. Cause: `run-fixture-network.ts`, the live pipeline that builds the check's fixture sites, changed after 1.0.0 was recorded at `0f722250f` (merged leaves `8169915b9`, `056970acd`). Tokens match recorded; dist + image-manifest drift. Byte-neutrality proof: current source with the fix renders site-1 to `52700b96…`, identical to the frozen bundle on the same inputs, and fixture content has no markdown lists. Re-pinning belongs to the fixture-drift owner; the D4 bump+freeze path was tried by the worker and provably does not fix `verifyVersion` (plus breaks hardcoded `1.0.0` pins in `variant-assignment.test.ts`), so it was reverted.
2. `framework:verify` lint leg. 10 biome errors in untouched hooks files with an untouched `biome.json`; same files + same config at base give the same result. Touched files are lint-clean (exit 0 above). Repairing hooks lint is outside this leaf's locked scope (D5).

Per the red-baseline precedent, AC6 reads as "no new failures in the touched surface": all green except the two pre-existing legs above.

## Known limitations

- Plan's open limitation stands: no general HTML-balance guard was added, so a future custom open rule can reintroduce this bug class.
- `bun.lock` churn from `bun install` (`@types/markdown-it` deps/devDeps move, stale at base) was reverted; lane diff is the 2 files only.

## Unverified criteria

- AC6 partially: `test:renderer-expectations` and `framework:verify` stay red on the two pre-existing failures above; everything else in AC6 passes. No other unverified criteria.
