---
leaf: network-text-gates
slot: A
phase: plan.synthesis
written: 2026-11-11
---

# Plan: network-text-gates

One gate on the merged collector (`_shared/libraries/network-text/`): `renderSites`, `prepareRenderedReview` and `check-site-design.ts --network` all refuse on cross-site text repeats, unreadable required sources and CSS `content` values that produce words. Design-lane carriers on writable sites merge `design-review-request.json` (same file, same merge), and design-prep drops a gate reason that no longer holds. No paid runs; readiness `env_names: []`, `grants: []`, no `Missing:` lines.

## Read-first

- `issues/open/network-distinct-values/network-text-gates/brief.md` (9 done-criteria), `design.md` (G1-G7, C1-C12, owned surfaces, open questions)
- `issues/open/network-distinct-values/network-text-inventory/design.md` + `plan.md` — the literal interface and R1-R12 this leaf consumes, decided
- `.claude/skills/_shared/libraries/network-text/index.ts` — `collectNetworkText({artifactRoot, ledger, config, dossier})` → `{modes, writablePages, entries, failures, chromes}`; `repeatGroups(collected)` → `{groups, chromePairs}`; `isCarrier`, `siteModes`, `SiteMode`, `TextEntry`, `RepeatGroup`, `InputFailure`, `CollectedNetworkText`
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` — `renderSites` (:556): `assertBodyBindings` → `resolveTargetVersions` → `planFavicons`; `RenderNetworkHalt`, `resolveRendererVersion`, `PACKAGE_MIN_RENDERER`, `versionLt`; `run-sites.ts:105` prints `HALT <code>` and exits 1
- `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts` — `prepareRenderedReview` (:444): ledger+config read → `affectedSites` → planned/allSites; `PrepHalt`; `initializePrepLog` removes the old log before the run
- `.claude/skills/_shared/scripts/check-site-design.ts` — `--network` branch (:67-131): `ReviewRequest`, `REVIEW_REQUEST_SCHEMA`, `mergeReviewRequest` (moves to a shared lib); `resolveNetworkId` in `site-design-constraint.ts:194` reads `<root>/network.json` else the dir basename
- `.claude/skills/_shared/libraries/site-design.ts` — `validateSitePackage`, `checkNetworkPackageSentences`, `packageSentences` (last two die), `sitePackageRules`/`SITE_PACKAGE_RULES` (one text, printed by `context-build.ts:358`; `check-design-instructions.ts --check-subroutines` is the agreement check), `checkPackagePinning`'s postcss source walk (model for the CSS reader), `hasSitePackage`, `parseSitePackage`, `SITE_PACKAGE_DIR`
- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` — review-request branch at `reviewRequest`/`isConsumed` (:618); `--root` mode (`loadNetwork` :117) gives `ledger: null`, no providers.json
- `.claude/skills/write-satellite-content/scripts/verify-network.ts:1541-1610` — `networkTextFindings`: the carrier/emission pattern the gate mirrors (chrome pair hits → carriers via `isCarrier` on the matching entry)
- `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts` — `affectedSites` (null/absent `update_cycles` → every config site), `openCycleSite`; `lib/site-state.ts` — `SiteState` union (`live`/`handed_off`/`tearing_down` already drive the collector's `live` flag; `planned`/`building` are the never-built states; `halted` is an ordinary state)
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` — `readSatelliteConfig` is schema-validated (use `satelliteConfigFixture` from `.claude/hooks/tests/harness/` for fixture configs)
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` — `loadProvidersDossier` (throws `MISSING_INPUT` when absent; `ProvidersDossier` shape for the inactive stand-in)
- `.claude/workspaces/seo/satellite-network/lib/body-binding.ts` — `assertBodyBindings` needs `bodies/<slug>.body.md` + a bound `body_sha256` per manifest page (fixture must stamp them)
- `.claude/workspaces/seo/satellite-network/runbook.md` Rework table + Resume note ("live sites re-enter through `/satellite-republish`"); `test-audit-satellite-network/subroutines/phases/rendered-review-prep.md` halt list; `dev-render-satellite/SKILL.md`; `design-satellite-homepage/SKILL.md` Phase lane step 5
- Test surfaces: `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` (`writeReviewNetwork`/`makeSite` fixture spine, `TEST_SPEC_ROOT_ENV`), `.claude/skills/_shared/scripts/check-site-design-network.test.ts` (bare-folder cases that gain a ledger+control), `.claude/skills/design-satellite-homepage/test/design-prep.test.ts` (`fixtureNetwork` `--root` fixtures), `.claude/skills/_shared/libraries/site-design.test.ts`, `.claude/skills/_shared/libraries/network-text/network-text.test.ts`
- `learnings/LESSONS.md` 2026-09-26 (doc-affected gate: name every doc claim describing a changed surface — the halt-code docs and `--network` wording are the affected claims) and 2026-09-29 (occupancy scan ordering: the gate reads post-mutation site state, so it runs before every write-bearing step it protects)

## Interface and decisions

### The gate module: `.claude/skills/_shared/libraries/network-text/gate.ts` (new)

```ts
export interface NetworkTextGateResult {
  collected: CollectedNetworkText;
  inputFailures: InputFailure[];          // collector failures + gate-added package-manifest failures
  repeatGroups: RepeatGroup[];            // groups with ≥1 carrier
  chromePairs: ChromePairHit[];           // carrier-filtered
  packageViolations: { siteId: string; violation: SitePackageViolation }[];
}
export function builtSiteIds(artifactRoot: string, ledger: NetworkLedger): Set<string>;
export async function gateNetworkText(args: {
  artifactRoot: string;
  ledger: NetworkLedger;
  config: SatelliteNetworkConfig;
  workedSiteIds: string[];                // the only caller input (G1): sites this run builds or preps
}): Promise<NetworkTextGateResult>;
export function gateReport(result: NetworkTextGateResult): string;           // the refusal text
export function writeDesignRequests(artifactRoot: string, result: NetworkTextGateResult): Promise<Map<string, string[]>>; // siteId → reason lines written
export function designReasonsForSite(artifactRoot: string, result: NetworkTextGateResult, siteId: string): string[]; // same strings, no write (G7 + --network)
```

- **D1 — Gate placement (build).** In `renderSites`, immediately after the `assertBodyBindings` try/catch and before `resolveTargetVersions`. Verified on disk: nothing between them writes (`resolveTargetVersions` → `resolveRendererVersion` → `parseBuildRecord`, read-only); the first writes today are `recordPrepassFailure`'s phase-log entry and `ensureNetworkAssignments`, both after the favicon plan. This is the earliest defensible seat for "before any build write" and it covers direct entry, subsets and `--dev-source` identically (G6, C1). A refusal throws `RenderNetworkHalt` and never calls `recordPrepassFailure`, same as the stale-body halt (criterion 1's no-receipt clause).
- **D2 — Gate placement (review-prep).** In `prepareRenderedReview`, after `siteIds = affectedSites(ledger, config)` and before `planned`/`allSites`/`kindsBySite` (the first prep reads after the ledger). A refusal throws `PrepHalt`; `main` exits 1 as for every halt; no prep log (the log writes only through `finish`) and no capture/browser launch (C11).
- **D3 — Required sources (G2).** The collector gains one optional arg `requiredSiteIds?: ReadonlySet<string>`: inside `collectOne`, `live |= requiredSiteIds.has(siteId)` and `emitsFailure ||= requiredSiteIds.has(siteId)` (worked sites are usually `affected`, which today suppresses failures). Callers pass `workedSiteIds ∪ builtSiteIds`. `builtSiteIds` = compared ledger sites whose `current_state` is not `planned`/`building`, or that carry `07-build/build-record.json` — the build record is the "already built" record the open question asks for; a `halted` site keeps its state, so a halted site that once built still owes its surface and a `halted` site that never built owes manifest+bodies (same as `planned`/`building`). The gate additionally pushes one `InputFailure` per required site whose resolved renderer `versionLt(version, PACKAGE_MIN_RENDERER) === false` and `!hasSitePackage(siteRoot)` — the package-manifest clause of "every source the site's resolved renderer consumes". Version resolution: `resolveRendererVersion({siteRoot, siteId, upgrade})` (`renderSites` passes its `options.renderer_upgrade`; prep and `--network` pass `00-network/renderer-upgrade.json` when present — check-site-design already reads that file for its pin path; reuse is one read, no new file). Non-required sites collect present sources only; input failures on them are never emitted.
- **D4 — Dossier.** Every gate caller loads `00-network/providers.json` via `loadProvidersDossier`. Absent file → the gate stands in `{_schema_version:'1.0.0', network_id, active:false, client:{name:'',website:''}, geographies:[]}` (bare-folder and `--root` fixtures carry no dossier; an inactive dossier is valid input — dossier rows then simply can't exempt). Present-but-invalid → one `InputFailure{siteId:'00-network', file:'00-network/providers.json', reason:'unparseable'}`: a real network always ships providers.json, and dossier rows wrongly read as copy create false repeats. `network-text-gates` adds no R12 declaration — the dossier feeds marks only.
- **D5 — Findings.** `repeatGroups` gives `groups` (carriers already R4-filtered) and `chromePairs`. A chrome pair is a finding when the hit's own `chrome` entry is a carrier (`isCarrier` on the matching entry, the verify-network pattern at :1591). `packageViolations` = `checkPackageCssContent` violations on every compared site with `hasSitePackage` — a read-only site's `content` that produces words still reaches its built pages, so it refuses the same; G5's writable bound applies to *request writes* only (read-only/cycle-pages sites never get a `design-review-request.json`, but their violations name them in the report). Report (G3), one block per finding:
  ```
  repeat "<text>"
    carrier <site> <file> <field> owner=writer lane=<lane> -> <phase>
    other  <site> <file> <field> owner=<plan|writer|renderer>: <why not asked>
  package-violation <site> <rule>: <detail> -> <site mode=writable ? network-homepage-design : mode=read-only|cycle-pages>
  input-failure <site> <file>: <reason>
  ```
  Phase per carrier lane: `content`→`content-review`, `photo`→`network-photo-gate`, `design`→`network-homepage-design`. Carriers on `cycle-pages` sites append `via /satellite-republish` (the runbook Resume line is the live-site re-entry). Photo carriers (`field` = `alt:<file> p=<page> placement=<placement> target=<target>`) append `via corrected placements reply`; the collector's alt `field` gains the `p/placement/target` segment (R1 "locator inside the file" — one entry per authored field, grouping unchanged). `other` lines name every non-carrier site holding the norm with its reason: `plan`/`renderer` owner, or `mode=read-only|cycle-pages` (writablePages miss).
- **D6 — The only write (C6).** `writeDesignRequests`: for each `design`-lane carrier on a `writable` site and each package violation on a `writable` site, merge into `<site>/05-design-system/design-review-request.json` via the shared `mergeReviewRequest` and `writeJsonAtomic` — reasons `SITE_PACKAGE_TEXT_REPEAT: <site>/<file>: "<text>" also on <sorted others>` and `SITE_PACKAGE_CSS_CONTENT: <rule detail>`; `pairs` keeps today's `[site, ...others]` shape for repeats, `[site]` for violations. Nothing on `read-only`/`cycle-pages`; nothing when the report is clean; the write runs only when there is at least one finding (input failures write nothing — a refused-input run reports failures only).
- **D7 — Halt codes.** `NETWORK_TEXT_REPEAT` (any repeat finding or package violation) and `NETWORK_TEXT_INPUT` (any input failure); the halt message is the D5 report. `run-sites.ts` prints `HALT <code>`/exit 1 unchanged; prep's `PrepHalt` wraps the same report. `--network` exits 1 printing the design-lane subset.
- **D8 — Shared request lib.** `.claude/skills/_shared/libraries/design-review-request.ts` (new): `ReviewRequest`, `REVIEW_REQUEST_SCHEMA`, `mergeReviewRequest` moved verbatim from `check-site-design.ts` — one merge for the design check and the gate (design leaf architecture).
- **D9 — CSS rule (C12).** `checkPackageCssContent(packageDir, pkg): SitePackageViolation[]` exported from `site-design.ts`, called inside `validateSitePackage` (save check + `site-package-render` consumers) and by the gate. `content` decls come from three surfaces: the declared stylesheet (postcss `Root.walkDecls('content')`), every `<style>` block in chrome/templates (parsed via `postcss.parse(style.rawText)`, same source walk as `checkPackagePinning`), and every `style` attribute (parsed as `a{`+attr+`}`). Value legality via `postcss-value-parser` (already a dependency): allowed = `string` node whose unescaped text holds no `\p{L}` and no `\p{N}` (glyph-only: `→`, `•`, `|`, emoji-free punctuation; a letter or digit anywhere refuses), empty string, `counter()`/`counters()`, `open-quote|close-quote|no-open-quote|no-close-quote` words, `url()` whose target is not external (`http|https|//` refused — `data:image/` and package-relative pass; `SITE_PACKAGE_EXTERNAL` still owns the external scan), `none`, `normal`. Refused: `attr()`, `var()`, every other function, any string with a letter/digit, `content: <multiple parts>` where any part refuses. Violation: `SITE_PACKAGE_CSS_CONTENT: <file>: <selector or 'style attribute'>: content <value>`. CssSyntaxError in a `<style>` block stays `SITE_PACKAGE_PINNING`-shaped only inside pinning; the CSS check reports it as `SITE_PACKAGE_CSS_CONTENT: <file>: CSS cannot be parsed` (a rule the gate must see, not a silent skip).
- **D10 — `--network` rewrite.** Resolve `networkId` via `resolveNetworkId(networkRoot, basename(networkRoot))`; read ledger+config from the control root (`TEST_SPEC_ROOT_ENV`/`CLAUDE_PROJECT_DIR` resolution is already correct for spawned tests); `requiredSiteIds = writable ∪ builtSiteIds`; handle only `design`-lane carriers + package violations: print one `SITE_PACKAGE_TEXT_REPEAT`/`SITE_PACKAGE_CSS_CONTENT` line each and write requests through D8's merge; input failures print `network-text-input <site> <file>: <reason>` and exit 1 with no request. `checkNetworkPackageSentences` and `packageSentences` are deleted (signpost 4a; verified: `grep` shows no other caller — the two names appear only in `site-design.ts`, `check-site-design.ts` and the network test file). Exit 0 stays silent (C3).
- **D11 — design-prep G7.** In `design-prep.ts`, the `reviewRequest` branch: before `reasons = reviewRequest.reasons`, recompute the site's current gate reasons once per run (lazy memo of `gateNetworkText` per prep run). `requiredSiteIds` for this recompare = writable ∪ built (same as `--network`); on collector input failures the recompare keeps every reason (cannot prove absence → keep, and the build's own gate refuses the network anyway). A reason starting `SITE_PACKAGE_TEXT_REPEAT:` or `SITE_PACKAGE_CSS_CONTENT:` survives only if it equals a current `designReasonsForSite` string (byte-equal; the strings are deterministic — sorted others, fixed formats); every other reason stays verbatim. Empty remainder → `repair` stays `not-repair` and the request stays unconsumed, no allowance spent, no blocked row. `--root` mode synthesizes `ledger = {sites: config.sites.map({site_id, current_state:'building'}), phase_log:[]}` so `siteModes` gives every site `writable` (matching "every config site counts as affected"); production uses the real ledger.
- **D12 — Brief vs design.** No disagreement found; the locked design is followed everywhere, including C11's stated limit (a network already past review meets neither step — no backfill).

