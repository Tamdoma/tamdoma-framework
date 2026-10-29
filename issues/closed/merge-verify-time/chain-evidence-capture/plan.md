# Plan: chain-evidence-capture

Scope per design: this leaf owns the capture script, the committed recording set, the manifest, the shared evidence-key function, and the capture-time font refusal. Replay inside `chainRunBuild`, refusal at replay, `tool_checks`, and time limits belong to chain-recorded-audit. No `framework:verify*` list changes.

## Read-first paths

- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` — `runLighthouse` (~line 1556), `loadContrastPages`/`liveContrastEvidence` (~line 1321/1428), `exifMetadataKeysForImage` (~line 1527), recorded-path shapes (`LighthouseRecordedOutput`, `ContrastRecordedOutput` ~line 153/165), `sampledPageFiles` (~line 972).
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` — `evidencePaths` (`<dir>/<siteId>/{lighthouse,contrast,exiftool}.json`), audited-pass handoff, `RENDERER_VERSION` 1.12.1, `siteUrlFor` ledger/config read.
- `.claude/skills/_shared/libraries/build-record.ts` — `currentBuildInputHashes` (chrome/chrome_plan/variant pinned `EMPTY_SHA256` for package sites).
- `.claude/skills/dev-render-satellite/scripts/site-dist.ts` — `loadSiteInputs`/`loadPhotos`/`collectSources`: the package render's real input list.
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` — `chainRunBuild` (env/dilutor-stub/dev-source+audited sequence), `seedChain`, `execChain*` design steps.
- `.claude/workspaces/seo/satellite-network/lib/body-binding.ts` — `assertBodyBindings` reads `bodies/<slug>.body.md`, `evidence/<slug>.json`, `briefs/<slug>.json` (must be bound: the audited pass halts on drift).
- `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts` — `affectedSites` (update_cycles is null in this ledger → run 2 re-audits both sites).
- `renderers/1.12.1/render.js` (grep `home-display` absent) — confirmed the package bundle never reads `04-content/home-display.json`; excluded from binding.
- `.claude/workflow/scripts/record-homepage-chain.ts` — committed-script precedent (out of verify lanes).
- blepsis 0.1.0 control path (`launch`/`open_tab`/`eval`/`quit`, `Runtime.evaluate` with `awaitPromise: true`) — the font gate's browser read.

## Decisions

- D1 — capture-time collection reuses the audit's live collection by exporting it, not by a write mode inside the audit. `checkLighthouse`/`checkRenderedContrast`/`exifMetadataKeysForImage` keep their internal shape; new exports `collectLighthouseEvidence(siteRoot, config)`, `collectContrastEvidence(siteRoot, config)`, `collectExiftoolEvidence(siteRoot)` wrap the same code paths (same sampling order, same slug derivation, same per-image loop so the recorded key set stays identical). Chosen over a `handoff.inputs.capture` flag: no mode switch inside the audit (design's preferred form).
- D2 — shared module `chain-evidence.ts` in `.claude/workspaces/seo/satellite-network/test/` (beside run-fixture-network.ts; writer is the capture script, checker is chain-recorded-audit). Exports: `installedLighthouseVersion()` (`createRequire(require('lighthouse/package.json')).version` — no spawn), `chainEvidenceInputs(ctx) → { sites: Record<siteId, EntryMap>, chain: EntryMap, versions }`, `evidenceKey(inputs) → sha256(stableJson(inputs))`.
- D3 — bound input list (the full `currentBuildInputHashes` map verbatim for every site plus the inputs it misses; traced against `loadSiteInputs`, `assertBodyBindings`, `renderSites`, `runPerSite`, `runNetworkComparison`, `favicon-assign`, `variant-assignment`):
  - per site: `build_input_hashes` verbatim, then `content.chrome_json`, `content.bodies`, `content.briefs`, `content.evidence`, `design_system.chosen_ds`, `build.variant_assignment` (file-or-`EMPTY_SHA256` each).
  - chain: `network_config` file hash; `ledger_fields = sha256(stableJson({config_hash, sites: sites.map(s => ({site_id, domain: s.domain?.name ?? null, current_state: s.current_state})), update_cycles}))` (the ledger fields the audited render reads; `phase_log`/`operator_intents`/`created_at`/`last_updated_at` excluded — non-deterministic real-time values that no audited render read feeds on); `renderer_upgrade` file hash; `frozen_time_iso`.
  - versions: `renderer_version` (`RENDERER_VERSION` constant), `lighthouse_version` (installed 12.8.2).
  - excluded with reasons: `home-display.json`, `refusals*.json/md`, `session-bodies.json` (unread on the audited path), `07-build/dist`, `07-build/build-record.json`, `07-build/favicon-assignment.json` (render outputs — binding would double-bind a deterministic output), `tokens.yaml` is bound inside `build_input_hashes` as today.
- D4 — recording layout under `fixture-network/homepage-chain/audit-evidence/`: `v1/{site-1,site-2}/{lighthouse,contrast,exiftool}.json` (initial packages), `v2/{site-1,site-2}/...` (site-2-repair state; site-1 v2 files are byte-identical copies of v1's — same inputs — flagged `reused_from: v1` in the manifest) plus `manifest.json`. `v1`/`v2` pass as `audit_evidence_dir` verbatim.
- D5 — font gate: per sampled page URL served from `07-build/dist`, `blepsis eval` (control path) returns `{faces:[{family,weight,style,status}], used:[families]}` after `document.fonts.ready`. Pure `assessFontEvidence(pkg.fonts, evidence) → violations[]` refuses when (a) a declared face's `status !== 'loaded'` (decode error and never-applied both land here), or (b) a declared font's family resolves in no visible text element's `getComputedStyle(el).fontFamily`. Capture calls it before any state file is written; a refusal exits non-zero naming site, page and face/family.
- D6 — capture is `bun run chain-evidence:capture` → `.claude/workflow/scripts/capture-chain-evidence.ts` (outside every `framework:verify*` list, matching `record-homepage-chain.ts` precedent). Steps: seedChain → execChainDisplayCopy/execChainDesignPlan/execChainSiteDesign/execChainDesignCheck → chainRunBuild → per-site collect+font gate+write `v1` → `cp -r site-2-repair` over `05-design-system/site-design` → chainRunBuild → collect+write `v2` → write manifest. `chainRunBuild`, `chainConfigSites`, `CHAIN_SITE_PACKAGES` get exported from run-fixture-network.ts; its env/dilutor-stub seating extracts to an exported `withChainRunRoot(ctx, fn)` reused by the capture, by chainRunBuild itself, and by the recorded-run test.
- D7 — recorded-run proof runs the same audited passes with `audit_evidence_dir` pointed at the committed set, `AUDIT_SATELLITE_LIGHTHOUSE_VERSION`/`AUDIT_SATELLITE_EXIFTOOL_VERSION` pinned from the manifest, and `lighthouse`/`blepsis`/`exiftool` PATH shims that write a marker and exit 127; pass verdict + no markers = the audit replayed without live tools. This is leaf-scoped proof of "the audit accepts the recordings"; chain-recorded-audit's helper changes are untouched.
- D8 — manifest: `{capture_command, captured_at, versions:{renderer, lighthouse, blepsis, chrome}, states:{v1:{sites:{site-1:{inputs,evidence_key},site-2:{...}}}, v2:{site-1:{inputs,evidence_key,reused_from},site-2:{...}}}}`. `blepsis`/`chrome` are provenance only (design: machine-level tools not enforced).
- D9 — criterion-4 fixtures mutate the copied site-2 package in place: case (a) corrupt woff2 bytes with `manifest.json` sha updated to match (so `validateSitePackage` passes and only the browser gate can refuse); case (b) a second `fonts[]` entry — valid woff2, family `Unused Sans`, `first_screen: true` — loaded but present in no computed style. Both render via `renderSitePackage` + `serveStatic` + real `blepsis eval`.
- D10 — exiftool writes `[]` for chain sites (empty `photos.json.entries`); `collectExiftoolEvidence` preserves the audit's per-image concatenated-array quirk for future photo sites (plan note, not new behavior).

Design/brief note for review: brief says the script "runs the satellite chain's audited render once"; the chain exercises two audited passes (initial + post-repair states), so capture runs `chainRunBuild` twice. Consistent with the design's three-state recording set.

## Condition trace (decisions vs done-criteria)

- C1 accepted files: shapes written by D1's exports are byte-identical to what live checks build (same functions). Sample order/slug drift impossible by construction (same `sampledPageFiles`/`expectedContrastPages`). Committed-set assertion in T2 (`git ls-files`). File-not-found red observed (missing `audit-evidence/`).
- C1 manifest fields: T2 asserts every brief-named field and recomputes `evidence_key` from committed seed+packages; stale/drifting key fails.
- C2 live parity: D1 adds exports and extracts a private `readExifEntries` helper — live call path semantics unchanged; checked by typecheck + recorded-run pass.
- C3 any-input-change: D3's list is the traced read set. Deliberate break B3 (drop `content.chrome_json` from the map) shown red at planning.
- C4 font clauses: D5's two clauses map 1:1 to criterion's (a)/(b). Deliberate breaks B1 (status check only) and B2 (status+unused-face, no family check) shown red at planning. Writes-after-refusal: gate precedes writes in `captureStateEvidence` (D5/D6).

## Waves

| Unit | Owned paths | Wave |
|---|---|---|
| U1 audit-core capture exports | `audit-core.ts` | W1 |
| U2 evidence-key lib + runner export refactor | `test/chain-evidence.ts`, `run-fixture-network.ts` (`withChainRunRoot`, exports) | W1 |
| U3 capture script + package.json entry + font gate | `.claude/workflow/scripts/capture-chain-evidence.ts`, `package.json` | W2 (needs U1+U2) |
| U4 run capture, commit `audit-evidence/` set + manifest | `fixture-network/homepage-chain/audit-evidence/` | W3 (needs U3) |

U1 and U2 are disjoint files. Serial fallback not needed (W1 holds 2 units). Live tool run in U4 matches the readiness proof operation class (lighthouse CLI + blepsis on this host as user ivan); the blepsis control-path subcommand (`launch`/`eval`) is new usage of the same local binary — recorded in the implementation report, not a credential.

Implementation notes proven during planning (U3):
- Spawn `blepsis` asynchronously (`Bun.spawn`/`spawn`, never `spawnSync`): a synchronous spawn freezes Bun's event loop, `serveStatic` stops answering, navigation stalls, and `blepsis eval` fails `Runtime.enable` `cdp_timeout` (observed 36 s timeouts vs <2 s after the switch).
- Discover the opened tab's target id by matching the URL column of `blepsis list_tabs`; `open_tab`'s `Opened new tab: <id>` line is absent when navigation errors. Retry `eval` once after a re-`navigate` on `cdp_timeout` (transient).
- `blepsis eval` stdout is the expression value JSON; `awaitPromise` resolves inside it. A preloaded-but-unapplied face reports `status 'unloaded'` in Chrome — verified live; the corrupt-woff2 face also reports non-`loaded`. The family clause still covers a face Chrome marks `loaded` with no text usage, and the unit leg of B1 proves it is exercised.

## Implementation notes

- 2026-10-28 check.repair F3: the design's Font refusal contract requires rendered glyph use, so restore Chrome's native font-evidence read in the blepsis-owned browser under the documented exception in `.claude/docs/browser-default.md#chain-evidence-capture-font-gate`; the existing connector has no rendered-font evidence operation, and readiness/candidate-family checks cannot establish that result.

