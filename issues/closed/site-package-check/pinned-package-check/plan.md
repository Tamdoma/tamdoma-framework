# Plan: pinned-package-check

Save check resolves the site's renderer like the build (upgrade file, then
build record, then `RENDERER_VERSION`) and runs that version's frozen bundle
in `prepare` mode on a byte copy of the site root. Bundle refusals become
violation lines; resolution failures become one violation line; the real
site root is never written.

## Read first

- `.claude/skills/_shared/scripts/check-site-design.ts` — the file being changed
- `.claude/skills/_shared/scripts/check-site-design.test.ts` — staging helpers and where the proof cases land
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` — `resolveRendererVersion`, `versionDirFor`, `runFrozenBundle`, `RENDERER_VERSION`, `PACKAGE_MIN_RENDERER`; gets the new exported prepare runner
- `.claude/skills/dev-render-satellite/scripts/site-dist.ts` — `loadSiteInputs`, `SiteRenderHalt` (which site-root files the bundle reads)
- `.claude/skills/_shared/libraries/frozen-bundle-inputs.ts` — `stagePersonasFor`
- `.claude/skills/_shared/libraries/build-record.ts` — `parseBuildRecord`, `BuildRecordHalt`, record schema
- `.claude/skills/_shared/libraries/tree-hash.ts` — `treeHash`/`treeHashSync` for byte-identity snapshots
- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` (line ~680) — upgrade-file write contract `{to_version, site_ids[]}` and its invalid-shape shape check
- `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/{seed/sites,site-packages}` — the fixture sites and committed packages
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` `execChainDesignCheck` — a real consumer the change must not break (seeds have no `00-network/renderer-upgrade.json` and no `07-build`, so chain sites resolve `RENDERER_VERSION`)
- `.claude/skills/AREA.md`, `.claude/skills/design-satellite-homepage/subroutines/{units/site-design.md,repairs/site-design-repair.md}` — the doc surfaces describing the save check
- `learnings/LESSONS.md` — read; no lesson changes this plan (the fixture-temp-parent and stash lessons are heeded: tests keep the existing mkdtemp pattern, one serial unit)

## Decisions

D1. Version resolution reuses the build's exported helpers, not a forked copy: read `<artifact_root>/00-network/renderer-upgrade.json` (the sibling layout the spec check already uses) into `{to_version, site_ids[]}` and call `resolveRendererVersion({siteRoot, siteId, upgrade})`. `siteId = basename(siteRoot)`.

D2. The frozen `prepare` run happens on every saved package, including sites that resolve `RENDERER_VERSION` (locked decision 2c). It runs after today's checks inside the same single-site mode (live failures still report; the pin judgment still runs so a pin conflict is never masked); `--network` mode is untouched.

D3. Scratch copy: `mkdtemp` + copy every top-level entry of `siteRoot` except `06-images` and `07-build` via `cpSync` default (byte copies, never hardlinks — same as the committed fixtures' copies). `stagePersonasFor(versionDir, [scratchRoot])` adapts personas on the copy; no restore needed because the copy is discarded. All scratch writes (`tokens.yaml`, `06-images/preview`, `07-build/.prepare-request.json`) land in the copy; `rmSync` on the scratch in `finally`.

D4. `render-sites.ts` gains one exported `runFrozenPrepare(version, siteId, siteRoot, requestPath)` returning `{renderer_version, written}`: it writes the `{mode:'prepare',site_root,site_id}` request at `requestPath`, spawns `bun render.js <requestPath>`, parses stderr JSON `{code,message}` into `SiteRenderHalt` on non-zero exit and parses the last stdout line. A private `spawnFrozenBundle(bundlePath, requestPath)` holds the spawn + stderr/stdout parse shared by `runFrozenBundle` and `runFrozenPrepare` (one parser, no duplicated stderr mapping). Persona staging stays with the caller (the check stages the copy), matching photo-gate's `prepareSite` split.

D5. One `haltToViolation(error, resolved)` maps every failure to a `SitePackageViolation`: `BuildRecordHalt`/`RenderNetworkHalt`/`SiteRenderHalt` give rule = `error.code`, any other `error.code` string is used, and a bare error maps to `RENDER_CHECK_FAILED`. The detail is `<flattened message> (renderer <version|unresolved> via <source|unresolved>)`; embedded newlines flatten to `; ` so the output keeps one line per violation. Resolution failures feed `(renderer unresolved)` or the resolved version when one exists; bundle/prepare failures feed `(renderer <version> via <source>)`. `SITE_PACKAGE_VERSION_UNSUPPORTED` flows through the same function.

D6. Floor gate: after resolution and before the copy/spawn, `versionLt(resolved.version, PACKAGE_MIN_RENDERER)` produces a `SITE_PACKAGE_VERSION_UNSUPPORTED` violation naming version and source. `resolveRendererVersion` already throws the same code for an upgrade-pinned new site without a record; both shapes converge in `haltToViolation` (D5), so the explicit gate covers the record-pinned and upgrade-pinned-with-record paths.

D7. Source label is the real path that decided the version — `<artifact>/00-network/renderer-upgrade.json`, `<siteRoot>/07-build/build-record.json`, or the literal `RENDERER_VERSION` for the default — so a criterion can name its source and a malformed-source line names the file it failed on.

D8. A malformed or mis-shaped upgrade file (unparseable JSON, missing `to_version`/`site_ids` — the same shape design-prep writes) refuses with `RENDERER_UPGRADE_INVALID: <path>: <failure> (renderer unresolved)`, no bundle, no fallback to record or default. An absent upgrade file is not a failure: resolution proceeds to record/default.

D9. Everything the prepare run can throw goes through `haltToViolation`: `versionDirFor` halts (`RENDERER_VERSION_UNAVAILABLE`, `RENDERER_RUNTIME_UNTESTED`), `stagePersonasFor`/copy errors, spawn failures and non-JSON stdout. Nothing falls back to live-only judgment.

D10. Proof runner is `bun test` on the existing check-site-design test files (repo's bun:test toolkit); every proof runs the real `check-site-design.ts` CLI via the file's existing `runCheck` helper on staged fixture sites, no new machinery. The temporary-renderer case creates and removes `renderers/<version>/` inside the test body — a framework path, not a frozen bundle edit (signpost 5a: frozen bundles are never edited; creating a new version dir for the duration of one test is a test fixture, and `versionDirFor` requires the dir before the runtime gate runs).

D11. Affected docs: `.claude/skills/AREA.md`, `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md` and `repairs/site-design-repair.md` each get one line noting the save check also runs the resolved renderer's frozen `prepare` and can print pin violations (`SITE_PACKAGE_VERSION_UNSUPPORTED`, `RENDERER_UPGRADE_INVALID`, `BUILD_RECORD_INVALID`, `RENDERER_RUNTIME_UNTESTED`). `dev-render-satellite/kit/quickref.md` gets the same one-line note (it documents the save check). No doc restructure.

## Waves

Serial-solo run: every unit shares `.claude/skills/_shared/scripts/check-site-design.ts` (and the second shares the test file with the first's proof surface), so each wave holds one unit and A implements the plan directly.

### Wave 1 — U1: pinned-prepare save check

- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` — `runFrozenPrepare` export + shared `spawnFrozenBundle` (D4)
- `.claude/skills/_shared/scripts/check-site-design.ts` — resolution (D1/D7/D8), floor gate (D6), scratch copy + `stagePersonasFor` + `runFrozenPrepare` (D3), `haltToViolation` (D5/D9), unconditional run after live checks (D2)
- `.claude/skills/_shared/scripts/check-site-design.test.ts` — criterion tests C1–C4
- docs: `.claude/skills/AREA.md`, `design-satellite-homepage/subroutines/{units/site-design.md,repairs/site-design-repair.md}`, `dev-render-satellite/kit/quickref.md` — one line each (D11)