### Open questions in design, answered

- Gate seat in `renderSites`: after `assertBodyBindings`, before `resolveTargetVersions` — `resolveTargetVersions` writes nothing (D1).
- "Already built" record: ledger `current_state ∉ {planned, building}` or `build-record.json` present; `halted` reads by its own history the same way (D3).
- Sources per renderer version: `hasSitePackage` decides the package surface (a pinned-below-`PACKAGE_MIN_RENDERER` site consumes none); `homeDisplay` is consumed when package + `/` route (collector already); `photos.json` when present (D3).
- `--network` network id: `resolveNetworkId(networkRoot, basename(networkRoot))` (D10).
- Way back for a cycle-pages carrier: `via /satellite-republish` (D5).
- Halt codes + rule code + line format: `NETWORK_TEXT_REPEAT` / `NETWORK_TEXT_INPUT` / `SITE_PACKAGE_CSS_CONTENT` / D5 format (D7, D9).
- CSS reading: postcss `walkDecls` on the stylesheet + `<style>` blocks + `style` attributes; `postcss-value-parser` for parts; letter/digit-free strings are glyph-only (D9).
- design-prep → collector for G7: production `networkArtifactRoot` + real ledger; `--root` synthesizes a `building` ledger; lazy memo per run; input failures keep all reasons (D11).
- `packageSentences` other callers: none — both functions delete (D10).