- 2026-10-28 check.repair: always recollect existing recording files before rebinding the manifest (design Q2 and criterion 1 require recordings from the bound inputs), replacing the existence-only restart shortcut, and read Chrome's rendered glyph counts for visible text through the existing blepsis-launched browser (the design's Font refusal contract requires actual text use, which the planned computed-family read cannot prove).

## Docs affected

- `.claude/workspaces/seo/satellite-network/test/fixture-network/README.md` — one line naming `audit-evidence/` alongside `recordings/`.
- `docs/reference-index.md` — extend the fixture-spine line to name the capture script.
- No agent definitions touched.

## Criterion → observation

1. Accepted recordings + manifest + committed set: T2 (`chain-evidence.test.ts`) validates committed manifest/set shape and key; T-run replays both audited passes against the set with tool shims and asserts `comparisonStatus === 'pass'`, no shim markers, `readiness._lighthouse_version === '12.8.2'`, `git ls-files` shows the set. Proof command: `bun test --isolate ./.claude/workspaces/seo/satellite-network/test/chain-evidence.test.ts`. Size: minutes (two render+audit passes, no lighthouse). Rerun: any change to `audit-evidence/`, `chain-evidence.ts`, `run-fixture-network.ts`, `render-sites.ts` evidence wiring.
2. Same audit results live and recorded: T-run (recorded path, shimmed tools) is the recorded half; live-path parity holds by D1's unchanged code path — replayed under `bun test --isolate ./.claude/workspaces/seo/satellite-network/test/site-nav-routes.test.ts` when the live lane runs (15+ min; rerun trigger: audit-core diff). `bun run skills:typecheck` as cheap guard (seconds).
3. Key differs on any input change, identical on rerun: T3 cases over `chainEvidenceInputs` on a synthesized chain state — mutate `site-1/04-content/chrome.json` (1 byte), `seed/control/satellite-network-config.json` `preferred_name`, `05-design-system/site-design/site.css`, `00-network/renderer-upgrade.json`; assert key differs each time and a second computation is byte-identical. Proof command: same test file. Size: seconds.
4. Font refusal: T5 cases in `chain-capture-font-gate.test.ts` — corrupted woff2 + sha updated → `assertSiteFonts` throws; preloaded `Unused Sans` face → throws naming the family; clean package → passes. `assessFontEvidence` pure unit cases (loaded+used, error, unloaded, unused family). Proof command: `bun test --isolate ./.claude/workspaces/seo/satellite-network/test/chain-capture-font-gate.test.ts`. Size: minutes (live blepsis browser). Rerun: any font-gate or package-renderer font wiring change.

