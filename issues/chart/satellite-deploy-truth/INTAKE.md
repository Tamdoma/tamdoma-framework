# Intake: satellite-deploy-truth

## Scope
A satellite network's gates pass only when the live behaviour is right: real deploys pass preflight on the pinned Wrangler, every canonical, sitemap and internal URL answers 200, and dilutor liveness actually probes each outbound URL.

Grouping approved by operator 2026-10-10 ("1a").

Autopilot split 2026-10-17, A's pick "1a 2a 3a" (not an operator answer), recorded in [sysmap-merged](../framework-update-clean/slots/sysmap-merged.md): no new seed. Scope unchanged.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#184
- GitHub: Tamdoma/tamdoma-framework#185
- GitHub: Tamdoma/tamdoma-framework#193
- GitHub: Tamdoma/tamdoma-framework#213
- Operator: 2026-10-10 chart-issues door, "Let's chart out the remaining issues that haven't been charted out yet."
- Operator: 2026-10-17 chart-issues door, autopilot switch-on (verbatim under Source: operator 2026-10-17 autopilot).

## Source: Tamdoma/tamdoma-framework#184
# test-audit-satellite-network: check-dilutor-liveness never probes a URL and always passes (reads dilutors.urls, producer writes pages[].dilutors[])

Source: Tamdoma/tamdoma-framework#184
URL: https://github.com/Tamdoma/tamdoma-framework/issues/184

Unverified intake.

## Observation
`check-dilutor-liveness` reports pass on every site without checking a single URL.

- **What the check does:** `checkDilutorLiveness` in `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` (around line 775) reads `04-content/dilutors.json` as `DilutorManifest`. That interface, around line 126, is `urls?: Array<{ url; status?; live? }>`. The function filters `(dilutors.urls || [])` for entries with `live === false` or a status outside 2xx/3xx. It makes no network or browser request.
- **The dedicated script adds nothing:** `scripts/check-dilutor-liveness.ts` only calls `runCli('check-dilutor-liveness')`, which runs the same core.
- **The data has a different shape:** the `dilutors.json` files written by `write-network-link-plan` keep their URLs under `pages[].dilutors[]`. They have no `urls` key and no `live`/`status` fields. Their top-level keys are `dilutor_count_range`, `generated_at`, `mode`, `pages`, `schema_version` and `site_id`. The skill's own examples, such as `.claude/skills/write-network-link-plan/examples/dilutors.example.info_or_blog.json`, have the same shape.
- **Result:** the filter runs over an empty list and the check passes without visiting anything.

The subroutine spec, `subroutines/validation/check-dilutor-liveness.md`, says to "Visit every configured dilutor URL" and "Halt on any dead URL or browser-core connection loss".

A reporter-run read-only sweep of the 40 unique dilutor URLs, using a browser user-agent, found:
- 35 returned 200;
- 1 redirected (njcu.edu to kean.edu/jersey-city);
- 4 returned 403 bot-protection pages (Cloudflare challenge or captcha, and Akamai Access Denied).

The gate would not have surfaced any of these.

## Location
- Release 44612466.
- Project network `hoboken-nj-aesthetics-2026-q3`, 10 sites.
- Skill `test-audit-satellite-network`, per-site mode, check `check-dilutor-liveness`.
- Files:
  - `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`
  - `.claude/skills/test-audit-satellite-network/scripts/check-dilutor-liveness.ts`
  - `.claude/skills/write-network-link-plan/examples/dilutors.example.*.json`

## Reproduction
1. Produce `04-content/dilutors.json` with `write-network-link-plan`, so URLs sit under `pages[].dilutors[]`.
2. Run the per-site audit.
3. `check-dilutor-liveness` passes with no URL visited.

Reported on all ten sites in the 2026-10-06 audits (round 12) and on every earlier round, including 2026-09-23. Found by the site-3 per-site audit. The reporter then confirmed on all ten sites that each `dilutors.json` has 0 `urls` entries.

## Expected behavior
The check reads the shape the producer writes (or the producer emits what the check reads), and actually probes each dilutor URL as the subroutine spec describes.

## Urgency
Deploy-readiness can pass with dead outbound links. Known workaround: a manual sweep of the dilutor URLs.

## Source: Tamdoma/tamdoma-framework#185
# dev-cf-pages-deploy preflight calls `wrangler whoami --json`, which the pinned Wrangler 4.54.0 rejects, so every real satellite deploy halts

Source: Tamdoma/tamdoma-framework#185
URL: https://github.com/Tamdoma/tamdoma-framework/issues/185

Unverified intake.

## Observation
Every real (non-dry-run) satellite deploy halts in preflight. The account-fingerprint check runs `wrangler whoami --json`, and the framework's own pinned Wrangler version does not support `--json` on `whoami`.