Shared test resource: the committed `homepage-chain` fixtures and frozen `renderers/*` bundles (read-only; the temp `renderers/` dir in C4e is created and removed by the test). Prerequisites: none.

## Criteria → proofs

### C1 — pin decides acceptance (brief 1)

Test (new, `check-site-design.test.ts`, "pinned renderer prepare" describe): `stageSite('site-1')` (committed package, sitemap profile `split_message`, form has first_name/last_name/email/message) + write `<root>/00-network/renderer-upgrade.json` `{to_version:'1.12.0',site_ids:['site-1']}`. Assert: exit 1; output contains `SITE_PACKAGE_CONTACT_FORM`, `1.12.0` and the upgrade file's absolute path. Then rewrite `to_version` to `1.15.0` (same file): exit 0, empty output.
- Observation: real CLI `bun check-site-design.ts <siteRoot>`; before = base exits 0 both ways (version-blind); after = pin refusal. Catches #546's exact failure. Size: seconds. Rerun: any change to `check-site-design.ts`, `render-sites.ts`, `site-design.ts`, `site-package-render.ts`, frozen `renderers/1.12.0|1.15.0` bundles, the chain fixtures, `CONTACT_FIELD_PROFILES` or `sitePackageHash` inputs.
- Condition check: the decision that can break "the upgrade file decides" is D1 (a record or default overriding the pin) — the same test proves the pin's rule fires while the second leg proves the `1.15.0` outcome on identical files, so only the pin differs. No other reachable break: `resolveRendererVersion` is the build's own function. Case covered by the test itself.
- Planned red, observed (`check criterion-tests: 1 implementation/check-criterion-tests-1793797979972-2070649.log`): fails at `expect(pinned.status).toBe(1)` with exit 0 — the base CLI ignores `00-network/renderer-upgrade.json` and passes live rules only.