Restart boundaries: per-state `collect → write` commits evidence before the next `chainRunBuild`; a rerun mid-capture re-detects written states (skip unless `--force`).

## Deliberate-break results (recorded at planning)

- B1 — `assessFontEvidence` stub checking only `status !== 'loaded'`. Red: `a loaded face whose family no text uses refuses` → `Expected: > 0 / Received: 0` (check `font-gate-red-B1`, exit 1). The live unused-face leg still refused because Chrome reports a preloaded-but-unapplied face as `unloaded`; the family clause remains load-bearing for faces Chrome does mark `loaded` with no text usage, and the unit leg shows it is the only clause catching that shape. Stubs deleted after recording; real implementation is U3's.
- B2 — stub checking family usage only, no status clause. Red: `corrupt font bytes with a matching manifest sha refuse` → `Expected promise that rejects / Received promise that resolved` (check `font-gate-red-B2`, exit 1). A corrupt woff2 with an updated manifest sha passes package validation and still leaves the declared family in computed styles, so only the status clause can refuse it.
- B3 — `chainEvidenceInputs` stub omitting `content.chrome_json`. Red: `one-input changes move the key` → `error: site-1 chrome.json byte must move site-1's key / Expected: not "4d7343…"` (check `chain-evidence-key-red-B3`, exit 1). Stub deleted after recording; real implementation is U2's.
- Post-break sanity: the combined (non-stub) assess runs the full T5 file green, 7/7 in 5.3 s (check `font-gate-logic-probe`), confirming the committed tests are satisfiable end-to-end at real browser fidelity.
