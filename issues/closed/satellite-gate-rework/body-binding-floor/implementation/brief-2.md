# Sub-brief U2: shared check `lib/body-binding.ts` (body-binding-floor)

## 1. Goal

New shared check at `.claude/workspaces/seo/satellite-network/lib/body-binding.ts` (plan D3, D5). `staleBodyBindings(networkId, siteIds)` recomputes each page's expected final body from the session body file through `assemble-page.ts`'s exported `finalBodyFor` and returns every (site, page) whose result's hash differs from the bound `generation.body_sha256`. `assertBodyBindings` throws `BodyBindingHalt`. Makes the planned test `test/body-binding.test.ts` green — its cases are the binding contract.

## 2. Acceptance criteria

1. Module exports exactly the planned interface:

```ts
export interface StaleBodyBinding { site_id: string; slug: string; detail: string; }
export function staleBodyBindings(networkId: string, siteIds: readonly string[]): Promise<StaleBodyBinding[]>;
export class BodyBindingHalt extends Error { readonly code = 'SATELLITE_BODY_BINDING_STALE'; readonly pairs: StaleBodyBinding[] }
export function assertBodyBindings(networkId: string, siteIds: readonly string[]): Promise<void>;
```

2. Per site: read `04-content/weave-manifest.json` `pages[]` under `siteArtifactRoot(repoRoot(), networkId, siteId)`. Per page: binding = `04-content/evidence/<slug>.json` `generation.body_sha256` when present and parseable, else the manifest entry's `generation.body_sha256`; session body = `04-content/bodies/<slug>.body.md`; `swap_repair` = a `04-content/briefs/<slug>.json` whose `update` yields non-empty `swapContexts(update, slug)`; `effective_link` = the manifest entry's client link (assemble only emits body-position links, so the recorded `anchor_text` is the emitted anchor — no evidence `client_anchor_text` read).
3. Stale rows, never skips: body file missing → detail `body_missing`; recomputed hash ≠ binding → `hash_mismatch`; transform throws or binding source absent/unparseable → `binding_unreadable`/`unverifiable`. A site without `04-content` or a manifest without `pages[]` checks nothing (pre-check fixtures stay green); a `{slug}`-only manifest entry has no binding source → `unverifiable`.
4. `assertBodyBindings` throws `BodyBindingHalt` whose message is `SATELLITE_BODY_BINDING_STALE: <site=<id> page=<slug> detail=<why> ... rebind=content-review>` — message must START with the code and a colon so reject's `haltReject(message.split(':')[0], ...)` surfaces the code.
5. All rows/cases in the planned test pass, including: evidence-only binding (no manifest `generation`) still catches drift; clean rows return `[]`; sentinel page and swap-mode page recompute correctly; real-`assemble` parity cases return `[]`.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- `.claude/workspaces/seo/satellite-network/test/body-binding.test.ts` — the planned test; its fixture builders and cases ARE the spec (read all of it before designing).
- `.claude/workspaces/seo/satellite-network/lib/network-paths.ts` — `siteArtifactRoot`, `repoRoot` conventions; new lib sits beside it.
- `.claude/skills/write-satellite-content/scripts/assemble-page.ts` — `finalBodyFor`, `UpdateBlock`, `swapContexts`, `pageBodySha256` (U1 landed; on your worktree HEAD).
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` — types (`LinkPlanPage`, `ClientLink`, `Frontmatter`).
- `.claude/skills/write-satellite-content/scripts/verify-network.ts` `checkPage` (~lines 421-484) — the manifest/evidence reading pattern to mirror.

## 4. Change list and interfaces

Owned paths: `.claude/workspaces/seo/satellite-network/lib/body-binding.ts` (new file).

Imports: relative path to the skill script `../../../../skills/write-satellite-content/scripts/assemble-page.ts` (verify: lib/ → satellite-network/ → seo/ → workspaces/ → .claude/ → skills/...). The workspace lib is TypeScript; existing siblings import skill scripts the same way — check `lib/update-cycle.ts` or `network-paths.ts` imports for the established style before choosing between `import` and `require`.

Depends on: U1's `finalBodyFor`/`UpdateBlock`/`swapContexts` exports (landed on your base commit). Consumed by: U3 (renderSites) and U4 (assertReviewedBuilds) — keep the interface exactly as planned.

## 5. Do-not, reasons and exceptions

- Do not change the planned interface or test file; a test that stays red once the module is right returns a mismatch to A, never a test fix.
- Do not add call sites (render-sites.ts, resolve-gate.ts) — U3/U4 own them.
- Do not add features beyond D3/D5 (no skip list, no auto-rebind, no new codes).
- Do not touch `verify-network.ts` `checkPage` — design exclusion.
- Detail strings must be non-empty and name the why; `haltReject` splits the thrown message on the first `:`, so the message prefix is exactly `SATELLITE_BODY_BINDING_STALE: `.

Restating: any scope/interface conflict is a mismatch back to A with evidence and the smallest brief correction; only a revised brief authorizes change.

## 6. Ordered steps

1. Read the planned test end-to-end; enumerate every fixture shape it builds (with/without evidence, missing body, sentinel body, swap brief, real-assemble parity).
2. Check sibling lib import style (`network-paths.ts`, `update-cycle.ts`) and mirror it.
3. Implement the module; run the targeted test; iterate to green.
4. Run skills typecheck coverage if the workspaces lib is covered (`bun run skills:typecheck`) — if the file is excluded, note it, don't force coverage.

Advisory size: 1 file + reading, under 20 turns.

## 7. Commands

Setup once: `bun install --frozen-lockfile --backend=copyfile`

Targeted: `akrogon run-check --name u2-binding -- bun test ./.claude/workspaces/seo/satellite-network/test/body-binding.test.ts`

## 8. Done-when, evidence and report

Planned test green on committed worktree HEAD. Commit: `feat: shared satellite body-binding check (body-binding-floor U2)` — no test-file changes, no trailer.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
