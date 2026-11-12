# Brief 1 — U1: collector extension + CSS rule + request lib + gate module

## 1. Goal

Deliver the shared gate module and its library dependencies for leaf `network-text-gates` (plan decisions D3, D4, D5, D6, D7, D8, D9). Later units call `gateNetworkText` from `renderSites`, `prepareRenderedReview`, `check-site-design.ts --network` and `design-prep.ts`. The unit lands the module, the collector's required-set argument and alt locator, the CSS `content` check, the moved review-request merge, and the rules text. Planned tests for this unit are already committed on HEAD and are red; your code turns them green.

## 2. Acceptance criteria

1. `bun test --isolate ./.claude/skills/_shared/libraries/network-text/network-text.test.ts` passes (16 tests): `collectNetworkText` accepts `requiredSiteIds?: ReadonlySet<string>` so an *affected* site in the required set emits its `InputFailure`s (a non-required affected site stays silent, per the existing emission rule `!affected.has(siteId)`), and a photo-alt entry's `field` is `alt:<file> p=<page> placement=<placement> target=<target>`.
2. `bun test --isolate ./.claude/skills/_shared/libraries/site-design.test.ts` passes: `checkPackageCssContent(packageDir, pkg)` is exported, `validateSitePackage` calls it, strings with any letter or digit refuse, `attr()`/`var()`/other functions refuse, glyph-only strings (`"→"`, `"• |"`), `counter()`, `""`, `none` pass, and `content` in `<style>` blocks and `style` attributes is read.
3. `gate.ts` exists with the plan's exported interface and the refusal report format below; nothing in it writes files except `writeDesignRequests`.
4. `bun run skills:typecheck` exits 0 with the two new files added to the `skills:typecheck` file list in `package.json`.

## 3. Read-first list