## File/criterion checklist

### Wave 1 — U1: collector extension + CSS rule + request lib + gate module

- Owns: `.claude/skills/_shared/libraries/network-text/index.ts` (`requiredSiteIds` arg, alt `field` locator), `.claude/skills/_shared/libraries/network-text/gate.ts` (new), `.claude/skills/_shared/libraries/network-text/network-text.test.ts` (required-set + locator cases), `.claude/skills/_shared/libraries/design-review-request.ts` (new), `.claude/skills/_shared/libraries/site-design.ts` (`checkPackageCssContent` + `validateSitePackage` hook + `sitePackageRules` text + delete `checkNetworkPackageSentences`/`packageSentences`), `.claude/skills/_shared/libraries/site-design.test.ts` (CSS cases), `package.json` (`skills:typecheck` file list gains `gate.ts` + `design-review-request.ts`).
- Tests first: `network-text.test.ts` additions and `site-design.test.ts` additions commit before product code.

### Wave 2 — U2: build gate + build tests + halt docs

- Owns: `.claude/skills/dev-render-satellite/scripts/render-sites.ts`, `.claude/skills/dev-render-satellite/test/text-gate.test.ts` + `text-gate-fixture.ts` (new), `.claude/skills/dev-render-satellite/SKILL.md`, `.claude/workspaces/seo/satellite-network/runbook.md` (one Rework-table line).
- Tests first.

