# Plan: url-serving

## Decisions

- **D1.** `renderWorkersStaticAssetsConfig` gains one optional input `htmlHandling?: "drop-trailing-slash"`, emitted as `assets.html_handling` only when present (`_shared/libraries/cf-workers-deploy/index.ts`, literal union, not `string`). Without it output is byte-identical, so pitch (`runPerPitchDeploy`) and the Workers deploy skill (`dev-cf-workers-deploy` deploy-core.ts:789,805,822) keep their current config.
- **D2.** Satellite callers pass `htmlHandling: "drop-trailing-slash"`: `writeWorkersWranglerConfig` (deploy-core.ts:244) takes an optional `htmlHandling` passed through; the satellite site at deploy-core.ts:533 passes the literal, the pitch call at deploy-core.ts:723 passes nothing, and shutdown-core.ts:211 passes the literal on its `renderWorkersStaticAssetsConfig` input.
- **D3.** The smoke is a separate validation step, `subroutines/validation/url-smoke/index.ts` exporting `checkUrlSmoke` (not folded into `checkLiveness`: it runs on every success path including receipt re-runs where liveness is not re-done). It reads `sitemap.xml` and every `*.html` file under `distPath` and fetches over `cloudflareTransport().fetch` with `redirect: "manual"`, so in-process fetch mocks and the offline preload both answer it.
- **D4.** Emitted set (dedup, each fetched once): every sitemap `<loc>`; `link[rel=canonical]` and `meta[property=og:url]` from indexable pages only (`meta[name=robots]` lacking `noindex`); every `a[href]` and `form[action]` on any page; plus `<loc>` parsing of `sitemap.xml`. Root-relative and absolute same-origin targets count; `mailto:`/`tel:`/other schemes, `#` fragments and paths with a file extension (`/assets/site.x.css`, `/favicon.png`) are excluded by role. Set empty is itself a failure.
- **D5.** Pass rule: each URL answers 200; each fetched page that is indexable has `link[rel=canonical]` equal to the fetched URL. Failures collect then halt `URL_SMOKE_FAILED` (`phase: "validation/url-smoke"`) naming URL and status; empty set halts `URL_SMOKE_EMPTY`. Success returns `{ skipped: false, urls_checked, duration_seconds }`; `dryRun` returns `{ skipped: true, reason: "dry-run" }` with no fetches. `skipLiveness` does not skip the smoke; the existing `LIVENESS_SKIPPED` halt still fires after the log write.
- **D6.** `DeployLog` gains `url_smoke: UrlSmoke` (sibling of `liveness_check`), type in `libraries/contracts.ts`, required in `deploy-log.schema.json` as a `oneOf` of the two variants. All four `DeployLog` writers set it (two `makeDeployLog` call sites, `finishLivenessFollowUp`, shutdown-core's rewritten receipt). Fixture-seeded logs add it where the fixture intends receipt reuse.
- **D7.** Smoke runs after liveness, before `transitionToLive`, on every enumerated success path: the `!recorded` block of `finishActivatedDeploy` (network first deploy, redeploy, reconcile), `finishLivenessFollowUp`, the per-site block of `runSingleSiteDeploy`, `runShutdownDeploy` after its liveness, and `maybeHashIdenticalUpdate` before the cycle closes (the hash-identical shortcut is a success path that must not bypass serving truth).
- **D8.** `finishActivatedDeploy`'s `recorded` predicate adds `priorLog.url_smoke?.skipped === false && priorLog.url_smoke.urls_checked > 0`: a saved receipt without smoke evidence is not reused as passing.
- **D9.** Concurrency: bounded worker pool of `config.infrastructure.url_smoke_concurrency ?? 8` over the deduped URL set; per-request timeout `liveness_check_timeout_seconds ?? 30`. No config schema change: `NetworkConfig.infrastructure` already accepts optional fields (contracts.ts:20).
- **D10.** New halt codes `URL_SMOKE_FAILED`, `URL_SMOKE_EMPTY` in `halt-codes.ts`; regenerate `deploy-error.schema.json` enum via `bun run skills:generate-schemas` (the enum is generated from `HALT_CODES`).
- **D11.** The criterion-5 harness is the existing in-process seam: `runPerSiteDeploy`, `runSingleSiteDeploy(handoff, {network:true})` and `reconcilePendingSite` called from `deploy-core.test.ts` with `globalThis.fetch` replaced by a local per-path answerer (the wrangler shim already covers `versions upload|deploy`, `deployments status`, `versions view` stateless cases). Reconcile is driven by `WRANGLER_REPLAY_CASE=p1-deployments-status-deployed` with `uploaded_version_id` set to the recording's active version. The child-process offline harness needs one PRELOAD change: the fallback HTML gains a self-canonical `<link rel="canonical" href="<request origin+pathname minus trailing slash>">` so default liveness answers satisfy the smoke for one-page fixture dists.
- **D12.** Smoke-failure handling needs no new code: `runSingleSiteDeploy`'s existing catch writes `deploy_error.json`, `recordDeployFailure`, and leaves the site `deploying` (network) or renames the deploy dir (per-site), never reaching `live`.

**Open-for-plan answers.** Smoke placement: separate `validation/url-smoke` step wired inside the success blocks (D3, D7). Concurrency: pool of 8, configurable (D9).

**Design-vs-brief note for review.** Criterion 5's "every satellite success path" lists four named paths; D7 also covers `maybeHashIdenticalUpdate` and the shutdown success path, which the enumeration does not name. The shutdown caller is criterion-1 scope regardless; flag for review only.

**Known limitation.** `run-network.ts`'s `already_deployed` skip never consults a deploy log; it compares ledger `output_hash` to dist hash and reports the site deployed. A prior log's missing `url_smoke` does not affect it. Flagged for review, not changed.

## Read-first

- `docs/reference-index.md`
- `.claude/skills/_shared/libraries/cf-workers-deploy/index.ts` (config writer, :94-114)
- `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts` (:244 writer, :372 follow-up, :438 finish, :445 recorded, :533/:723 callers)
- `.claude/skills/dev-cf-pages-deploy/scripts/shutdown-core.ts` (:205 config writer)
- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/liveness/index.ts` (deps/transport pattern)
- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/post-deploy/index.ts` (`makeDeployLog` :91)
- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/contracts.ts` (:185 `LivenessCheck`, :233 `DeployLog`, :268)
- `.claude/skills/dev-cf-pages-deploy/data/deploy-log.schema.json`
- `.claude/skills/dev-cf-pages-deploy/test/_helpers/network-fixture.ts`, `site-fixture.ts`, `offline-cloudflare/index.ts`
- `.claude/skills/dev-render-satellite/scripts/render-page.ts` (:495 canonical, :498 og:url, :428 form action) and `site-dist.ts` (:359 `canonicalLoc`, :906 sitemap)
- `issues/chart/satellite-deploy-truth/slots/url-serving-probe.ts` (proof config shape)
- `learnings/LESSONS.md`

## Interfaces

```ts
// _shared/libraries/cf-workers-deploy/index.ts
input: { ..., htmlHandling?: "drop-trailing-slash" }  // emitted as assets.html_handling only when present

// subroutines/validation/url-smoke/index.ts
export const checkUrlSmoke = (
  input: { distPath: string; origin: string; config: NetworkConfig; dryRun?: boolean },
  deps?: { fetch?: typeof fetch },
): Promise<DeployLog["url_smoke"]>  // halts URL_SMOKE_FAILED | URL_SMOKE_EMPTY

// libraries/contracts.ts
export type UrlSmoke =
  | { skipped: false; urls_checked: number; duration_seconds: number }
  | { skipped: true; reason: string };
DeployLog.url_smoke: UrlSmoke
```

## Checklist

| # | Unit | Wave | Owned paths |
|---|------|------|-------------|
| U1 | Optional `htmlHandling` on the shared writer; satellite+shutdown callers pass it | 1 | `.claude/skills/_shared/libraries/cf-workers-deploy/index.ts`; `deploy-core.ts` (:244 signature, :533 satellite caller); `shutdown-core.ts` (:205) |
| U2 | `checkUrlSmoke` + `UrlSmoke`/`url_smoke` + schema + halt codes + success-path wiring + fixture updates | 2 (needs U1's shared writer input landed) | `subroutines/validation/url-smoke/`; `libraries/contracts.ts`, `libraries/halt-codes.ts`, `deploy-core.ts` (:372/:438/:533/final block), `shutdown-core.ts` smoke call; `data/deploy-log.schema.json`, `data/deploy-error.schema.json` (regenerated); `test/_helpers/network-fixture.ts` (dist emits canonical + sitemap, seeded logs gain `url_smoke` where reuse is intended), `test/_helpers/site-fixture.ts` (same), `test/offline-cloudflare/index.ts` (fallback canonical); `deploy-core.test.ts` + `shutdown-core.test.ts` fetch mocks serve self-canonical per-path HTML; `package.json` `test:cf-pages-deploy` adds `url-smoke.test.ts`; `SKILL.md` subroutine table row + description, `kit/quickref.md` config + flow lines |

Units: U1 → U2 (U2 writes into `deploy-core.ts`/`shutdown-core.ts` files U1 touched but disjoint hunks; the dependency is the shared writer interface). Shared test resource: none between them beyond the worktree itself.

Docs affected (one line each): `SKILL.md` (subroutine table + flow), `kit/quickref.md` (config fields + flow). No other agent or human doc names liveness evidence fields (`data/deploy-index.schema.json` untouched).

## Verification per criterion

- **C1** (satellite config carries `html_handling`; pitch + Workers configs byte-identical). Boundary: `writeWorkersWranglerConfig`/`renderWorkersStaticAssetsConfig`. Before: no `html_handling` key. After: satellite and shutdown calls emit it, pitch/Workers calls do not. Failure caught: missing input or a changed default would drop or add the key. Command: `akrogon run-check --name c1-config -- bun test ./.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts` (dry deploy writes `09-deploy/wrangler.jsonc`; read it and assert `assets.html_handling === "drop-trailing-slash"`, `assets` keys are `{directory, not_found_handling, html_handling}`, `routes[0]` is the custom domain, `workers_dev` false; `mock.module` capture asserts pitch and Workers callers pass no `htmlHandling`). Size: seconds. Rerun: any change to the writer or callers.
- **C2** (satellite `assets` equals the G6 proof config's assets). Same test asserts the satellite `assets` deep-equals `{directory: <distPath>, not_found_handling: "404-page", html_handling: "drop-trailing-slash"}` — the exact fields the probe deployed (`url-serving-probe.ts` config print). Same command, size, trigger.
- **C3** (smoke covers every emitted page URL once). Boundary: `checkUrlSmoke` over the fixture-network site-1 dist (real renderer output, 18 pages, sitemap, form action to `/service-hours/thank-you`, 404 og:url to `/404` excluded as non-indexable page) served by a local `Bun.serve` injected via `deps.fetch`. Assert the requested URL set equals the dist-derived page-route set (every `<dir>/index.html` and root, minus `/404`), each exactly once, asset links and `mailto:` never fetched. Failure caught: dropping canonical/link/sitemap extraction loses a URL; the 404's own `og:url` leaking adds `/404`. Command: `akrogon run-check --name c3-coverage -- bun test ./.claude/skills/dev-cf-pages-deploy/test/url-smoke.test.ts`. Size: seconds. Rerun: extraction or emitter changes.
- **C4** (3xx or non-self canonical turns smoke red with URL+status). Same file, two cases: (a) server emulating the pre-fix behavior returns 307 for the slashless path — `checkUrlSmoke` rejects `URL_SMOKE_FAILED` naming the URL and 307; (b) one page's canonical points at another URL — same halt naming it. Command: same `c3-coverage` run. Size: seconds. Rerun: pass-rule changes.
- **C5** (a failing smoke stops every satellite success path; receipts without smoke evidence are not reused). Boundary: production call sites exercised in-process with a per-path `globalThis.fetch` answerer, which is the existing offline deployment seam for these surfaces (the wrangler shim replays all spawn argv). Cases: per-site `runPerSiteDeploy` halts `URL_SMOKE_FAILED` leaving the site `deploying` with `deploy_error.json`; `runSingleSiteDeploy({network:true})` on a seeded pending (network first-deploy/redeploy finish path) re-runs the smoke for a receipt lacking `url_smoke` and halts; a receipt carrying `url_smoke` is reused with zero smoke fetches; `reconcilePendingSite` on an activated pending (world active version = `uploaded_version_id`) halts before finishing; `finishLivenessFollowUp` rerun halts. The green case asserts `deploy_log.url_smoke.skipped === false` and the emitted `/about` path in fetch calls — deleting the production smoke call turns it red. Command: `akrogon run-check --name c5-deploy-paths -- bun test ./.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts`. Size: seconds. Rerun: wiring, `recorded` predicate, or harness changes.

## Criterion tests written this pass

- `deploy-core.test.ts`: satellite dry deploy writes `html_handling` config + `assets` parity with the proof (C1, C2); pitch/Workers callers emit no `htmlHandling` (C1); per-site success path smoke-gates and records `url_smoke` (C5).
- `url-smoke.test.ts` (new): emitted-set coverage with the real fixture dist (C3); 307 and canonical-mismatch halts (C4).
- `deploy-core.test.ts` (second block): per-site green/red smoke gate, receipt-reuse rule with reconcile sub-case, liveness follow-up rerun gate (C5).

Red runs recorded this pass:

- `check c3-c4-url-smoke: 1` — `Cannot find module '../subroutines/validation/url-smoke'` (all 4 url-smoke cases red at import).
- `check c1-c5-deploy-core: 1` — 4/52 failed, all new cases: `html_handling` absent from `wrangler.jsonc` assets; `log.url_smoke` undefined; `runSingleSiteDeploy` resolved with no smoke gate on a 307; follow-up log write rejected `url_smoke` as an additional property (schema enforces `additionalProperties: false`). 48 existing tests pass, confirming no red beyond the planned deltas.

Each new case was run through `akrogon run-check` and shown red before product code.

## Implementation notes

2026-10-18, check.fix: D5 corrected. `skip_liveness_check` now yields `url_smoke: {skipped: true}` evidence and retains the `LIVENESS_SKIPPED` halt on both the per-site tail and `finishActivatedDeploy` — the flag's documented staged-deploy contract (preserve `09-deploy/`, leave `deploying`) wins over D5's "smoke runs anyway", which destroyed staged per-site deploys on unreachable domains (A-F1). A skipped receipt still fails the `recorded` predicate, so the gate is not weakened. Added cases B handed over: shutdown captures its generated `wrangler.jsonc` through the fixture's wrangler wrapper and asserts `assets.html_handling` (criterion 1); a `Bun.serve` emulation driven by the generated config proves `html_handling` decides the smoke outcome on real redirect behavior (criterion 4). Deliberate-break recordings: `check-bf1-break2` (shutdown arg removed), `check-bf2-disconnect` (smoke call stubbed), `check-bf2-writer-break` (writer emission removed) — each red on the product, restored, green (`check-bf-green`, `check-bf-green2`).