- `issues/open/network-distinct-values/network-text-gates/plan.md` — D3-D9 verbatim contract (read it; this brief does not restate it fully)
- `.claude/skills/_shared/libraries/network-text/index.ts` — `collectNetworkText` (`collectOne` at ~:1051: `live`, `emitsFailure`), `repeatGroups`, `isCarrier`, `ChromePairHit`, `SiteMode`, `TextEntry`, `InputFailure`, `CollectedNetworkText`; alt entry at ~:910 (`photos.json` block)
- `.claude/skills/write-satellite-content/scripts/verify-network.ts:1534-1620` — `networkTextFindings`: the carrier-filtered `chromePairs` pattern (match a hit to its chrome entry via `entry.role==='chrome' && siteId===hit.siteId && field===hit.field`, then `isCarrier`)
- `.claude/skills/_shared/libraries/site-design.ts` — `checkPackagePinning`'s postcss source walk (`Root.walkDecls`, `<style>` block extraction — copy it), `validateSitePackage`, `hasSitePackage`, `parseSitePackage`, `SITE_PACKAGE_DIR`, `SitePackageViolation`, `sitePackageRules` (~:165)
- `.claude/skills/_shared/scripts/check-site-design.ts:46-82` — `ReviewRequest`, `REVIEW_REQUEST_SCHEMA`, `mergeReviewRequest` (move verbatim to the new lib; the `--network` branch's write loop at ~:143-152 is the consumer shape)
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` — `resolveRendererVersion` (:187), `versionLt`, `PACKAGE_MIN_RENDERER = '1.12.0'`, `RenderNetworkHalt`
- `.claude/skills/_shared/libraries/build-record.ts` — `buildRecordPath(siteRoot)`
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` — `loadProvidersDossier` (:605, throws `MISSING_INPUT` when absent), `ProvidersDossier` shape
- `.claude/skills/_shared/libraries/atomic-write.ts` — `writeJsonAtomic`
- `.claude/skills/_shared/libraries/repo-paths/` — nothing needed; path args only
- `.claude/skills/implement-issue/ponytail.md` — climb the ladder; reuse before writing
- Tests (red until this lands): `.claude/skills/_shared/libraries/network-text/network-text.test.ts` last describe, `.claude/skills/_shared/libraries/site-design.test.ts` last describe

## 4. Change list and needed interfaces

Owns (no other unit touches these this wave):

- `.claude/skills/_shared/libraries/network-text/index.ts`: add optional `requiredSiteIds?: ReadonlySet<string>` to `CollectArgs`; inside `collectOne` do `const required = args.requiredSiteIds?.has(siteId) === true;` then `live |= required` — i.e. pass `live || required` to `collectSite` and emit failures when `emitsFailure || required`. Change the photo-alt `field` from `'alt:' + photo.file` to `'alt:' + photo.file + ' p=' + photo.page + ' placement=' + photo.placement + ' target=' + photo.target` (photo.placement/target are strings on `PhotoEntry` — check the type; keep the same single entry, do not add a second).
- `.claude/skills/_shared/libraries/network-text/gate.ts` (new) — signatures exactly:

```ts
export interface NetworkTextGateResult {
  collected: CollectedNetworkText;
  inputFailures: InputFailure[];
  repeatGroups: RepeatGroup[];
  chromePairs: ChromePairHit[];
  packageViolations: { siteId: string; violation: SitePackageViolation }[];
}
export function builtSiteIds(artifactRoot: string, ledger: NetworkLedger): Set<string>;
export async function gateNetworkText(args: {
  artifactRoot: string;
  ledger: NetworkLedger;
  config: SatelliteNetworkConfig;
  workedSiteIds: string[];
  rendererUpgrade?: { to_version: string; site_ids: string[] };
}): Promise<NetworkTextGateResult>;
export function gateReport(result: NetworkTextGateResult): string;
export function designReasonsForSite(result: NetworkTextGateResult, siteId: string): string[];
export async function writeDesignRequests(artifactRoot: string, result: NetworkTextGateResult): Promise<Map<string, string[]>>;
```

  Semantics (D3-D7): `required = workedSiteIds ∪ writableModes ∪ builtSiteIds(artifactRoot, ledger)` where `writableModes` = `[...siteModes(ledger, config)].filter(([,m]) => m === 'writable').map(([id]) => id)` (the gate computes modes itself so `--network` callers pass `workedSiteIds: []`; for build/prep worked ⊆ writable already, so this union adds nothing there) and `builtSiteIds` = compared ledger sites (not `archived`/`aborted`) whose `current_state ∉ {planned, building}` or for which `buildRecordPath` exists. `collectNetworkText({artifactRoot, ledger, config, dossier, requiredSiteIds: required})`. `dossier`: `loadProvidersDossier(join(artifactRoot,'00-network','providers.json'))`; absent file → stand-in `{_schema_version:'1.0.0', network_id:<resolve>, active:false, client:{name:'',website:''}, geographies:[]}` (network_id: `network.json` at artifactRoot's `network_id` else `basename(artifactRoot)`); present-but-invalid → push `{siteId:'00-network', file:'00-network/providers.json', reason:'unparseable'}` into `inputFailures` and use the stand-in. Plus one `InputFailure{siteId, file:'05-design-system/site-design/manifest.json', reason:'missing'}` per required site whose `resolveRendererVersion({siteRoot, siteId, upgrade})` is not `versionLt(·, PACKAGE_MIN_RENDERER)` and `!hasSitePackage(siteRoot)` (resolveVersion may throw `RenderNetworkHalt` for an unsupported upgrade — let it propagate). `repeatGroups` = `repeatGroups(collected).groups` (already carrier-filtered); `chromePairs` filtered per the verify-network pattern. `packageViolations` = per compared site (every id in `collected.modes`) with `hasSitePackage` → `checkPackageCssContent(packageDir, parseSitePackage(manifest))`; a manifest that throws goes to `inputFailures` as `{siteId, file:'<site>/05-design-system/site-design/manifest.json', reason:'unparseable'}` (only when the site is required — non-required parse failures surface through the collector's own live flag already; simplest: catch and reuse the collector's emitted failure if present, else push when required).

  `gateReport` (D5/D7): one block per group:
  ```
  repeat "<text>"
    carrier <site> <file> <field> owner=<owner> lane=<lane> -> <phase>
    other  <site> <file> <field> owner=<owner>: <why>
  ```
  phase per lane: `content`→`content-review`, `photo`→`network-photo-gate`, `design`→`network-homepage-design`. `cycle-pages` carriers append ` via /satellite-republish`; photo carriers append ` via corrected placements reply`. `other` = every non-carrier site in the group with reason `owner=<plan|renderer>` or `mode=<read-only|cycle-pages>`. Chrome-pair findings print the same `repeat`/`carrier`/`other` lines (pair hit's own field + the peer site as `other` or `carrier` when the peer entry is also a carrier). Then `package-violation <site> <rule>: <detail> -> network-homepage-design` for writable violators, `-> mode=<read-only|cycle-pages>` otherwise. Then `input-failure <site> <file>: <reason>`.

  `designReasonsForSite` = the request reason strings (no write): `SITE_PACKAGE_TEXT_REPEAT: <siteId>/<file>: "<text>" also on <sorted other siteIds>` per design-lane carrier group on that site; `SITE_PACKAGE_CSS_CONTENT: <violation.detail>` per package violation (violation.detail already begins `<file>: ...`). Sorted deterministic order (sort groups by norm, others by id).
  `writeDesignRequests`: for each `writable`-mode site (from `result.collected.modes`) with design reasons, merge into `<artifactRoot>/<site>/05-design-system/design-review-request.json` via `mergeReviewRequest` + `writeJsonAtomic` (+ `REVIEW_REQUEST_SCHEMA`); `pairs` = `[siteId, ...others]` for repeats, `[siteId]` for CSS violations. Returns siteId→written reasons.

- `.claude/skills/_shared/libraries/design-review-request.ts` (new): `ReviewRequest`, `REVIEW_REQUEST_SCHEMA`, `mergeReviewRequest` moved verbatim from `check-site-design.ts:46-82` (keep the comment). Do NOT edit `check-site-design.ts` — U4a rewires its import in wave 2; leave the local copies there for now (duplicate code across the wave boundary is deliberate; U4a removes it).
- `.claude/skills/_shared/libraries/site-design.ts`: add `checkPackageCssContent(packageDir: string, pkg: SitePackage): SitePackageViolation[]` (D9): collect `content` declarations from (a) the declared stylesheet via postcss `Root.walkDecls('content')`, (b) every `<style>` block in `pkg.chrome` and `pkg.templates` files (reuse `checkPackagePinning`'s extraction), (c) every `style` attribute in those HTML files (parse as `a{` + value + `}` with postcss). Legality via `postcss-value-parser` (already a dep): allowed = `string` node with no `\p{L}`/`\p{N}` after unescaping, empty string, `counter(`/`counters(`, quote keywords `open-quote|close-quote|no-open-quote|no-close-quote`, `url()` non-external (`http|https|//` refused; `data:` and relative pass), `none`, `normal`. Everything else refuses, multi-part values refuse when any part refuses. Violation detail: `<file>: <selector or 'style attribute'>: content <value>`; a `<style>`/stylesheet that fails postcss.parse → `SITE_PACKAGE_CSS_CONTENT: <file>: CSS cannot be parsed`. Call it at the end of `validateSitePackage` (append to violations). Update the `SITE_PACKAGE_TEXT_REPEAT` rule text in `sitePackageRules` to: "the network save pass (`bun .claude/skills/_shared/scripts/check-site-design.ts --network <network_root>`, run once per design round after its site packages are saved) refuses each site whose package literal text repeats another site's text from any source — a literal heading at any length and other literal text of four words or more, plan-made page titles such as \"Contact\" included — naming the text and the other sites. Bindings are never compared, and refused sites take a design-review-request repair like the gate's other violations." and append a `SITE_PACKAGE_CSS_CONTENT` line describing: `content` values must be glyph-only strings, counters, quote keywords, non-external url() or none|normal — letters, digits, attr(), var() and other functions refuse.
- `package.json`: add `.claude/skills/_shared/libraries/network-text/gate.ts` and `.claude/skills/_shared/libraries/design-review-request.ts` to the `skills:typecheck` file list (the existing list ends with `network-text/index.ts`).

Consumed from the earlier leaf (do not modify): `CollectArgs`, `RepeatGroup`, `ChromePairHit`, `isCarrier` semantics.

## 5. Do-not, reasons and exceptions

- Do NOT touch `render-sites.ts`, `prepare-rendered-review.ts`, `check-site-design.ts`, `design-prep.ts` — wave-2/3 units own them; a missing interface returns as a mismatch.
- Do NOT edit or add any test — `network-text.test.ts` and `site-design.test.ts` are committed, red, and locked; a test that stays red after correct code is a mismatch return.
- Do NOT delete `checkNetworkPackageSentences`/`packageSentences` — U4a owns the deletion in wave 2 so `check-site-design.ts` never loses its import mid-branch.
- Do NOT write files from `gateNetworkText`/`gateReport`/`designReasonsForSite` — purity; only `writeDesignRequests` writes (criterion 1/C2/C6).
- Do NOT read the ledger's `update_cycles` or compute modes yourself — `siteModes`/`collectNetworkText` own them (excluded binding decisions).
- Keep `gate.ts` free of repo-root/env reads — all paths come from args; `resolveRendererVersion` is the only read it performs itself besides fs existence/parses under `artifactRoot`.
- Mismatch path: if the plan's reason-string format or the collected-surface rules turn out wrong against the locked tests, return a mismatch with evidence instead of reshaping code.

## 6. Ordered steps

1. `design-review-request.ts`: move the three definitions verbatim (a few lines).
2. `site-design.ts`: `checkPackageCssContent` + `validateSitePackage` hook + `sitePackageRules` text edits (~1 file, most of the unit).
3. `network-text/index.ts`: `requiredSiteIds` + alt field locator (small).
4. `gate.ts`: assemble per §4 (the bulk of remaining logic).
5. `package.json` typecheck list.
6. Run §7 commands; iterate to green.

Advisory size: ~4 files edited, 2 new, under 40 turns.

## 7. Commands

- `akrogon run-check --name u1-collector -- bun test --isolate ./.claude/skills/_shared/libraries/network-text/network-text.test.ts`
- `akrogon run-check --name u1-css -- bun test --isolate ./.claude/skills/_shared/libraries/site-design.test.ts`
- `akrogon run-check --name u1-typecheck -- bun run skills:typecheck`

## 8. Done-when, evidence and report

All three §7 checks green, commits on HEAD, report fields filled.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