### Wave 2 — U3: review-prep gate + prep tests + subroutine doc

- Owns: `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts`, `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` (fixture gains page bodies where a case needs a body repeat; chrome fixtures already stage), `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-prep.md`.
- Tests first (fixture edits and new cases inside `run-fixtures.ts` land with it; the file is the suite's own runner).

### Wave 2 — U4a: `--network` rewrite + its tests

- Owns: `.claude/skills/_shared/scripts/check-site-design.ts`, `.claude/skills/_shared/scripts/check-site-design-network.test.ts` (control staging + new cases).
- Tests first.

### Wave 3 — U4b: design-prep G7 + prep tests + doc

- Owns: `.claude/skills/design-satellite-homepage/scripts/design-prep.ts`, `.claude/skills/design-satellite-homepage/test/design-prep.test.ts` (fixture gains `weave-manifest`, page frontmatter and full-shape package manifests so the recompute sees real reasons; existing plain-string reasons stay valid because non-gate reasons are never dropped), `.claude/skills/design-satellite-homepage/SKILL.md` Phase lane step 5.
- After U4a lands (its reason strings must exist for the equality match to have a producer; the rule itself is format-stable either way).
- Tests first.

Docs one line each: `dev-render-satellite/SKILL.md` gains `NETWORK_TEXT_REPEAT`/`NETWORK_TEXT_INPUT` in its halt wording; `rendered-review-prep.md` halt list gains both codes; `design-satellite-homepage/SKILL.md` step 5 names the collector-backed pass and the CSS rule; `runbook.md` Rework table gains one row mapping `NETWORK_TEXT_REPEAT` to the carrier-named entry phase. No human docs.

## Criterion → observation map

| # | Boundary | Before → after | Failure caught | Proof command | Size | Rerun trigger |
|---|----------|----------------|----------------|---------------|------|---------------|
| 1 | `renderSites` on a staged 10-site network (child process) | build proceeds → `RenderNetworkHalt NETWORK_TEXT_REPEAT` before `planFavicons`; fs snapshot (ledger, `00-network`, every `07-build`, `08-review`, `05-design-system/*/design-review-request.json` on non-carrier sites) byte-equal except the carrier's request | a gate that writes, or a repeat that slips past | `akrogon run-check --name build-gate -- bun test --isolate ./.claude/skills/dev-render-satellite/test/text-gate.test.ts` | minutes | gate module, render-sites, collector edits |
| 2 | same run's halt message | no text report → per-finding both-sites/file/field/owner/phase lines | a refusal a person cannot route | same file | minutes | report format edits |
| 3 | `renderSites` with `siteIds` subset, `--dev-source`, and a missing `home-display.json` on (a) a worked site (b) an unbuilt non-worked site | subset peers never compared → refusal on a non-target pair; dev-source identical; (a) `NETWORK_TEXT_INPUT` naming site+file (b) builds past the gate | peer shrink, mode drift, silent missing input | same file | minutes | `requiredSiteIds`, mode, surface edits |
| 4 | `design-review-request.json` + `design-prep.ts` on the staged network | no request → merged request for the writable design carrier; spent-allowance site → `homepage-design-blocked.json` row only; read-only site → no file | repair routed to the wrong step, allowance bypass | `akrogon run-check --name prep-g7 -- bun test --isolate ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts` + `build-gate` above | minutes | request-write, allowance, G7 edits |
| 5 | end-to-end on the staged network: gate refusal → repair one side → `design-prep` → `renderSites` | — → prep emits no repair for the cleared request (no handoff, no `consume`) and the build halts on the post-gate `SITE_PACKAGE_MISSING` code proving the comparison passed | stale request spending allowance, repeat surviving repair | `prep-g7` + `build-gate` above | minutes | G7, request-merge edits |
| 6 | `prepareRenderedReview` on review fixtures (with `options.prepare`) | prepares → `PrepHalt NETWORK_TEXT_REPEAT`/`NETWORK_TEXT_INPUT` before `launchIsolatedBrowser`; clean network emits manifest+handoffs exactly as today | review prep entering a dirty or unreadable network | `akrogon run-check --name review-prep -- bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts` | minutes | prep gate edits |
| 7 | `bun check-site-design.ts --network <tmp>` | package-sentence pairs only → design-lane carrier lines incl. any-length heading vs plan title; `read-only` site gets no request; input failure exits 1 | heading gap (the measured bug), request on read-only peer | `akrogon run-check --name network-check -- bun test --isolate ./.claude/skills/_shared/scripts/check-site-design-network.test.ts` | seconds | collector-backed check edits |
| 8 | `checkPackageCssContent`/`validateSitePackage` + `renderSites`/`prepareRenderedReview` on planted `content` values | accepts → refuses letter/digit/`attr()`/`var()` strings; accepts `counter()`/glyphs/`none`; build+prep refuse a saved violating package naming site/file/rule | CSS `content` reaching the page unreviewed | `akrogon run-check --name css-rule -- bun test --isolate ./.claude/skills/_shared/libraries/site-design.test.ts` + `build-gate`/`review-prep` above | seconds/minutes | CSS rule edits |
| 9 | the existing suites (criterion 9) | all green at base → stay green; no stored "clean" marker is ever written by the gate (there is no marker code to read — proven by the refusal tests rerunning the comparison each call) | regression in the untouched path | `bun run test:render-satellite && bun run test:audit-satellite-network && bun run test:homepage-design` | minutes | any leaf diff |

`checks.cheap` runs `skills:typecheck` for the new module files; the three suites are the merge-checked runners the standing design names. Criterion 7's red-on-base is the bug fix itself (the base's `checkNetworkPackageSentences` cannot see a heading, a plan title or a non-package peer); recorded below. Criteria 1-8 each show the intended red at base (new behavior absent) plus the named deliberate break where noted.