- Halt: `WRANGLER_PROJECT_FAILED`, phase `validation/preflight`, `exit_code: 1`.
- Wrangler stderr: `✘ [ERROR] Unknown argument: json`, followed by the `whoami` help text. That help lists only `--account` under OPTIONS.
- Stack: `halt-codes.ts:54` <- `wrangler-runner.ts:64` <- `wrangler-runner.ts:76` (`json`) <- `preflight/index.ts:58` <- `preflight/index.ts:105` <- `deploy-core.ts:335`.
- The deploy rolled back cleanly: `09-deploy` moved to `09-deploy.failed.<ts>`, the ledger site stayed `domain_ready`, and nothing changed on Cloudflare.
- A dry run of the same site passes, because `dry_run` skips the Wrangler version, whoami and quota checks. The defect therefore only shows on the first real deploy.

Code as reported:
- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/preflight/index.ts:58` (line 87 on upstream main): `assertWhoami` calls `run.wrangler.json(["whoami", "--json"], "validation/preflight")`.
- `.claude/skills/dev-cf-pages-deploy/data/wrangler-version.txt` pins `4.54.0`, and preflight requires that exact version (`WRANGLER_VERSION_MISMATCH` otherwise).
- Upstream main has the same code and the same pin.

## Location
- Skill: `dev-cf-pages-deploy`, satellite mode, `validation/preflight` (`assertWhoami`).
- Release: 44612466.
- Project: hoboken-nj-aesthetics-2026-q3, site-1.
- Observed: 2026-10-06.
- Command: `bun .claude/skills/dev-cf-pages-deploy/scripts/run-per-site.ts <handoff>` with `deploy_mode: satellite`, not a dry run.

## Reproduction
1. Put Wrangler 4.54.0 on PATH.
2. Run a real satellite deploy for any `domain_ready` site.

Running `wrangler whoami --json` alone on 4.54.0 also returns `Unknown argument: json`. Reported as happening on every real deploy.

## Expected behavior
The account-fingerprint check uses an invocation the pinned Wrangler supports, or the pin moves to a Wrangler version whose `whoami` supports `--json`, so a real deploy can pass preflight.

## Urgency
This blocks every real satellite deploy, on all sites and all networks, on this release. There is no workaround without editing framework source.

## Source: Tamdoma/tamdoma-framework#193
# Satellite sites deploy with every canonical, og:url, sitemap URL and internal link pointing at a 307 redirect (no-slash URLs vs default trailing-slash handling)

Source: Tamdoma/tamdoma-framework#193
URL: https://github.com/Tamdoma/tamdoma-framework/issues/193

Unverified intake.

## Observation
On deployed satellite sites, every non-home URL the site names answers with a 307 redirect. That covers the canonical tag, `og:url`, sitemap `<loc>` entries and internal links.

Reported details:
- `dev-render-satellite` writes each page as `<url_path>/index.html` (`site-dist.ts:355`). `url_path` has no trailing slash, for example `"/about"` in `03-ia/sitemap.json`.
- Canonical and `og:url` are `siteUrl + urlPath` (`render-page.ts:462` `canonicalUrl`, used at `:492` and `:495`).
- Sitemap `<loc>` is `siteUrl + urlPath` (`site-dist.ts:358` `canonicalLoc`, used at `:870`).
- Internal hrefs use the `/about` form.
- The Workers config built by `.claude/skills/_shared/libraries/cf-workers-deploy/index.ts` (around lines 105–114) sets only `assets: { directory, not_found_handling: "404-page" }`, with no `html_handling`.
- Live behavior: `/about` answers 307 → `/about/`, and `/about/` answers 200.

Observed live on a 10-site network deployed with release `44612466`, whose sitemap also used the `/about/` form while canonicals and links used `/about`. Each page's canonical named `/about`, but `/about` answered 307 to `/about/`. 181 of the 191 indexable URLs were affected (every page except the home pages), and so was every internal navigation hop.

Operator change that resolved it on the live sites: add `"html_handling": "drop-trailing-slash"` to each site's `assets` block and redeploy. After that, `/about` answers 200, `/about/` answers 307 → `/about`, and all 191 URLs answer 200 with a self-referencing canonical.

## Location
- Release `3fd38a7e24ccb7110b0ccf0d85fbcd5c9a018ea2`; the same code is on main `09f8b8047`.
- `dev-render-satellite`: `scripts/site-dist.ts`, `scripts/render-page.ts`.
- `dev-cf-pages-deploy` via `.claude/skills/_shared/libraries/cf-workers-deploy/index.ts`.

## Reproduction
1. Render and deploy any satellite network with `dev-render-satellite` and `dev-cf-pages-deploy`.
2. Run `curl -sI https://<domain>/<any-page>`.
3. Every non-home page answers 307 to its trailing-slash form.

Deterministic.

## Expected behavior
The URL form used in canonical, `og:url`, the sitemap and internal links is the one the host serves with 200.

## Urgency
Every satellite site's canonical tags point at redirecting URLs, and every internal link costs a redirect, which weakens indexing across the whole network. Submitting the sitemaps to indexers sends crawlers into redirects. Known workaround: add `html_handling` to each deploy config by hand and redeploy outside the framework.