### C2 — passing pin, byte-identical site root (brief 2)

Test: `stageSite('site-2')`, rewrite sitemap contact `field_profile` to `minimal`, rewrite `templates/contact.html` to exactly name/email/message required fields, write upgrade `{to_version:'1.12.0',site_ids:['site-2']}`, pre-seed `06-images/preview/stale.txt` and a sentinel `07-build/build-record.json` (malformed JSON proves the upgrade pin is what resolved, never the record). Snapshot `siteRoot` (path → sha256 over every file) before and after.
- Observation: exit 0, empty output; snapshot equal byte-for-byte (tokens, previews, `07-build` sentinel included). Catches: any write escaping the scratch copy (tokens.yaml stamp, preview dir, request file, persona staging). Size: seconds. Rerun: same trigger set as C1 plus `frozen-bundle-inputs.ts`.
- Condition check: "the real site root is never written" breaks if `stagePersonasFor` runs on the real root (D3 order) or the request lands under the real `07-build` (D4) — the sentinel files and the whole-root snapshot fail on either; `07-build` and `06-images` sentinels specifically catch writes under the excluded dirs.
- Note: this test is green on the base too (a pass-both-ways regression proof — the base never writes, and the minimal-profile package is live-valid); it guards the criterion against implementation drift, it is not the bug's red.

### C3 — three-way resolution (brief 3)