## Condition checks per decision

- **D1 vs criterion 1 "before any build write"**: violation = a gate after `planFavicons`/`ensureNetworkAssignments`. Case: the 10-site refusal asserts byte-equal fs snapshots excluding the carrier's request file. Break shown at planning: the gate is absent at base → the test fails on `expect halt NETWORK_TEXT_REPEAT`, and the temp edit `if (true) {} else gate()` cannot exist yet — the base-red is the absence. Guard after landing: same test.
- **D3 vs criterion 3 "unbuilt non-worked site with a missing late source does not refuse"**: violation = widening `requiredSiteIds` to all compared sites. Case (b) in the table: assert the build proceeds past the gate (post-gate halt code proves passage). Named break during implementation: `requiredSiteIds = allCompared` → case (b) turns `NETWORK_TEXT_INPUT` red.
- **D6/G4 vs criterion 4 "nothing written under a read-only site"**: violation = writing a request for a `read-only` design entry. Case: a repeat whose only design carrier is `read-only` (live peer carrying the same package text) → no request file, refusal names it as `other`. Named break: `isCarrier` bypass → file appears → red.
- **D7 vs criterion 1 "no failure receipt"**: violation = `recordPrepassFailure` on the gate path. Traced: the halt throws before the `planFavicons` try/catch that owns the only `recordPrepassFailure` call reachable that early, and `RenderNetworkHalt` never calls it; the fs snapshot asserts no phase_log append.
- **D9 vs criterion 8 "accepts glyph strings and counter()"**: violation = over-refusing. Cases: `content:"→"`, `content:"• |"`, `content:counter(item)`, `content:""` all stay clean in `site-design.test.ts`; named break: glyph regex using `\w` instead of `[\p{L}\p{N}]` → `→` refuses → red.
- **D10 vs criterion 7 "a heading that equals another site's plan-made page title"**: violation = comparing package text only to package text. Case: `h1`-element "Contact" on site A vs site B's sitemap `display_title` "Contact" (plan-owned) → carrier on A only, refusal/request on A. Red at base today (titles never compare).
- **D11/G7 vs criterion 5**: violation = dropping a live reason or keeping a dead one. Cases: cleared-repeat request emits nothing; surviving-repeat request still repairs; spent-allowance site blocked row unaffected (allowance bound runs only on surviving reasons). Named break: reason-prefix filter that drops all gate reasons → the surviving-repeat case emits no repair → red.
- **B6/criterion 4 "spent allowance keeps today's stop"**: violation = the gate or G7 resetting `repairs_used`/allowance. Traced: neither `mergeReviewRequest` nor the G7 filter touches `repairs_used`; the existing blocked-row test plus the new gate-written-request→blocked case covers it.
- **C2 "no stored clean result"**: violation = the gate writing a marker or prep reading one. Traced: the gate writes only `design-review-request.json` on findings; `prepareRenderedReview` has no text-gate reads besides the live collection call; the refusal rerun tests (clean after repair) prove a fresh collection decides each run.

