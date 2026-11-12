# Plan: renderer-address-binding

Bug report Tamdoma/tamdoma-framework#592: the renderer writes `site_url` into head/sitemap/robots at build but emits the stored schema host in JSON-LD. This leaf moves `siteUrlFor` to the merged shared lookup (`siteAddress` from `site-address-lookup`, merged 2026-11-11 at 1a3c6108f2) and binds the site-owned positions of each page's stored schema graph to the current address inside `fillSchemaPayload`, shipping as the next frozen renderer through `freeze-renderer.ts`.

## Decisions

- **D1 — `siteUrlFor` delegates to `siteAddress`** (`domain-purchase-core.ts`): `https://` + `siteAddress(config, ledger, siteId)`; empty result keeps the `SITE_URL_MISSING` halt. `siteAddress` returns the ledger name's host verbatim (scheme/trailing slash stripped, case preserved), falls back to `effectiveSiteDomain` (per_site_overrides applied) when no record, and throws `DomainPurchaseHalt LEDGER_DOMAIN_NAME_INVALID` on a recorded-invalid name. Answers design "literal interface": signature confirmed at `.claude/skills/dev-cf-domain-purchase/libraries/domain-purchase-core.ts:715` — `(config, ledger, siteId) => string` (bare hostname). Importing `domain-purchase-core` into `render-sites.ts` is safe: it is source-side orchestration, never bundled (freeze bundles `render-bundle-entry.ts` → `site-dist.ts`); its imports are node builtins + `cf-transport` (call-time delegate) + `secret-env` (no side effects), verified bundlable at 5450d748cf.
- **D2 — address resolution hoisted before the render loop.** Compute `siteUrl` per target once, after the package pre-pass, before the first `renderSiteRecorded` — so criterion 5's "stops the build" fires before any site's dist write, not after earlier sites already rendered. The `DomainPurchaseHalt` propagates verbatim (`siteUrlFor` sits outside the per-site try), so the lookup's own code (`LEDGER_DOMAIN_NAME_INVALID`) reaches the caller.
- **D3 — own origin derived per page payload from node `@id`s.** In `fillSchemaPayload`, collect every `string` `@id` in the payload (node ids and `{"@id"}` references); their origins must agree on one origin. `new URL(id).origin` parse failures, an empty set, or more than one origin halt `SiteRenderHalt("SCHEMA_SITE_ORIGIN_SPLIT", siteId, <site slug + the disagreeing origins>)`. Answers design "Open for the plan: what the build does when site-owned nodes disagree": it refuses — corrupt stored evidence is an error, never a silent pick (mirrors the scope binding "invalid evidence is an error"). Every emitted template's `@id` shares `site.base_url`, so agreement is the norm.
- **D4 — rewrite rule: site-owned positions only.** With `ownOrigin` ≠ `siteUrl` origin: an `@id` string on `ownOrigin` is re-origined to `siteUrl`'s origin (path and fragment preserved verbatim); a `url` property re-origins only when its value equals its node's `@id` with the fragment stripped, or equals the site root URL (`ownOrigin` + `/`). Every template `url` is `{{site.base_url}}/` or `{{site.base_url}}{{page.path}}`, both covered; `{{client.primary_site}}`/`{{provider.website}}` never match either shape, so criterion 2's foreign URL stays even on the old origin. `sameAs` holds only `{{client.primary_site}}` — untouched. Preserved limitation (design "not covered"): an absolute self-link inside a written body; and the degenerate overlap where a foreign `url` equals the site root — indistinguishable by construction, out of scope. New origin uses the `siteUrl` string's scheme + host + optional port, so `https://` + `siteAddress` output lands verbatim.
- **D5 — no-op when origins agree.** `ownOrigin === siteUrl` origin skips the rewrite pass entirely: no URL string is rewritten or re-serialized (criterion 3); criterion 4's byte-identity to 1.16.0 follows since the untouched subtree keeps its values.
- **D6 — release mechanics unchanged.** Bump `RENDERER_VERSION` to `1.17.0`, run `bun .claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` once — it refuses an existing version (`RENDERER_VERSION_FROZEN`), writes `renderers/1.17.0/` + `closure.json` + `runtimes.json`, and re-records `test/fixtures/renderer-expectations/1.17.0.json`. No edit to earlier frozen dirs (criterion 6). Adoption stays the existing `00-network/renderer-upgrade.json` `{to_version, site_ids}` intent through `run-sites.ts --upgrade`; `resolveRendererVersion` unchanged (criterion 7); report names 1.17.0 as the minimum fixed renderer.
- **D7 — proof machinery: existing runner + entries.** Criterion builds use `renderSites(CHAIN_NETWORK_ID, [site], {dev_source: true})` (orchestrated lookup → real pipeline), the frozen `renderers/<v>/render.js` request shape (the release entry, `jsonld-slot-fill` precedent), the real `satellite-ledger-cli.ts write-site-domain` for the ledger step, and `resolveRendererVersion` for the pin contract. Fixture: the committed `homepage-chain` seed (`CHAIN_NETWORK_ID`), cloned by `seedChain` — answers design "Open for the plan: which committed fixture builds through the real entry": the chain seed builds through `renderSites`/`run-sites` (chainRunBuild and jsonld-slot-fill both do; a raw `run-sites.ts` spawn needs the audited path's recorded evidence, so the dev_source arm plus the frozen-bundle arm cover the same wiring cheaper). All run through `bun test` under `akrogon run-check`. No new machinery.
- **D8 — `staleBuildInputs` callers unchanged (design's open item resolved).** Callers: `admin-satellite-approve/scripts/resolve-gate.ts:54` and `dev-cf-pages-deploy/.../preflight/index.ts:86` + `run-network.ts` — all derive `site_url` as `'https://' + ledger.domain.name` (scheme/slash stripped), halting when absent. `siteAddress` returns the identical string for every valid recorded name, and a recorded-invalid name now halts upstream at render before either caller runs. Ledger-less sites never reach these callers, so the new override fallback can never diverge from their computation: no caller change.
- **D9 — docs.** `dev-render-satellite/SKILL.md`: "New sites use 1.14.0" → the new version line; add that the renderer binds site-owned JSON-LD URLs to the site's current ledger/config address at build and halts `LEDGER_DOMAIN_NAME_INVALID`/`SCHEMA_SITE_ORIGIN_SPLIT`. `subroutines/phases/run.md` gains one line naming the binding in the build steps. No other doc names the old behavior.

## Interfaces needed (all exist)

- `siteAddress(config, ledger, siteId): string` — `domain-purchase-core.ts:715` (merged).
- `writeSiteDomain` / `satellite-ledger-cli.ts write-site-domain` — the #592 ledger step.
- `freeze-renderer.ts`, `renderers/<v>/render.js` request `{site_root, site_id, site_url, seed}`, `resolveRendererVersion` + `00-network/renderer-upgrade.json` — release + adoption.
- `seedChain`/`chainRoot`/`CHAIN_SITE_PACKAGES`, `writeHomeDisplay`, `linkOrSandboxClaude`, `activateRunRoot` — chain seed staging (`fixture-ctx.ts`, `run-fixture-network.ts`).

## Read-first paths

- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` — `siteUrlFor` :163, loop use :785, `resolveRendererVersion` :184, `runFrozenBundle` :323.
- `.claude/skills/dev-render-satellite/scripts/site-dist.ts` — `fillSchemaPayload` :400 (signature already takes `siteUrl`), `collectSources` :649, `loadSiteInputs` :209.
- `.claude/skills/dev-render-satellite/scripts/freeze-renderer.ts`, `render-bundle-entry.ts` — release mechanics.
- `.claude/skills/dev-cf-domain-purchase/libraries/domain-purchase-core.ts` — `siteAddress` :715, `effectiveSiteDomain` :702, `canonicalHostname` :666.
- `.claude/skills/arch-discover-page-schema/templates/*.json` — every `@id` is `site.base_url`-derived; `url` is root/page-path or `client.primary_site`/`provider.website`; `sameAs` only `client.primary_site`.
- `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/` — `seed/` (schema holds `valleyrouteplumbing.example`, `tucsonplumbingscout.example`), `site-packages/`, `run-fixture-network.ts` `seedChain`.
- `.claude/skills/dev-render-satellite/test/jsonld-slot-fill.test.ts` — `runBundle` frozen-entry precedent, ld+json readers, build-record fixture shape.
- `.claude/skills/_shared/libraries/build-record.ts` — `staleBuildInputs` :179 and callers (D8).

## Waves

Every wave below holds one unit (prerequisite order) → serial-solo.

- **U1 — lookup + binding** (`render-sites.ts` `siteUrlFor`/hoisted resolution [D1, D2]; `site-dist.ts` `fillSchemaPayload` binding [D3–D5]). One file pair, one coherent change; tests already committed.
- **U2 — release + docs** (`RENDERER_VERSION` → `1.17.0` in `render-sites.ts`, `freeze-renderer.ts` run, expectations recorded; SKILL.md + run.md lines [D6, D9]). Prerequisite: U1 (the freeze must contain the binding; same file for the bump).
- **U3 — report** (`implementation/report.md`: criterion results, minimum fixed renderer 1.17.0 + adoption step for #592's close text [criterion 7 tail]).

## Tests committed this pass (before product code)

New file `.claude/skills/dev-render-satellite/test/site-address-binding.test.ts` — no `Test-Change` trailer (new file). Runner: `bun test ./.claude/skills/dev-render-satellite/test/site-address-binding.test.ts` under `akrogon run-check`, cwd repo root. Each new-release arm asserts `NEW_VERSION !== 1.16.0` first, so pre-release runs fail with "leaf's new release is not cut" rather than silently testing the old bundle.

| Criterion | Observation proving it | Command | Size | Rerun trigger |
|---|---|---|---|---|
| 1 (#592 steps) | ledger name changed via real `write-site-domain`, build via `renderSites` dev_source arm: dist contains `https://rattlesnakeridgeplumbing.example#organization`, page `@id`/ref/`url` positions carry the new host, `valleyrouteplumbing.example` absent from every dist file; same assertions under the frozen `render.js` arm | `bun test … -t 'orchestrated build\|frozen new release'` | seconds | any change to `siteUrlFor`, `fillSchemaPayload`, or the frozen bundle |
| 2 (foreign same-origin URL) | injected `https://tucsonplumbingscout.example/catalina-real-official` on a `provider_review` `about.url` survives the build and is the only old-host string in dist | `bun test … -t 'provider URL sharing the old origin'` | seconds | binding rule changes |
| 3 (equal addresses) | `runBundle(NEW)` with `site_url` == stored origin: every emitted `@id`/`url`/ref string is an element of the stored schema's URL set — a rewrite-to-same implementation breaks this | `bun test … -t 'equal recorded and current'` | seconds | binding rule changes |
| 4 (cross-release bytes) | two clones, identical inputs: `walkFiles` + sha256 of `07-build/dist` under 1.16.0 vs NEW are file-for-file equal | `bun test … -t 'two clones'` | seconds | new release, binding changes |
| 5 (lookup contract) | arm a: ledger `domain: null` + `per_site_overrides.domain` → dist carries `override-scout.example`; arm b: `write-site-domain "not a domain name!"` → build throws `LEDGER_DOMAIN_NAME_INVALID`, `07-build/dist` absent | `bun test … -t 'override builds\|invalid ledger name'` | seconds | `siteUrlFor`/`siteAddress` changes |
| 6 (release exists) | `renderers/1.17.0/render.js`+`closure.json`+`runtimes.json`+`renderer-expectations/1.17.0.json` exist; every earlier `renderers/<v>` file sha256 equals its committed `closure.json` | `bun test … -t 'earlier frozen file keeps'` | seconds | freeze step or any frozen-dir edit |
| 7 (pin + adoption) | build-record pin at 1.16.0 resolves to 1.16.0 and the pinned bundle keeps old schema host while head carries new; `00-network/renderer-upgrade.json {to_version: NEW, site_ids:[site-1]}` resolves to NEW and binds | `bun test … -t 'recorded pin keeps output'` | seconds | version resolution or freeze changes |
| split-origin guard (D3) | a stored page whose node `@id`s carry two origins exits the new bundle with `SCHEMA_SITE_ORIGIN_SPLIT` | `bun test … -t 'two origins halts'` | seconds | origin-derivation changes |

`checks` command coverage: none of these is covered by an existing test (`jsonld-slot-fill` proves marker fills and version resolution, `run-render-sites` proves upgrade mechanics — neither touches schema hosts). `akrogon verify`/`checks` run at the merge phase per the command.

## Recorded red at plan time (`check <label>: <exit> <log>`)

- `crit1-red: 1` — T1 fails: emitted JSON-LD keeps `valleyrouteplumbing.example` while canonical/og:url/sitemap/robots already carry `rattlesnakeridgeplumbing.example` (the #592 shape, reproduced end-to-end).
- `crit-all-red-2: 1` — full file: T1 red as above; T2 red (old host everywhere in ld+json, "only the injected URL" fails); T3/T4/T6/T7/T10 red on the `releasePending` guard (release not cut — intended); T5a red (base config name built, override ignored); T5b red (build succeeded — old `siteUrlFor` accepts the invalid recorded name verbatim).
- `plant-host-pattern: 1` — temporary `fillSchemaPayload` edit rewriting every string on the old host: T2 fails (`expect(html).toContain(foreign)` — the foreign URL was rewritten). Reverted.
- `plant-config-only: 1` — temporary `siteUrlFor` = config `preferred_name` only: T5a fails (`override-scout.example#publisher` absent). Reverted.
- T5b is self-demonstrating: current code violates "invalid recorded name is an error" already; no separate plant needed.

## Decision-vs-condition check (per skill)

- D3 could silently keep building on mixed origins → T10 fails red via the two-origin payload (release guard now; `SCHEMA_SITE_ORIGIN_SPLIT` assert after freeze).
- D4 could degrade to a host pattern → plant shown red (`plant-host-pattern`); could rewrite `url` regardless of shape → foreign `about.url` shares the old origin only via `{{provider.website}}`-shaped `about.url`, and the D4 rule keys on `@id`-match/root — T2 is the case; a `url == ownOrigin+'/'` foreign value is the preserved limitation (D4).
- D5 could re-serialize on equal origins → T3's stored-URL-subset assertion catches byte drift (e.g. `origin + '/'` normalization); T4 catches whole-dist drift.
- D1 could skip the override rule or validity → `plant-config-only` red + T5b's live failure of today's fallback.
- D2 could resolve the address inside the per-site loop after earlier sites rendered → T5b asserts `07-build/dist` absent for site-2 (single-site target; a regression resolving the address lazily mid-loop shows as a completed render — the `expect(error).not.toBeNull()` arm covers it).
- Restart boundaries: none — every test is one process, seconds.

## Notes for review

- Brief vs design: no conflicts found.
- T1's `expect(html).not.toContain(OLD_HOST_S1)` scans every dist file including binaries — the old host is ASCII in JSON-LD/sitemap only, so the whole-tree scan stands as criterion 1's "old host appears nowhere in the built site".
- The dev_source arm exercises `siteUrlFor` + `fillSchemaPayload` in-process; the frozen arm exercises the shipped release bytes. `run-sites.ts --upgrade` itself is a thin CLI over the same `renderSites` options; criterion 7's intent file is parsed from the real `00-network/renderer-upgrade.json` path into `resolveRendererVersion`.

## Implementation notes

- 2026-11-11 check.repair F1: preserve provider-root URLs by requiring URL ownership on the containing graph node (brief criterion 2 and design Address avoidance mechanism "build binds only site-owned positions"); freeze corrected source as 1.17.1 because the existing freeze refuses to overwrite 1.17.0, retaining all earlier frozen bytes.
- 2026-11-11 check.fix merge rejection F2: `bindSchemaSiteOrigin` no-ops on a payload carrying no `@id` instead of halting — the D3 "an empty set" halt is corrected to a no-op; a payload with no site-owned `@id` has nothing to bind and is not evidence that disagrees (existing package fixtures render such payloads). The >=2-origin and unparseable-`@id` halts stay. The repair releases as renderer 1.17.2; docs and the close text name it the minimum fixed renderer. F3: `check-site-design.test.ts` resolution-order case pins `1.99.0` because the real frozen 1.17.0 made the old pin resolvable.
