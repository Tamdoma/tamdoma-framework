# Review A — renderer-address-binding

Base: `1a3c6108f2` · Reviewed head: `718a0021c6` · Branch commits: `e69ddff023` (tests), `49a0872296` (test corrections, Test-Change trailer), `f0e5bce09f` (product + freeze + docs), `0606a98d30` (chain evidence recapture, Test-Change trailer), `c095635f09` and `718a0021c6` (trailer-only citations the phase guard required).

## Verdict: nits

## Evidence

- `akrogon verify` green at `0606a98d30` (receipt `check-cheap-1794413738433-3987775.log` chain; head after it is trailer-only commits).
- `check criteria-final: 0` — all 10 criterion tests green on the committed head (`check-criteria-final-1794412747758-2464856.log`).
- `check freeze-pinned2: 0`, `check exp-verify-1.4.4: 0`, `check chain-evidence-capture2: 0` — frozen under the repo-pinned Bun 1.4.3, expectations verified on 1.4.4, audit evidence rebound to `versions.renderer_version 1.17.0`.
- Read the full `1a3c6108f2..HEAD` diff: `render-sites.ts` (siteUrlFor delegation + hoisted `siteUrlBySiteId` over `targets`, before the render loop), `site-dist.ts` (`urlIsOnOrigin`, `bindSchemaSiteOrigin`, call inside `fillSchemaPayload` before `$ref` fills), the new test file, docs, frozen 1.17.0, expectations, evidence manifest.
- Verified fills cannot inject old-origin URLs after binding: `fillSchemaPayload`'s fills emit `siteUrl + child.url_path` (current origin) and never `@id`, so bind-then-fill order is correct.
- Verified `runBundle` requests and `resolveRendererVersion` exercise the real frozen entry; frozen `renderers/1.17.0` dir is complete (render.js, closure.json, runtimes.json [1.4.3, 1.4.4], 4 assets); `1.17.0.json` expectations equal 1.16.0's (unchanged-origin byte identity at record time).
- `chain-evidence-capture` first attempt exited 1 on `connectOverCDP ECONNREFUSED` but printed a `check` line, so no cleared-run artifact required; retry green.
- AREA.md check: `.claude/skills/AREA.md` names `site-design.ts`, `check-site-design.ts`, `site-package-render.ts`, `domain-purchase-core.ts`, `render-sites.ts`, `site-dist.ts` — all exist. Its "renders the package end to end on renderer 1.14.x" is a feature-era description, not a stale pointer; no AREA.md was touched in the diff.
- Doc check: SKILL.md 1.17.0 line, run.md lookup bullet, quickref halts line all match the shipped behavior; quickref was not in plan D9 but is the same change class (docs naming the new halts) and is accurate.
- Count audit: `grants[]` empty — no covered operations; every kept run has a `check-<name>-*.log` under `implementation/`, including plan-time reds and the reverted plants.

## Judged against plan

D1–D9 all hold in the diff. Criterion tests exist at the real boundary (real `write-site-domain` CLI, real `renderSites` dev_source arm, real frozen `render.js` entry) and each criterion maps to at least one green case; `verify` receipt is green. No `checks` command failed. The two test-expectation corrections cite real sources (actual sitemap path; `DomainPurchaseHalt.code` observed in `check-dev-arms-*.log`) and sit under a `Test-Change:` trailer.

## Nits (non-blocking)

- **N1 — stale test-file header line** (`site-address-binding.test.ts:17`): claims "a trailing-slash siteUrl variant observes a rewrite" — no such arm exists, and a trailing-slash siteUrl would re-origin the host anyway. Deferred: it misdescribes coverage but removes none — criterion 3 is still proven by the stored-URL-subset assertions. Promote to Fix only if the comment is cited to justify not adding a real case.
- **N2 — report wording** (`implementation/report.md`): criterion-7 row says "a 1.15.1-pinned record keeps its bytes" (the pin is `PREV_VERSION` = 1.16.0 per the test at line 436), and the Commits list stops at `0606a98d30`, omitting the two trailer-only commits. Deferred: verification evidence is unaffected — the green run is in `check-criteria-final-*.log` and the receipt stands.
- **N3 — a `url` equal to a sibling node's `@id` stays on the old origin**: `bindSchemaSiteOrigin` rewrites `url` only when it equals its own node's id or the site root; a cross-node `url` matching a sibling's `@id` is not rewritten, leaving an old-host pointer while the sibling `@id` moved. Reachable only from a stored schema carrying cross-node `url`s, which no plan template emits today — promote to Fix if a template or fill introduces such values.
- **N4 — halt-code drift for a config-absent target**: a `targets` site missing from `config.sites` now halts `SATELLITE_SITE_NOT_FOUND` (from `effectiveSiteDomain`) instead of `CONFIG_SITE_MISSING`; a site absent from the ledger but present in config hits the unchanged `SITE_URL_MISSING`. No test, doc, or caller parses `CONFIG_SITE_MISSING` today; consequence is the error code string only.

## Fixes

None.