## Red runs at planning

All runs on the test-commit head (`898ee86272`), whose product code is unchanged from base `382228c6cf`; each new test is red for the missing behavior, and the reds are the intended kind (never a compare failure). Kept logs under `implementation/`:

- `check build-gate: 1 implementation/check-build-gate-1794413439137-3492719.log` — 6 fail / 1 pass; the one pass is the unbuilt-site guard whose assertion is that the build *proceeds* (`SITE_PACKAGE_MISSING`), which holds at base for the absent-gate reason.
- `check css-rule: 1 implementation/check-css-rule-1794413441451-3499597.log` — module-level red: `checkPackageCssContent` does not exist yet.
- `check collector: 1 implementation/check-collector-1794413441862-3500034.log` — 2 fail / 14 pass: `requiredSiteIds` arg ignored at base (site-3 emits nothing), alt `field` is `alt:hero.webp` without the locator.
- `check network-check: 1 implementation/check-network-check-1794413443723-3500926.log` — 4 fail / 2 pass: heading-vs-plan-title, input failure and CSS cases red; the package-repeat and clean cases already pass at base (same behavior kept).
- `check prep-g7: 1 implementation/check-prep-g7-1794413471021-3503852.log` — 2 fail / 55 pass: requests always repair at base, dead reasons included.
- `check review-prep: 1 implementation/check-review-prep-1794413551967-3548031.log` — 3 fail / 249 pass: prep never refuses on text at base; every pre-existing case stays green on the changed fixtures (sitemap schema fields, home-display sidecar, spec options).

