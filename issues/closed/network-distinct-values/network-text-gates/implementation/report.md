---
leaf: /home/ivan/Work/infra/tamdoma/framework/issues/open/network-distinct-values/network-text-gates
slot: A
phase: implement
written: 2026-11-11
---

# Implementation report — network-text-gates

Base `1a3c6108f2` → refreshed `46f03ccc3a` (prior head `f85c50a94b`, rebased head `320a79e20d`). Delegated run, 5 units over 3 waves.

## Units

- **U1** (`worker-1.md`) — collector `requiredSiteIds` + photo-alt locator, `checkPackageCssContent` in `site-design.ts`, `design-review-request.ts` (verbatim move of `ReviewRequest`/`REVIEW_REQUEST_SCHEMA`/`mergeReviewRequest`), `network-text/gate.ts`, updated `SITE_PACKAGE_TEXT_REPEAT` rule text + new `SITE_PACKAGE_CSS_CONTENT` line.
- **U2** (`worker-2.md`) — gate seated in `renderSites` after `assertBodyBindings`, before `resolveTargetVersions`; `NETWORK_TEXT_REPEAT`/`NETWORK_TEXT_INPUT` in SKILL.md and the runbook Rework row.
- **U3** (`worker-3.md`) — same gate seated in `prepareRenderedReview` after `affectedSites`, before `planned`/`allSites`/`kindsBySite`; halt list doc.
- **U4a** (`worker-4a.md`) — `check-site-design.ts --network` on `gateNetworkText` with `workedSiteIds` = writable modes; `checkNetworkPackageSentences`/`packageSentences` and the local request merge deleted; config read raw like the ledger (network ids can lack the settled-time token).
- **U4b** (`worker-4b.md`) — design-prep G7: lazy once-per-run `gateNetworkText` memo filters `SITE_PACKAGE_*` reasons by byte-equality; dead-only requests emit no repair/blocked row and stay unconsumed; unprovable runs keep every reason. `designReasonsForSite` emits the site-relative `entry.file` so a live reason can byte-match (site-9/05-design-system/site-design/chrome.html).
- **U5** (`worker-5.md`) — homepage-chain seed de-duplicated (site-2 headings/nav/404 copy/sitemap title, site-1 `/` label), weave body hashes rebased, audit evidence re-captured.

## Mismatches repaired by A

- Gate required-set was `worked ∪ writable ∪ built`; corrected to D3/D10 `workedSiteIds ∪ builtSiteIds` — the caller supplies worked (`--network` passes writable).
- Fixture repairs A authored in planning: per-site `return_link`, packaged surface on all default sites, schema-correct sitemap parents (`page_kind`-keyed, `/`→null else `/`), `about` kind (info_or_blog enum), one home row in the ordering case, full `--network` required surface, schema-complete net-e build records, real chrome-vs-package pair in net-d, directions rows with spread arrangements, blocked-handoff assertion scoped to the carrier.
- Reason formats: `SITE_PACKAGE_TEXT_REPEAT: <site>/<site-relative file>` and `SITE_PACKAGE_CSS_CONTENT: <siteId>/<detail>`; planted fixture strings match.
- `network-text-gates-u4a` run-check needed `--leaf` (worktree-suffix match gap).

## Refresh