## Source: operator 2026-10-10
1a | 2a | 3b | 4a - seed it in blepsis and move the issue there. | My comments, you need to take the systems thinking approach to all of these problems. We want to fix these issues from a systemic level, even if it reuires a deeper die or dive or a bigger rewrite to make sure that everything works. Look at the stock and flow analysis of every problem and see whether the reinforcing loops are reinforcing bad behavior if we continue like this with the current system, or if the balancing loops are balancing from for wrong targets and are not optimizing the system. Consult with slot B and C both are active in this herdr tab.

## Source: Tamdoma/tamdoma-framework#213
# dev-cf-pages-deploy preflight calls `wrangler whoami --json`, which pinned wrangler 4.54.0 does not support

Source: Tamdoma/tamdoma-framework#213
URL: https://github.com/Tamdoma/tamdoma-framework/issues/213

Unverified intake.

## Observation
The dev-cf-pages-deploy preflight runs `wrangler whoami --json` (`.claude/skills/dev-cf-pages-deploy/subroutines/validation/preflight/index.ts:87` at framework release `99989318d`). The pinned wrangler 4.54.0 has no `--json` flag on `whoami`. `npx wrangler whoami --help` lists only `--account`.

As reported, every real deploy halts at preflight on every site. The test shim `test/_helpers/wrangler-shim.mjs` answers `whoami --json`, so the tests pass while real runs fail.

Upstream already noted this risk in `issues/chart/satellite-network-operations/slots/map-B.md` P4 ("verify the flag exists on the pinned Wrangler version"), but the release still ships the flag. A consumer project (comfort-first, commit `772bca615`) previously worked around it by parsing the `wrangler whoami` account table and changing the shim to print the real table.

## Location
Skill `dev-cf-pages-deploy`, validation/preflight subroutine (`assertWhoami`), plus its test shim `test/_helpers/wrangler-shim.mjs`.

## Reproduction
1. Use the pinned wrangler 4.54.0.
2. Run a real per-site deploy through dev-cf-pages-deploy.
3. Preflight calls `wrangler whoami --json` and halts. Reported to happen every time, on every site.

`npx wrangler whoami --help` shows that the flag is missing.

## Expected behavior
Preflight resolves the account ID with a command the pinned wrangler version supports, and the test shim matches the real CLI output.

## Urgency
High. Deploys cannot run on any site. Workaround: the consumer can patch preflight locally to parse the `wrangler whoami` table, but under the snapshot updater that local edit blocks future framework updates.

## Source: operator 2026-10-12
1a | 2a |

## Source: operator 2026-10-17 autopilot
Before we continue charting onI pulled another series of issues. I want you to use autopilot mode from now on for these charts. Make sure you consolidate everything and do systemic fixes without changing or the framework or breaking anything. Look at these issues as systemic issues and think like a system stinker. Look at all the reinforcing loops and all of the balancing loops and fix all the issues. What are the wrong inflows and outflows and what actually makes the stock and flow analysis go wrong? Also look at the sensors for balancing loops and look at if the targets are wrong in the balancing loops. Consult with slot B (codex)

## Agent findings
Opening map by A, B and C at abf845de2, 2026-10-10: [map-merged](slots/map-merged.md), [map-A](slots/map-A.md), [map-B](slots/map-B.md), [map-C](slots/map-C.md), rebuttals [B](slots/map-rebuttal-B.md) and [C](slots/map-rebuttal-C.md) (C arrived late, read 2026-10-10 after the systems round).
Systems pass A, B, C 2026-10-10: [merged](../shared-contracts/slots/systems-merged.md), rebuttals [B](../shared-contracts/slots/systems-rebuttal-B.md) and [C](../shared-contracts/slots/systems-rebuttal-C.md). Cross-chart decision: [systemic structure](../shared-contracts/forks/systemic-structure.md).

2026-10-12 (A,B): #213 repeats #185's command, pin and failure (`preflight/index.ts:86`, `data/wrangler-version.txt:1`). Closed on GitHub 2026-10-12 by `akrogon close` as duplicate of #185, operator answer 2a. Map: [map-merged](../audit-dispatch-contracts/slots/map-merged.md).

Systems map by A and B at ef896529d, 2026-10-17, covering the autopilot handed list (seeds #269 to #298 except #296, and the 17 open charts): [sysmap-merged](../framework-update-clean/slots/sysmap-merged.md), [sysmap-A](../framework-update-clean/slots/sysmap-A.md), [sysmap-B](../framework-update-clean/slots/sysmap-B.md), rebuttal [B](../framework-update-clean/slots/sysmap-rebuttal-B.md), handed list [sysmap-index](../framework-update-clean/slots/sysmap-index.md). The cross-chart rules are in sysmap-merged under `## Cross-chart rules`, as corrected by rebuttal R2 and R3.
- #184 (A,B): dilutor liveness reads `urls`, finds none and passes (`audit-core.ts:144`, `:925`, `:1090`). Its dilutor reader is blocked-by new-rules-pilot, which adds the dilutor loader (`issues/open/agent-latitude/new-rules-pilot/brief.md:22`), per the narrowed rule in rebuttal R1.
- Self-confirming test loop (A,B): the Pages whoami fake agrees with the code, not with Wrangler.