## Verification

- `akrogon run-check --name build-gate -- bun test --isolate ./.claude/skills/dev-render-satellite/test/text-gate.test.ts`
- `akrogon run-check --name review-prep -- bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts`
- `akrogon run-check --name network-check -- bun test --isolate ./.claude/skills/_shared/scripts/check-site-design-network.test.ts`
- `akrogon run-check --name css-rule -- bun test --isolate ./.claude/skills/_shared/libraries/site-design.test.ts`
- `akrogon run-check --name prep-g7 -- bun test --isolate ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts`
- `akrogon run-check --name collector -- bun test --isolate ./.claude/skills/_shared/libraries/network-text/network-text.test.ts`
- `akrogon run-check --name typecheck -- bun run skills:typecheck`
- `akrogon run-check --name suites -- sh -c 'bun run test:render-satellite && bun run test:audit-satellite-network && bun run test:homepage-design'` (the merge-checked suites; run near the end)
- Cheap gate at merge: `bun run framework:verify:cheap`.

## Restart boundaries

Local deterministic tests only; no paid stage, no slow-run leaf. If the pass is interrupted, rerun the failing `run-check` command — every proof command is idempotent (tmp dirs under `$TMPDIR`, spawned CLIs carry `TAMDOMA_TEST_SPEC_ROOT`).