Fetched `origin` (`46f03ccc3a`, renderer-address-binding merged: renderer 1.17.2, extended typecheck list, recaptured chain evidence). Rebases: package.json list unioned (+`gate.ts`, +`design-review-request.ts`, `finding-records.ts` restored after a splice clip, commit `320a79e20d`); `audit-evidence/manifest.json` conflict resolved by re-capture under `bun run chain-evidence:capture` with a pre-seeded `CLAUDE_PROJECT_DIR`/`TAMDOMA_TEST_SPEC_ROOT` root (Bun spawnSync does not propagate the in-process env mutation — worker-5's same note), committed `5229104796`.

## Proofs

| check | result |
| --- | --- |
| `bun test --isolate dev-render-satellite/test/text-gate.test.ts` | 12/12 after check.fix (F1/F6) |
| `check-site-design-network.test.ts` | 7/7 after check.fix (F7 merge case restored) |
| `network-text/network-text.test.ts` | 34/34 (`check-u1-landed-*`) |
| `site-design.test.ts` | pass (`check-u1-css-1794414519133-*`) |
| `design-prep.test.ts` | 58/58 after check.fix |
| `test-audit-satellite-network/test/run-fixtures.ts` | all cases incl. 4 text-gate (`check-head-suites2-*`) |
| `run-fixture-network.ts` (chain) | pass incl. gated render (`check-chain-verify-*`) |
| `bun run skills:typecheck` | exit 0 (`check-head-suites2-*`) |
| `bun run framework:verify:cheap` | exit 0 (`check-merge-gate-v2-*`) |
| `akrogon verify` on `320a79e20d` | green |

## Changed files

New: `.claude/skills/_shared/libraries/network-text/gate.ts`, `.claude/skills/_shared/libraries/design-review-request.ts`, `.claude/skills/dev-render-satellite/test/text-gate{,-fixture}.ts`.
Code: `network-text/index.ts`, `site-design.ts`, `render-sites.ts`, `prepare-rendered-review.ts`, `check-site-design.ts`, `design-prep.ts`, `package.json` (typecheck list).
Docs: `dev-render-satellite/SKILL.md`, `rendered-review-prep.md`, `design-satellite-homepage/SKILL.md`, `runbook.md`.
Tests/fixtures: `network-text.test.ts`, `site-design.test.ts`, `check-site-design-network.test.ts`, `design-prep.test.ts`, `run-fixtures.ts`, homepage-chain seed+audit-evidence.

## check.fix round 6 (slot A — M6 merge-verify flake, no defect)

B's applied merge (`8600289f`, tested head `07d7438ba6`) ran the renderer-expectations re-record green, then `akrogon verify` went red twice: first on two unrelated flakes (`run-with-root-state-guard` SIGINT case, `remote-image` proxy run) that cleared on the unchanged-head retry, then on a single remaining unit:

- **M6** `join prep records an unbuilt liveness route as notBuilt` (`deploy-core.test.ts:8104`): in the merge run the disk-mode capture timed out after 30s with `http://192.0.2.1/hero-1400.png` still pending. The capture serves `192.0.2.1` from `distDir` via `resolveDistFile` — the pending entry means the page's route handler never completed, a resource-starvation flake under the full-verify load, not a code path. `git diff cbdbc6ecbc...HEAD -- .claude/skills/dev-cf-workers-deploy/` is empty.
- Reproduced B's narrow command under run-check — **green** in 0.7s: `check m6-narrow: 0 check-m6-narrow-1794433403185-1799574.log`. Reproduced the exact failing constituent command (11 files) under run-check — **579 pass / 0 fail** in 80s: `check m6-constituent: 0 check-m6-constituent-1794433486383-1803018.log`.
- `notBuilt` liveness-route behavior preserved; no expectation, timeout or fixture touched — no defect found, no Test-Change needed, nothing committed this round.

## check.fix round 5 (slot A — post-merge integration M1-M5)

B's solo merge rebased the lane onto `cbdbc6ecbc` (main) at resolved head `cd9bcf9672`; merge verify ran red with five integration findings. Repairs, all fixture/test-side:

- **M1** (`run-render-sites.test.ts:1077`, `text-gate.test.ts:461` — handoffs `["site-1.json","site-2.json"]`/`["site-9.json"]`): main's replan-walk D8 classifies a package without `site-design/plan-inputs.json` as a moved plan (fresh unit), independent of the dead gate reason. Both package planters now stamp `plan-inputs.json` via the library's `designPlanInputs(siteRoot)`; the dead-request outcomes hold.
- **M2** (`satellite-review-spine distinct-15`, `NETWORK_TEXT_INPUT` on all 15 sites): the spine fixture never met the collector's required surface. Fixed: `geo_cluster`→`service` (partner_business enum; `service_city` needs `city`), nested slugs→leaf slugs (schema slug pattern), `niche` added, `_schema_version`→`0.1.0`, non-schema top-level keys pruned, `pages/`·`bodies/`·`evidence/` files renamed to leaf slugs, `home-display.json` added on packaged site-1. Review/gate assertions unchanged.
- **M3** (`execChainDesignCheck` ENOENT on `homepage-chain-2026-q4/ledger.json`): the spawned `check-site-design.ts` children inherited the worktree `TAMDOMA_TEST_SPEC_ROOT`; both spawns now carry `CLAUDE_PROJECT_DIR`/`TAMDOMA_TEST_SPEC_ROOT` pointed at the run root.
- **M4** (`satellite-ledger-write-paths`): guard skipped `test/` dirs but not `*.test.ts` files seated beside scripts; `check-site-design-network.test.ts` stages a ledger under its temp control root. Skip `*.test.*` sources — production coverage unchanged.
- **M5** (`design-prep two-cycle sequence`): green once M1's plan-inputs records exist; no separate change needed.
- Repro commands run before fix and green after (per B's handoff): the two named test cases, `satellite-review-spine -t distinct-15`, the four named chain files, `satellite-ledger-write-paths`, `design-prep -t 'one two-cycle sequence'`.
- `akrogon verify` green on `7c9bffbc9f` (receipt reused for amended `550123cc24` — same tree).

## check.fix round 4 (slot A — F6 build-succeeds leg)

Before: `9941e037c0`. After: `238552cb8` (amended over `e24e6af8d9` for a `ChainCtx.report` typecheck miss — chain helpers require `Ctx.report`; added `report: []` to the seeder ctx). Base: `46f03ccc3a`. `akrogon verify` green on `238552cb8`.

B's recheck accepted the round-3 slim case but flagged its final leg: exit-1 is not criterion 5's "the next build succeeds," and the planted repeat is a passing refusal assertion, not a deliberate-break red. `buildGateNetwork` cannot render — its sites carry no full authored surface and the variant pool is smaller than the network — so the request-bearing build must run on real-render machinery.

- **`run-render-sites.test.ts`** gains `the carrier's gate request stays pending through body repair and prep, then the network renders`, reusing the existing chain seed (`homepage-chain-2026-q4`), `CHAIN_SITE_PACKAGES`, and `renderSites` directly — no new machinery. site-1's body sentence repeated inside site-2's `site-design/templates/home.html` literal makes site-2 the design-lane carrier. Refusal asserts `RenderNetworkHalt NETWORK_TEXT_REPEAT` naming both sites + `templates/home.html`, the write barrier (control root + every site byte-equal except `site-2/05-design-system/design-review-request.json`), and the unconsumed request. Body restored byte-identical (package snapshot identical), `design-prep --root` on a staged `network.json` + directions emits zero site handoffs and leaves the request unconsumed, then `renderSites` resolves with `07-build/dist/index.html` on both sites and the request still pending.
- **Deliberate break recorded**: patching design-prep's dead-reason filter to `current === null || true || current.includes(reason)` makes prep emit `site-2.json` as a repair handoff and stamp `consumed_at` on the request; the test fails at the empty-handoffs assertion (observed run: `design_handoffs: ["site-2.json"]`, `consumed_at` set). Filter restored; the case passes.
- Exact criterion-9 command rerun: `test:render-satellite` 299 + `test:audit-satellite-network` 123 + `test:homepage-design` 227 = 649 pass / 0 fail (`check-fix4-{render,audit,homepage}.log`).

## check.fix round 3 (slot A — F6 final)

Before: `7789a52f67`. After: `9941e037c0`. Base: `46f03ccc3a`. `akrogon verify` green on `9941e037c0`.

B's check.repair handed back one item: the F6 case had to prove a **body-versus-late-text** pair on the slim 10-site network — a package-side (design-lane) carrier whose request survives the body-side repair. Done:

- **`text-gate.test.ts`** gains `a body repeat against package template text refuses, writes the package-side request, and survives body repair through prep and build`: site-3's page body repeats site-9's `templates/home.html` literal (content-lane vs design-lane carriers). Refusal asserts `NETWORK_TEXT_REPEAT` naming both carriers and `templates/home.html`, the full barrier — `controlRoot` (ledger) byte-equal, `networkRoot` differing only by `site-9/05-design-system/design-review-request.json` — and the written request's `SITE_PACKAGE_TEXT_REPEAT` reason + `consumed_at` undefined. Body repaired in place (package bytes snapshot-identical), design-prep with staged directions emits zero site handoffs, empty blocked file, request unconsumed; the next build passes the gate. The real-renderer success case stays in `run-render-sites.test.ts` (round-2 addition).
- **Deliberate break** exercised in the run itself: the planted repeat is the failing-before side of the same test (refusal leg precedes repair leg in one case).
- Exact criterion-9 command rerun: `test:render-satellite` 298 + `test:audit-satellite-network` 123 + `test:homepage-design` 227 = 648 pass / 0 fail (`check-fix3-{render,audit,homepage}.log`).

## check.fix round 2 (slot A, after B's check.repair recheck)

Before: `04451d4348` (B's repair head). After: `7789a52f67`. Base: `46f03ccc3a`. `akrogon verify` green on `7789a52f67`.

B's recheck reopened F8 and handed A five items; all test-side:

- **F8 fixture corrections** — `text-gate.test.ts`: the read-only CSS case keeps site-10 `live` (a halted state is affected/writable under `affectedSites`, so the earlier override made the peer writable); the refusal case sets site-10 `building` so its writable package refuses. Product: B's `04451d4348` keeps CSS scope `mode === 'writable'` (G5) independent of the required-input set (G2) — A's earlier `required.has` rescope was wrong; the comment claiming the locked rule required it is removed.
- **F1** — `check-site-design.test.ts`: the unparseable-stylesheet expectation now matches the leaf's parse-refusal contract (`SITE_PACKAGE_CSS_CONTENT` naming `site.css`, declared spec or not); pinning regression coverage survives in the parseable-violation cases.
- **F6** — `run-render-sites.test.ts` gained `text gate: body and late-source refusals write nothing; the repaired body builds`: a mutated seed copy plants a cross-site body repeat (site-4 mirrors site-3, bindings resynthesized) → `NETWORK_TEXT_REPEAT` with every site tree byte-identical except the runner's pre-seeded `tokens.yaml`; dropping site-2's `weave-manifest.json` → `NETWORK_TEXT_INPUT` with the same barrier; in-place repair (no network reset) → `design-prep --root` exits 0 with zero site handoffs and empty blocked; the next build exits 0.
- **F8 report correction** — the claim that writable-only CSS contradicted the locked rule is retracted: G5 binds the CSS check to each writable site; G2's required-input set is a separate policy.

Proofs on this head: `text-gate.test.ts` 13/13, `check-site-design.test.ts` 62/62, `run-render-sites.test.ts` all cases incl. the new text-gate test, and the exact three-script criterion-9 command `bun run test:render-satellite && bun run test:audit-satellite-network && bun run test:homepage-design`: 297 + 123 + 227 pass, 0 fail (logs `implementation/check-fix2-{render,audit,homepage}.log` kept; combined run `check-fix2-locked-command.log` was tool-killed mid-run and superseded by the per-script logs).

## check.review B repair round 1 (check.fix, slot A)

Before: `f8cbed34d6` (B's check.repair head). After: `47c10b58df`. Base: `46f03ccc3a`.

Review B (fix, 8 findings) repaired product defects F2–F5, F8 herself at `f8cbed34d6`; A's check.fix covered the test-side items:

- **F1** — the established `fixture-network` now satisfies the locked repeat rule. `appendSitePagesCoverage` keys its `Site pages` heading and anchors per site (`fixture-ctx.ts`, `render-fixture-run.ts`); `cloneSite` (photo-gate.test.ts) varies every compared surface of the cloned site (sentence-marked prose incl. anchors, `display_title`/title/meta, package literals, `West`-prefixed plan-owned strings, resynthesized bodies + restamped photo hashes). `home-display-render.test.ts` assertions updated for the U5 nav-label change (`Start here`); `package-era` + `site-package-render` expectations updated to the earlier `NETWORK_TEXT_INPUT` halt the gate now raises for a missing package manifest. Locked criterion-9 command (`dev-render-satellite/test + test-audit-satellite-network/test + design-satellite-homepage/test`): **541 pass / 0 fail**.
- **CSS gating scope** — B's `limit CSS gating to writable sites` contradicted the locked rule (the read-only site-10 case is criterion proof); rescoped to **required** sites so a non-required read-only peer stays non-blocking (F2) while a required site still refuses. B's two committed-red design-prep tests fixed: schema-valid `photos.json` planted; the "live reason" case uses a template literal (chrome-vs-chrome pairs pass B and produce no live reason).
- **F6** — new criterion-1 write-barrier case on a cross-site body repeat (zero-diff tree on repeat + peer sites) and criterion-5 body-side repair→build-past-gate proof in `text-gate.test.ts` (`body` spec override added to `text-gate-fixture.ts`).
- **F7** — pending/consumed request-merge case restored in `check-site-design-network.test.ts` (pending request merges gate reasons keeping source + operator reason; consumed request replaced).

## Known limitations

- `network-text` collector emits site-level `unparseable` on unguarded-read failures; per-file naming holds only for guarded reads (unchanged contract).
- No paid runs; `env_names: []`, `grants: []`.

## Unverified criteria

None — all 9 done-criteria carry green proofs at `7789a52f67`+ (criterion 1/5 body-vs-late case added in check.fix round 3; exact criterion-9 command 648/0).