Test: stage `site-1` and `site-2` under one temp root (each its own `mkdtemp` parent with a shared `00-network`). Leg A: no upgrade file, no record — `site-2` exits 0 (default `RENDERER_VERSION` → frozen 1.15.0 bundle verified green on this fixture, so exit 0 proves the bundle ran and passed: a skipped bundle under a version below the pin fails, and a missing bundle run would leave the frozen-check code path unexercised — the code has no other path that produces exit 0 besides a bundle success, see D5/D9). Leg B: a build record at `site-2/07-build/build-record.json` `renderer_version:'1.13.5'` — `site-2` still exits 0 (the record pin's frozen bundle ran and passed). Leg C: `00-network/renderer-upgrade.json` `{to_version:'1.12.0',site_ids:['site-1']}` — `site-1` exits 1 containing `1.12.0` and the upgrade path; same `site-2` (unlisted, its 1.13.5 record intact) exits 0.
- Observation: real CLI per site. Catches: upgrade/record/default ordering wrong either direction (Leg A default, Leg B record-over-default, Leg C upgrade-over-record plus per-site membership). Size: seconds. Rerun: same trigger set.
- Condition check: `resolveRendererVersion` order (upgrade > record > default) is the only decision that breaks any leg; each leg isolates one resolution source. The `site_ids` membership check is covered by C (listed vs unlisted on the same file).
- Planned red, observed (same log): fails at `expect(listed.status).toBe(1)` with exit 0 — the base resolves nothing, so the listed site cannot refuse under 1.12.0. Legs A and B pass on the base (the current CLI is live-only, which is exactly the gap).

### C4 — failure mapping, no fallback (brief 4)

Tests, each a single-violation-line assertion (`out.split('\n').length === 1`) plus content:
- a. malformed upgrade file (`{not json`) → exit 1, line names the upgrade path and `unresolved`. Also proves no fallback (a valid default exists yet the line is still a refusal).
- b. malformed build record (`{not json` under `07-build/build-record.json`, no upgrade) → exit 1, `BUILD_RECORD_INVALID`, record path, `unresolved`.
- c. floor via upgrade: `{to_version:'1.11.0',site_ids:['site-1']}` no record → `SITE_PACKAGE_VERSION_UNSUPPORTED` containing `1.11.0` and the upgrade path (thrown inside `resolveRendererVersion`).
- d. floor via record: valid record `renderer_version:'1.11.0'` → `SITE_PACKAGE_VERSION_UNSUPPORTED` containing `1.11.0` and the record path (D6 gate, before any bundle runs — asserted by the violation itself since the bundle never runs when the gate fires; the single-line shape proves no later stage appended).
- e. untested runtime: `mkdir renderers/1.99.9`, write a stub `render.js` and `runtimes.json` `{bun:[]}`, pin site-1 to `1.99.9` via upgrade → `RENDERER_RUNTIME_UNTESTED` containing `1.99.9` and the upgrade path; `rmSync` the dir in `finally`. Goes through `versionDirFor` inside the check → same `haltToViolation`.
- Observation: real CLI. Catches: swallowed errors, live-only fallback (every case would exit 0 or die unhandled on the base), missing version/source naming. Size: seconds. Rerun: same trigger set plus `build-record.ts`.
- Limit: c asserts the thrown floor (upgrade+no-record) and d the explicit gate (record); both print `SITE_PACKAGE_VERSION_UNSUPPORTED` naming version+source, satisfying "from the upgrade file or the build record".
- Planned red, observed (same log): every case fails at `expect(result.status).toBe(1)` receiving 0 — base ignores `00-network`/`07-build`/`renderers` entirely and the committed-package sites pass live checks.

### C5 — no regression (brief 5)

Covered by the existing tests unchanged: `check-site-design.test.ts` (28 cases), `check-site-design-content.test.ts`, `check-site-design-reachability.test.ts`, `check-site-design-network.test.ts`, plus the live consumers `site-design.test.ts` CLI block, `design-instructions.test.ts` save-check case and `package-output-signatures.test.ts` `sig-c3-save-check` (these stage package-only or default-resolution sites: package-only roots fail `loadSiteInputs` in the frozen pass identically for every resolved version, so their outcomes are unchanged — verified by trace, not asserted).
- Command: `bun test ./.claude/skills/_shared/scripts/check-site-design.test.ts ./.claude/skills/_shared/scripts/check-site-design-content.test.ts ./.claude/skills/_shared/scripts/check-site-design-network.test.ts ./.claude/skills/_shared/scripts/check-site-design-reachability.test.ts` for the new cases, and `bun test ./.claude/skills/_shared/libraries/site-design.test.ts ./.claude/skills/design-satellite-homepage/test/design-instructions.test.ts ./.claude/skills/dev-render-satellite/test/package-output-signatures.test.ts` for the consumer sweep. Size: minutes (each CLI spawns a frozen bundle, ~40–55 ms prepare plus bun startup × ~45 invocations). Rerun: the configured `checks.cheap` gate covers them on merge.

## Implementation notes

- 2026-11-04: the prepare request file lives at `<scratch>/07-build/.prepare-request.json` — D3 creates `07-build/` inside the copy for it, mirroring `runFrozenBundle`'s own request layout (refines D4's `requestPath` shape).
- 2026-11-04: `runFrozenPrepare` takes `(version: VersionDir, siteId, siteRoot)` and derives the request path itself, matching `runFrozenBundle`'s signature shape (refines D4's parameter list; `versionDirFor` stays in the check so its halts map through D5 before any copy).
- 2026-11-04: Bun 1.4.4 treats bare `.claude/...` test arguments as name filters (no files match); every criterion/consumer proof command prefixes each file with `./`. Command record in `implementation/report.md`.

## Notes for review

- Design vs brief wording: criterion 1's refusal text is the frozen 1.12.0 validator's `missing field name` (its `CONTACT_FIELDS = [name,email,message]` against the `split_message` form), not `missing field email` as the production #546 instance printed — the criterion only locks `SITE_PACKAGE_CONTACT_FORM` + version + source, which the test asserts.
- `--network` mode gains no pin logic: its pass parses manifests only, its fixtures carry no renderable site root, and no criterion names it.
- `resolveRendererVersion` is async; check-site-design's single-site tail becomes async accordingly (top-level `await` already in use).