## Notes for implementation

- `network-text/index.ts` `CollectArgs` is a consumed interface of the sibling leaf — extend (optional field), never rename; the alt `field` locator is a value change inside `field`, allowed by R1.
- `providers.json` absence: gate stand-in dossier, never a silent skip of the dossier file itself when present-and-invalid (D4).
- `--network` keeps `entries`/`parseError` handling for `SitePackageViolation` on manifest parse — the collector's required-set already surfaces unparseable manifests as input failures, so parse errors belong to the input-failure path, not a `pkg:null` row.
- `design-prep.ts` is a top-level script (`await loadNetwork()` at module scope); the G7 recompute must live inside the site loop's `reviewRequest` branch behind the lazy memo so `--root` fixtures without requests pay zero collection.
- `renderSites`' `dev_source` mode throws `SiteRenderHalt` verbatim — the gate's `RenderNetworkHalt` is unaffected in both modes.
- The 10-site fixture (`text-gate-fixture.ts`) writes control (`satelliteConfigFixture` with 10 sites) + ledger + per-site `01-persona`,`02-schema`,`03-ia`,`04-content` (`weave-manifest` + `pages/*.md` + `bodies/` + `evidence/` with stamped `body_sha256`, `chrome.json`, `link-plan.json`), `06-images/photos.json`; distinct body text per site by construction; one shared `network.json` under the artifact root is unnecessary (artifact root resolves through `seo/satellite-network/<id>`).
- `readSatelliteConfig` is ajv-validated — reuse `satelliteConfigFixture` rather than hand-writing config JSON.

## Implementation notes

- 2026-11-11, check.repair F2: check required saved packages against the existing declared-file inventory before writes, including stylesheet and font assets, as design G2 requires every source consumed by the resolved renderer.
- 2026-11-11, check.repair F8: apply the gate CSS check only to writable sites, as design G5 states; D5's broader CSS scan does not supersede that locked bound. The full-network text comparison and required-input checks still include peers.
